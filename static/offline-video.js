// ============================================================
// IQRA SMARTCLASS SUITE - OFFLINE VIDEO GALLERY & PLAYER
// File: offline-video.js (Part 1 of 3)
// ============================================================

(function () {
  if (window.IqraOfflineVideoInitialized) return;
  window.IqraOfflineVideoInitialized = true;

  // 12 Categories (Exact Order & Corrected Spelling)
  const VIDEO_CATEGORIES = [
    "Aqaid",
    "Bayaanat",
    "Naat",
    "Qiraat",
    "English Speech",
    "Arabic Speech",
    "Science",
    "Maths",
    "English",
    "Urdu",
    "Arabic Grammar",
    "Mantiq",
  ];

  // Folder on disk: H:\Iqra SmartClass Suite\static\Video\
  // Served under /static/ as: Video/<filename>
  // Optional: aap kisi item ke saath `thumb: "Video/thumbs/image.jpg"` bhi de sakte hain.
  const PROJECT_OFFLINE_VIDEOS = [
    {
      title: "Adil Malik - Surah Teen",
      file: "Adil-Malik-Surah-Teen.mp4",
      category: "Qiraat",
    },
    {
      title: "Hussam-ul-Haramain VS Ali Muhannad - Mufti Rashid",
      file: "Hussam-ul-Haramain-VS-Ali-Muhannad-By-Mufti-Rashid.mp4",
      category: "Bayaanat",
    },
    {
      title: "Mehar Ali Gazi - Naat",
      file: "Mehar-Ali-Gazi-Naat.mp4",
      category: "Naat",
    },
    {
      title: "Mohammad Kashif",
      file: "Mohammad-Kashif.mp4",
      category: "Bayaanat",
    },
    {
      title: "Murakabbe Izafi",
      file: "Murakabbe-Izafi.mp4",
      category: "Arabic Grammar",
    },
    {
      title: "Rafa-Ul-Yadain Ki Zaeef Hadis Pr Eng Ali Mirza Ko Ilmi Challenge - Mufti Rashid Mahmood Razvi",
      file: "Rafa-Ul-Yadain Ki Zaeef Hadis Pr Eng Ali Mirza Ko Ilmi Challenge By Mufti Rashid Mahmood Razvi.mp4",
      category: "Bayaanat",
    },
  ];

  function injectOfflineVideoStyles() {
    if (document.getElementById("iqraOfflineVideoStyles")) return;
    const style = document.createElement("style");
    style.id = "iqraOfflineVideoStyles";
    style.textContent = `
      .iqra-ov-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.72);
        backdrop-filter: blur(4px);
        z-index: 9990;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 10px;
      }
      .iqra-ov-backdrop.open {
        display: flex;
      }
      .iqra-ov-card {
        width: min(1160px, 97vw);
        height: 92vh;
        max-height: 92vh;
        background: #09131c;
        border: 1px solid #1e3a4c;
        border-radius: 14px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        color: #f1f5f9;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .iqra-ov-gallery-card {
        background: #f4f7f9;
        color: #0f172a;
        border-color: #cbd5e1;
      }
      .iqra-ov-gallery-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 16px;
        background: #ffffff;
        border-bottom: 1px solid #e2e8f0;
        flex-wrap: wrap;
        flex-shrink: 0;
      }
      .iqra-ov-brand-left {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .iqra-ov-brand-icon {
        width: 28px;
        height: 28px;
        border-radius: 999px;
        background: #0d9488;
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
      }
      .iqra-ov-brand-title {
        font-size: 16px;
        font-weight: 800;
        color: #0f172a;
      }
      .iqra-ov-count-pill {
        background: #e6f4f1;
        color: #0f766e;
        border: 1px solid #99f6e4;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
      }
      .iqra-ov-gallery-search {
        min-width: 220px;
        padding: 7px 14px;
        border-radius: 999px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #0f172a;
        font-size: 12.5px;
        outline: none;
      }
      .iqra-ov-gallery-search:focus {
        border-color: #0d9488;
        background: #ffffff;
      }
      .iqra-ov-tag-strip {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 9px 16px;
        background: #ffffff;
        border-bottom: 1px solid #e2e8f0;
        overflow-x: auto;
        flex-shrink: 0;
      }
      .iqra-ov-tag-pill {
        padding: 5px 13px;
        border-radius: 999px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #334155;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.14s ease;
      }
      .iqra-ov-tag-pill:hover {
        border-color: #0d9488;
        color: #0f766e;
      }
      .iqra-ov-tag-pill.active {
        background: #0d9488;
        border-color: #0d9488;
        color: #ffffff;
      }
      .iqra-ov-gallery-wrap {
        padding: 16px;
        overflow-y: auto;
        flex: 1 1 auto;
        min-height: 0;
      }
      .iqra-ov-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(255px, 1fr));
        gap: 14px;
      }
      .iqra-ov-item {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 12px;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 10px;
      }
      .iqra-ov-item-thumb {
        position: relative;
        height: 132px;
        border-radius: 9px;
        background: linear-gradient(135deg, #0f293a 0%, #134e4a 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        overflow: hidden;
      }
      .iqra-ov-item-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .iqra-ov-center-play {
        position: absolute;
        width: 44px;
        height: 44px;
        border-radius: 999px;
        border: 2px solid rgba(255, 255, 255, 0.92);
        background: rgba(15, 23, 42, 0.58);
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        cursor: pointer;
        z-index: 2;
        transition: transform 0.15s ease, background 0.15s ease;
      }
      .iqra-ov-item-thumb:hover .iqra-ov-center-play {
        transform: scale(1.08);
        background: #0d9488;
      }
      .iqra-ov-item-title {
        font-weight: 700;
        font-size: 13.5px;
        color: #0f172a;
        line-height: 1.35;
        word-break: break-word;
      }
      .iqra-ov-badge {
        display: inline-block;
        padding: 3px 9px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
        background: #e6f4f1;
        color: #0f766e;
        width: fit-content;
      }
      .iqra-ov-item-meta {
        font-size: 11px;
        color: #64748b;
      }
      .iqra-ov-item-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      /* Player Layout */
      .iqra-ov-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 14px;
        background: #0f2230;
        border-bottom: 1px solid #1e3a4c;
        flex-shrink: 0;
      }
      .iqra-ov-heading {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 700;
        font-size: 13.5px;
        color: #f1f5f9;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .iqra-ov-actions {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-wrap: wrap;
      }
      .iqra-ov-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 11px;
        border-radius: 8px;
        border: 1px solid #2b4c63;
        background: #163144;
        color: #f8fafc;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s ease;
      }
      .iqra-ov-btn:hover {
        background: #214661;
      }
      .iqra-ov-btn.primary {
        background: #0d9488;
        border-color: #14b8a6;
        color: #ffffff;
      }
      .iqra-ov-btn.primary:hover {
        background: #0f766e;
      }
      .iqra-ov-btn.active {
        background: #f59e0b;
        border-color: #fbbf24;
        color: #0f172a;
      }
      .iqra-ov-btn.danger {
        background: #dc2626;
        border-color: #ef4444;
        color: #ffffff;
      }
      .iqra-ov-stage {
        position: relative;
        flex: 1 1 auto;
        min-height: 0;
        width: 100%;
        background: #000000;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        user-select: none;
      }
      .iqra-ov-video {
        width: 100%;
        height: 100%;
        object-fit: contain;
        background: #000000;
      }
      .iqra-ov-hl-canvas,
      .iqra-ov-pen-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        touch-action: none;
      }
      .iqra-ov-hl-canvas {
        z-index: 15;
        pointer-events: none;
      }
      .iqra-ov-pen-canvas {
        z-index: 20;
        pointer-events: none;
      }
      .iqra-ov-controls {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px 14px 10px;
        background: #0f2230;
        border-top: 1px solid #1e3a4c;
        flex-shrink: 0;
      }
      .iqra-ov-seek-wrap {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .iqra-ov-seek {
        flex: 1;
        accent-color: #14b8a6;
        cursor: pointer;
        height: 5px;
      }
      .iqra-ov-time {
        font-size: 11.5px;
        font-variant-numeric: tabular-nums;
        color: #cbd5e1;
        min-width: 92px;
        text-align: right;
      }
      .iqra-ov-controls-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .iqra-ov-group {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .iqra-ov-select {
        background: #163144;
        color: #f8fafc;
        border: 1px solid #2b4c63;
        border-radius: 7px;
        padding: 5px 8px;
        font-size: 12px;
        cursor: pointer;
      }
      .iqra-ov-draw-wrap {
        position: relative;
      }
      .iqra-ov-draw-menu {
        position: absolute;
        bottom: calc(100% + 8px);
        right: 0;
        display: none;
        align-items: center;
        gap: 6px;
        padding: 7px 9px;
        background: #132c3d;
        border: 1px solid #2b4c63;
        border-radius: 10px;
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.5);
        z-index: 50;
        white-space: nowrap;
      }
      .iqra-ov-draw-menu.open {
        display: flex;
      }
      /* Left Edge Vertical Minimized Dock (Draggable Up / Down) */
      .iqra-ov-mini-dock {
        position: fixed;
        left: 0;
        top: 160px;
        z-index: 9985;
        display: none;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 7px 5px;
        border-radius: 0 10px 10px 0;
        background: #94a3b8;
        border: 1px solid #64748b;
        border-left: none;
        box-shadow: 2px 6px 18px rgba(15, 23, 42, 0.25);
        color: #ffffff;
        font-family: system-ui, -apple-system, sans-serif;
        user-select: none;
      }
      .iqra-ov-mini-dock.open {
        display: flex;
      }
      .iqra-ov-mini-drag {
        cursor: ns-resize;
        padding: 2px 4px;
        color: #ffffff;
        font-size: 11px;
        line-height: 1;
        touch-action: none;
      }
      .iqra-ov-mini-expand {
        width: 24px;
        height: 24px;
        border-radius: 999px;
        border: none;
        background: #0d9488;
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        cursor: pointer;
      }
      .iqra-ov-mini-arrow {
        background: transparent;
        border: none;
        color: #ffffff;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        padding: 0 2px;
        line-height: 1;
      }
      .iqra-ov-mini-close {
        width: 18px;
        height: 18px;
        border-radius: 999px;
        border: none;
        background: #dc2626;
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        cursor: pointer;
      }
    `;
    document.head.appendChild(style);
  }

  const OfflineVideoDB = {
    dbName: "IqraSmartClassOfflineVideos",
    storeName: "videos",
    version: 1,

    open() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(this.dbName, this.version);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(this.storeName)) {
            db.createObjectStore(this.storeName, { keyPath: "id" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    },

    async saveVideo(file, category = "Aqaid") {
      const db = await this.open();
      const id = "vid_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
      const record = {
        id,
        name: file.name.replace(/\.[^/.]+$/, ""),
        category,
        sizeMB: (file.size / (1024 * 1024)).toFixed(2),
        addedAt: new Date().toLocaleDateString("en-GB"),
        blob: file,
      };
      return new Promise((resolve, reject) => {
        const tx = db.transaction(this.storeName, "readwrite");
        tx.objectStore(this.storeName).put(record);
        tx.oncomplete = () => resolve(record);
        tx.onerror = () => reject(tx.error);
      });
    },

    async getAllVideos() {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(this.storeName, "readonly");
        const req = tx.objectStore(this.storeName).getAll();
        req.onsuccess = () => resolve((req.result || []).reverse());
        req.onerror = () => reject(req.error);
      });
    },

    async deleteVideo(id) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(this.storeName, "readwrite");
        tx.objectStore(this.storeName).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    },
  };
  // 2. OFFLINE VIDEO PLAYER, LEFT MINIMIZE DOCK & OVERLAY ENGINE
  let playerBackdropEl = null;
  let miniDockEl = null;
  let videoEl = null;
  let penOverlayCanvas = null;
  let hlOverlayCanvas = null;
  let insertVideoInputEl = null;
  let activeBlobUrl = null;
  let currentVideoLabel = "Offline Video";
  let currentToolMode = "none"; // "none" | "pen" | "highlighter" | "eraser"
  let undoSnapshots = [];
  let redoSnapshots = [];

  function formatDuration(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "00:00";
    const total = Math.floor(sec);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const mm = String(mins).padStart(2, "0");
    const ss = String(secs).padStart(2, "0");
    return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function releaseAllFreezeLocks() {
    currentToolMode = "none";
    if (penOverlayCanvas) {
      penOverlayCanvas.style.pointerEvents = "none";
      penOverlayCanvas.style.cursor = "default";
    }
    playerBackdropEl?.querySelector("#ovDrawToolsMenu")?.classList.remove("open");
    playerBackdropEl?.querySelector("#ovBtnPen")?.classList.remove("active");
    playerBackdropEl?.querySelector("#ovBtnHighlighter")?.classList.remove("active");
    playerBackdropEl?.querySelector("#ovBtnEraser")?.classList.remove("active");
    playerBackdropEl?.querySelector("#ovDrawToolsToggleBtn")?.classList.remove("active");

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function syncOverlayCanvases() {
    if (!penOverlayCanvas || !hlOverlayCanvas) return;
    const stage = penOverlayCanvas.parentElement;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));

    if (penOverlayCanvas.width !== w || penOverlayCanvas.height !== h) {
      const tmpPen = document.createElement("canvas");
      tmpPen.width = penOverlayCanvas.width;
      tmpPen.height = penOverlayCanvas.height;
      if (penOverlayCanvas.width > 0 && penOverlayCanvas.height > 0) {
        tmpPen.getContext("2d").drawImage(penOverlayCanvas, 0, 0);
      }
      penOverlayCanvas.width = w;
      penOverlayCanvas.height = h;
      penOverlayCanvas.getContext("2d").drawImage(tmpPen, 0, 0, w, h);
    }

    if (hlOverlayCanvas.width !== w || hlOverlayCanvas.height !== h) {
      const tmpHl = document.createElement("canvas");
      tmpHl.width = hlOverlayCanvas.width;
      tmpHl.height = hlOverlayCanvas.height;
      if (hlOverlayCanvas.width > 0 && hlOverlayCanvas.height > 0) {
        tmpHl.getContext("2d").drawImage(hlOverlayCanvas, 0, 0);
      }
      hlOverlayCanvas.width = w;
      hlOverlayCanvas.height = h;
      hlOverlayCanvas.getContext("2d").drawImage(tmpHl, 0, 0, w, h);
    }
  }

  function captureSnapshotPair() {
    if (!penOverlayCanvas || !hlOverlayCanvas) return null;
    try {
      return {
        pen: penOverlayCanvas.getContext("2d").getImageData(0, 0, penOverlayCanvas.width, penOverlayCanvas.height),
        hl: hlOverlayCanvas.getContext("2d").getImageData(0, 0, hlOverlayCanvas.width, hlOverlayCanvas.height),
      };
    } catch (err) {
      return null;
    }
  }

  function restoreSnapshotPair(pair) {
    if (!pair || !penOverlayCanvas || !hlOverlayCanvas) return;
    if (pair.pen) penOverlayCanvas.getContext("2d").putImageData(pair.pen, 0, 0);
    if (pair.hl) hlOverlayCanvas.getContext("2d").putImageData(pair.hl, 0, 0);
  }

  function pushUndoSnapshot() {
    const snap = captureSnapshotPair();
    if (!snap) return;
    undoSnapshots.push(snap);
    if (undoSnapshots.length > 30) undoSnapshots.shift();
    redoSnapshots = [];
  }

  function clearOverlayAnnotations() {
    if (!penOverlayCanvas || !hlOverlayCanvas) return;
    pushUndoSnapshot();
    penOverlayCanvas.getContext("2d").clearRect(0, 0, penOverlayCanvas.width, penOverlayCanvas.height);
    hlOverlayCanvas.getContext("2d").clearRect(0, 0, hlOverlayCanvas.width, hlOverlayCanvas.height);
  }

  function getActivePenStrokeColor() {
    if (typeof brushColor !== "undefined" && brushColor && brushColor.value) {
      return brushColor.value;
    }
    return "#ef4444";
  }

  function getActivePenStrokeSize() {
    const slider = document.getElementById("penSuiteSizeSlider");
    const val = slider ? parseInt(slider.value, 10) : 4;
    return Number.isFinite(val) && val > 0 ? val : 4;
  }

  function getActiveHighlighterRgba() {
    const hl = window.IqraHighlighterState;
    const hex = (hl && hl.color) || "#facc15";
    const alpha = (hl && hl.opacity) || 0.25;
    const clean = hex.replace("#", "");
    let r = 250, g = 204, b = 21;
    if (clean.length === 6) {
      r = parseInt(clean.slice(0, 2), 16);
      g = parseInt(clean.slice(2, 4), 16);
      b = parseInt(clean.slice(4, 6), 16);
    }
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function getActiveHighlighterSize() {
    const hl = window.IqraHighlighterState;
    return hl && hl.size ? Math.max(6, hl.size) : 18;
  }

  function getPenCursorSvgUrl() {
    const strokeCol = encodeURIComponent(getActivePenStrokeColor());
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M16.862 3.487a2.1 2.1 0 1 1 2.97 2.97L8.5 17.79 4 19l1.21-4.5L16.862 3.487Z" fill="${strokeCol}" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}") 3 21, auto`;
  }

  function getHighlighterCursorSvgUrl() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M15.2 4.3 19.7 8.8 10.6 17.9 6.1 13.4 15.2 4.3Z" fill="#facc15" stroke="#0f172a" stroke-width="1.4"/><path d="M6.1 13.4 4.5 18.5 9.6 17.9" fill="#fef08a" stroke="#0f172a" stroke-width="1.4"/></svg>`;
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}") 4 20, auto`;
  }

  function setVideoToolMode(mode) {
    currentToolMode = mode;
    if (!penOverlayCanvas || !playerBackdropEl) return;

    const drawToggleBtn = playerBackdropEl.querySelector("#ovDrawToolsToggleBtn");
    playerBackdropEl.querySelector("#ovBtnPen")?.classList.toggle("active", mode === "pen");
    playerBackdropEl.querySelector("#ovBtnHighlighter")?.classList.toggle("active", mode === "highlighter");
    playerBackdropEl.querySelector("#ovBtnEraser")?.classList.toggle("active", mode === "eraser");
    drawToggleBtn?.classList.toggle("active", mode !== "none");

    if (mode === "none") {
      penOverlayCanvas.style.pointerEvents = "none";
      penOverlayCanvas.style.cursor = "default";
    } else if (mode === "pen") {
      penOverlayCanvas.style.pointerEvents = "auto";
      penOverlayCanvas.style.cursor = getPenCursorSvgUrl();
      syncOverlayCanvases();
    } else if (mode === "highlighter") {
      penOverlayCanvas.style.pointerEvents = "auto";
      penOverlayCanvas.style.cursor = getHighlighterCursorSvgUrl();
      syncOverlayCanvases();
    } else if (mode === "eraser") {
      penOverlayCanvas.style.pointerEvents = "auto";
      penOverlayCanvas.style.cursor = "cell";
      syncOverlayCanvases();
    }
  }

  function bindOverlayDrawing() {
    if (!penOverlayCanvas || penOverlayCanvas._bound) return;
    penOverlayCanvas._bound = true;

    let drawing = false;
    let activePointerId = null;
    let lastPt = null;
    let startHlPt = null;
    let hlBaseSnapshot = null;

    function stopAndRelease(e) {
      if (!drawing) return;
      drawing = false;
      const pid = activePointerId;
      activePointerId = null;
      lastPt = null;
      startHlPt = null;
      hlBaseSnapshot = null;
      if (pid !== null && pid !== undefined) {
        try {
          if (penOverlayCanvas.hasPointerCapture && penOverlayCanvas.hasPointerCapture(pid)) {
            penOverlayCanvas.releasePointerCapture(pid);
          }
        } catch (err) {}
      }
      if (e && e.pointerId !== undefined) {
        try {
          penOverlayCanvas.releasePointerCapture(e.pointerId);
        } catch (err) {}
      }
    }

    function eraseCircle(x, y) {
      const r = 18;
      [penOverlayCanvas, hlOverlayCanvas].forEach((cnv) => {
        if (!cnv) return;
        const ctx = cnv.getContext("2d");
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    penOverlayCanvas.addEventListener("pointerdown", (e) => {
      if (currentToolMode === "none" || drawing) return;
      e.stopPropagation();
      e.preventDefault();
      playerBackdropEl?.querySelector("#ovDrawToolsMenu")?.classList.remove("open");
      syncOverlayCanvases();
      pushUndoSnapshot();

      try {
        penOverlayCanvas.setPointerCapture(e.pointerId);
      } catch (err) {}

      const rect = penOverlayCanvas.getBoundingClientRect();
      const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      drawing = true;
      activePointerId = e.pointerId;
      lastPt = pt;

      if (currentToolMode === "highlighter" && hlOverlayCanvas) {
        startHlPt = pt;
        const hctx = hlOverlayCanvas.getContext("2d");
        try {
          hlBaseSnapshot = hctx.getImageData(0, 0, hlOverlayCanvas.width, hlOverlayCanvas.height);
        } catch (err) {
          hlBaseSnapshot = null;
        }
      } else if (currentToolMode === "eraser") {
        eraseCircle(pt.x, pt.y);
      } else if (currentToolMode === "pen") {
        const pctx = penOverlayCanvas.getContext("2d");
        pctx.save();
        pctx.strokeStyle = getActivePenStrokeColor();
        pctx.lineWidth = getActivePenStrokeSize();
        pctx.lineCap = "round";
        pctx.lineJoin = "round";
        pctx.beginPath();
        pctx.moveTo(pt.x, pt.y);
        pctx.lineTo(pt.x + 0.1, pt.y + 0.1);
        pctx.stroke();
        pctx.restore();
      }
    });

    penOverlayCanvas.addEventListener("pointermove", (e) => {
      if (!drawing || e.pointerId !== activePointerId || !lastPt) return;
      if (e.buttons === 0 && e.pointerType === "mouse") {
        stopAndRelease(e);
        return;
      }
      e.stopPropagation();
      e.preventDefault();

      const rect = penOverlayCanvas.getBoundingClientRect();
      const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top };

      if (currentToolMode === "pen") {
        const pctx = penOverlayCanvas.getContext("2d");
        pctx.save();
        pctx.strokeStyle = getActivePenStrokeColor();
        pctx.lineWidth = getActivePenStrokeSize();
        pctx.lineCap = "round";
        pctx.lineJoin = "round";
        pctx.beginPath();
        pctx.moveTo(lastPt.x, lastPt.y);
        pctx.lineTo(pt.x, pt.y);
        pctx.stroke();
        pctx.restore();
        lastPt = pt;
      } else if (currentToolMode === "highlighter" && hlOverlayCanvas && startHlPt) {
        const hctx = hlOverlayCanvas.getContext("2d");
        if (hlBaseSnapshot) {
          hctx.putImageData(hlBaseSnapshot, 0, 0);
        } else {
          hctx.clearRect(0, 0, hlOverlayCanvas.width, hlOverlayCanvas.height);
        }
        let endX = pt.x;
        let endY = pt.y;
        const dx = endX - startHlPt.x;
        const dy = endY - startHlPt.y;
        if (Math.abs(dy) < Math.abs(dx) * 0.08) endY = startHlPt.y;
        else if (Math.abs(dx) < Math.abs(dy) * 0.08) endX = startHlPt.x;

        hctx.save();
        hctx.strokeStyle = getActiveHighlighterRgba();
        hctx.lineWidth = getActiveHighlighterSize();
        hctx.lineCap = "butt";
        hctx.beginPath();
        hctx.moveTo(startHlPt.x, startHlPt.y);
        hctx.lineTo(endX, endY);
        hctx.stroke();
        hctx.restore();
      } else if (currentToolMode === "eraser") {
        eraseCircle(pt.x, pt.y);
        lastPt = pt;
      }
    });

    penOverlayCanvas.addEventListener("pointerup", stopAndRelease);
    penOverlayCanvas.addEventListener("pointercancel", stopAndRelease);
    window.addEventListener("pointerup", stopAndRelease, true);
    window.addEventListener("pointercancel", stopAndRelease, true);
  }

  function buildMiniDockBubble() {
    if (miniDockEl) return;
    miniDockEl = document.createElement("div");
    miniDockEl.id = "iqraOfflineVideoMiniDock";
    miniDockEl.className = "iqra-ov-mini-dock";
    miniDockEl.style.top = "160px";
    miniDockEl.innerHTML = `
      <div class="iqra-ov-mini-drag" id="ovMiniDragHandle" title="Drag up or down">
        <i class="fa-solid fa-grip-lines"></i>
      </div>
      <button type="button" class="iqra-ov-mini-expand" id="ovMiniExpandBtn" title="Restore video player">
        <i class="fa-solid fa-play"></i>
      </button>
      <button type="button" class="iqra-ov-mini-arrow" id="ovMiniArrowBtn" title="Restore video player">&rsaquo;</button>
      <button type="button" class="iqra-ov-mini-close" id="ovMiniCloseBtn" title="Close video player">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;
    document.body.appendChild(miniDockEl);

    // Vertical up-down drag along left edge
    let draggingDock = false;
    let startY = 0;
    let startTop = 160;
    let movedDuringDrag = false;

    const handle = miniDockEl.querySelector("#ovMiniDragHandle");
    handle?.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      e.preventDefault();
      draggingDock = true;
      movedDuringDrag = false;
      startY = e.clientY;
      startTop = parseInt(miniDockEl.style.top, 10) || 160;
      try {
        handle.setPointerCapture(e.pointerId);
      } catch (err) {}
    });

    handle?.addEventListener("pointermove", (e) => {
      if (!draggingDock) return;
      e.stopPropagation();
      e.preventDefault();
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 3) movedDuringDrag = true;
      const maxTop = Math.max(40, window.innerHeight - 140);
      const nextTop = Math.max(24, Math.min(maxTop, startTop + dy));
      miniDockEl.style.top = `${nextTop}px`;
    });

    const endDockDrag = (e) => {
      if (!draggingDock) return;
      draggingDock = false;
      if (e && e.pointerId !== undefined) {
        try {
          handle.releasePointerCapture(e.pointerId);
        } catch (err) {}
      }
    };

    handle?.addEventListener("pointerup", endDockDrag);
    handle?.addEventListener("pointercancel", endDockDrag);

    const expandPlayer = (e) => {
      e.stopPropagation();
      if (movedDuringDrag) {
        movedDuringDrag = false;
        return;
      }
      miniDockEl.classList.remove("open");
      playerBackdropEl?.classList.add("open");
      requestAnimationFrame(syncOverlayCanvases);
    };

    miniDockEl.querySelector("#ovMiniExpandBtn")?.addEventListener("click", expandPlayer);
    miniDockEl.querySelector("#ovMiniArrowBtn")?.addEventListener("click", expandPlayer);

    miniDockEl.querySelector("#ovMiniCloseBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      videoEl?.pause();
      releaseAllFreezeLocks();
      miniDockEl.classList.remove("open");
      playerBackdropEl?.classList.remove("open");
    });
  }

  function minimizePlayerToLeftDock() {
    buildMiniDockBubble();
    releaseAllFreezeLocks();
    playerBackdropEl?.classList.remove("open");
    miniDockEl.classList.add("open");
  }

  function playVideoInStage(srcUrl, title, autoSaveFile = null, category = "Aqaid") {
    if (!videoEl) return;
    if (activeBlobUrl && activeBlobUrl.startsWith("blob:") && activeBlobUrl !== srcUrl) {
      try {
        URL.revokeObjectURL(activeBlobUrl);
      } catch (err) {}
    }
    activeBlobUrl = srcUrl;
    currentVideoLabel = title || "Offline Video";

    const titleSpan = playerBackdropEl?.querySelector("#ovCurrentTitle");
    if (titleSpan) titleSpan.textContent = currentVideoLabel;

    videoEl.src = srcUrl;
    videoEl.load();
    videoEl.play().catch(() => {});

    if (autoSaveFile) {
      OfflineVideoDB.saveVideo(autoSaveFile, category)
        .then(() => {
          if (galleryBackdropEl?.classList.contains("open")) {
            renderOfflineGallery();
          }
        })
        .catch(() => {});
    }
  }

  function buildPlayerModal() {
    if (playerBackdropEl) return;
    buildMiniDockBubble();

    insertVideoInputEl = document.createElement("input");
    insertVideoInputEl.type = "file";
    insertVideoInputEl.accept = "video/*";
    insertVideoInputEl.style.display = "none";
    document.body.appendChild(insertVideoInputEl);

    playerBackdropEl = document.createElement("div");
    playerBackdropEl.className = "iqra-ov-backdrop";
    playerBackdropEl.id = "iqraOfflinePlayerBackdrop";
    playerBackdropEl.innerHTML = `
      <div class="iqra-ov-card" role="dialog" aria-label="Offline Video Player">
        <div class="iqra-ov-topbar">
          <div class="iqra-ov-heading">
            <i class="fa-solid fa-circle-play" style="color:#14b8a6;"></i>
            <span id="ovCurrentTitle">Offline Video</span>
          </div>
          <div class="iqra-ov-actions">
            <button type="button" class="iqra-ov-btn primary" id="ovPlayerInsertBtn">
              <i class="fa-solid fa-folder-open"></i> Insert Video
            </button>
            <button type="button" class="iqra-ov-btn" id="ovPlayerGalleryBtn">
              <i class="fa-solid fa-photo-film"></i> Offline Video Gallery
            </button>
            <button type="button" class="iqra-ov-btn" id="ovPlayerMinimizeBtn" title="Minimize">
              <i class="fa-solid fa-angles-left"></i>
            </button>
            <button type="button" class="iqra-ov-btn danger" id="ovPlayerCloseBtn" title="Close">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>

        <div class="iqra-ov-stage" id="ovStage">
          <video class="iqra-ov-video" id="ovVideo" playsinline preload="metadata"></video>
          <canvas class="iqra-ov-hl-canvas" id="ovHlCanvas"></canvas>
          <canvas class="iqra-ov-pen-canvas" id="ovPenCanvas"></canvas>
        </div>

        <div class="iqra-ov-controls">
          <div class="iqra-ov-seek-wrap">
            <input type="range" class="iqra-ov-seek" id="ovSeek" min="0" max="1000" value="0" step="1" />
            <span class="iqra-ov-time" id="ovTime">00:00 / 00:00</span>
          </div>

          <div class="iqra-ov-controls-row">
            <div class="iqra-ov-group">
              <button type="button" class="iqra-ov-btn primary" id="ovPlayPause">
                <i class="fa-solid fa-play"></i> <span>Play</span>
              </button>
              <button type="button" class="iqra-ov-btn" id="ovRewind5" title="Rewind 5s">-5s</button>
              <button type="button" class="iqra-ov-btn" id="ovForward5" title="Forward 5s">+5s</button>
              <button type="button" class="iqra-ov-btn" id="ovMute" title="Mute / Unmute">
                <i class="fa-solid fa-volume-high"></i>
              </button>
              <input type="range" id="ovVolume" min="0" max="100" value="100" style="width:72px;accent-color:#14b8a6;cursor:pointer;" title="Volume" />
              <select class="iqra-ov-select" id="ovSpeed" title="Playback Speed">
                <option value="0.5">0.5x</option>
                <option value="0.75">0.75x</option>
                <option value="1" selected>1.0x</option>
                <option value="1.25">1.25x</option>
                <option value="1.5">1.5x</option>
                <option value="2">2.0x</option>
              </select>
            </div>

            <div class="iqra-ov-group">
              <div class="iqra-ov-draw-wrap">
                <button type="button" class="iqra-ov-btn" id="ovDrawToolsToggleBtn" title="Draw Tools">
                  <i class="fa-solid fa-pen"></i> <span>Draw Tools</span>
                </button>
                <div class="iqra-ov-draw-menu" id="ovDrawToolsMenu">
                  <button type="button" class="iqra-ov-btn" id="ovBtnPen" title="Pen">
                    <i class="fa-solid fa-pen"></i> Pen
                  </button>
                  <button type="button" class="iqra-ov-btn" id="ovBtnHighlighter" title="Highlighter">
                    <i class="fa-solid fa-highlighter"></i> Highlighter
                  </button>
                  <button type="button" class="iqra-ov-btn" id="ovBtnEraser" title="Eraser">
                    <i class="fa-solid fa-eraser"></i> Eraser
                  </button>
                  <button type="button" class="iqra-ov-btn" id="ovBtnUndo" title="Undo">
                    <i class="fa-solid fa-rotate-left"></i>
                  </button>
                  <button type="button" class="iqra-ov-btn" id="ovBtnClear" title="Clear">
                    <i class="fa-solid fa-trash-can"></i> Clear
                  </button>
                </div>
              </div>
              <button type="button" class="iqra-ov-btn" id="ovBtnFullscreen" title="Fullscreen">
                <i class="fa-solid fa-expand"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(playerBackdropEl);

    videoEl = playerBackdropEl.querySelector("#ovVideo");
    penOverlayCanvas = playerBackdropEl.querySelector("#ovPenCanvas");
    hlOverlayCanvas = playerBackdropEl.querySelector("#ovHlCanvas");

    bindOverlayDrawing();

    const drawMenu = playerBackdropEl.querySelector("#ovDrawToolsMenu");
    const drawToggleBtn = playerBackdropEl.querySelector("#ovDrawToolsToggleBtn");
    drawToggleBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      drawMenu?.classList.toggle("open");
    });

    document.addEventListener("click", (e) => {
      if (drawMenu && !drawMenu.contains(e.target) && e.target !== drawToggleBtn && !drawToggleBtn?.contains(e.target)) {
        drawMenu.classList.remove("open");
      }
    });

    const openPicker = () => {
      if (!insertVideoInputEl) return;
      insertVideoInputEl.value = "";
      insertVideoInputEl.click();
    };

    playerBackdropEl.querySelector("#ovPlayerInsertBtn")?.addEventListener("click", openPicker);
    insertVideoInputEl.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      playVideoInStage(url, file.name, file, "Aqaid");
    });

    const playPauseBtn = playerBackdropEl.querySelector("#ovPlayPause");
    const syncPlayIcon = () => {
      if (!playPauseBtn || !videoEl) return;
      playPauseBtn.innerHTML = videoEl.paused
        ? `<i class="fa-solid fa-play"></i> <span>Play</span>`
        : `<i class="fa-solid fa-pause"></i> <span>Pause</span>`;
    };

    playPauseBtn?.addEventListener("click", () => {
      if (!videoEl || !videoEl.src) return;
      if (videoEl.paused) videoEl.play().catch(() => {});
      else videoEl.pause();
    });

    videoEl.addEventListener("play", syncPlayIcon);
    videoEl.addEventListener("pause", syncPlayIcon);

    const seekSlider = playerBackdropEl.querySelector("#ovSeek");
    const timeLabel = playerBackdropEl.querySelector("#ovTime");

    videoEl.addEventListener("timeupdate", () => {
      if (!videoEl.duration) return;
      if (seekSlider && !seekSlider._dragging) {
        seekSlider.value = String(Math.round((videoEl.currentTime / videoEl.duration) * 1000));
      }
      if (timeLabel) {
        timeLabel.textContent = `${formatDuration(videoEl.currentTime)} / ${formatDuration(videoEl.duration)}`;
      }
    });

    videoEl.addEventListener("loadedmetadata", () => {
      syncOverlayCanvases();
      if (timeLabel) {
        timeLabel.textContent = `00:00 / ${formatDuration(videoEl.duration)}`;
      }
    });

    seekSlider?.addEventListener("input", () => {
      seekSlider._dragging = true;
      if (videoEl.duration) {
        videoEl.currentTime = (Number(seekSlider.value) / 1000) * videoEl.duration;
      }
    });
    seekSlider?.addEventListener("change", () => {
      seekSlider._dragging = false;
    });

    playerBackdropEl.querySelector("#ovRewind5")?.addEventListener("click", () => {
      if (videoEl) videoEl.currentTime = Math.max(0, videoEl.currentTime - 5);
    });
    playerBackdropEl.querySelector("#ovForward5")?.addEventListener("click", () => {
      if (videoEl && videoEl.duration) {
        videoEl.currentTime = Math.min(videoEl.duration, videoEl.currentTime + 5);
      }
    });

    const muteBtn = playerBackdropEl.querySelector("#ovMute");
    const volSlider = playerBackdropEl.querySelector("#ovVolume");
    muteBtn?.addEventListener("click", () => {
      if (!videoEl) return;
      videoEl.muted = !videoEl.muted;
      muteBtn.innerHTML = videoEl.muted
        ? `<i class="fa-solid fa-volume-xmark"></i>`
        : `<i class="fa-solid fa-volume-high"></i>`;
    });
    volSlider?.addEventListener("input", (e) => {
      if (!videoEl) return;
      const v = Number(e.target.value) / 100;
      videoEl.volume = v;
      videoEl.muted = v === 0;
    });

    playerBackdropEl.querySelector("#ovSpeed")?.addEventListener("change", (e) => {
      if (videoEl) videoEl.playbackRate = Number(e.target.value) || 1;
    });

    playerBackdropEl.querySelector("#ovBtnPen")?.addEventListener("click", () => {
      setVideoToolMode(currentToolMode === "pen" ? "none" : "pen");
    });
    playerBackdropEl.querySelector("#ovBtnHighlighter")?.addEventListener("click", () => {
      setVideoToolMode(currentToolMode === "highlighter" ? "none" : "highlighter");
    });
    playerBackdropEl.querySelector("#ovBtnEraser")?.addEventListener("click", () => {
      setVideoToolMode(currentToolMode === "eraser" ? "none" : "eraser");
    });
    playerBackdropEl.querySelector("#ovBtnUndo")?.addEventListener("click", () => {
      const prev = undoSnapshots.pop();
      if (prev) {
        const cur = captureSnapshotPair();
        if (cur) redoSnapshots.push(cur);
        restoreSnapshotPair(prev);
      }
    });
    playerBackdropEl.querySelector("#ovBtnClear")?.addEventListener("click", clearOverlayAnnotations);

    const cardEl = playerBackdropEl.querySelector(".iqra-ov-card");
    playerBackdropEl.querySelector("#ovBtnFullscreen")?.addEventListener("click", () => {
      if (!cardEl) return;
      if (!document.fullscreenElement) {
        cardEl.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
      setTimeout(syncOverlayCanvases, 140);
    });

    playerBackdropEl.querySelector("#ovPlayerMinimizeBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      minimizePlayerToLeftDock();
    });

    playerBackdropEl.querySelector("#ovPlayerCloseBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      videoEl?.pause();
      releaseAllFreezeLocks();
      miniDockEl?.classList.remove("open");
      playerBackdropEl.classList.remove("open");
    });

    playerBackdropEl.querySelector("#ovPlayerGalleryBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      videoEl?.pause();
      releaseAllFreezeLocks();
      miniDockEl?.classList.remove("open");
      playerBackdropEl.classList.remove("open");
      window.openOfflineVideoGallery?.();
    });

    window.addEventListener("resize", syncOverlayCanvases);
  }

  window.openOfflineVideoPlayer = function (opts = {}) {
    buildPlayerModal();
    miniDockEl?.classList.remove("open");
    releaseAllFreezeLocks();
    playerBackdropEl.classList.add("open");
    requestAnimationFrame(syncOverlayCanvases);
    if (opts.src) {
      playVideoInStage(opts.src, opts.title || "Offline Video");
    }
  };
// 3. IQRA OFFLINE GALLERY (PROJECT FOLDER + INDEXEDDB + INSERT VIDEO + THUMBNAILS)
  let galleryBackdropEl = null;
  let galleryPickInputEl = null;
  let galleryCategoryPickEl = null;
  let selectedGalleryTag = "ALL";
  const ovThumbnailCache = new Map();

  function buildCategorySelectHtml() {
    return VIDEO_CATEGORIES.map((cat) => `<option value="${cat}">${cat}</option>`).join("");
  }

  function renderTagStrip() {
    const stripEl = galleryBackdropEl?.querySelector("#ovGalleryTagStrip");
    if (!stripEl) return;

    const tags = ["All Videos", ...VIDEO_CATEGORIES];
    stripEl.innerHTML = tags
      .map((tag) => {
        const key = tag === "All Videos" ? "ALL" : tag;
        const activeClass = selectedGalleryTag === key ? "active" : "";
        return `<button type="button" class="iqra-ov-tag-pill ${activeClass}" data-tag="${key}">${tag}</button>`;
      })
      .join("");

    stripEl.querySelectorAll(".iqra-ov-tag-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedGalleryTag = btn.getAttribute("data-tag") || "ALL";
        renderOfflineGallery();
      });
    });
  }

  function captureVideoFrameThumbnail(videoUrl, cacheKey) {
    if (cacheKey && ovThumbnailCache.has(cacheKey)) {
      return Promise.resolve(ovThumbnailCache.get(cacheKey));
    }
    return new Promise((resolve) => {
      try {
        const tempVid = document.createElement("video");
        tempVid.preload = "metadata";
        tempVid.muted = true;
        tempVid.playsInline = true;
        tempVid.crossOrigin = "anonymous";

        let done = false;
        const finish = (dataUrl) => {
          if (done) return;
          done = true;
          try {
            tempVid.removeAttribute("src");
            tempVid.load();
          } catch (e) {}
          if (dataUrl && cacheKey) {
            ovThumbnailCache.set(cacheKey, dataUrl);
          }
          resolve(dataUrl || "");
        };

        const timer = setTimeout(() => finish(""), 3500);

        tempVid.addEventListener("loadeddata", () => {
          const seekTarget = tempVid.duration && tempVid.duration > 2 ? 1.5 : 0.2;
          try {
            tempVid.currentTime = Math.min(seekTarget, Math.max(0.1, (tempVid.duration || 1) * 0.1));
          } catch (e) {
            clearTimeout(timer);
            finish("");
          }
        });

        tempVid.addEventListener("seeked", () => {
          clearTimeout(timer);
          try {
            const cnv = document.createElement("canvas");
            cnv.width = tempVid.videoWidth || 320;
            cnv.height = tempVid.videoHeight || 180;
            const ctx = cnv.getContext("2d");
            ctx.drawImage(tempVid, 0, 0, cnv.width, cnv.height);
            finish(cnv.toDataURL("image/jpeg", 0.72));
          } catch (e) {
            finish("");
          }
        });

        tempVid.addEventListener("error", () => {
          clearTimeout(timer);
          finish("");
        });

        tempVid.src = videoUrl;
      } catch (e) {
        resolve("");
      }
    });
  }

  function getCombinedVideosList(dbItems) {
    const projectItems = (Array.isArray(PROJECT_OFFLINE_VIDEOS) ? PROJECT_OFFLINE_VIDEOS : [])
      .filter((v) => v && v.file)
      .map((v, idx) => {
        const cleanFile = String(v.file).replace(/^\/+/, "");
        const srcUrl =
          cleanFile.startsWith("http") || cleanFile.startsWith("static/")
            ? cleanFile
            : `Video/${cleanFile}`;
        const cleanThumb = v.thumb ? encodeURI(String(v.thumb).replace(/^\/+/, "")) : "";
        return {
          id: `proj_${idx}_${cleanFile}`,
          name: v.title || cleanFile.replace(/\.[^/.]+$/, ""),
          category: VIDEO_CATEGORIES.includes(v.category) ? v.category : "Aqaid",
          sourceType: "project",
          src: encodeURI(srcUrl),
          thumb: cleanThumb,
        };
      });

    const localItems = (Array.isArray(dbItems) ? dbItems : []).map((d) => ({
      id: d.id,
      name: d.name,
      category: VIDEO_CATEGORIES.includes(d.category) ? d.category : "Aqaid",
      sourceType: "indexeddb",
      blob: d.blob,
      thumb: "",
    }));

    return [...projectItems, ...localItems];
  }

  async function renderOfflineGallery() {
    if (!galleryBackdropEl) return;
    renderTagStrip();

    const gridEl = galleryBackdropEl.querySelector("#ovGalleryGrid");
    const searchEl = galleryBackdropEl.querySelector("#ovGallerySearch");
    const countPillEl = galleryBackdropEl.querySelector("#ovGalleryCountPill");
    if (!gridEl) return;

    const q = (searchEl?.value || "").trim().toLowerCase();

    let dbItems = [];
    try {
      dbItems = await OfflineVideoDB.getAllVideos();
    } catch (err) {
      dbItems = [];
    }

    const allVideos = getCombinedVideosList(dbItems);
    const filtered = allVideos.filter((item) => {
      const okTag = selectedGalleryTag === "ALL" || item.category === selectedGalleryTag;
      const okQuery =
        !q ||
        (item.name || "").toLowerCase().includes(q) ||
        (item.category || "").toLowerCase().includes(q);
      return okTag && okQuery;
    });

    if (countPillEl) {
      countPillEl.textContent = `${filtered.length} / ${allVideos.length} Videos`;
    }

    if (filtered.length === 0) {
      gridEl.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:34px 16px;color:#64748b;">
          <i class="fa-solid fa-photo-film" style="font-size:30px;margin-bottom:8px;display:block;color:#0d9488;"></i>
          No videos found. Load a file using <strong>Insert Video</strong> or add videos to the project folder.
        </div>
      `;
      return;
    }

    gridEl.innerHTML = filtered
      .map(
        (item) => `
      <div class="iqra-ov-item" data-vid-id="${item.id}">
        <div style="display:flex;flex-direction:column;gap:8px;">
          <div class="iqra-ov-item-thumb ov-gallery-play-btn" data-id="${item.id}" title="Play video">
            <img id="ovThumbImg_${item.id}" alt="${item.name}" style="display:none;" />
            <button type="button" class="iqra-ov-center-play" aria-label="Play ${item.name}">
              <i class="fa-solid fa-play"></i>
            </button>
          </div>
          <span class="iqra-ov-badge">${item.category}</span>
          <div class="iqra-ov-item-title">${item.name}</div>
        </div>
        <div class="iqra-ov-item-footer">
          <span class="iqra-ov-item-meta">Iqra Offline Video</span>
          ${
            item.sourceType === "indexeddb"
              ? `<button type="button" class="iqra-ov-btn danger ov-gallery-del-btn" data-id="${item.id}" title="Delete video">
                   <i class="fa-solid fa-trash"></i>
                 </button>`
              : ""
          }
        </div>
      </div>
    `
      )
      .join("");

    filtered.forEach(async (item) => {
      const imgEl = gridEl.querySelector(`#ovThumbImg_${CSS.escape(item.id)}`);
      if (!imgEl) return;

      if (item.thumb) {
        imgEl.src = item.thumb;
        imgEl.style.display = "block";
        return;
      }

      const srcForThumb =
        item.sourceType === "indexeddb" && item.blob
          ? URL.createObjectURL(item.blob)
          : item.src;
      if (!srcForThumb) return;

      const dataUrl = await captureVideoFrameThumbnail(srcForThumb, item.id);
      if (item.sourceType === "indexeddb" && srcForThumb.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(srcForThumb);
        } catch (e) {}
      }
      if (dataUrl && imgEl.isConnected) {
        imgEl.src = dataUrl;
        imgEl.style.display = "block";
      }
    });

    gridEl.querySelectorAll(".ov-gallery-play-btn").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = el.getAttribute("data-id");
        const found = allVideos.find((x) => x.id === id);
        if (!found) return;
        const url =
          found.sourceType === "indexeddb" && found.blob
            ? URL.createObjectURL(found.blob)
            : found.src;
        if (!url) return;
        galleryBackdropEl.classList.remove("open");
        window.openOfflineVideoPlayer?.();
        playVideoInStage(url, found.name, null, found.category);
      });
    });

    gridEl.querySelectorAll(".ov-gallery-del-btn").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const id = btn.getAttribute("data-id");
        if (!id) return;
        await OfflineVideoDB.deleteVideo(id);
        renderOfflineGallery();
      });
    });
  }

  function buildGalleryModal() {
    if (galleryBackdropEl) return;

    galleryPickInputEl = document.createElement("input");
    galleryPickInputEl.type = "file";
    galleryPickInputEl.accept = "video/*";
    galleryPickInputEl.multiple = true;
    galleryPickInputEl.style.display = "none";
    document.body.appendChild(galleryPickInputEl);

    galleryBackdropEl = document.createElement("div");
    galleryBackdropEl.className = "iqra-ov-backdrop";
    galleryBackdropEl.id = "iqraOfflineGalleryBackdrop";
    galleryBackdropEl.innerHTML = `
      <div class="iqra-ov-card iqra-ov-gallery-card" role="dialog" aria-label="Iqra Offline Gallery">
        <div class="iqra-ov-gallery-topbar">
          <div class="iqra-ov-brand-left">
            <span class="iqra-ov-brand-icon"><i class="fa-solid fa-play"></i></span>
            <span class="iqra-ov-brand-title">Iqra Offline Gallery</span>
            <span class="iqra-ov-count-pill" id="ovGalleryCountPill">0 / 0 Videos</span>
          </div>

          <input type="text" class="iqra-ov-gallery-search" id="ovGallerySearch" placeholder="Search gallery..." />

          <div class="iqra-ov-actions">
            <select class="iqra-ov-select" id="ovGalleryCategoryPick" title="Select category">
              ${buildCategorySelectHtml()}
            </select>
            <button type="button" class="iqra-ov-btn primary" id="ovGalleryInsertBtn">
              <i class="fa-solid fa-folder-open"></i> Insert Video
            </button>
            <button type="button" class="iqra-ov-btn danger" id="ovGalleryCloseBtn" title="Close">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>

        <div class="iqra-ov-tag-strip" id="ovGalleryTagStrip"></div>

        <div class="iqra-ov-gallery-wrap">
          <div class="iqra-ov-grid" id="ovGalleryGrid"></div>
        </div>
      </div>
    `;

    document.body.appendChild(galleryBackdropEl);
    galleryCategoryPickEl = galleryBackdropEl.querySelector("#ovGalleryCategoryPick");

    galleryBackdropEl.querySelector("#ovGalleryInsertBtn")?.addEventListener("click", () => {
      if (!galleryPickInputEl) return;
      galleryPickInputEl.value = "";
      galleryPickInputEl.click();
    });

    galleryPickInputEl.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;
      const cat = galleryCategoryPickEl?.value || "Aqaid";
      for (const file of files) {
        await OfflineVideoDB.saveVideo(file, cat);
      }
      renderOfflineGallery();
    });

    galleryBackdropEl
      .querySelector("#ovGallerySearch")
      ?.addEventListener("input", renderOfflineGallery);

    galleryBackdropEl.querySelector("#ovGalleryCloseBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      galleryBackdropEl.classList.remove("open");
    });
  }

  window.openOfflineVideoGallery = function () {
    buildGalleryModal();
    galleryBackdropEl.classList.add("open");
    renderOfflineGallery();
  };

  function bindSingleGalleryButton() {
    injectOfflineVideoStyles();
    const btn = document.getElementById("openOfflineVideoGalleryBtn");
    if (btn && !btn._ovBound) {
      btn._ovBound = true;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        window.openOfflineVideoGallery?.();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindSingleGalleryButton);
  } else {
    bindSingleGalleryButton();
  }
})();