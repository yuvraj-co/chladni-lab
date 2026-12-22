/**
 * Chladni plate physics and eigenfunction math.
 * Pure, dependency-free module usable in both browser ES modules and Node tests.
 */

const PI = Math.PI;

/**
 * First several positive zeros α_{m,k} of the Bessel function J_m(x).
 * Indexed as BESSEL_ZEROS[m][k - 1] for m = 0..8, k = 1..6.
 */
export const BESSEL_ZEROS = [
  [2.4048, 5.5201, 8.6537, 11.7915, 14.9309, 18.0711],
  [3.8317, 7.0156, 10.1735, 13.3237, 16.4706, 19.6159],
  [5.1356, 8.4172, 11.6198, 14.796, 17.9598, 21.117],
  [6.3802, 9.761, 13.0152, 16.2235, 19.4094, 22.5827],
  [7.5883, 11.0647, 14.3725, 17.616, 20.8269, 24.019],
  [8.7715, 12.3386, 15.7002, 18.9801, 22.2178, 25.4303],
  [9.9361, 13.5893, 17.0038, 20.3208, 23.5861, 26.8202],
  [11.0864, 14.8213, 18.2876, 21.6415, 24.9349, 28.1912],
  [12.2251, 16.0378, 19.5545, 22.9452, 26.2668, 29.5457],
];

/**
 * Computes the Bessel function of the first kind J_m(x) via power series
 * for integer order m >= 0. Accurate for |x| <= 30.
 */
export function besselJ(m, x) {
  const order = Math.max(0, Math.round(m));
  if (x === 0) return order === 0 ? 1 : 0;

  const halfX = x * 0.5;
  // Compute initial term (x/2)^m / m!
  let term = 1;
  for (let i = 1; i <= order; i++) {
    term *= halfX / i;
  }

  let sum = term;
  const negQuarterX2 = -halfX * halfX;
  const maxIter = 48;

  for (let k = 1; k <= maxIter; k++) {
    term *= negQuarterX2 / (k * (k + order));
    sum += term;
    if (Math.abs(term) < 1e-12 * Math.max(1, Math.abs(sum))) break;
  }
  return sum;
}

/**
 * Returns the k-th positive zero α_{m,k} for a circular plate mode (m, k).
 */
export function getBesselZero(m, k) {
  const mi = Math.min(Math.max(0, Math.round(m)), BESSEL_ZEROS.length - 1);
  const ki = Math.min(Math.max(1, Math.round(k)), BESSEL_ZEROS[0].length) - 1;
  return BESSEL_ZEROS[mi][ki];
}

/**
 * Evaluates the standing wave displacement on a square Chladni plate.
 * Coordinates (x, y) are normalized to [-1, 1].
 *
 * Uses the classic Ritz/Chladni superposition:
 *   Z(x, y) = a * cos(nπx/2)cos(mπy/2) - b * cos(mπx/2)cos(nπy/2)
 * where a and b are controlled by `mix` in [0, 1] (0.5 = equal antisymmetric).
 */
export function squareWave(x, y, m, n, mix = 0.5) {
  const u = (x + 1) * 0.5; // [0, 1]
  const v = (y + 1) * 0.5; // [0, 1]
  const a = 1 - (mix - 0.5); // 0.5..1.5 scaled cleanly
  const b = 1 + (mix - 0.5);
  return (
    a * Math.cos(n * PI * u) * Math.cos(m * PI * v) -
    b * Math.cos(m * PI * u) * Math.cos(n * PI * v)
  );
}

/**
 * Evaluates the standing wave displacement on a circular Chladni plate.
 * Coordinates (x, y) are normalized to [-1, 1], with active disc radius 1.
 *
 *   Z(r, θ) = J_m(α_{m,n} * r) * cos(m * θ + phase)
 */
export function circularWave(x, y, m, n, mix = 0.5) {
  const r = Math.hypot(x, y);
  if (r > 1.001) return 1;
  const order = Math.min(Math.max(0, Math.round(m)), BESSEL_ZEROS.length - 1);
  const radialMode = Math.min(Math.max(1, Math.round(n)), BESSEL_ZEROS[0].length);
  const alpha = getBesselZero(order, radialMode);
  const theta = Math.atan2(y, x);
  const phase = (mix - 0.5) * PI;
  return besselJ(order, alpha * r) * Math.cos(order * theta + phase);
}

/**
 * Unified wave evaluator for the active plate geometry.
 */
export function evaluateField(x, y, params) {
  const { shape = "square", m = 3, n = 5, mix = 0.5 } = params;
  if (shape === "circular") {
    return circularWave(x, y, m, n, mix);
  }
  return squareWave(x, y, m, n, mix);
}

/**
 * Estimates the audible eigenfrequency (Hz) corresponding to mode (m, n).
 * For a thin square plate, f ∝ (m² + n²).
 * For a circular membrane/plate, f ∝ α_{m,n} (scaled nicely into musical range).
 */
export function modeFrequencyHz(params) {
  const { shape = "square", m = 3, n = 5, baseHz = 110 } = params;
  if (shape === "circular") {
    const alpha = getBesselZero(m, n);
    // Normalize against first zero (2.4048) and clamp for pleasant listening.
    const freq = baseHz * (alpha / 2.4048);
    return Math.min(Math.max(freq, 65), 1760);
  }
  const freq = baseHz * Math.sqrt(m * m + n * n) * 0.65;
  return Math.min(Math.max(freq, 65), 1760);
}

/**
 * Maps a frequency in Hz to the nearest equal-temperament musical note name.
 */
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export function frequencyToNote(freqHz) {
  if (!Number.isFinite(freqHz) || freqHz <= 0) return "—";
  const midi = Math.round(69 + 12 * Math.log2(freqHz / 440));
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}

/**
 * Finite-difference gradient of |Z(x, y)| pointing toward higher vibration
 * amplitude, so negating it directs sand grains toward nodal lines (Z = 0).
 */
export function fieldGradient(x, y, params, eps = 0.008) {
  const center = Math.abs(evaluateField(x, y, params));
  const dx = Math.abs(evaluateField(x + eps, y, params)) - Math.abs(evaluateField(x - eps, y, params));
  const dy = Math.abs(evaluateField(x, y + eps, params)) - Math.abs(evaluateField(x, y - eps, params));
  const inv = 1 / (2 * eps);
  return { absVal: center, gx: dx * inv, gy: dy * inv };
}
