import type {
  AleaApi,
  AleaRitus,
  DiceResolutionSchema,
  MechanicConfig,
  PostRollAction,
  RollResult,
  RollContext,
} from '../../alea-core/src/types/index.js';
import { veilrunnerCheck, DEFAULT_CHECK_CONFIG, type VeilrunnerCheckConfig } from './mechanic.js';

// ─── Schema helpers ───────────────────────────────────────────────────────────

function checkConfig(target: number, overrides: Partial<typeof DEFAULT_CHECK_CONFIG> = {}): MechanicConfig {
  const cfg: VeilrunnerCheckConfig = {
    type: 'veilrunner-check',
    target,
    ...DEFAULT_CHECK_CONFIG,
    ...overrides,
  };
  // Safe cast: VeilrunnerCheck handles this config exclusively.
  return cfg as unknown as MechanicConfig;
}

function schema(
  id: string,
  label: string,
  target: number,
  opts: {
    overrides?: Partial<typeof DEFAULT_CHECK_CONFIG>;
    postRollActions?: string[];
  } = {},
): DiceResolutionSchema {
  return {
    id,
    label,
    mechanic: 'veilrunner-check',
    mechanicConfig: checkConfig(target, opts.overrides ?? {}),
    ...(opts.postRollActions ? { postRollActions: opts.postRollActions } : {}),
  };
}

// ─── Post-roll actions ────────────────────────────────────────────────────────

// Hero Point reroll: spend a hero point to reroll and keep whichever total is higher.
// TODO: deduct the hero point resource from the actor once the resource system is designed.
const heroPointReroll: PostRollAction = {
  id:          'veilrunner.hero-point-reroll',
  label:       'Hero Point — Reroll',
  icon:        'fa-rotate',
  availableOn: ['strong-hit', 'hit', 'close-hit', 'glancing', 'miss'],
  async handler(result: RollResult, ctx: RollContext, api: AleaApi): Promise<void> {
    const rerolled = await api.partialReroll(result, ctx, { filter: () => true });
    // Keep whichever total is higher.
    void (rerolled.raw.rolls.flatMap(r => r.values).reduce((a, b) => a + b, 0) + rerolled.raw.modifier >
          result.raw.rolls.flatMap(r => r.values).reduce((a, b) => a + b, 0) + result.raw.modifier
      ? rerolled
      : result);
  },
};

// ─── Ritus ───────────────────────────────────────────────────────────────────

export class VeilrunnerRitus implements AleaRitus {
  readonly id    = 'veilrunner';
  readonly label = 'Veilrunner';

  registerWith(alea: AleaApi): void {
    alea.registerMechanic(veilrunnerCheck);

    // Damage multipliers: Near Hit = ½, Hit = 1×, Strong Hit = 1.5×, Critical Hit = 2×.
    // Contested (close-hit) triggers a secondary opposed roll to determine ½ or full damage.
    alea.registerTierLabels({
      'strong-hit+critical': 'Critical Hit',
      'strong-hit':          'Strong Hit',
      'hit':                 'Hit',
      'close-hit':           'Contested',
      'glancing':            'Near Hit',
      'miss':                'Miss',
      'miss+critical':       'Critical Miss',
    });

    alea.registerPostRollAction(heroPointReroll);

    const withHeroPoint = { postRollActions: ['veilrunner.hero-point-reroll'] };

    // ── Attack schemas ────────────────────────────────────────────────────────
    // Semi-automation: defence fires automatically after a hit; damage does not.
    // TODO: add automationConfig followUps for defence schemas once they are defined.
    alea.registerSchema(schema('veilrunner.strike',        'Strike',        15, withHeroPoint));
    alea.registerSchema(schema('veilrunner.ranged-strike', 'Ranged Strike', 15, withHeroPoint));

    // ── Saving throw schemas ──────────────────────────────────────────────────
    // Fortitude (Constitution): resisting poison, disease, physical harm.
    alea.registerSchema(schema('veilrunner.save.fortitude', 'Fortitude Save', 15, withHeroPoint));
    // Reflex (Agility): avoiding area effects, traps, sudden hazards.
    alea.registerSchema(schema('veilrunner.save.reflex',    'Reflex Save',    15, withHeroPoint));
    // Will (Willpower): resisting mental influence, fear, veil corruption.
    alea.registerSchema(schema('veilrunner.save.will',      'Will Save',      15, withHeroPoint));

    // ── Skill check schemas ───────────────────────────────────────────────────
    alea.registerSchema(schema('veilrunner.skill.easy',     'Skill Check (Easy)',     10, withHeroPoint));
    alea.registerSchema(schema('veilrunner.skill.moderate', 'Skill Check (Moderate)', 15, withHeroPoint));
    alea.registerSchema(schema('veilrunner.skill.hard',     'Skill Check (Hard)',     20, withHeroPoint));
    alea.registerSchema(schema('veilrunner.skill.extreme',  'Skill Check (Extreme)',  25, withHeroPoint));
  }
}
