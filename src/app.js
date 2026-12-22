/**
 * Chladni Lab application controller.
 * Connects the physics engine, Web Audio synthesizer, particle renderer,
 * preset browser, keyboard shortcuts, and morph sweep mode.
 */

import { modeFrequencyHz, frequencyToNote } from "./physics.js";
import { SQUARE_PRESETS, CIRCULAR_PRESETS, SAND_PALETTES } from "./presets.js";
import { ChladniAudio } from "./audio.js";
import { ChladniRenderer } from "./renderer.js";

const state = {
  shape: "square",
  m: 3,
  n: 5,
  mix: 0.5,
  drive: 0.72,
  particles: 14000,
  showOverlay: false,
  sweep: false,
  paletteId: "quartz",
  activePresetId: "cathedral",
  paused: false,
  sweepTimer: 0,
};

const pointer = {
  inside: false,
  down: false,
  nx: 0,
  ny: 0,
};

const els = {
  canvas: document.getElementById("chladni-canvas"),
  freqValue: document.getElementById("readout-freq"),
  noteValue: document.getElementById("readout-note"),
  modeValue: document.getElementById("readout-mode"),
  shapeSquare: document.getElementById("shape-square"),
  shapeCircular: document.getElementById("shape-circular"),
  sliderM: document.getElementById("slider-m"),
  sliderN: document.getElementById("slider-n"),
  sliderMix: document.getElementById("slider-mix"),
  sliderDrive: document.getElementById("slider-drive"),
  sliderParticles: document.getElementById("slider-particles"),
  valM: document.getElementById("val-m"),
  valN: document.getElementById("val-n"),
  valMix: document.getElementById("val-mix"),
  valDrive: document.getElementById("val-drive"),
  valParticles: document.getElementById("val-particles"),
  labelM: document.getElementById("label-m"),
  labelN: document.getElementById("label-n"),
  labelMix: document.getElementById("label-mix"),
  presetGrid: document.getElementById("preset-grid"),
  paletteRow: document.getElementById("palette-row"),
  btnAudio: document.getElementById("btn-audio"),
  btnScatter: document.getElementById("btn-scatter"),
  btnSweep: document.getElementById("btn-sweep"),
  btnOverlay: document.getElementById("btn-overlay"),
  btnRandom: document.getElementById("btn-random"),
  btnExport: document.getElementById("btn-export"),
  formulaText: document.getElementById("formula-text"),
};

const renderer = new ChladniRenderer(els.canvas);
const audio = new ChladniAudio();

function getPresets() {
  return state.shape === "circular" ? CIRCULAR_PRESETS : SQUARE_PRESETS;
}

function getPalette() {
  return SAND_PALETTES.find((p) => p.id === state.paletteId) || SAND_PALETTES[0];
}

function syncUI() {
  const isCirc = state.shape === "circular";

  els.shapeSquare.classList.toggle("active", !isCirc);
  els.shapeCircular.classList.toggle("active", isCirc);
  els.shapeSquare.setAttribute("aria-pressed", String(!isCirc));
  els.shapeCircular.setAttribute("aria-pressed", String(isCirc));

  els.sliderM.min = isCirc ? "0" : "1";
  els.sliderM.max = isCirc ? "8" : "12";
  els.sliderN.min = "1";
  els.sliderN.max = isCirc ? "6" : "12";

  els.labelM.textContent = isCirc ? "Angular order m" : "Mode index m";
  els.labelN.textContent = isCirc ? "Radial ring k" : "Mode index n";
  els.labelMix.textContent = isCirc ? "Phase rotation" : "Superposition mix";

  els.sliderM.value = String(state.m);
  els.sliderN.value = String(state.n);
  els.sliderMix.value = String(state.mix);
  els.sliderDrive.value = String(state.drive);
  els.sliderParticles.value = String(state.particles);

  els.valM.textContent = String(state.m);
  els.valN.textContent = String(state.n);
  els.valMix.textContent = isCirc
    ? `${Math.round((state.mix - 0.5) * 180)}°`
    : `${Math.round(state.mix * 100)}%`;
  els.valDrive.textContent = `${Math.round(state.drive * 100)}%`;
  els.valParticles.textContent = `${(state.particles / 1000).toFixed(0)}k`;

  const freq = modeFrequencyHz(state);
  els.freqValue.textContent = freq.toFixed(1);
  els.noteValue.textContent = frequencyToNote(freq);
  els.modeValue.textContent = `(${state.m}, ${state.n})`;

  els.formulaText.textContent = isCirc
    ? "Z(r, θ) = Jₘ(αₘₖ · r) cos(mθ + φ)"
    : "Z(x, y) = a·cos(nπx)cos(mπy) − b·cos(mπx)cos(nπy)";

  els.btnOverlay.classList.toggle("active", state.showOverlay);
  els.btnOverlay.setAttribute("aria-pressed", String(state.showOverlay));
  els.btnSweep.classList.toggle("active", state.sweep);
  els.btnSweep.setAttribute("aria-pressed", String(state.sweep));

  renderer.particleCount = state.particles;
  audio.update(freq, state.drive, state.mix);

  renderPresets();
  renderPalettes();
}

function renderPresets() {
  const presets = getPresets();
  els.presetGrid.innerHTML = "";
  for (const preset of presets) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-chip" + (state.activePresetId === preset.id ? " active" : "");
    btn.dataset.presetId = preset.id;
    btn.innerHTML = `<span class="preset-name">${preset.name}</span><span class="preset-mode">${preset.m},${preset.n}</span>`;
    btn.addEventListener("click", () => applyPreset(preset));
    els.presetGrid.appendChild(btn);
  }
}

function renderPalettes() {
  els.paletteRow.innerHTML = "";
  for (const pal of SAND_PALETTES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch-btn" + (state.paletteId === pal.id ? " active" : "");
    btn.title = pal.label;
    btn.setAttribute("aria-label", `${pal.label} sand`);
    btn.innerHTML = `<span class="swatch-dot" style="background:${pal.bg}"></span><span>${pal.label}</span>`;
    btn.addEventListener("click", () => {
      state.paletteId = pal.id;
      renderPalettes();
    });
    els.paletteRow.appendChild(btn);
  }
}

function applyPreset(preset) {
  state.shape = preset.shape;
  state.m = preset.m;
  state.n = preset.n;
  state.mix = preset.mix;
  state.activePresetId = preset.id;
  syncUI();
  audio.pluck(modeFrequencyHz(state));
}

function switchShape(shape) {
  if (state.shape === shape) return;
  state.shape = shape;
  const presets = getPresets();
  const initial = presets[2] || presets[0];
  state.m = initial.m;
  state.n = initial.n;
  state.mix = initial.mix;
  state.activePresetId = initial.id;
  renderer.scatter(shape);
  syncUI();
}

function randomizeMode() {
  const isCirc = state.shape === "circular";
  if (isCirc) {
    state.m = Math.floor(Math.random() * 8);
    state.n = 1 + Math.floor(Math.random() * 5);
  } else {
    let m = 1 + Math.floor(Math.random() * 8);
    let n = 1 + Math.floor(Math.random() * 10);
    if (m === n) n = (n % 10) + 1;
    state.m = m;
    state.n = n;
  }
  state.mix = Number((0.25 + Math.random() * 0.5).toFixed(2));
  state.activePresetId = null;
  syncUI();
  audio.pluck(modeFrequencyHz(state));
}

function bindEvents() {
  window.addEventListener("resize", () => renderer.resize());

  els.shapeSquare.addEventListener("click", () => switchShape("square"));
  els.shapeCircular.addEventListener("click", () => switchShape("circular"));

  els.sliderM.addEventListener("input", () => {
    state.m = Number(els.sliderM.value);
    state.activePresetId = null;
    syncUI();
  });

  els.sliderN.addEventListener("input", () => {
    state.n = Number(els.sliderN.value);
    state.activePresetId = null;
    syncUI();
  });

  els.sliderMix.addEventListener("input", () => {
    state.mix = Number(els.sliderMix.value);
    state.activePresetId = null;
    syncUI();
  });

  els.sliderDrive.addEventListener("input", () => {
    state.drive = Number(els.sliderDrive.value);
    syncUI();
  });

  els.sliderParticles.addEventListener("input", () => {
    state.particles = Number(els.sliderParticles.value);
    syncUI();
  });

  els.btnAudio.addEventListener("click", async () => {
    try {
      const enabled = await audio.toggle(modeFrequencyHz(state), state.drive);
      els.btnAudio.classList.toggle("active", enabled);
      els.btnAudio.setAttribute("aria-pressed", String(enabled));
      els.btnAudio.querySelector(".btn-label").textContent = enabled ? "Tone On" : "Tone Off";
    } catch {
      els.btnAudio.querySelector(".btn-label").textContent = "Unavailable";
    }
  });

  els.btnScatter.addEventListener("click", () => {
    renderer.scatter(state.shape);
    audio.pluck(modeFrequencyHz(state));
  });

  els.btnSweep.addEventListener("click", () => {
    state.sweep = !state.sweep;
    state.sweepTimer = 0;
    syncUI();
  });

  els.btnOverlay.addEventListener("click", () => {
    state.showOverlay = !state.showOverlay;
    syncUI();
  });

  els.btnRandom.addEventListener("click", () => randomizeMode());

  els.btnExport.addEventListener("click", () => {
    const filename = `chladni-${state.shape}-${state.m}x${state.n}.png`;
    renderer.exportPNG(filename);
  });

  // Direct pointer interaction: click/drag on the plate to scatter sand like a bow touch
  els.canvas.addEventListener("pointerenter", () => {
    pointer.inside = true;
  });
  els.canvas.addEventListener("pointerleave", () => {
    pointer.inside = false;
    pointer.down = false;
  });
  els.canvas.addEventListener("pointerdown", (e) => {
    pointer.down = true;
    const pos = renderer.clientToNormalized(e.clientX, e.clientY);
    pointer.nx = pos.nx;
    pointer.ny = pos.ny;
    renderer.applyImpulse(pos.nx, pos.ny, 0.14, 0.28);
    audio.pluck(modeFrequencyHz(state));
  });
  els.canvas.addEventListener("pointermove", (e) => {
    const pos = renderer.clientToNormalized(e.clientX, e.clientY);
    pointer.nx = pos.nx;
    pointer.ny = pos.ny;
    if (pointer.down) {
      renderer.applyImpulse(pos.nx, pos.ny, 0.08, 0.22);
    }
  });
  window.addEventListener("pointerup", () => {
    pointer.down = false;
  });

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (e.code === "Space") {
      e.preventDefault();
      renderer.scatter(state.shape);
    } else if (e.key.toLowerCase() === "a") {
      els.btnAudio.click();
    } else if (e.key.toLowerCase() === "m") {
      els.btnSweep.click();
    } else if (e.key.toLowerCase() === "n") {
      els.btnOverlay.click();
    } else if (e.key.toLowerCase() === "r") {
      randomizeMode();
    }
  });
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) * 0.001);
  lastTime = now;

  if (state.sweep) {
    state.sweepTimer += dt;
    if (state.sweepTimer > 4.2) {
      state.sweepTimer = 0;
      const presets = getPresets();
      const idx = presets.findIndex((p) => p.id === state.activePresetId);
      const next = presets[(idx + 1) % presets.length];
      state.m = next.m;
      state.n = next.n;
      state.mix = next.mix;
      state.activePresetId = next.id;
      syncUI();
    }
  }

  renderer.step(state, state.drive, !state.paused);
  renderer.render(state, {
    showOverlay: state.showOverlay,
    palette: getPalette(),
    pointer,
  });

  requestAnimationFrame(frame);
}

// Initialize
renderer.resize();
bindEvents();
syncUI();
requestAnimationFrame(frame);
