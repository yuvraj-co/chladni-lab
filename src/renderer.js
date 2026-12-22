/**
 * High-DPI Canvas 2D renderer and typed-array particle engine for Chladni plates.
 * Uses a fast stochastic walk toward nodal lines (|Z(x,y)| -> 0) combined with
 * gentle gradient drift so particles settle crisply onto delicate acoustic patterns
 * while remaining responsive to live mode changes and pointer impulses.
 */

import { evaluateField } from "./physics.js";

const MAX_PARTICLES = 24000;

export class ChladniRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Typed arrays for zero-GC particle simulation
    this.px = new Float32Array(MAX_PARTICLES);
    this.py = new Float32Array(MAX_PARTICLES);
    this.pvx = new Float32Array(MAX_PARTICLES);
    this.pvy = new Float32Array(MAX_PARTICLES);
    this.sizeSeed = new Float32Array(MAX_PARTICLES);

    this.particleCount = 14000;
    this.width = 640;
    this.height = 640;
    this.plateSize = 560;
    this.plateOriginX = 40;
    this.plateOriginY = 40;

    // Offscreen cached plate surface + optional nodal overlay
    this.plateCache = document.createElement("canvas");
    this.overlayCache = document.createElement("canvas");
    this.overlayKey = "";
    this.plateKey = "";

    // Scratch pixel buffer for fast particle blitting on crisp dark plate
    this.scatter("square");
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const padding = Math.max(20, Math.min(w, h) * 0.06);
    this.plateSize = Math.max(200, Math.min(w, h) - padding * 2);
    this.plateOriginX = (w - this.plateSize) * 0.5;
    this.plateOriginY = (h - this.plateSize) * 0.5;

    this.plateKey = "";
    this.overlayKey = "";
  }

  scatter(shape = "square") {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (shape === "circular") {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.sqrt(Math.random()) * 0.96;
        this.px[i] = Math.cos(angle) * radius;
        this.py[i] = Math.sin(angle) * radius;
      } else {
        this.px[i] = (Math.random() * 2 - 1) * 0.96;
        this.py[i] = (Math.random() * 2 - 1) * 0.96;
      }
      this.pvx[i] = 0;
      this.pvy[i] = 0;
      this.sizeSeed[i] = Math.random();
    }
  }

  /**
   * Adds a localized radial scatter impulse at normalized plate coordinates (nx, ny).
   */
  applyImpulse(nx, ny, strength = 0.09, radius = 0.24) {
    const r2 = radius * radius;
    for (let i = 0; i < this.particleCount; i++) {
      const dx = this.px[i] - nx;
      const dy = this.py[i] - ny;
      const d2 = dx * dx + dy * dy;
      if (d2 < r2 && d2 > 1e-6) {
        const dist = Math.sqrt(d2);
        const falloff = 1 - dist / radius;
        const push = falloff * falloff * strength;
        this.pvx[i] += (dx / dist) * push + (Math.random() - 0.5) * push * 0.3;
        this.pvy[i] += (dy / dist) * push + (Math.random() - 0.5) * push * 0.3;
      }
    }
  }

  clientToNormalized(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const nx = ((x - this.plateOriginX) / this.plateSize) * 2 - 1;
    const ny = ((y - this.plateOriginY) / this.plateSize) * 2 - 1;
    return { nx, ny };
  }

  _buildPlateCache(shape) {
    const key = `${shape}-${Math.round(this.plateSize)}-${this.dpr}`;
    if (this.plateKey === key) return;
    this.plateKey = key;

    const size = Math.max(1, Math.round(this.plateSize));
    const pad = 28;
    const cw = size + pad * 2;
    const ch = size + pad * 2;
    this.plateCache.width = Math.round(cw * this.dpr);
    this.plateCache.height = Math.round(ch * this.dpr);

    const ctx = this.plateCache.getContext("2d");
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    ctx.save();
    ctx.translate(pad, pad);

    // Subtle grounded drop shadow
    ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;

    if (shape === "circular") {
      ctx.beginPath();
      ctx.arc(size * 0.5, size * 0.5, size * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = "#16191e";
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(pad, pad);
      ctx.beginPath();
      ctx.arc(size * 0.5, size * 0.5, size * 0.5, 0, Math.PI * 2);
      ctx.clip();
    } else {
      this._roundRect(ctx, 0, 0, size, size, 12);
      ctx.fillStyle = "#16191e";
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(pad, pad);
      this._roundRect(ctx, 0, 0, size, size, 12);
      ctx.clip();
    }

    // Anodized radial metal sheen
    const grad = ctx.createRadialGradient(
      size * 0.36,
      size * 0.28,
      size * 0.04,
      size * 0.5,
      size * 0.5,
      size * 0.72
    );
    grad.addColorStop(0, "#242830");
    grad.addColorStop(0.45, "#191c22");
    grad.addColorStop(1, "#111317");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Fine brushed metal horizontal grain
    ctx.strokeStyle = "rgba(255, 255, 255, 0.014)";
    ctx.lineWidth = 1;
    for (let y = 0; y < size; y += 3) {
      if ((y * 17) % 5 < 2) continue;
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(size, y + 0.5);
      ctx.stroke();
    }

    // Subtle calibration hairlines around rim
    ctx.strokeStyle = "rgba(240, 237, 230, 0.08)";
    ctx.lineWidth = 1;
    if (shape === "circular") {
      const cx = size * 0.5;
      const cy = size * 0.5;
      const rOuter = size * 0.49;
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const len = i % 9 === 0 ? 10 : i % 3 === 0 ? 6 : 3.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
        ctx.lineTo(cx + Math.cos(a) * (rOuter - len), cy + Math.sin(a) * (rOuter - len));
        ctx.stroke();
      }
    } else {
      const steps = 20;
      for (let i = 1; i < steps; i++) {
        const pos = (i / steps) * size;
        const len = i === steps / 2 ? 12 : i % 5 === 0 ? 7 : 4;
        ctx.beginPath();
        ctx.moveTo(pos, 4);
        ctx.lineTo(pos, 4 + len);
        ctx.moveTo(pos, size - 4);
        ctx.lineTo(pos, size - 4 - len);
        ctx.moveTo(4, pos);
        ctx.lineTo(4 + len, pos);
        ctx.moveTo(size - 4, pos);
        ctx.lineTo(size - 4 - len, pos);
        ctx.stroke();
      }
    }

    // Center driver brass collar mark (very subtle)
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(212, 155, 75, 0.28)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(212, 155, 75, 0.35)";
    ctx.fill();

    // Rim bevel highlight
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 1.5;
    if (shape === "circular") {
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.5 - 0.75, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      this._roundRect(ctx, 0.75, 0.75, size - 1.5, size - 1.5, 11.5);
      ctx.stroke();
    }

    // Corner mounting bolts on square plate
    if (shape === "square") {
      const inset = 16;
      const corners = [
        [inset, inset],
        [size - inset, inset],
        [inset, size - inset],
        [size - inset, size - inset],
      ];
      for (const [bx, by] of corners) {
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = "#262b33";
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _buildOverlayCache(params) {
    const { shape, m, n, mix } = params;
    const key = `${shape}-${m}-${n}-${mix.toFixed(3)}`;
    if (this.overlayKey === key) return;
    this.overlayKey = key;

    const res = 180;
    this.overlayCache.width = res;
    this.overlayCache.height = res;
    const ctx = this.overlayCache.getContext("2d");
    const img = ctx.createImageData(res, res);
    const data = img.data;

    for (let y = 0; y < res; y++) {
      const ny = (y / (res - 1)) * 2 - 1;
      for (let x = 0; x < res; x++) {
        const nx = (x / (res - 1)) * 2 - 1;
        const idx = (y * res + x) * 4;
        if (shape === "circular" && nx * nx + ny * ny > 1) {
          data[idx + 3] = 0;
          continue;
        }
        const z = evaluateField(nx, ny, params);
        const absZ = Math.abs(z);
        // Highlight nodal lines (absZ close to 0) softly in warm amber
        const nodal = Math.exp(-absZ * 10);
        const ridge = Math.min(1, absZ * 0.65);

        data[idx] = Math.round(212 * nodal + 60 * ridge);
        data[idx + 1] = Math.round(155 * nodal + 68 * ridge);
        data[idx + 2] = Math.round(75 * nodal + 82 * ridge);
        data[idx + 3] = Math.round(nodal * 95 + ridge * 26);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  step(params, drive = 0.7, active = true) {
    const count = this.particleCount;
    const shape = params.shape;
    const isCircular = shape === "circular";
    const amp = active ? 0.004 + drive * 0.022 : 0.0004;
    const damping = 0.74;
    const eps = 0.008;

    for (let i = 0; i < count; i++) {
      let x = this.px[i];
      let y = this.py[i];
      let vx = this.pvx[i] * damping;
      let vy = this.pvy[i] * damping;

      // Evaluate local vibration amplitude
      const val = evaluateField(x, y, params);
      const absVal = Math.abs(val);

      if (active) {
        // Stochastic vibration bounce proportional to local antinode amplitude
        const shake = Math.min(1.4, absVal) * amp;
        const angle = Math.random() * Math.PI * 2;
        const stepLen = shake * (0.35 + Math.random() * 0.9);
        vx += Math.cos(angle) * stepLen;
        vy += Math.sin(angle) * stepLen;

        // Subtle deterministic drift down |Z| gradient so crisp lines form fast
        if (absVal > 0.025) {
          const dx = Math.abs(evaluateField(x + eps, y, params)) - absVal;
          const dy = Math.abs(evaluateField(x, y + eps, params)) - absVal;
          const drift = 0.011 * (0.4 + drive * 0.8);
          vx -= Math.sign(dx) * drift * Math.min(1, Math.abs(dx) * 14);
          vy -= Math.sign(dy) * drift * Math.min(1, Math.abs(dy) * 14);
        }
      }

      x += vx;
      y += vy;

      // Keep grains cleanly inside plate boundaries
      if (isCircular) {
        const r2 = x * x + y * y;
        if (r2 > 0.975 * 0.975) {
          const r = Math.sqrt(r2);
          x = (x / r) * (0.94 - Math.random() * 0.06);
          y = (y / r) * (0.94 - Math.random() * 0.06);
          vx *= -0.3;
          vy *= -0.3;
        }
      } else {
        if (x < -0.975 || x > 0.975) {
          x = Math.sign(x) * (0.95 - Math.random() * 0.05);
          vx *= -0.35;
        }
        if (y < -0.975 || y > 0.975) {
          y = Math.sign(y) * (0.95 - Math.random() * 0.05);
          vy *= -0.35;
        }
      }

      this.px[i] = x;
      this.py[i] = y;
      this.pvx[i] = vx;
      this.pvy[i] = vy;
    }
  }

  render(params, options) {
    const { showOverlay = false, palette, pointer } = options;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const size = this.plateSize;
    const ox = this.plateOriginX;
    const oy = this.plateOriginY;

    // Backdrop
    ctx.fillStyle = "#0e1013";
    ctx.fillRect(0, 0, w, h);

    // Very soft ambient desk vignette
    const bgGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.45,
      size * 0.15,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    bgGrad.addColorStop(0, "#15181d");
    bgGrad.addColorStop(1, "#0b0c0f");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Draw cached anodized metal plate
    this._buildPlateCache(params.shape);
    ctx.drawImage(this.plateCache, ox - 28, oy - 28, size + 56, size + 56);

    // Optional nodal contour heatmap overlay
    if (showOverlay) {
      this._buildOverlayCache(params);
      ctx.save();
      if (params.shape === "circular") {
        ctx.beginPath();
        ctx.arc(ox + size * 0.5, oy + size * 0.5, size * 0.5, 0, Math.PI * 2);
        ctx.clip();
      } else {
        this._roundRect(ctx, ox, oy, size, size, 12);
        ctx.clip();
      }
      ctx.globalCompositeOperation = "screen";
      ctx.drawImage(this.overlayCache, ox, oy, size, size);
      ctx.restore();
    }

    // Draw sand particles
    const half = size * 0.5;
    const cx = ox + half;
    const cy = oy + half;
    const [r, g, b] = palette.rgb;

    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.84)`;
    const count = this.particleCount;
    for (let i = 0; i < count; i++) {
      const sx = cx + this.px[i] * half;
      const sy = cy + this.py[i] * half;
      const s = this.sizeSeed[i] > 0.78 ? 1.85 : 1.25;
      ctx.fillRect(sx, sy, s, s);
    }

    // Brighter core highlights on a subset for tactile silica sparkle
    ctx.fillStyle = `rgba(255, 250, 240, 0.5)`;
    const step = 6;
    for (let i = 0; i < count; i += step) {
      const sx = cx + this.px[i] * half;
      const sy = cy + this.py[i] * half;
      ctx.fillRect(sx, sy, 1, 1);
    }

    // Subtle pointer ring when hovering/dragging on plate
    if (pointer && pointer.inside) {
      const px = cx + pointer.nx * half;
      const py = cy + pointer.ny * half;
      ctx.beginPath();
      ctx.arc(px, py, pointer.down ? 26 : 16, 0, Math.PI * 2);
      ctx.strokeStyle = pointer.down
        ? "rgba(212, 155, 75, 0.55)"
        : "rgba(240, 237, 230, 0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  exportPNG(filename = "chladni-pattern.png") {
    const link = document.createElement("a");
    link.download = filename;
    link.href = this.canvas.toDataURL("image/png");
    link.click();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
