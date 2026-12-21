// Composition root and the only entry module (ADR-0001 §5). Every module
// instance is created here and nowhere else; modules are added by later
// stories in the init order their ADRs give. Until then the page only boots.

/**
 * Boots the app once the document is parsed. Builds no modules yet; it only
 * marks the root element so a boot check can see the page loaded.
 *
 * @example
 * // index.html: <div id="app"></div>
 * //             <script type="module" src="./src/app/main.ts"></script>
 * // after DOMContentLoaded, #app carries data-booted="true".
 */
function boot(): void {
  document.getElementById('app')!.dataset.booted = 'true';
}

document.addEventListener('DOMContentLoaded', boot);

export {};
