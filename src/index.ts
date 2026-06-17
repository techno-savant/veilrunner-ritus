import type { AleaApi } from '../../alea-core/src/types/index.js';
import { VeilrunnerRitus } from './ritus.js';

Hooks.once('alea.ready', (api: unknown) => {
  (api as AleaApi).registerRitus(new VeilrunnerRitus());
});
