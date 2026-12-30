// SPDX-License-Identifier: GPL-3.0-only
import assert from "node:assert/strict";
import { test } from "node:test";
import { estimateEarthshatterDps } from "../src/earthshatter.js";

const input = {
  attacksPerSecond: 3,
  spikesPerAttack: 14,
  aftershockChancePct: 150,
  explosionHit: 1000,
  effectiveQuality: 35,
  countedSpikes: 43,
};

test("counts Surpassing Aftershocks above 100% without a cap", () => {
  const result = estimateEarthshatterDps(input);
  assert.equal(result.expectedAftershocksPerSecond, 63);
  assert.equal(
    estimateEarthshatterDps({ ...input, aftershockChancePct: 200 }).expectedAftershocksPerSecond,
    84,
  );
});

test("adds quality per spike and keeps replaced spikes above the pillar limit", () => {
  const result = estimateEarthshatterDps(input);
  // Q35 gives 0.105 more per spike; 43 counted spikes contribute 4.515, not a compounding 1.105^43.
  assert.equal(result.qualityDamageMultiplier, 5.515);
  assert.equal(result.expectedAftershockDps, 347_445);

  const atLimit = estimateEarthshatterDps({ ...input, countedSpikes: 10 });
  assert.equal(atLimit.qualityDamageMultiplier, 2.05);
  assert.ok(result.expectedAftershockDps > atLimit.expectedAftershockDps);
  assert.equal(
    estimateEarthshatterDps({ ...input, effectiveQuality: 20, countedSpikes: 10 })
      .qualityDamageMultiplier,
    1.6,
  );
});

test("applies the agreed full-Rage Earthshatter model from caller-supplied components", () => {
  const result = estimateEarthshatterDps({
    attacksPerSecond: 3.11,
    spikesPerAttack: 13.79,
    aftershockChancePct: 114,
    explosionHit: 12_497,
    effectiveQuality: 35,
    countedSpikes: 43,
  });
  // f * F * A/100 = 48.891066 expected Aftershocks/s; quality = 5.515.
  assert.ok(Math.abs(result.expectedAftershocksPerSecond - 48.891066) < 1e-9);
  assert.ok(Math.abs(result.qualityDamageMultiplier - 5.515) < 1e-12);
  assert.ok(Math.abs(result.expectedAftershockDps - 3_369_618.9597) < 1e-3);
});

test("allows zero inputs, additive bonuses, and rejects invalid values", () => {
  assert.deepEqual(estimateEarthshatterDps({ ...input, attacksPerSecond: 0, countedSpikes: 0 }), {
    expectedAftershocksPerSecond: 0,
    qualityDamageMultiplier: 1,
    expectedAftershockDps: 0,
  });
  assert.ok(
    Object.is(estimateEarthshatterDps({ ...input, explosionHit: -0 }).expectedAftershockDps, 0),
  );
  assert.throws(
    () => estimateEarthshatterDps({ ...input, attacksPerSecond: Number.MAX_VALUE }),
    RangeError,
  );
  for (const overrides of [
    { attacksPerSecond: -1 },
    { spikesPerAttack: Number.NaN },
    { aftershockChancePct: Number.POSITIVE_INFINITY },
    { explosionHit: -1 },
    { effectiveQuality: Number.NaN },
    { countedSpikes: -1 },
  ]) {
    assert.throws(() => estimateEarthshatterDps({ ...input, ...overrides }), RangeError);
  }
});
