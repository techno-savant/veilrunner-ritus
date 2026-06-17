import type {
  DiceMechanic,
  DicePool,
  InterpretedResult,
  MechanicConfig,
  RawRollResult,
  RollContext,
  TierResult,
} from '../../alea-core/src/types/index.js';

// ─── Config ──────────────────────────────────────────────────────────────────

export interface VeilrunnerCheckConfig {
  readonly type:          'veilrunner-check';
  readonly sides:         number;
  readonly target:        number;
  /** Margin ≥ critHitMargin  → Critical Hit  (strong-hit + critical). */
  readonly critHitMargin:    number;
  /** Margin ≥ strongHitMargin → Strong Hit   (strong-hit). */
  readonly strongHitMargin:  number;
  /**
   * Margin in [-grazingZone, -1] → Near Hit / ½ damage (glancing).
   * Margin of exactly 0          → Contested — triggers secondary opposed roll (close-hit).
   * Margin < -grazingZone and > -critMissZone → Complete Miss (miss).
   */
  readonly grazingZone:   number;
  /** Margin ≤ -critMissZone → Critical Miss (miss + critical). */
  readonly critMissZone:  number;
}

// ─── Mechanic ────────────────────────────────────────────────────────────────

export class VeilrunnerCheck implements DiceMechanic {
  readonly id    = 'veilrunner-check';
  readonly label = 'Veilrunner Check';

  assemble(config: MechanicConfig, _ctx: RollContext): DicePool {
    const c = this.#narrow(config);
    return {
      dice:     [{ sides: c.sides, count: 1 }],
      modifier: 0,
    };
  }

  roll(pool: DicePool, _config: MechanicConfig): RawRollResult {
    const rolls = pool.dice.map(die => ({
      sides:  die.sides,
      values: Array.from({ length: die.count }, () =>
        Math.floor(Math.random() * die.sides) + 1,
      ),
    }));
    return { rolls, modifier: pool.modifier };
  }

  interpret(raw: RawRollResult, config: MechanicConfig, _ctx: RollContext): InterpretedResult {
    const c      = this.#narrow(config);
    const total  = raw.rolls.flatMap(r => r.values).reduce((a, b) => a + b, 0) + raw.modifier;
    return { hits: total >= c.target ? 1 : 0, total, raw };
  }

  tier(interpreted: InterpretedResult, config: MechanicConfig, _ctx: RollContext): TierResult {
    const c      = this.#narrow(config);
    const margin = interpreted.total - c.target;

    if (margin >= c.critHitMargin)   return { tier: 'strong-hit', critical: true,  margin };
    if (margin >= c.strongHitMargin) return { tier: 'strong-hit',                  margin };
    if (margin >= 1)                 return { tier: 'hit',                          margin };
    if (margin === 0)                return { tier: 'close-hit',                    margin };
    if (margin >= -c.grazingZone)    return { tier: 'glancing',                     margin };
    if (margin > -c.critMissZone)    return { tier: 'miss',                         margin };
    return                                  { tier: 'miss',        critical: true,  margin };
  }

  // VeilrunnerCheckConfig is not in alea-core's MechanicConfig union; the cast
  // is safe because this mechanic is only ever paired with veilrunner-check schemas.
  #narrow(config: MechanicConfig): VeilrunnerCheckConfig {
    return config as unknown as VeilrunnerCheckConfig;
  }
}

export const veilrunnerCheck = new VeilrunnerCheck();

// ─── Default config ───────────────────────────────────────────────────────────

export const DEFAULT_CHECK_CONFIG: Omit<VeilrunnerCheckConfig, 'type' | 'target'> = {
  sides:           20,
  critHitMargin:   10,
  strongHitMargin:  5,
  grazingZone:      2,
  critMissZone:    10,
};
