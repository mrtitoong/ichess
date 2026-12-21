// Composition root and the only entry module (ADR-0001 §5). Every module
// instance is created here and nowhere else; modules are added by later
// stories in the init order their ADRs give.
import { createEventBus } from '../foundation/events';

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
  document.getElementById('app')!.dataset.booted = 'true';
}

document.addEventListener('DOMContentLoaded', boot);
