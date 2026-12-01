(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const elements = {
    bgColor: $("bgColor"),
    bgHex: $("bgHex"),
    colorSwatch: $("colorSwatch"),
    densityMin: $("densityMin"),
    densityMax: $("densityMax"),
    densityMinValue: $("densityMinValue"),
    densityMaxValue: $("densityMaxValue"),
    opacityMin: $("opacityMin"),
    opacityMax: $("opacityMax"),
    opacityMinValue: $("opacityMinValue"),
    opacityMaxValue: $("opacityMaxValue"),
    canvasWidth: $("canvasWidth"),
    canvasHeight: $("canvasHeight"),
    grainSize: $("grainSize"),
    whitePreview: $("whitePreview"),
    mixedPreview: $("mixedPreview"),
    whiteDensity: $("whiteDensity"),
    mixedDensity: $("mixedDensity"),
    previewStatus: $("previewStatus"),
    generateBtn: $("generateBtn"),
    downloadBaseBtn: $("downloadBaseBtn"),
    toast: $("toast")
  };

  let currentSeeds = { white: 0, mixed: 0 };
  let toastTimer = 0;
  let renderTimer = 0;

  function randomSeed() {
    if (window.crypto && crypto.getRandomValues) {
      return crypto.getRandomValues(new Uint32Array(1))[0];
    }
    return Math.floor(Math.random() * 0xffffffff);
  }

  function mulberry32(seed) {
    return function () {
      let t = seed += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function parseHex(value) {
    const clean = String(value).trim().replace(/^#/, "");
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }

  function readConfig() {
    const bg = parseHex(elements.bgHex.value) || parseHex(elements.bgColor.value) || { r: 23, g: 15, b: 16 };
    const width = Math.max(256, Math.min(8192, Math.round(Number(elements.canvasWidth.value) || 4096)));
    const height = Math.max(256, Math.min(8192, Math.round(Number(elements.canvasHeight.value) || 4096)));
    const densityMin = Number(elements.densityMin.value) / 100;
    const densityMax = Number(elements.densityMax.value) / 100;
    const opacityMin = Number(elements.opacityMin.value) / 100;
    const opacityMax = Number(elements.opacityMax.value) / 100;
    return {
      bg,
      bgHex: `#${[bg.r, bg.g, bg.b].map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase()}`,
      width,
      height,
      densityMin,
      densityMax,
      opacityMin,
      opacityMax,
      grainSize: Number(elements.grainSize.value) || 1
    };
  }

  function syncRangePair(minEl, maxEl) {
    let min = Number(minEl.value);
    let max = Number(maxEl.value);
    if (min > max) {
      if (document.activeElement === minEl) maxEl.value = String(min);
      else minEl.value = String(max);
    }
  }

  function updateReadouts() {
    elements.densityMinValue.textContent = `${elements.densityMin.value}%`;
    elements.densityMaxValue.textContent = `${elements.densityMax.value}%`;
    elements.opacityMinValue.textContent = `${elements.opacityMin.value}%`;
    elements.opacityMaxValue.textContent = `${elements.opacityMax.value}%`;
    elements.colorSwatch.style.background = elements.bgColor.value;
  }

  function setStatus(message, busy = false) {
    elements.previewStatus.innerHTML = `<span class="status-dot" style="${busy ? "background:#d7ad82;box-shadow:0 0 12px rgba(215,173,130,.4)" : ""}"></span>${message}`;
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => elements.toast.classList.remove("show"), 2600);
  }

  function makeNoiseCanvas(width, height, config, seed, mode, composite = false) {
    const grain = config.grainSize;
    const gridWidth = Math.ceil(width / grain);
    const gridHeight = Math.ceil(height / grain);
    const rng = mulberry32(seed >>> 0);
    const density = config.densityMin + rng() * (config.densityMax - config.densityMin);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { alpha: !composite, willReadFrequently: false });
    const dataCanvas = grain === 1 ? null : document.createElement("canvas");
    if (dataCanvas) {
      dataCanvas.width = gridWidth;
      dataCanvas.height = gridHeight;
    }
    const dataCtx = dataCanvas
      ? dataCanvas.getContext("2d", { alpha: true, willReadFrequently: false })
      : ctx;
    const image = dataCtx.createImageData(gridWidth, gridHeight);
    const data = image.data;
    const bg = config.bg;

    for (let y = 0; y < gridHeight; y++) {
      for (let x = 0; x < gridWidth; x++) {
        const index = (y * gridWidth + x) * 4;
        const occupied = rng() < density;
        if (!occupied) {
          if (composite) {
            data[index] = bg.r;
            data[index + 1] = bg.g;
            data[index + 2] = bg.b;
            data[index + 3] = 255;
          } else {
            data[index] = 255;
            data[index + 1] = 255;
            data[index + 2] = 255;
            data[index + 3] = 0;
          }
          continue;
        }

        const alpha = config.opacityMin + rng() * (config.opacityMax - config.opacityMin);
        const a = Math.round(alpha * 255);
        const value = mode === "white" ? 255 : Math.floor(rng() * 256);

        if (composite) {
          const mix = a / 255;
          data[index] = Math.round(bg.r * (1 - mix) + value * mix);
          data[index + 1] = Math.round(bg.g * (1 - mix) + value * mix);
          data[index + 2] = Math.round(bg.b * (1 - mix) + value * mix);
          data[index + 3] = 255;
        } else {
          data[index] = value;
          data[index + 1] = value;
          data[index + 2] = value;
          data[index + 3] = a;
        }
      }
    }

    dataCtx.putImageData(image, 0, 0);
    if (dataCanvas) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(dataCanvas, 0, 0, width, height);
    }
    return { canvas, density };
  }

  function drawPreview(canvas, config, seed, mode) {
    const maxPreview = 960;
    const scale = Math.min(1, maxPreview / Math.max(config.width, config.height));
    const width = Math.max(1, Math.round(config.width * scale));
    const height = Math.max(1, Math.round(config.height * scale));
    const previewConfig = {
      ...config,
      grainSize: Math.max(1, Math.round(config.grainSize * scale))
    };
    const result = makeNoiseCanvas(width, height, previewConfig, seed, mode, true);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(result.canvas, 0, 0);
    return result.density;
  }

  function renderPreviews() {
    syncRangePair(elements.densityMin, elements.densityMax);
    syncRangePair(elements.opacityMin, elements.opacityMax);
    updateReadouts();

    const config = readConfig();
    elements.bgHex.value = config.bgHex;
    elements.bgColor.value = config.bgHex;
    elements.colorSwatch.style.background = config.bgHex;
    currentSeeds = { white: randomSeed(), mixed: randomSeed() };

    setStatus("正在生成预览", true);
    requestAnimationFrame(() => {
      try {
        const whiteDensity = drawPreview(elements.whitePreview, config, currentSeeds.white, "white");
        const mixedDensity = drawPreview(elements.mixedPreview, config, currentSeeds.mixed, "mixed");
        elements.whiteDensity.textContent = `${(whiteDensity * 100).toFixed(1)}%`;
        elements.mixedDensity.textContent = `${(mixedDensity * 100).toFixed(1)}%`;
        setStatus(`${config.width} × ${config.height} · 预览已更新`);
      } catch (error) {
        console.error(error);
        setStatus("预览生成失败");
        showToast("预览生成失败，请降低画布尺寸后重试。");
      }
    });
  }

  function scheduleRender() {
    window.clearTimeout(renderTimer);
    renderTimer = window.setTimeout(renderPreviews, 180);
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG 编码失败")), "image/png");
    });
  }

  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function exportImage(mode, composite) {
    const config = readConfig();
    const seed = currentSeeds[mode];
    const label = mode === "white" ? "white" : "mixed";
    const suffix = composite ? "composite" : "noise";
    const filename = `brain-noise-${label}-${suffix}-${config.width}x${config.height}.png`;
    const buttons = [...document.querySelectorAll(`[data-mode="${mode}"]`)];
    buttons.forEach(button => button.disabled = true);
    setStatus(`正在导出 ${config.width} × ${config.height}`, true);
    showToast("正在生成高清 PNG，请稍候…");

    try {
      await new Promise(resolve => setTimeout(resolve, 30));
      const result = makeNoiseCanvas(config.width, config.height, config, seed, mode, composite);
      const blob = await canvasToBlob(result.canvas);
      saveBlob(blob, filename);
      showToast(`已导出 ${filename}`);
      setStatus("导出完成");
    } catch (error) {
      console.error(error);
      showToast("导出失败，可能是画布尺寸过大或浏览器内存不足。");
      setStatus("导出失败");
    } finally {
      buttons.forEach(button => button.disabled = false);
    }
  }

  async function exportBase() {
    const config = readConfig();
    const canvas = document.createElement("canvas");
    canvas.width = config.width;
    canvas.height = config.height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = config.bgHex;
    ctx.fillRect(0, 0, config.width, config.height);
    try {
      const blob = await canvasToBlob(canvas);
      saveBlob(blob, `brain-noise-background-${config.width}x${config.height}.png`);
      showToast("背景 PNG 已导出");
    } catch (error) {
      console.error(error);
      showToast("背景 PNG 导出失败。");
    }
  }

  elements.bgColor.addEventListener("input", () => {
    elements.bgHex.value = elements.bgColor.value.toUpperCase();
    elements.colorSwatch.style.background = elements.bgColor.value;
    scheduleRender();
  });

  elements.bgHex.addEventListener("change", () => {
    const parsed = parseHex(elements.bgHex.value);
    if (!parsed) {
      elements.bgHex.value = elements.bgColor.value.toUpperCase();
      showToast("请输入有效的 HEX 颜色，例如 #170F10。");
      return;
    }
    const normalized = `#${elements.bgHex.value.trim().replace(/^#/, "").toUpperCase()}`;
    elements.bgHex.value = normalized;
    elements.bgColor.value = normalized;
    elements.colorSwatch.style.background = normalized;
    scheduleRender();
  });

  [
    elements.densityMin, elements.densityMax,
    elements.opacityMin, elements.opacityMax,
    elements.canvasWidth, elements.canvasHeight,
    elements.grainSize
  ].forEach(element => {
    element.addEventListener("input", () => {
      if (element === elements.densityMin || element === elements.densityMax) {
        syncRangePair(elements.densityMin, elements.densityMax);
      }
      if (element === elements.opacityMin || element === elements.opacityMax) {
        syncRangePair(elements.opacityMin, elements.opacityMax);
      }
      updateReadouts();
      scheduleRender();
    });
    element.addEventListener("change", scheduleRender);
  });

  elements.generateBtn.addEventListener("click", renderPreviews);
  elements.downloadBaseBtn.addEventListener("click", exportBase);

  document.querySelectorAll(".download-noise").forEach(button => {
    button.addEventListener("click", () => exportImage(button.dataset.mode, false));
  });
  document.querySelectorAll(".download-composite").forEach(button => {
    button.addEventListener("click", () => exportImage(button.dataset.mode, true));
  });

  updateReadouts();
  renderPreviews();
})();
