// ==========================================================================
// IQRA SMARTCLASS SUITE - 3-FINGER / PALM MULTI-TOUCH ERASER
// File: static/eraser-touch.js
// ==========================================================================
(function (window) {
  "use strict";

  if (window.IqraEraserTouchInitialized) return;
  window.IqraEraserTouchInitialized = true;

  const MIN_FINGERS_TO_ERASE = 3;

  const activeTouches = new Map();

  let isMultiTouchErasing = false;
  let eraseGestureModified = false;
  let wasDrawingBeforeMultiErase = false;
  let wasSelectionBeforeMultiErase = false;
  let fallbackRingEl = null;
  let fallbackLastSurfacePts = new WeakMap();
  let fallbackCachedTargets = [];
  let fallbackCachedSurfaces = [];

  function isActivePenButtonOn() {
    if (window.IqraSmartEraser && typeof window.IqraSmartEraser.isFingerEraserOn === "function") {
      return Boolean(window.IqraSmartEraser.isFingerEraserOn());
    }
    const btn = document.getElementById("btnToggleActivePenMode");
    return Boolean(btn && btn.classList.contains("active"));
  }

  function isUiControlTarget(target) {
    if (!target || !target.closest) return true;
    return Boolean(
      target.closest(
        "#floatingDock, #dockDrawerPanel, #eraserTopPanel, #penSuiteFlyout, #shapesFlyoutBox, #mathFlyoutBox, #bgSettingsPanel, #textFormatBar, #virtualKeyboard, #symbolsModal, .top-bar, .pane-header, .doc-footer, .wb-img-toolbar, .wb-ppt-handle, .wb-ppt-rot-knob, .math-instrument, button, input, select"
      )
    );
  }

  function isDrawableWorkspaceTarget(target) {
    if (!target || !target.closest) return false;
    return Boolean(
      target.closest(
        "#whiteboardPane, #canvasWrapper, .upper-canvas, #documentPane, #docViewport, #renderTarget, .wb-image-item, .pen-surface-canvas"
      )
    );
  }

  function getFc() {
    return window.fabricCanvas || (window.board && window.board.canvas) || null;
  }

  function getTouchesCentroidAndSpread() {
    let sumX = 0;
    let sumY = 0;
    let count = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    activeTouches.forEach((pt) => {
      sumX += pt.x;
      sumY += pt.y;
      count++;
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    });

    if (count === 0) return null;
    const spread = Math.hypot(maxX - minX, maxY - minY);
    return {
      x: sumX / count,
      y: sumY / count,
      spread,
      count,
    };
  }

  function getEraseRadius(spread) {
    const baseDia =
      window.EraserSizeController && typeof window.EraserSizeController.getDiameter === "function"
        ? window.EraserSizeController.getDiameter()
        : 95;
    const dynamicDia = Math.min(150, Math.max(baseDia, Math.round(spread * 0.9)));
    return dynamicDia / 2;
  }

  function showRing(clientX, clientY, radiusPx) {
    if (window.EraserSizeController && typeof window.EraserSizeController.showAt === "function") {
      window.EraserSizeController.showAt(clientX, clientY);
      return;
    }
    if (!fallbackRingEl) {
      fallbackRingEl = document.createElement("div");
      fallbackRingEl.id = "iqraMultiTouchEraserRing";
      fallbackRingEl.style.cssText =
        "position:fixed;border:2px solid #ef4444;background:rgba(239,68,68,0.16);border-radius:50%;pointer-events:none;z-index:99999999;transform:translate(-50%,-50%);box-sizing:border-box;";
      document.body.appendChild(fallbackRingEl);
    }
    const d = Math.max(24, radiusPx * 2);
    fallbackRingEl.style.width = `${d}px`;
    fallbackRingEl.style.height = `${d}px`;
    fallbackRingEl.style.left = `${clientX}px`;
    fallbackRingEl.style.top = `${clientY}px`;
    fallbackRingEl.style.display = "block";
  }

  function hideRing() {
    if (window.EraserSizeController && typeof window.EraserSizeController.hide === "function") {
      window.EraserSizeController.hide();
    }
    if (fallbackRingEl) {
      fallbackRingEl.style.display = "none";
    }
  }

  function prepareFallbackCaches() {
    fallbackLastSurfacePts = new WeakMap();
    fallbackCachedTargets = [];
    fallbackCachedSurfaces = [];

    const fc = getFc();
    if (fc && window.fabric) {
      if (typeof fc.calcOffset === "function") fc.calcOffset();
      const objs = fc.getObjects();
      for (let i = objs.length - 1; i >= 0; i--) {
        const obj = objs[i];
        if (!obj || obj.isBackground || obj.id === "boardBackground" || obj.id === "gridLayer") continue;
        fallbackCachedTargets.push({
          obj,
          bounds: obj.getBoundingRect(true, true),
          invMatrix: fabric.util.invertTransform(obj.calcTransformMatrix()),
          scaleAvg: ((obj.scaleX || 1) + (obj.scaleY || 1)) / 2 || 1,
        });
      }
    }

    document.querySelectorAll(".pen-surface-canvas, .iqra-math-baked-canvas").forEach((canvas) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        fallbackCachedSurfaces.push({
          canvas,
          rect,
          scaleX: canvas.width / rect.width,
          scaleY: canvas.height / rect.height,
        });
      }
    });
  }

  function fallbackEraseAt(clientX, clientY, screenRadius) {
    let modified = false;
    const fc = getFc();

    if (fc && fc.upperCanvasEl && window.fabric) {
      const rect = fc.upperCanvasEl.getBoundingClientRect();
      const vpt = fc.viewportTransform || [1, 0, 0, 1, 0, 0];
      const scaleX = rect.width > 0 ? fc.width / rect.width : 1;
      const scaleY = rect.height > 0 ? fc.height / rect.height : 1;
      const invVpt = fabric.util.invertTransform(vpt);
      const pt = fabric.util.transformPoint(
        new fabric.Point((clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY),
        invVpt
      );
      const zoom = fc.getZoom() || 1;
      const boardRadius = screenRadius / zoom;

      for (let i = 0; i < fallbackCachedTargets.length; i++) {
        const entry = fallbackCachedTargets[i];
        const b = entry.bounds;
        if (
          pt.x < b.left - boardRadius ||
          pt.x > b.left + b.width + boardRadius ||
          pt.y < b.top - boardRadius ||
          pt.y > b.top + b.height + boardRadius
        ) {
          continue;
        }
        if (!entry.obj._eraserClipD) {
          entry.obj._eraserClipD = "M -15000 -15000 L -15000 -15000 M 15000 15000 L 15000 15000";
        }
        const localPt = fabric.util.transformPoint(new fabric.Point(pt.x, pt.y), entry.invMatrix);
        const rLocal = boardRadius / entry.scaleAvg;
        entry.obj._eraserClipD += ` M ${(localPt.x - rLocal).toFixed(2)} ${localPt.y.toFixed(2)} a ${rLocal.toFixed(2)} ${rLocal.toFixed(2)} 0 1 1 ${(rLocal * 2).toFixed(2)} 0 a ${rLocal.toFixed(2)} ${rLocal.toFixed(2)} 0 1 1 -${(rLocal * 2).toFixed(2)} 0 Z`;

        entry.obj.clipPath = new fabric.Path(entry.obj._eraserClipD, {
          left: 0,
          top: 0,
          originX: "center",
          originY: "center",
          fillRule: "nonzero",
          absolutePositioned: false,
          inverted: true,
          objectCaching: false,
        });
        entry.obj.objectCaching = false;
        entry.obj.dirty = true;
        modified = true;
      }

      if (modified) fc.requestRenderAll();
    }

    for (let i = 0; i < fallbackCachedSurfaces.length; i++) {
      const s = fallbackCachedSurfaces[i];
      const rect = s.rect;
      if (
        clientX < rect.left - screenRadius ||
        clientX > rect.right + screenRadius ||
        clientY < rect.top - screenRadius ||
        clientY > rect.bottom + screenRadius
      ) {
        continue;
      }
      const x = (clientX - rect.left) * s.scaleX;
      const y = (clientY - rect.top) * s.scaleY;
      const r = screenRadius * ((s.scaleX + s.scaleY) / 2);
      const prev = fallbackLastSurfacePts.get(s.canvas);
      const ctx = s.canvas.getContext("2d");
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineWidth = r * 2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (prev) {
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.restore();
      fallbackLastSurfacePts.set(s.canvas, { x, y });
      modified = true;
    }

    return modified;
  }

  function cancelAccidentalStrokeOnCanvas(fc) {
    if (!fc) return;
    fc._isCurrentlyDrawing = false;
    if (fc.freeDrawingBrush) {
      fc.freeDrawingBrush._points = [];
    }
    fc.isDrawingMode = false;
    fc.selection = false;
    fc.skipTargetFind = true;
    fc.discardActiveObject();
    fc.requestRenderAll();
  }

  function startMultiTouchErase() {
    if (isMultiTouchErasing) return;
    isMultiTouchErasing = true;
    eraseGestureModified = false;

    const fc = getFc();
    if (fc) {
      wasDrawingBeforeMultiErase = Boolean(fc.isDrawingMode);
      wasSelectionBeforeMultiErase = Boolean(fc.selection);
      cancelAccidentalStrokeOnCanvas(fc);
    }

    if (window.LayerErasingEngine) {
      window.LayerErasingEngine.resetGestureCaches?.();
      window.LayerErasingEngine.prepareGestureCaches?.();
    } else {
      prepareFallbackCaches();
    }
  }

  function stepMultiTouchErase() {
    const info = getTouchesCentroidAndSpread();
    if (!info) return;

    const radius = getEraseRadius(info.spread);
    showRing(info.x, info.y, radius);

    if (window.LayerErasingEngine) {
      const d1 = window.LayerErasingEngine.eraseOnWhiteboard?.(info.x, info.y, radius) || false;
      const d2 = window.LayerErasingEngine.eraseOnOverlaysAndMath?.(info.x, info.y, radius) || false;
      if (d1 || d2) eraseGestureModified = true;
      return;
    }

    if (fallbackEraseAt(info.x, info.y, radius)) {
      eraseGestureModified = true;
    }
  }

  function finishMultiTouchErase() {
    if (!isMultiTouchErasing) return;
    isMultiTouchErasing = false;
    hideRing();

    const fc = getFc();
    if (fc && !(window.SmartEraserEngine && window.SmartEraserEngine.isToolbarEraserSelected)) {
      fc.skipTargetFind = false;
      fc.selection = wasSelectionBeforeMultiErase;
      if (
        wasDrawingBeforeMultiErase ||
        (window.SmartEraserEngine && window.SmartEraserEngine.isAnyDrawingToolActive?.())
      ) {
        fc.isDrawingMode = true;
      }
      fc.requestRenderAll();
    }

    if (eraseGestureModified) {
      window.saveCanvasState?.();
      window.saveCurrentPdfPageAnnotations?.();
    }

    window.LayerErasingEngine?.resetGestureCaches?.();
    fallbackCachedTargets = [];
    fallbackCachedSurfaces = [];
  }

  function bindThreeFingerEvents() {
    window.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType !== "touch") return;
        if (isActivePenButtonOn()) return;
        if (window.SmartEraserEngine && window.SmartEraserEngine.isToolbarEraserSelected) return;
        if (isUiControlTarget(e.target) || !isDrawableWorkspaceTarget(e.target)) return;

        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activeTouches.size >= MIN_FINGERS_TO_ERASE) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();

          startMultiTouchErase();
          stepMultiTouchErase();
        }
      },
      { passive: false, capture: true }
    );

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "touch") return;
        if (!activeTouches.has(e.pointerId)) return;

        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (isMultiTouchErasing) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          stepMultiTouchErase();
        }
      },
      { passive: false, capture: true }
    );

    const handleTouchEnd = (e) => {
      if (e.pointerType !== "touch") return;
      activeTouches.delete(e.pointerId);

      if (isMultiTouchErasing) {
        e.preventDefault();
        e.stopPropagation();

        if (activeTouches.size === 0) {
          finishMultiTouchErase();
        }
      }
    };

    window.addEventListener("pointerup", handleTouchEnd, { passive: false, capture: true });
    window.addEventListener("pointercancel", handleTouchEnd, { passive: false, capture: true });
  }

  bindThreeFingerEvents();

  window.IqraEraserTouch = {
    isErasing: () => isMultiTouchErasing,
    getTouchCount: () => activeTouches.size,
  };
})(window);