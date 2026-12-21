// Composition root and the only entry module (ADR-0001 §5). Every module
// instance is created here and nowhere else; modules are added by later
// stories in the init order their ADRs give.
import { createEventBus } from '../foundation/events';
import type { TuningConfig } from '../foundation/shared-types';
// The only import of the tuning file (ADR-0008 §3). Typed by assignment below,
// never cast, so a missing key or a wrong type fails tsc; ranges are checked
// at build time by the `tuning` Vitest project, not at runtime.
import tuningJson from '../../data/tuning/tuning.json';

const tuning: TuningConfig = tuningJson;

/**
 * Boots the app once the document is parsed: creates the one event bus
 * (ADR-0001 §4), which later stories inject into their modules, then marks
 * the root element so a boot check can see the page loaded.
 *
 * @example
 * // index.html: <div id="app"></div>
 * //             <script type="module" src="./src/app/main.ts"></script>
 * // after DOMContentLoaded, #app carries data-booted="true".
 */
function boot(): void {
  const bus = createEventBus({ log: (msg, err) => console.error(msg, err) });
  void bus; // no module consumes the bus yet
  void tuning; // no factory takes its section yet; each module story passes tuning.<section>
  document.getElementById('app')!.dataset.booted = 'true';
}

document.addEventListener('DOMContentLoaded', boot);
