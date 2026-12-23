/**
 * 量化线场引擎
 * 把标记（文字或图片）采样成网格，亮度量化为四档竖线（1 / 2 / 3 / 4 px）。
 * 只允许离散四档，不做渐变；画布缓慢漂移，hover 给一次带衰减的弹簧位移。
 */
(function (global) {
  "use strict";

  const WEIGHTS = Object.freeze([1, 2, 3, 4]);
  const MARGIN = 24;            // 离屏缓冲，保证漂移与弹簧位移不露边
  const COL_STEP = 12;          // 列间距
  const ROW_STEP = 20;          // 行间距
  const SEGMENT_GAP = 8;        // 段间留白
  const SPRING_STIFFNESS = 180;
  const SPRING_DAMPING = 14;
  const SPRING_IMPULSE = 240;   // 速度冲量，对应约 8px 峰值位移
  const MAX_SPRING = 8;

  const motionQuery = global.matchMedia?.("(prefers-reduced-motion: reduce)");
  const states = new Map();
  let started = false;

  function prefersReducedMotion() {
    return Boolean(motionQuery?.matches);
  }

  /** 亮度量化到四档：不允许连续线宽 */
  function quantize(luma) {
    return Math.min(3, Math.max(0, Math.floor(luma / 64)));
  }

  /** 从图片采样亮度；跨域或无法读取时返回 null 以回退文字标记 */
  function sampleImage(img, width, height) {
    if (!img || !img.complete || !img.naturalWidth) return null;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(width));
      canvas.height = Math.max(1, Math.floor(height));
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return ctx.getImageData(0, 0, canvas.width, canvas.height);
    } catch (_) {
      return null; // tainted canvas（如 file:// 直接打开）时安全降级
    }
  }

  /** 取一个网格单元的平均亮度（0 = 黑，255 = 白） */
  function cellLuma(data, x0, y0, x1, y1) {
    const { width, height, data: pixels } = data;
    const startX = Math.max(0, Math.floor(x0));
    const endX = Math.min(width, Math.ceil(x1));
    const startY = Math.max(0, Math.floor(y0));
    const endY = Math.min(height, Math.ceil(y1));
    const stepX = Math.max(1, Math.floor((endX - startX) / 4));
    const stepY = Math.max(1, Math.floor((endY - startY) / 4));
    let total = 0;
    let max = 0;
    let count = 0;
    for (let y = startY; y < endY; y += stepY) {
      for (let x = startX; x < endX; x += stepX) {
        const i = (y * width + x) * 4;
        const luma = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        total += luma;
        if (luma > max) max = luma;
        count += 1;
      }
    }
    return count ? 0.45 * (total / count) + 0.55 * max : 255;
  }

  /** 构建离屏线场画布并挂到状态上 */
  function buildField(state) {
    const { host, canvas } = state;
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    const totalW = width + MARGIN * 2;
    const totalH = height + MARGIN * 2;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const offscreen = document.createElement("canvas");
    offscreen.width = Math.floor(totalW * dpr);
    offscreen.height = Math.floor(totalH * dpr);
    const ctx = offscreen.getContext("2d");
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = Math.floor(totalW);
    sampleCanvas.height = Math.floor(totalH);
    const sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx || !sampleCtx) return;

    // 根据实际 DOM 尺寸等比缩放采样源，不做裁切
    const mark = host.dataset.mark || "LUSX";
    let data = state.image ? sampleImage(state.image, sampleCanvas.width, sampleCanvas.height) : null;
    if (!data) {
      sampleCtx.fillStyle = "#000000";
      sampleCtx.fillRect(0, 0, sampleCanvas.width, sampleCanvas.height);
      sampleCtx.fillStyle = "#ffffff";
      sampleCtx.textAlign = "center";
      sampleCtx.textBaseline = "middle";
      const fontSize = Math.min(sampleCanvas.width * 0.34, sampleCanvas.height * 0.62);
      sampleCtx.font = `400 ${fontSize}px Georgia, serif`;
      sampleCtx.lineWidth = 8;
      sampleCtx.strokeStyle = "#ffffff";
      sampleCtx.strokeText(mark, sampleCanvas.width / 2, sampleCanvas.height / 2);
      sampleCtx.fillText(mark, sampleCanvas.width / 2, sampleCanvas.height / 2);
      data = sampleCtx.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height);
    }

    const lineColor =
      getComputedStyle(host).getPropertyValue("--line-color").trim() || "#202220";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, totalW, totalH);
    ctx.strokeStyle = lineColor;
    ctx.lineCap = "butt";

    const cols = Math.ceil(totalW / COL_STEP);
    const rows = Math.ceil(totalH / ROW_STEP);
    const segHeight = ROW_STEP - SEGMENT_GAP;
    for (let col = 0; col < cols; col += 1) {
      const x0 = col * COL_STEP;
      const x = x0 + COL_STEP / 2;
      for (let row = 0; row < rows; row += 1) {
        const y0 = row * ROW_STEP;
        const luma = cellLuma(data, x0, y0, x0 + COL_STEP, y0 + ROW_STEP);
        ctx.lineWidth = WEIGHTS[quantize(luma)];
        const y = y0 + SEGMENT_GAP / 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + segHeight);
        ctx.stroke();
      }
    }

    state.offscreen = offscreen;
    state.dpr = dpr;
    state.totalW = totalW;
    state.totalH = totalH;
    draw(state);
  }

  function draw(state) {
    const { canvas, ctx } = state;
    if (!ctx || !state.offscreen) return;
    const { dpr, totalW, totalH } = state;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    ctx.drawImage(
      state.offscreen,
      -MARGIN + state.driftX + state.springX,
      -MARGIN + state.driftY + state.springY,
      totalW,
      totalH
    );
  }

  function tick(now) {
    states.forEach((state) => {
      if (prefersReducedMotion()) return;
      const t = now * 0.001 + state.phase;
      state.driftX = Math.cos(t * 0.22) * 3;
      state.driftY = Math.sin(t * 0.35) * 5;

      const accel = -SPRING_STIFFNESS * state.springX - SPRING_DAMPING * state.springV;
      state.springV += accel * (1 / 60);
      state.springX = Math.max(-MAX_SPRING, Math.min(MAX_SPRING, state.springX + state.springV * (1 / 60)));
      if (Math.abs(state.springX) < 0.01 && Math.abs(state.springV) < 0.01) {
        state.springX = 0;
        state.springV = 0;
      }
      draw(state);
    });
    if (started) global.requestAnimationFrame(tick);
  }

  function impulse(state) {
    if (prefersReducedMotion()) return;
    state.springV += SPRING_IMPULSE;
    if (Math.abs(state.springV) > 420) state.springV = 420;
  }

  function createState(host) {
    const canvas = host.querySelector(":scope > .linefield-canvas");
    if (!canvas) return null;
    let ctx = null;
    try {
      ctx = canvas.getContext("2d");
    } catch (_) {
      return null;
    }
    if (!ctx) return null;

    const state = {
      host,
      canvas,
      ctx,
      image: null,
      offscreen: null,
      dpr: 1,
      totalW: 0,
      totalH: 0,
      driftX: 0,
      driftY: 0,
      springX: 0,
      springV: 0,
      phase: Math.random() * Math.PI * 2
    };
    states.set(host, state);

    host.addEventListener("pointerenter", () => impulse(state));
    host.addEventListener("focusin", () => impulse(state));

    if (global.ResizeObserver) {
      const ro = new ResizeObserver(() => buildField(state));
      ro.observe(host);
    } else {
      global.addEventListener("resize", () => buildField(state));
    }

    buildField(state);
    return state;
  }

  function init(root = document) {
    const hosts = root.querySelectorAll("[data-linefield]");
    hosts.forEach((host) => {
      if (states.has(host)) return;
      createState(host);
    });
    if (!started && hosts.length && !prefersReducedMotion()) {
      started = true;
      global.requestAnimationFrame(tick);
    }
  }

  /** 更换采样来源（例如关于页轮播切换照片） */
  function setSource(host, image) {
    const state = states.get(host) || createState(host);
    if (!state) return;
    state.image = image || null;
    buildField(state);
  }

  global.LineField = Object.freeze({ init, setSource, WEIGHTS });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => init());
  } else {
    init();
  }
})(window);
