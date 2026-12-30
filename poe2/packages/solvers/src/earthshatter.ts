// SPDX-License-Identifier: GPL-3.0-only

export interface EarthshatterDpsInput {
  /** Expected Slam attacks per second. */
  attacksPerSecond: number;
  /** Expected Earthen pillars created per Slam, including extra fissures and branching. */
  spikesPerAttack: number;
  /**
   * Total Aftershock Chance in percent, including the gem-quality +1% per quality point.
   * Surpassing values above 100 are expected procs per spike.
   */
  aftershockChancePct: number;
  /**
   * Expected hit of one Explosion after its stat set and other global modifiers,
   * excluding this per-spike quality multiplier and assuming the full hit lands on one target.
   */
  explosionHit: number;
  /** Effective skill quality, including bonuses beyond the gem's shown quality. */
  effectiveQuality: number;
  /** Spikes counted for quality when the hit resolves. Replaced spikes may make this exceed the limit. */
  countedSpikes: number;
}

export interface EarthshatterDpsEstimate {
  expectedAftershocksPerSecond: number;
  qualityDamageMultiplier: number;
  expectedAftershockDps: number;
}

/**
 * Experimental single-target expected DPS for Earthshatter's Aftershock explosions.
 *
 * Aftershock Chance is Surpassing: 114% means 1.14 expected Aftershocks per spike, not one.
 * Each effective quality point adds 0.3% more hit damage per counted spike, and those per-spike
 * bonuses add together. `countedSpikes` is not clamped to the pillar limit, so the caller can model
 * replaced spikes that still count and trigger Aftershocks.
 *
 * Direct Slam hits and manual war cry shatters are excluded. PoB2 does not simulate this pipeline;
 * this helper is not connected to the CLI or its default DPS.
 */
export function estimateEarthshatterDps(input: EarthshatterDpsInput): EarthshatterDpsEstimate {
  const attacksPerSecond = nonNegative(input.attacksPerSecond, "attacksPerSecond");
  const spikesPerAttack = nonNegative(input.spikesPerAttack, "spikesPerAttack");
  const aftershockChancePct = nonNegative(input.aftershockChancePct, "aftershockChancePct");
  const explosionHit = nonNegative(input.explosionHit, "explosionHit");
  const effectiveQuality = nonNegative(input.effectiveQuality, "effectiveQuality");
  const countedSpikes = nonNegative(input.countedSpikes, "countedSpikes");

  const qualityDamageMultiplier = 1 + 0.003 * effectiveQuality * countedSpikes;
  const expectedAftershocksPerSecond =
    attacksPerSecond * spikesPerAttack * (aftershockChancePct / 100);
  const expectedAftershockDps =
    expectedAftershocksPerSecond * explosionHit * qualityDamageMultiplier;
  if (!Number.isFinite(expectedAftershockDps)) throw new RangeError("Invalid result");

  return {
    expectedAftershocksPerSecond,
    qualityDamageMultiplier,
    expectedAftershockDps,
  };
}

function nonNegative(value: number, field: string): number {
  if (!Number.isFinite(value) || value < 0) throw new RangeError(`Invalid ${field}`);
  return value === 0 ? 0 : value;
}
