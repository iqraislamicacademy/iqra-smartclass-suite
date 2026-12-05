(function () {
  "use strict";

  const pages = [];
  let currentIndex = 0;
  let zoomLevel = 1;
  let panX = 0;
  let panY = 0;

  // Touch pinch & 2-finger pan state
  let isPinching = false;
  let pinchStartDist = 0;
  let pinchStartZoom = 1;
  let panLastMid = null;
  let isMousePanning = false;
  let mousePanLast = null;
  let isSpaceDown = false;

  // Dock drag state (Mouse + Touch)
  let isDockPointerDown = false;
  let isDockDragging = false;
  let dockDragMoved = false;
  let activeDockPointerId = null;
  let dockStartX = 0;
  let dockStartY = 0;
  let dockOrigLeft = 0;
  let dockOrigTop = 0;
  let dockRafId = null;
  let pendingDockLeft = null;
  let pendingDockTop = null;

  window.__iqraTwoFingerGesture = false;

  function getFabricCanvas() {
    return (
      window.fabricCanvas ||
      window.canvas ||
      (window.WhiteboardApp && window.WhiteboardApp.canvas) ||
      null
    );
  }

  function getPenSurfaceCanvas() {
    const all = Array.from(document.querySelectorAll("canvas.pen-surface-canvas"));
    if (all.length === 0) return null;
    for (let i = all.length - 1; i >= 0; i--) {
      const c = all[i];
      const r = c.getBoundingClientRect();
      if (r.width > 50 && r.height > 50) return c;
    }
    return all[all.length - 1];
  }

  function getMathElements() {
    const selectors = [
      "canvas.math-canvas",
      "#mathCanvas",
      "#mathConstructionCanvas",
      ".math-layer",
      ".math-overlay",
      "#mathOverlay",
      ".math-svg-layer",
    ];
    const found = new Set();
    selectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => found.add(el));
    });
    return Array.from(found);
  }

  function getImageOverlayElements() {
    const selectors = [
      ".board-image-layer",
      ".image-board-layer",
      ".inserted-images-layer",
      "#boardImageLayer",
      ".board-media-overlay",
    ];
    const found = new Set();
    selectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => found.add(el));
    });
    return Array.from(found);
  }

  function cloneData(obj) {
    if (!obj) return null;
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (err) {
      return obj;
    }
  }

  function getBgStyleObject(el) {
    if (!el) return null;
    return {
      backgroundImage: el.style.backgroundImage || "",
      backgroundColor: el.style.backgroundColor || "",
      backgroundSize: el.style.backgroundSize || "",
      backgroundPosition: el.style.backgroundPosition || "",
      backgroundRepeat: el.style.backgroundRepeat || "",
    };
  }

  function applyBgStyleObject(el, snap) {
    if (!el || !snap) return;
    el.style.backgroundImage = snap.backgroundImage || "";
    el.style.backgroundColor = snap.backgroundColor || "";
    el.style.backgroundSize = snap.backgroundSize || "";
    el.style.backgroundPosition = snap.backgroundPosition || "";
    el.style.backgroundRepeat = snap.backgroundRepeat || "";
  }

  function capturePageBackground() {
    const fc = getFabricCanvas();
    const wrapper = fc && fc.wrapperEl ? fc.wrapperEl : null;
    const canvasWrapper = document.getElementById("canvasWrapper");
    const pane = document.getElementById("whiteboardPane");

    return {
      wrapper: getBgStyleObject(wrapper),
      canvasWrapper: getBgStyleObject(canvasWrapper),
      pane: getBgStyleObject(pane),
      fabricBgColor: fc ? fc.backgroundColor || "transparent" : "transparent",
    };
  }

  function applyPageBackground(bg) {
    if (!bg) return;
    const fc = getFabricCanvas();
    const wrapper = fc && fc.wrapperEl ? fc.wrapperEl : null;
    const canvasWrapper = document.getElementById("canvasWrapper");
    const pane = document.getElementById("whiteboardPane");

    applyBgStyleObject(wrapper, bg.wrapper);
    applyBgStyleObject(canvasWrapper, bg.canvasWrapper);
    applyBgStyleObject(pane, bg.pane);

    if (fc && typeof fc.setBackgroundColor === "function") {
      try {
        fc.setBackgroundColor(bg.fabricBgColor || "transparent", () => {
          fc.renderAll();
        });
      } catch (err) {}
    }
  }

  function captureLayerSnapshot(elements) {
    return elements.map((el, idx) => {
      const key = el.id || `layer_${idx}`;
      if (el.tagName === "CANVAS") {
        let dataUrl = null;
        if (el.width > 0 && el.height > 0) {
          try {
            dataUrl = el.toDataURL("image/png");
          } catch (err) {}
        }
        return { key, kind: "canvas", dataUrl };
      }
      return { key, kind: "html", html: el.innerHTML };
    });
  }

  function applyLayerSnapshot(elements, snapList) {
    elements.forEach((el, idx) => {
      const key = el.id || `layer_${idx}`;
      const item =
        Array.isArray(snapList) &&
        (snapList.find((s) => s.key === key) || snapList[idx]);

      if (el.tagName === "CANVAS") {
        const ctx = el.getContext("2d");
        if (!ctx) return;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, el.width, el.height);
        ctx.restore();

        if (item && item.dataUrl) {
          const img = new Image();
          img.onload = () => {
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, el.width, el.height);
            ctx.drawImage(img, 0, 0, el.width, el.height);
            ctx.restore();
          };
          img.src = item.dataUrl;
        }
      } else {
        el.innerHTML = item && typeof item.html === "string" ? item.html : "";
      }
    });
  }

  function redrawPenDataUrl(penCanvas, dataUrl) {
    if (!penCanvas) return;
    const ctx = penCanvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, penCanvas.width, penCanvas.height);
    ctx.restore();

    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, penCanvas.width, penCanvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, penCanvas.width, penCanvas.height);
      ctx.restore();
    };
    img.src = dataUrl;
  }

  function applyZoomAndPan() {
    zoomLevel = Math.max(0.5, Math.min(4.0, zoomLevel));
    const isDefaultView =
      Math.abs(zoomLevel - 1) < 0.005 && Math.abs(panX) < 0.5 && Math.abs(panY) < 0.5;

    if (isDefaultView) {
      zoomLevel = 1;
      panX = 0;
      panY = 0;
    }

    const targets = new Set();
    const fc = getFabricCanvas();
    if (fc && fc.wrapperEl) targets.add(fc.wrapperEl);

    document
      .querySelectorAll(
        "canvas.pen-surface-canvas, .pen-highlighter-canvas, canvas.math-canvas, #mathCanvas, #mathConstructionCanvas, .math-layer, .math-overlay, .board-image-layer, .image-board-layer"
      )
      .forEach((el) => {
        targets.add(el);
      });

    const transformVal = isDefaultView
      ? ""
      : `translate3d(${Math.round(panX)}px, ${Math.round(panY)}px, 0) scale(${zoomLevel})`;

    targets.forEach((el) => {
      el.style.transformOrigin = isDefaultView ? "" : "center center";
      el.style.transform = transformVal;
      el.style.willChange = isDefaultView ? "" : "transform";
    });

    if (fc && typeof fc.calcOffset === "function") {
      try {
        fc.calcOffset();
      } catch (err) {}
    }

    const zoomBtn = document.getElementById("iqraZoomResetBtn");
    if (zoomBtn) {
      zoomBtn.textContent = `${Math.round(zoomLevel * 100)}%`;
    }
  }

  function captureCurrentPageState() {
    const fc = getFabricCanvas();
    const penCanvas = getPenSurfaceCanvas();

    let fabricJson = null;
    if (fc && typeof fc.toJSON === "function") {
      try {
        fabricJson = fc.toJSON();
      } catch (err) {}
    }

    let penDataUrl = null;
    let penWidth = 0;
    let penHeight = 0;
    if (penCanvas && penCanvas.width > 0 && penCanvas.height > 0) {
      try {
        penDataUrl = penCanvas.toDataURL("image/png");
        penWidth = penCanvas.width;
        penHeight = penCanvas.height;
      } catch (err) {}
    }

    pages[currentIndex] = {
      fabricJson,
      penDataUrl,
      penWidth,
      penHeight,
      mathSnap: captureLayerSnapshot(getMathElements()),
      imageSnap: captureLayerSnapshot(getImageOverlayElements()),
      backgroundSnap: capturePageBackground(),
    };
  }

  function applyPageState(index) {
    const page = pages[index];
    if (!page) return;

    const fc = getFabricCanvas();
    const penCanvas = getPenSurfaceCanvas();

    if (page.backgroundSnap) {
      applyPageBackground(page.backgroundSnap);
    }

    if (fc && typeof fc.loadFromJSON === "function") {
      try {
        if (page.fabricJson) {
          fc.loadFromJSON(page.fabricJson, () => {
            fc.renderAll();
          });
        } else {
          fc.clear();
          fc.renderAll();
        }
      } catch (err) {}
    }

    if (penCanvas) {
      redrawPenDataUrl(penCanvas, page.penDataUrl);
    }

    applyLayerSnapshot(getMathElements(), page.mathSnap);
    applyLayerSnapshot(getImageOverlayElements(), page.imageSnap);

    setTimeout(() => {
      if (pages[currentIndex] && pages[currentIndex].backgroundSnap) {
        applyPageBackground(pages[currentIndex].backgroundSnap);
      }
    }, 100);

    applyZoomAndPan();
    updateDockUI();
  }

  function updateDockUI() {
    const counter = document.getElementById("iqraPageCounter");
    const prevBtn = document.getElementById("iqraPrevPageBtn");
    const nextBtn = document.getElementById("iqraNextPageBtn");

    if (counter) {
      counter.textContent = `${currentIndex + 1} / ${Math.max(1, pages.length)}`;
    }
    if (prevBtn) {
      prevBtn.disabled = currentIndex <= 0;
    }
    if (nextBtn) {
      nextBtn.disabled = currentIndex >= pages.length - 1;
    }
  }

  function addNewPage() {
    captureCurrentPageState();
    const currentBg = pages[currentIndex]
      ? cloneData(pages[currentIndex].backgroundSnap)
      : capturePageBackground();

    pages.push({
      fabricJson: null,
      penDataUrl: null,
      penWidth: 0,
      penHeight: 0,
      mathSnap: [],
      imageSnap: [],
      backgroundSnap: currentBg,
    });
    currentIndex = pages.length - 1;
    applyPageState(currentIndex);
  }

  function goToPage(targetIndex) {
    if (targetIndex < 0 || targetIndex >= pages.length || targetIndex === currentIndex) return;
    captureCurrentPageState();
    currentIndex = targetIndex;
    applyPageState(currentIndex);
  }

  function isToolsDockOpen() {
    const allEls = Array.from(document.querySelectorAll("div, aside, section, nav"));
    for (let i = 0; i < allEls.length; i++) {
      const el = allEls[i];
      if (
        el.id === "iqraBoardPageDock" ||
        el.id === "workspace" ||
        el.id === "whiteboardPane" ||
        el.id === "canvasWrapper"
      ) {
        continue;
      }
      if (el.classList.contains("hidden") || el.classList.contains("collapsed")) continue;

      const st = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const isFloatingPos = st.position === "fixed" || st.position === "absolute";
      const hasButtons = el.querySelectorAll("button").length >= 4;

      if (
        isFloatingPos &&
        hasButtons &&
        st.display !== "none" &&
        st.visibility !== "hidden" &&
        parseFloat(st.opacity || "1") > 0.1 &&
        rect.width >= 42 &&
        rect.width <= 140 &&
        rect.height >= 180
      ) {
        return true;
      }
    }
    return false;
  }

  function updateDockProximity(clientX, clientY) {
    const dock = document.getElementById("iqraBoardPageDock");
    if (!dock || dock.classList.contains("is-hidden")) {
      if (dock) dock.classList.remove("is-near");
      return;
    }
    const rect = dock.getBoundingClientRect();
    const pad = 90;
    const near =
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad;

    if (near) {
      dock.classList.add("is-near");
    } else {
      dock.classList.remove("is-near");
    }
  }

  function syncDockWithTools() {
    const dock = document.getElementById("iqraBoardPageDock");
    if (!dock) return;
    if (isToolsDockOpen()) {
      dock.classList.remove("is-hidden");
    } else {
      dock.classList.add("is-hidden");
      dock.classList.remove("is-near");
    }
  }

  function bindTwoFingerGestureGuard() {
    const updateTwoFingerFlag = (e) => {
      const count = e.touches ? e.touches.length : 0;
      window.__iqraTwoFingerGesture = count === 2;
      if (count >= 2) {
        const fc = getFabricCanvas();
        if (fc && fc._isCurrentlyDrawing) {
          fc._isCurrentlyDrawing = false;
        }
      }
    };

    document.addEventListener(
      "touchstart",
      (e) => {
        updateTwoFingerFlag(e);
        if (window.__iqraTwoFingerGesture) {
          const fc = getFabricCanvas();
          if (fc) {
            fc.isDrawingMode = false;
          }
        }
      },
      true
    );

    document.addEventListener("touchmove", updateTwoFingerFlag, true);
    document.addEventListener("touchend", updateTwoFingerFlag, true);
    document.addEventListener("touchcancel", updateTwoFingerFlag, true);

    document.addEventListener(
      "pointerdown",
      (e) => {
        if (window.__iqraTwoFingerGesture && e.pointerType === "touch") {
          e.stopPropagation();
        }
      },
      true
    );
  }

  function bindMouseAndTouchZoomAndPan() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space") isSpaceDown = true;
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") isSpaceDown = false;
    });

    window.addEventListener(
      "wheel",
      (e) => {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.12 : -0.12;
        zoomLevel += delta;
        applyZoomAndPan();
      },
      { passive: false }
    );

    window.addEventListener("pointerdown", (e) => {
      updateDockProximity(e.clientX, e.clientY);
      if (e.button === 1 || e.button === 2 || (isSpaceDown && e.button === 0)) {
        isMousePanning = true;
        mousePanLast = { x: e.clientX, y: e.clientY };
      }
    });

    window.addEventListener("pointermove", (e) => {
      updateDockProximity(e.clientX, e.clientY);

      if (isMousePanning && mousePanLast) {
        panX += e.clientX - mousePanLast.x;
        panY += e.clientY - mousePanLast.y;
        mousePanLast = { x: e.clientX, y: e.clientY };
        applyZoomAndPan();
      }
    });

    window.addEventListener("pointerup", () => {
      isMousePanning = false;
      mousePanLast = null;
    });

    document.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches && e.touches.length === 1) {
          updateDockProximity(e.touches[0].clientX, e.touches[0].clientY);
        } else if (e.touches && e.touches.length === 2) {
          isPinching = true;
          isMousePanning = false;
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          pinchStartDist = Math.hypot(dx, dy) || 1;
          pinchStartZoom = zoomLevel;
          panLastMid = {
            x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
            y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
          };
        }
      },
      { passive: true }
    );

    document.addEventListener(
      "touchmove",
      (e) => {
        if (!isPinching || !e.touches || e.touches.length !== 2) return;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy) || 1;
        zoomLevel = pinchStartZoom * (dist / pinchStartDist);

        const mid = {
          x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
          y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
        };
        if (panLastMid) {
          panX += mid.x - panLastMid.x;
          panY += mid.y - panLastMid.y;
        }
        panLastMid = mid;
        applyZoomAndPan();
      },
      { passive: true }
    );

    document.addEventListener("touchend", (e) => {
      if (!e.touches || e.touches.length < 2) {
        isPinching = false;
        panLastMid = null;
      }
    });
  }

  function flushDockPosition() {
    dockRafId = null;
    const dock = document.getElementById("iqraBoardPageDock");
    if (!dock || pendingDockLeft === null || pendingDockTop === null) return;
    dock.style.left = `${pendingDockLeft}px`;
    dock.style.top = `${pendingDockTop}px`;
  }

  function releaseDockDrag() {
    const dock = document.getElementById("iqraBoardPageDock");
    if (dock && isDockDragging && activeDockPointerId !== null) {
      try {
        if (dock.hasPointerCapture && dock.hasPointerCapture(activeDockPointerId)) {
          dock.releasePointerCapture(activeDockPointerId);
        }
      } catch (err) {}
    }
    if (dockRafId) {
      cancelAnimationFrame(dockRafId);
      dockRafId = null;
    }
    isDockPointerDown = false;
    isDockDragging = false;
    activeDockPointerId = null;
    pendingDockLeft = null;
    pendingDockTop = null;
    if (dock) {
      dock.classList.remove("is-dragging");
      dock.style.removeProperty("transition");
    }
  }

  function bindDraggableDock() {
    const dock = document.getElementById("iqraBoardPageDock");
    if (!dock) return;

    dock.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (isDockPointerDown) return;

      const rect = dock.getBoundingClientRect();
      isDockPointerDown = true;
      isDockDragging = false;
      dockDragMoved = false;
      activeDockPointerId = e.pointerId;
      dockStartX = e.clientX;
      dockStartY = e.clientY;
      dockOrigLeft = rect.left;
      dockOrigTop = rect.top;

      dock.classList.add("is-near");
    });

    document.addEventListener(
      "pointermove",
      (e) => {
        if (!isDockPointerDown) return;
        if (activeDockPointerId !== null && e.pointerId !== activeDockPointerId) return;

        const dx = e.clientX - dockStartX;
        const dy = e.clientY - dockStartY;

        if (!isDockDragging && Math.hypot(dx, dy) > 6) {
          isDockDragging = true;
          dockDragMoved = true;
          dock.classList.add("is-dragging");
          dock.style.transition = "none";
          dock.style.left = `${dockOrigLeft}px`;
          dock.style.top = `${dockOrigTop}px`;
          dock.style.bottom = "auto";
          dock.style.transform = "none";
          try {
            dock.setPointerCapture(e.pointerId);
          } catch (err) {}
        }

        if (!isDockDragging) return;

        const maxLeft = Math.max(8, window.innerWidth - dock.offsetWidth - 8);
        const maxTop = Math.max(8, window.innerHeight - dock.offsetHeight - 8);
        pendingDockLeft = Math.max(8, Math.min(maxLeft, dockOrigLeft + dx));
        pendingDockTop = Math.max(8, Math.min(maxTop, dockOrigTop + dy));

        if (!dockRafId) {
          dockRafId = requestAnimationFrame(flushDockPosition);
        }
      },
      { passive: true }
    );

    const handleEnd = (e) => {
      if (!isDockPointerDown) return;
      if (activeDockPointerId !== null && e.pointerId !== undefined && e.pointerId !== activeDockPointerId) {
        return;
      }
      releaseDockDrag();
    };

    dock.addEventListener("pointerup", handleEnd);
    dock.addEventListener("pointercancel", handleEnd);
    window.addEventListener("pointerup", handleEnd);
    window.addEventListener("pointercancel", handleEnd);
    window.addEventListener("touchend", releaseDockDrag, { passive: true });
    window.addEventListener("touchcancel", releaseDockDrag, { passive: true });
    window.addEventListener("blur", releaseDockDrag);

    dock.addEventListener(
      "click",
      (e) => {
        if (dockDragMoved) {
          e.preventDefault();
          e.stopPropagation();
          dockDragMoved = false;
        }
      },
      true
    );
  }

  function initBoardPages() {
    pages.push({
      fabricJson: null,
      penDataUrl: null,
      penWidth: 0,
      penHeight: 0,
      mathSnap: [],
      imageSnap: [],
      backgroundSnap: capturePageBackground(),
    });
    currentIndex = 0;
    updateDockUI();
    applyZoomAndPan();

    const prevBtn = document.getElementById("iqraPrevPageBtn");
    const nextBtn = document.getElementById("iqraNextPageBtn");
    const addBtn = document.getElementById("iqraAddPageBtn");
    const zoomOutBtn = document.getElementById("iqraZoomOutBtn");
    const zoomResetBtn = document.getElementById("iqraZoomResetBtn");
    const zoomInBtn = document.getElementById("iqraZoomInBtn");

    if (prevBtn) prevBtn.addEventListener("click", () => goToPage(currentIndex - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => goToPage(currentIndex + 1));
    if (addBtn) addBtn.addEventListener("click", addNewPage);

    if (zoomOutBtn) {
      zoomOutBtn.addEventListener("click", () => {
        zoomLevel -= 0.15;
        applyZoomAndPan();
      });
    }
    if (zoomInBtn) {
      zoomInBtn.addEventListener("click", () => {
        zoomLevel += 0.15;
        applyZoomAndPan();
      });
    }
    if (zoomResetBtn) {
      zoomResetBtn.addEventListener("click", () => {
        zoomLevel = 1;
        panX = 0;
        panY = 0;
        applyZoomAndPan();
      });
    }

    bindTwoFingerGestureGuard();
    bindMouseAndTouchZoomAndPan();
    bindDraggableDock();
    syncDockWithTools();

    document.addEventListener("click", () => {
      setTimeout(syncDockWithTools, 60);
    });
    setInterval(syncDockWithTools, 300);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBoardPages);
  } else {
    initBoardPages();
  }
})();