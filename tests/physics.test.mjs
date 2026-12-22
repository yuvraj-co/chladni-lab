import test from "node:test";
import assert from "node:assert/strict";
import {
  besselJ,
  getBesselZero,
  squareWave,
  circularWave,
  modeFrequencyHz,
  frequencyToNote,
  fieldGradient,
} from "../src/physics.js";

test("besselJ matches known reference values", () => {
  assert.ok(Math.abs(besselJ(0, 0) - 1) < 1e-10);
  assert.ok(Math.abs(besselJ(1, 0)) < 1e-10);
  // First zeros of J_0 and J_1
  assert.ok(Math.abs(besselJ(0, 2.4048255577)) < 1e-4);
  assert.ok(Math.abs(besselJ(1, 3.8317059702)) < 1e-4);
  // Known value J_2(2) ≈ 0.352834
  assert.ok(Math.abs(besselJ(2, 2) - 0.352834) < 1e-5);
});

test("squareWave vanishes on equal-index diagonal when mix=0.5", () => {
  const val = squareWave(0.2, 0.2, 3, 5, 0.5);
  assert.ok(Math.abs(val) < 1e-10, `expected diagonal node, got ${val}`);
});

test("circularWave vanishes on boundary rim at Bessel zero", () => {
  const alpha = getBesselZero(2, 2);
  assert.ok(Math.abs(besselJ(2, alpha)) < 1e-3);
  const rimVal = circularWave(1, 0, 2, 2, 0.5);
  assert.ok(Math.abs(rimVal) < 1e-3, `expected boundary node, got ${rimVal}`);
});

test("modeFrequencyHz increases with mode indices and stays clamped", () => {
  const low = modeFrequencyHz({ shape: "square", m: 1, n: 2 });
  const high = modeFrequencyHz({ shape: "square", m: 5, n: 7 });
  assert.ok(high > low);
  assert.ok(low >= 65 && high <= 1760);

  const extreme = modeFrequencyHz({ shape: "square", m: 50, n: 50 });
  assert.equal(extreme, 1760);
});

test("frequencyToNote maps concert A4 accurately", () => {
  assert.equal(frequencyToNote(440), "A4");
  assert.equal(frequencyToNote(261.63), "C4");
  assert.equal(frequencyToNote(880), "A5");
});

test("fieldGradient returns finite values for both geometries", () => {
  const sq = fieldGradient(0.3, -0.4, { shape: "square", m: 3, n: 5, mix: 0.5 });
  assert.ok(Number.isFinite(sq.absVal));
  assert.ok(Number.isFinite(sq.gx));
  assert.ok(Number.isFinite(sq.gy));

  const ci = fieldGradient(0.2, 0.35, { shape: "circular", m: 4, n: 2, mix: 0.5 });
  assert.ok(Number.isFinite(ci.absVal));
  assert.ok(Number.isFinite(ci.gx));
  assert.ok(Number.isFinite(ci.gy));
});
