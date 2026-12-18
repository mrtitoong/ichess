// PROTOTYPE - NOT FOR PRODUCTION
import type { TuningConfig } from '../src/shared-types/tuning';
export const f = (t: TuningConfig) => { t.engine.levels[0] = t.engine.levels[1]; };
