(function () {
  "use strict";

  const pages = [];
  let currentIndex = 0;
  let zoomLevel = 1;
  let panX = 0;
  let panY = 0;
  let isMinimizedToToggle = false;
  let stateVersion = 0;
  let zoomRafId = null;

  let isPinching = false;
  let pinchStartDist = 0;
  let pinchStartZoom = 1;
  let panLastMid = null;
  let isMousePanning = false;
  let mousePanLast = null;
  let isSpaceDown = false;

  window.__iqraTwoFingerGesture = false;
  window.__iqraBoardZoom = 1;
  window.__iqraBoardPanX = 0;
  window.__iqraBoardPanY = 0;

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

  function getBoardHost() {
    return (
      document.getElementById("canvasWrapper") ||
      document.getElementById("whiteboardPane") ||
      document.body
    );
  }

  // Sabhi Images (.wb-image-item) aur Math/Measurement SVG layers (Ruler, SetSquare, Length, Midpoint, Angle, Parallel, Compass, Divider, Perpendicular, Protractor)
  function getPageDynamicNodes() {
    const host = getBoardHost();
    const nodes = [];
    const selector = [
      ".wb-image-item",
      ".geom-ruler-drawn-line",
      ".geom-setsquare-drawn-polyline",
      ".geom-measure-svg-layer",
      ".geom-compass-drawn-arc",
      ".geom-angle-bisector-svg",
      ".geom-parallel-construction-svg",
      ".geom-divider-punched-marks",
      ".geom-perpendicular-svg",
      ".geom-protractor-drawn-angle",
    ].join(", ");

    document.querySelectorAll(selector).forEach((el) => {
      if (el.closest("#iqraBoardPageDock") || el.closest("#floatingDock")) return;
      nodes.push(el);
    });

    if (host && host !== document.body) {
      host.querySelectorAll(selector).forEach((el) => {
        if (!nodes.includes(el)) nodes.push(el);
      });
    }
    return nodes;
  }

  function captureDynamicNodesSnapshot() {
    return getPageDynamicNodes().map((el) => {
      const clone = el.cloneNode(true);
      return {
        outerHTML: clone.outerHTML,
      };
    });
  }

  function restoreDynamicNodesSnapshot(snapList, expectedIndex, expectedVersion) {
    if (currentIndex !== expectedIndex || stateVersion !== expectedVersion) return;

    getPageDynamicNodes().forEach((el) => el.remove());

    if (!Array.isArray(snapList) || snapList.length === 0) return;
    const host = getBoardHost();
    if (!host) return;

    snapList.forEach((item) => {
      if (!item || !item.outerHTML) return;
      const temp = document.createElement("div");
      temp.innerHTML = item.outerHTML.trim();
      const restored = temp.firstElementChild;
      if (!restored) return;

      if (restored.classList && restored.classList.contains("wb-image-item")) {
        restored.classList.remove("active-selected");
      }
      host.appendChild(restored);
    });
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

  function redrawPenDataUrl(penCanvas, dataUrl, expectedIndex, expectedVersion) {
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
      if (currentIndex !== expectedIndex || stateVersion !== expectedVersion) return;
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

function flushZoomTransform() {
    zoomRafId = null;
    zoomLevel = Math.max(0.1, Math.min(4.0, zoomLevel));
    const isDefaultView =
      Math.abs(zoomLevel - 1) < 0.005 && Math.abs(panX) < 0.5 && Math.abs(panY) < 0.5;

    if (isDefaultView) {
      zoomLevel = 1;
      panX = 0;
      panY = 0;
    }

    window.__iqraBoardZoom = zoomLevel;
    window.__iqraBoardPanX = panX;
    window.__iqraBoardPanY = panY;

    const fc = getFabricCanvas();
    const wrapper = fc && fc.wrapperEl ? fc.wrapperEl : null;
    const cWrapper = document.getElementById("canvasWrapper");
    const pane = document.getElementById("whiteboardPane");
    const penCanvas = getPenSurfaceCanvas();

    if (pane) {
      pane.style.pointerEvents = "auto";
      pane.style.overflow = "hidden";
    }
    if (cWrapper) {
      cWrapper.style.pointerEvents = "auto";
      cWrapper.style.overflow = "hidden";
    }

    if (isDefaultView) {
      [wrapper, penCanvas].forEach((el) => {
        if (!el) return;
        el.style.transformOrigin = "";
        el.style.transform = "";
        el.style.willChange = "";
        el.style.pointerEvents = "auto";
      });
      getPageDynamicNodes().forEach((el) => {
        el.style.transformOrigin = "";
        el.style.transform = "";
        el.style.willChange = "";
        el.style.pointerEvents = "auto";
      });
      if (fc) {
        try {
          fc.setViewportTransform([1, 0, 0, 1, 0, 0]);
          fc.calcOffset();
        } catch (err) {}
      }
    } else {
      // Wrapper ka bounding box 100% rakhein taaki bahar ke area mein pen na ruke,
      // aur Fabric viewportTransform se center zoom karein (bina heavy setDimensions ke).
      if (wrapper) {
        wrapper.style.transformOrigin = "";
        wrapper.style.transform = "";
        wrapper.style.willChange = "";
        wrapper.style.pointerEvents = "auto";
      }

      const baseW = (cWrapper && cWrapper.clientWidth) || (fc && fc.width) || window.innerWidth;
      const baseH = (cWrapper && cWrapper.clientHeight) || (fc && fc.height) || window.innerHeight;
      const cx = baseW / 2;
      const cy = baseH / 2;
      const vptX = cx - cx * zoomLevel + panX;
      const vptY = cy - cy * zoomLevel + panY;

      if (fc) {
        try {
          fc.setViewportTransform([zoomLevel, 0, 0, zoomLevel, vptX, vptY]);
          fc.calcOffset();
        } catch (err) {}
      }

      const canvasTransform = `translate3d(${vptX.toFixed(2)}px, ${vptY.toFixed(
        2
      )}px, 0) scale(${zoomLevel.toFixed(4)})`;

      if (penCanvas) {
        penCanvas.style.transformOrigin = "0 0";
        penCanvas.style.transform = canvasTransform;
        penCanvas.style.willChange = "transform";
        penCanvas.style.pointerEvents = "auto";
      }

      getPageDynamicNodes().forEach((el) => {
        el.style.transformOrigin = "0 0";
        el.style.transform = canvasTransform;
        el.style.willChange = "transform";
        el.style.pointerEvents = "auto";
      });
    }

    const zoomBtn = document.getElementById("iqraZoomResetBtn");
    if (zoomBtn) {
      zoomBtn.textContent = `${Math.round(zoomLevel * 100)}%`;
    }
  }

  function applyZoomAndPan() {
    if (!zoomRafId) {
      zoomRafId = requestAnimationFrame(flushZoomTransform);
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
      fabricJson: cloneData(fabricJson),
      penDataUrl,
      penWidth,
      penHeight,
      zoomLevel,
      panX,
      panY,
      dynamicNodesSnap: captureDynamicNodesSnapshot(),
      backgroundSnap: cloneData(capturePageBackground()),
    };
  }

  function applyPageState(index) {
    const page = pages[index];
    if (!page) return;

    stateVersion++;
    const expectedIndex = index;
    const expectedVersion = stateVersion;

zoomLevel = typeof page.zoomLevel === "number" ? page.zoomLevel : 1;
    panX = typeof page.panX === "number" ? page.panX : 0;
    panY = typeof page.panY === "number" ? page.panY : 0;

    const fc = getFabricCanvas();
    const penCanvas = getPenSurfaceCanvas();

    if (page.backgroundSnap) {
      applyPageBackground(page.backgroundSnap);
    }

    if (fc && typeof fc.loadFromJSON === "function") {
      try {
        if (page.fabricJson) {
          fc.loadFromJSON(cloneData(page.fabricJson), () => {
            if (currentIndex !== expectedIndex || stateVersion !== expectedVersion) return;
            fc.renderAll();
          });
        } else {
          fc.clear();
          fc.renderAll();
        }
      } catch (err) {}
    }

    if (penCanvas) {
      redrawPenDataUrl(penCanvas, page.penDataUrl, expectedIndex, expectedVersion);
    }

    restoreDynamicNodesSnapshot(page.dynamicNodesSnap, expectedIndex, expectedVersion);

    setTimeout(() => {
      if (currentIndex !== expectedIndex || stateVersion !== expectedVersion) return;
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
    const delBtn = document.getElementById("iqraDeletePageBtn");

    if (counter) {
      counter.textContent = `${currentIndex + 1} / ${Math.max(1, pages.length)}`;
    }
    if (prevBtn) {
      prevBtn.disabled = currentIndex <= 0;
    }
    if (nextBtn) {
      nextBtn.disabled = currentIndex >= pages.length - 1;
    }
    if (delBtn) {
      delBtn.disabled = false;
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
      zoomLevel: 1,
      panX: 0,
      panY: 0,
      dynamicNodesSnap: [],
      backgroundSnap: currentBg,
    });
    currentIndex = pages.length - 1;
    applyPageState(currentIndex);
  }

  function captureRealBoardSnapshotDataUrl(targetW, targetH) {
    try {
      const thumb = document.createElement("canvas");
      thumb.width = Math.max(200, Math.round(targetW * 0.45));
      thumb.height = Math.max(120, Math.round(targetH * 0.45));
      const ctx = thumb.getContext("2d");
      if (!ctx) return null;

      const pane = document.getElementById("whiteboardPane");
      const bgCol =
        (pages[currentIndex] &&
          pages[currentIndex].backgroundSnap &&
          pages[currentIndex].backgroundSnap.pane &&
          pages[currentIndex].backgroundSnap.pane.backgroundColor) ||
        (pane ? window.getComputedStyle(pane).backgroundColor : "#ffffff") ||
        "#ffffff";

      ctx.fillStyle = bgCol && bgCol !== "rgba(0, 0, 0, 0)" ? bgCol : "#ffffff";
      ctx.fillRect(0, 0, thumb.width, thumb.height);

      const fc = getFabricCanvas();
      if (fc && fc.lowerCanvasEl && fc.lowerCanvasEl.width > 0 && fc.lowerCanvasEl.height > 0) {
        ctx.drawImage(fc.lowerCanvasEl, 0, 0, thumb.width, thumb.height);
      }

      const pen = getPenSurfaceCanvas();
      if (pen && pen.width > 0 && pen.height > 0) {
        ctx.drawImage(pen, 0, 0, thumb.width, thumb.height);
      }

      return thumb.toDataURL("image/png");
    } catch (err) {
      return null;
    }
  }

  function playRealBoardDeleteAnimation(onComplete) {
    const delBtn = document.getElementById("iqraDeletePageBtn");
    const boardArea = getBoardHost();

    if (!delBtn || !boardArea) {
      if (typeof onComplete === "function") onComplete();
      return;
    }

    const bRect = boardArea.getBoundingClientRect();
    const startLeft = Math.max(8, Math.round(bRect.left + 8));
    const startTop = Math.max(8, Math.round(bRect.top + 8));
    const startW = Math.max(160, Math.round(bRect.width - 16));
    const startH = Math.max(110, Math.round(bRect.height - 16));

    const snapUrl = captureRealBoardSnapshotDataUrl(startW, startH);

    const flyer = document.createElement("div");
    flyer.className = "iqra-flying-real-board";
    flyer.style.left = `${startLeft}px`;
    flyer.style.top = `${startTop}px`;
    flyer.style.width = `${startW}px`;
    flyer.style.height = `${startH}px`;
    flyer.style.opacity = "1";
    flyer.style.transform = "translate3d(0px, 0px, 0) scale(1)";
    if (snapUrl) {
      flyer.style.backgroundImage = `url("${snapUrl}")`;
    }
    document.body.appendChild(flyer);

    delBtn.classList.add("is-lid-open");

    const btnRect = delBtn.getBoundingClientRect();
    const centerFromX = startLeft + startW / 2;
    const centerFromY = startTop + startH / 2;
    const centerToX = btnRect.left + btnRect.width / 2;
    const centerToY = btnRect.top + btnRect.height / 2;

    const dx = centerToX - centerFromX;
    const dy = centerToY - centerFromY;

    requestAnimationFrame(() => {
      flyer.style.transform = `translate3d(${Math.round(dx)}px, ${Math.round(
        dy
      )}px, 0) scale(0.06)`;
      flyer.style.opacity = "0.12";
    });

    setTimeout(() => {
      if (typeof onComplete === "function") onComplete();
      if (flyer && flyer.parentNode) {
        flyer.parentNode.removeChild(flyer);
      }
      setTimeout(() => {
        delBtn.classList.remove("is-lid-open");
      }, 150);
    }, 480);
  }

  function deleteCurrentPage() {
    playRealBoardDeleteAnimation(() => {
      if (pages.length <= 1) {
        const keepBg = pages[0] ? cloneData(pages[0].backgroundSnap) : capturePageBackground();
pages[0] = {
          fabricJson: null,
          penDataUrl: null,
          penWidth: 0,
          penHeight: 0,
          zoomLevel: 1,
          panX: 0,
          panY: 0,
          dynamicNodesSnap: [],
          backgroundSnap: keepBg,
        };
        currentIndex = 0;
        applyPageState(0);
        return;
      }

      pages.splice(currentIndex, 1);
      if (currentIndex >= pages.length) {
        currentIndex = pages.length - 1;
      }
      applyPageState(currentIndex);
    });
  }

  function goToPage(targetIndex) {
    if (targetIndex < 0 || targetIndex >= pages.length || targetIndex === currentIndex) return;
    captureCurrentPageState();
    currentIndex = targetIndex;
    applyPageState(currentIndex);
  }

  function applyMinimizeToggleState() {
    const dock = document.getElementById("iqraBoardPageDock");
    const miniBtn = document.getElementById("iqraDockMiniToggleBtn");
    if (!dock) return;

    if (isMinimizedToToggle) {
      dock.classList.add("is-minimized");
      if (miniBtn) miniBtn.classList.remove("is-hidden");
    } else {
      dock.classList.remove("is-minimized");
      if (miniBtn) miniBtn.classList.add("is-hidden");
    }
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
        const step = zoomLevel <= 0.25 ? 0.05 : 0.12;
        const delta = e.deltaY < 0 ? step : -step;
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

  function initBoardPages() {
pages.push({
      fabricJson: null,
      penDataUrl: null,
      penWidth: 0,
      penHeight: 0,
      zoomLevel: 1,
      panX: 0,
      panY: 0,
      dynamicNodesSnap: [],
      backgroundSnap: cloneData(capturePageBackground()),
    });
    currentIndex = 0;
    updateDockUI();
    applyZoomAndPan();
    applyMinimizeToggleState();

    const prevBtn = document.getElementById("iqraPrevPageBtn");
    const nextBtn = document.getElementById("iqraNextPageBtn");
    const addBtn = document.getElementById("iqraAddPageBtn");
    const delBtn = document.getElementById("iqraDeletePageBtn");
    const toggleBtn = document.getElementById("iqraToggleDockBtn");
    const miniToggleBtn = document.getElementById("iqraDockMiniToggleBtn");
    const zoomOutBtn = document.getElementById("iqraZoomOutBtn");
    const zoomResetBtn = document.getElementById("iqraZoomResetBtn");
    const zoomInBtn = document.getElementById("iqraZoomInBtn");

    if (prevBtn) prevBtn.addEventListener("click", () => goToPage(currentIndex - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => goToPage(currentIndex + 1));
    if (addBtn) addBtn.addEventListener("click", addNewPage);
    if (delBtn) delBtn.addEventListener("click", deleteCurrentPage);

    if (toggleBtn) {
      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        isMinimizedToToggle = true;
        applyMinimizeToggleState();
      });
    }

    if (miniToggleBtn) {
      miniToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        isMinimizedToToggle = false;
        applyMinimizeToggleState();
      });
    }

    if (zoomOutBtn) {
      zoomOutBtn.addEventListener("click", () => {
        const step = zoomLevel <= 0.25 ? 0.05 : 0.15;
        zoomLevel -= step;
        applyZoomAndPan();
      });
    }
    if (zoomInBtn) {
      zoomInBtn.addEventListener("click", () => {
        const step = zoomLevel < 0.25 ? 0.05 : 0.15;
        zoomLevel += step;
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