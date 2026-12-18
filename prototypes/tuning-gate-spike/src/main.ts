// PROTOTYPE - NOT FOR PRODUCTION. ADR-0008 §3: an assignment, not a cast.
import tuningJson from '../data/tuning/tuning.json';
import type { TuningConfig } from './shared-types/tuning';
const tuning: TuningConfig = tuningJson;
document.body.textContent = `levels=${tuning.engine.levels.length} lock=${tuning.storage.lock_wait_ms}`;
