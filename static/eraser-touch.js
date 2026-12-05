// ==========================================================================
// IQRA SMARTCLASS SUITE - 3-FINGER TRIGGER + 1-FINGER LATCHED TOUCH ERASER
// File: eraser-touch.js
// Logic:
// - Active Pen Mode ON  -> eraser-tool.js handles 1-finger erase + pen write
// - Active Pen Mode OFF ->
//     1) 3+ fingers touch -> Eraser mode locks ON
//     2) Even if fingers drop to 1 finger while moving -> Eraser stays ON
//     3) Once ALL touches leave the screen (0 touches) -> Eraser turns OFF
// ==========================================================================
(function (window) {
  "use strict";

  if (window.IqraEraserTouchInitialized) return;
  window.IqraEraserTouchInitialized = true;

  const MIN_FINGERS_TO_TRIGGER = 3;

  const activeTouches = new Map();
  let syncFingerCount = 0;
  let syncPoint = null;

  // Ek baar 3 fingers se trigger ho jaye to jab tak sab touches na haten,
  // 1 finger rehne par bhi eraser locked rahega
  let isLatchedErasing = false;
  let eraseGestureModified = false;
  let wasDrawingBeforeErase = false;
  let wasSelectionBeforeErase = false;
  let lastEraseClientPt = null;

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

  function getEffectiveFingerCount() {
    const bridgeCount = Number(window.__iqraTabletSyncTouchCount || syncFingerCount || 0);
    return Math.max(activeTouches.size, bridgeCount);
  }

  function getEraseTargetPoint() {
    if (syncPoint && Number(window.__iqraTabletSyncTouchCount || syncFingerCount || 0) >= 1) {
      return { x: syncPoint.x, y: syncPoint.y, spread: 80 };
    }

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

    if (count > 0) {
      return {
        x: sumX / count,
        y: sumY / count,
        spread: count >= 2 ? Math.hypot(maxX - minX, maxY - minY) : 0,
      };
    }

    return lastEraseClientPt ? { x: lastEraseClientPt.x, y: lastEraseClientPt.y, spread: 0 } : null;
  }

  function getEraseRadius(spread) {
    const baseDia =
      window.EraserSizeController && typeof window.EraserSizeController.getDiameter === "function"
        ? window.EraserSizeController.getDiameter()
        : 95;
    const dynamicDia = spread >= 2 ? Math.min(150, Math.max(baseDia, Math.round(spread * 0.85))) : baseDia;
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
      if (
        s.canvas.classList &&
        s.canvas.classList.contains("pen-surface-canvas") &&
        typeof window.erasePdfVectorAtPoint === "function"
      ) {
        window.erasePdfVectorAtPoint(s.canvas, clientX, clientY, screenRadius);
      }
      modified = true;
    }

    return modified;
  }

  function forceDrawingOffForEraser(fc) {
    if (!fc) return;
    fc._isCurrentlyDrawing = false;
    if (fc.freeDrawingBrush) {
      fc.freeDrawingBrush._points = [];
    }
    fc.isDrawingMode = false;
    fc.selection = false;
    fc.skipTargetFind = true;
    fc.discardActiveObject();
  }

function startLatchedErase() {
    if (isLatchedErasing) return;
    isLatchedErasing = true;
    window.__iqraMultiTouchEraserActive = true;
    eraseGestureModified = false;

    const fc = getFc();
    if (fc) {
      wasDrawingBeforeErase = Boolean(fc.isDrawingMode);
      wasSelectionBeforeErase = Boolean(fc.selection);
      forceDrawingOffForEraser(fc);
      fc.requestRenderAll();
    }

    if (window.LayerErasingEngine) {
      window.LayerErasingEngine.resetGestureCaches?.();
      window.LayerErasingEngine.prepareGestureCaches?.();
    } else {
      prepareFallbackCaches();
    }
  }

  function stepLatchedErase() {
    if (!isLatchedErasing) return;
    const ptInfo = getEraseTargetPoint();
    if (!ptInfo) return;

    lastEraseClientPt = { x: ptInfo.x, y: ptInfo.y };

    const fc = getFc();
    if (fc) {
      forceDrawingOffForEraser(fc);
    }

    const radius = getEraseRadius(ptInfo.spread);
    showRing(ptInfo.x, ptInfo.y, radius);

    if (window.LayerErasingEngine) {
      const d1 = window.LayerErasingEngine.eraseOnWhiteboard?.(ptInfo.x, ptInfo.y, radius) || false;
      const d2 = window.LayerErasingEngine.eraseOnOverlaysAndMath?.(ptInfo.x, ptInfo.y, radius) || false;
      if (d1 || d2) eraseGestureModified = true;
      return;
    }

    if (fallbackEraseAt(ptInfo.x, ptInfo.y, radius)) {
      eraseGestureModified = true;
    }
  }

function stopLatchedErase() {
    if (!isLatchedErasing) return;
    isLatchedErasing = false;
    window.__iqraMultiTouchEraserActive = false;
    lastEraseClientPt = null;
    hideRing();

    const fc = getFc();
    if (fc && !(window.SmartEraserEngine && window.SmartEraserEngine.isToolbarEraserSelected)) {
      fc.skipTargetFind = false;
      fc.selection = wasSelectionBeforeErase;
      if (
        wasDrawingBeforeErase ||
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

  function syncTouchListFromEvent(touchList) {
    activeTouches.clear();
    if (!touchList) return;
    for (let i = 0; i < touchList.length; i++) {
      const t = touchList[i];
      activeTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
    }
  }

  function bindEvents() {
    // 1. PointerEvents (PC / Spacedesk / Touch)
    window.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType !== "touch") return;
        if (isActivePenButtonOn()) return;
        if (window.SmartEraserEngine && window.SmartEraserEngine.isToolbarEraserSelected) return;

        // Agar eraser pehle se lock hai (1 ungli bachi thi aur doosri dubara lagi)
        if (isLatchedErasing) {
          activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          stepLatchedErase();
          return;
        }

        if (isUiControlTarget(e.target) || !isDrawableWorkspaceTarget(e.target)) return;

        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (getEffectiveFingerCount() >= MIN_FINGERS_TO_TRIGGER) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          startLatchedErase();
          stepLatchedErase();
        }
      },
      { passive: false, capture: true }
    );

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "touch") return;

        if (activeTouches.has(e.pointerId)) {
          activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        if (isLatchedErasing) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          stepLatchedErase();
        }
      },
      { passive: false, capture: true }
    );

    const handlePointerEnd = (e) => {
      if (e.pointerType !== "touch") return;
      activeTouches.delete(e.pointerId);

      if (isLatchedErasing) {
        e.preventDefault();
        e.stopPropagation();

        // Jab tak kam se kam 1 touch baqi hai, eraser lock rahega;
        // sab touch hatne par (0 touches) eraser band hoga
        if (getEffectiveFingerCount() === 0) {
          stopLatchedErase();
        }
      }
    };

    window.addEventListener("pointerup", handlePointerEnd, { passive: false, capture: true });
    window.addEventListener("pointercancel", handlePointerEnd, { passive: false, capture: true });

    // 2. Native TouchEvents fallback (Android / WebView)
    window.addEventListener(
      "touchstart",
      (e) => {
        if (isActivePenButtonOn()) return;
        if (window.SmartEraserEngine && window.SmartEraserEngine.isToolbarEraserSelected) return;

        if (!isLatchedErasing && (isUiControlTarget(e.target) || !isDrawableWorkspaceTarget(e.target))) {
          return;
        }

        syncTouchListFromEvent(e.touches);

        if (!isLatchedErasing && getEffectiveFingerCount() >= MIN_FINGERS_TO_TRIGGER) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          startLatchedErase();
          stepLatchedErase();
        } else if (isLatchedErasing) {
          e.preventDefault();
          e.stopPropagation();
          stepLatchedErase();
        }
      },
      { passive: false, capture: true }
    );

    window.addEventListener(
      "touchmove",
      (e) => {
        if (isActivePenButtonOn()) return;
        syncTouchListFromEvent(e.touches);

        if (isLatchedErasing) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          stepLatchedErase();
        }
      },
      { passive: false, capture: true }
    );

    const handleNativeTouchEnd = (e) => {
      syncTouchListFromEvent(e.touches);
      if (isLatchedErasing) {
        e.preventDefault();
        e.stopPropagation();
        if (!e.touches || e.touches.length === 0) {
          stopLatchedErase();
        }
      }
    };

    window.addEventListener("touchend", handleNativeTouchEnd, { passive: false, capture: true });
    window.addEventListener("touchcancel", handleNativeTouchEnd, { passive: false, capture: true });

    // 3. Tablet Sync bridge hook
    window.addEventListener("iqra:tabsync-touch", (e) => {
      const detail = e.detail || {};
      syncFingerCount = Number(detail.count || 0);
      if (typeof detail.x === "number" && typeof detail.y === "number") {
        syncPoint = { x: detail.x, y: detail.y };
      }

      if (!isLatchedErasing && syncFingerCount >= MIN_FINGERS_TO_TRIGGER) {
        startLatchedErase();
        stepLatchedErase();
      } else if (isLatchedErasing && syncFingerCount > 0) {
        stepLatchedErase();
      } else if (isLatchedErasing && syncFingerCount === 0 && activeTouches.size === 0) {
        stopLatchedErase();
      }
    });
  }

  bindEvents();

  window.IqraEraserTouch = {
    isErasing: () => isLatchedErasing,
    getTouchCount: () => getEffectiveFingerCount(),
  };
})(window);