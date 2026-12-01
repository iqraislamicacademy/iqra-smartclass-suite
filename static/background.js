// ============================================================
// IQRA SMARTCLASS SUITE - BOARD BACKGROUND & LINE DESIGN ENGINE
// File: background.js
// ============================================================

(function () {
  if (window.IqraBoardBackgroundInitialized) return;
  window.IqraBoardBackgroundInitialized = true;

  function bindBgPopupToggle() {
    const btnBg = document.getElementById("btnBgSettings");
    const panelBg = document.getElementById("bgSettingsPanel");
    if (!btnBg || !panelBg || btnBg._iqraPopupBound) return;
    btnBg._iqraPopupBound = true;

    btnBg.addEventListener("click", (e) => {
      e.stopPropagation();
      panelBg.classList.toggle("hidden");
    });

    document.addEventListener("click", (e) => {
      if (!panelBg.contains(e.target) && e.target !== btnBg && !btnBg.contains(e.target)) {
        panelBg.classList.add("hidden");
      }
    });
  }

  function resolveBaseColor() {
    const bgColorInput = document.getElementById("boardBgColor");
    if (bgColorInput && bgColorInput.value) {
      return bgColorInput.value;
    }

    const bgSelect =
      typeof boardBgSelect !== "undefined" && boardBgSelect
        ? boardBgSelect
        : document.getElementById("boardBgSelect");

    const selVal = bgSelect ? bgSelect.value : "white";
    if (selVal === "green") return "#0f5132";
    if (selVal === "dark") return "#0f172a";
    if (selVal === "vintage-paper") return "#fcf6e8";
    if (selVal === "board-wooden") return "#1e3a1e";

    if (typeof currentBgColor !== "undefined" && currentBgColor) {
      return currentBgColor;
    }
    return "#ffffff";
  }

  function resolveLineStyle() {
    const lineStyleSelect = document.getElementById("boardLineStyle");
    if (lineStyleSelect && lineStyleSelect.value) {
      return lineStyleSelect.value;
    }

    const bgSelect =
      typeof boardBgSelect !== "undefined" && boardBgSelect
        ? boardBgSelect
        : document.getElementById("boardBgSelect");

    const selVal = bgSelect ? bgSelect.value : "none";
    if (["white", "green", "dark", "vintage-paper", "none", ""].includes(selVal)) {
      return "none";
    }
    return selVal;
  }

  function resolveLineColor() {
    const lineColorInput =
      typeof bgPatternColor !== "undefined" && bgPatternColor
        ? bgPatternColor
        : document.getElementById("bgPatternColor");

    return lineColorInput && lineColorInput.value ? lineColorInput.value : "#94a3b8";
  }

  function drawLinePattern(pctx, style, lineColor, baseColor) {
    switch (style) {
      case "grid-small": {
        pctx.canvas.width = 30;
        pctx.canvas.height = 30;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 30, 30);
        pctx.strokeStyle = lineColor;
        pctx.lineWidth = 1;
        pctx.strokeRect(0.5, 0.5, 29, 29);
        break;
      }

      case "grid-large": {
        pctx.canvas.width = 50;
        pctx.canvas.height = 50;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 50, 50);
        pctx.strokeStyle = lineColor;
        pctx.lineWidth = 1.2;
        pctx.strokeRect(0.6, 0.6, 48.8, 48.8);
        break;
      }

      case "graph-major": {
        pctx.canvas.width = 100;
        pctx.canvas.height = 100;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 100, 100);

        pctx.strokeStyle = lineColor;
        pctx.globalAlpha = 0.35;
        pctx.lineWidth = 0.8;
        for (let i = 20; i < 100; i += 20) {
          pctx.beginPath();
          pctx.moveTo(i + 0.5, 0);
          pctx.lineTo(i + 0.5, 100);
          pctx.moveTo(0, i + 0.5);
          pctx.lineTo(100, i + 0.5);
          pctx.stroke();
        }

        pctx.globalAlpha = 0.9;
        pctx.lineWidth = 1.5;
        pctx.strokeRect(0.75, 0.75, 98.5, 98.5);
        pctx.globalAlpha = 1;
        break;
      }

      case "dotted": {
        pctx.canvas.width = 30;
        pctx.canvas.height = 30;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 30, 30);
        pctx.fillStyle = lineColor;
        pctx.beginPath();
        pctx.arc(15, 15, 1.8, 0, Math.PI * 2);
        pctx.fill();
        break;
      }

      case "isometric-dots": {
        pctx.canvas.width = 48;
        pctx.canvas.height = 42;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 48, 42);
        pctx.fillStyle = lineColor;
        [
          [12, 10.5],
          [36, 10.5],
          [0, 31.5],
          [24, 31.5],
          [48, 31.5],
        ].forEach(([x, y]) => {
          pctx.beginPath();
          pctx.arc(x, y, 1.7, 0, Math.PI * 2);
          pctx.fill();
        });
        break;
      }

      case "cross-grid": {
        pctx.canvas.width = 40;
        pctx.canvas.height = 40;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 40, 40);
        pctx.strokeStyle = lineColor;
        pctx.lineWidth = 1.2;
        pctx.beginPath();
        pctx.moveTo(16, 20);
        pctx.lineTo(24, 20);
        pctx.moveTo(20, 16);
        pctx.lineTo(20, 24);
        pctx.stroke();
        break;
      }

      case "ruled-narrow": {
        pctx.canvas.width = 100;
        pctx.canvas.height = 24;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 100, 24);
        pctx.strokeStyle = lineColor;
        pctx.lineWidth = 1;
        pctx.beginPath();
        pctx.moveTo(0, 23.5);
        pctx.lineTo(100, 23.5);
        pctx.stroke();
        break;
      }

      case "ruled-normal": {
        pctx.canvas.width = 100;
        pctx.canvas.height = 32;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 100, 32);
        pctx.strokeStyle = lineColor;
        pctx.lineWidth = 1;
        pctx.beginPath();
        pctx.moveTo(0, 31.5);
        pctx.lineTo(100, 31.5);
        pctx.stroke();
        break;
      }

      case "ruled-wide": {
        pctx.canvas.width = 100;
        pctx.canvas.height = 50;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 100, 50);
        pctx.strokeStyle = lineColor;
        pctx.lineWidth = 1.2;
        pctx.beginPath();
        pctx.moveTo(0, 49.4);
        pctx.lineTo(100, 49.4);
        pctx.stroke();
        break;
      }

      case "margin-ruled": {
        pctx.canvas.width = 160;
        pctx.canvas.height = 34;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 160, 34);
        pctx.strokeStyle = lineColor;
        pctx.lineWidth = 1;
        pctx.beginPath();
        pctx.moveTo(0, 33.5);
        pctx.lineTo(160, 33.5);
        pctx.stroke();

        pctx.strokeStyle = "#dc2626";
        pctx.globalAlpha = 0.65;
        pctx.lineWidth = 1.2;
        pctx.beginPath();
        pctx.moveTo(64.5, 0);
        pctx.lineTo(64.5, 34);
        pctx.stroke();
        pctx.globalAlpha = 1;
        break;
      }

      case "doubleline-wide": {
        pctx.canvas.width = 100;
        pctx.canvas.height = 70;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 100, 70);
        pctx.strokeStyle = lineColor;
        pctx.lineWidth = 1.2;
        pctx.beginPath();
        pctx.moveTo(0, 20);
        pctx.lineTo(100, 20);
        pctx.moveTo(0, 60);
        pctx.lineTo(100, 60);
        pctx.stroke();
        break;
      }

      case "fourline-standard": {
        pctx.canvas.width = 100;
        pctx.canvas.height = 72;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 100, 72);
        pctx.strokeStyle = lineColor;
        pctx.lineWidth = 1;
        [18, 36, 54, 71].forEach((y) => {
          pctx.beginPath();
          pctx.moveTo(0, y);
          pctx.lineTo(100, y);
          pctx.stroke();
        });
        break;
      }

      case "fourline-colored": {
        pctx.canvas.width = 100;
        pctx.canvas.height = 72;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 100, 72);
        pctx.lineWidth = 1.2;

        pctx.strokeStyle = "#dc2626";
        pctx.beginPath();
        pctx.moveTo(0, 18);
        pctx.lineTo(100, 18);
        pctx.stroke();

        pctx.strokeStyle = lineColor;
        pctx.beginPath();
        pctx.moveTo(0, 36);
        pctx.lineTo(100, 36);
        pctx.moveTo(0, 54);
        pctx.lineTo(100, 54);
        pctx.stroke();

        pctx.strokeStyle = "#dc2626";
        pctx.beginPath();
        pctx.moveTo(0, 71);
        pctx.lineTo(100, 71);
        pctx.stroke();
        break;
      }

      case "fourline-margin": {
        pctx.canvas.width = 160;
        pctx.canvas.height = 72;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 160, 72);

        pctx.lineWidth = 1.1;
        pctx.strokeStyle = "#dc2626";
        pctx.beginPath();
        pctx.moveTo(0, 18);
        pctx.lineTo(160, 18);
        pctx.moveTo(0, 71);
        pctx.lineTo(160, 71);
        pctx.moveTo(64.5, 0);
        pctx.lineTo(64.5, 72);
        pctx.stroke();

        pctx.strokeStyle = lineColor;
        pctx.lineWidth = 1;
        pctx.beginPath();
        pctx.moveTo(0, 36);
        pctx.lineTo(160, 36);
        pctx.moveTo(0, 54);
        pctx.lineTo(160, 54);
        pctx.stroke();
        break;
      }

      case "diagonal-stripes": {
        pctx.canvas.width = 36;
        pctx.canvas.height = 36;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 36, 36);
        pctx.strokeStyle = lineColor;
        pctx.globalAlpha = 0.55;
        pctx.lineWidth = 1.1;
        pctx.beginPath();
        pctx.moveTo(0, 36);
        pctx.lineTo(36, 0);
        pctx.moveTo(-18, 18);
        pctx.lineTo(18, -18);
        pctx.moveTo(18, 54);
        pctx.lineTo(54, 18);
        pctx.stroke();
        pctx.globalAlpha = 1;
        break;
      }

      case "checker-tiles": {
        pctx.canvas.width = 40;
        pctx.canvas.height = 40;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 40, 40);
        pctx.fillStyle = lineColor;
        pctx.globalAlpha = 0.16;
        pctx.fillRect(0, 0, 20, 20);
        pctx.fillRect(20, 20, 20, 20);
        pctx.globalAlpha = 1;
        break;
      }

      case "board-wooden": {
        pctx.canvas.width = 40;
        pctx.canvas.height = 40;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 40, 40);
        pctx.strokeStyle = lineColor || "rgba(255,255,255,0.08)";
        pctx.globalAlpha = lineColor ? 0.35 : 1;
        pctx.lineWidth = 1;
        pctx.strokeRect(0.5, 0.5, 39, 39);
        pctx.globalAlpha = 1;
        break;
      }

      default: {
        pctx.canvas.width = 30;
        pctx.canvas.height = 30;
        pctx.fillStyle = baseColor;
        pctx.fillRect(0, 0, 30, 30);
      }
    }
  }

  function updateBoardBackground() {
    if (typeof fabricCanvas === "undefined" || !fabricCanvas) return;

    const baseColor = resolveBaseColor();
    const lineStyle = resolveLineStyle();
    const lineColor = resolveLineColor();
    const container =
      document.getElementById("canvasWrapper") ||
      (fabricCanvas && fabricCanvas.wrapperEl);

    if (!container) return;

    if (typeof currentBgColor !== "undefined") {
      currentBgColor = baseColor;
    }

    fabricCanvas.backgroundColor = null;
    fabricCanvas.clearContext(fabricCanvas.contextContainer);

    if (!lineStyle || lineStyle === "none") {
      container.style.backgroundImage = "none";
      container.style.backgroundColor = baseColor;
      fabricCanvas.requestRenderAll();
      return;
    }

    const patternCanvas = document.createElement("canvas");
    const pctx = patternCanvas.getContext("2d");
    drawLinePattern(pctx, lineStyle, lineColor, baseColor);

    container.style.backgroundColor = "transparent";
    container.style.backgroundImage = "url(" + patternCanvas.toDataURL() + ")";
    container.style.backgroundRepeat = "repeat";

    fabricCanvas.requestRenderAll();
  }

  window.updateBoardBackground = updateBoardBackground;

  function bindBoardBackgroundControls() {
    bindBgPopupToggle();

    const bgSelect =
      typeof boardBgSelect !== "undefined" && boardBgSelect
        ? boardBgSelect
        : document.getElementById("boardBgSelect");
    const lineColorInput =
      typeof bgPatternColor !== "undefined" && bgPatternColor
        ? bgPatternColor
        : document.getElementById("bgPatternColor");
    const bgColorInput = document.getElementById("boardBgColor");
    const lineStyleSelect = document.getElementById("boardLineStyle");

    if (bgSelect && !bgSelect._iqraBgBound) {
      bgSelect._iqraBgBound = true;
      bgSelect.addEventListener("change", updateBoardBackground);
    }
    if (bgColorInput && !bgColorInput._iqraBgBound) {
      bgColorInput._iqraBgBound = true;
      bgColorInput.addEventListener("input", updateBoardBackground);
      bgColorInput.addEventListener("change", updateBoardBackground);
    }
    if (lineStyleSelect && !lineStyleSelect._iqraBgBound) {
      lineStyleSelect._iqraBgBound = true;
      lineStyleSelect.addEventListener("change", updateBoardBackground);
    }
    if (lineColorInput && !lineColorInput._iqraBgBound) {
      lineColorInput._iqraBgBound = true;
      lineColorInput.addEventListener("input", updateBoardBackground);
      lineColorInput.addEventListener("change", updateBoardBackground);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindBoardBackgroundControls);
  } else {
    bindBoardBackgroundControls();
  }
})();