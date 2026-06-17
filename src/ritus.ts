import type {
  AleaApi,
  AleaRitus,
  DiceResolutionSchema,
  MechanicConfig,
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
  overrides: Partial<typeof DEFAULT_CHECK_CONFIG> = {},
): DiceResolutionSchema {
  return {
    id,
    label,
    mechanic: 'veilrunner-check',
    mechanicConfig: checkConfig(target, overrides),
  };
}

// ─── Ritus ───────────────────────────────────────────────────────────────────

export class VeilrunnerRitus implements AleaRitus {
  readonly id    = 'veilrunner';
  readonly label = 'Veilrunner';

  registerWith(alea: AleaApi): void {
    alea.registerMechanic(veilrunnerCheck);

    alea.registerTierLabels({
      'strong-hit+critical': 'Critical Hit',
      'strong-hit':          'Strong Hit',
      'hit':                 'Hit',
      'close-hit':           'Contested',
      'glancing':            'Grazing Hit',
      'miss':                'Miss',
      'miss+critical':       'Critical Miss',
    });

    // ── Attack schemas ────────────────────────────────────────────────────────
    alea.registerSchema(schema('veilrunner.strike',        'Strike',        15));
    alea.registerSchema(schema('veilrunner.ranged-strike', 'Ranged Strike', 15));

    // ── Saving throw schemas ──────────────────────────────────────────────────
    // Fortitude (Constitution): resisting poison, disease, physical harm.
    alea.registerSchema(schema('veilrunner.save.fortitude', 'Fortitude Save', 15));
    // Reflex (Agility): avoiding area effects, traps, sudden hazards.
    alea.registerSchema(schema('veilrunner.save.reflex',    'Reflex Save',    15));
    // Will (Willpower): resisting mental influence, fear, veil corruption.
    alea.registerSchema(schema('veilrunner.save.will',      'Will Save',      15));

    // ── Skill check schemas ───────────────────────────────────────────────────
    alea.registerSchema(schema('veilrunner.skill.easy',     'Skill Check (Easy)',     10));
    alea.registerSchema(schema('veilrunner.skill.moderate', 'Skill Check (Moderate)', 15));
    alea.registerSchema(schema('veilrunner.skill.hard',     'Skill Check (Hard)',     20));
    alea.registerSchema(schema('veilrunner.skill.extreme',  'Skill Check (Extreme)',  25));
  }
}
