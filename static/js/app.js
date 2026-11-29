import {initLightPanels} from './light-panel.js';
import {initScroll} from './scroll.js';
import {initKeycap} from './keycap.js?v=20';
import {initProjectPreviews} from './project-preview.js?v=1';
import {initSiteElements} from './site-elements.js?v=2';
import {initGraphics} from './graphics.js?v=5';

initLightPanels();
initKeycap();
initProjectPreviews();
initSiteElements();
initGraphics();
if (document.querySelector('[data-side-sculpture]')) {
  import('./side-sculptures.js?v=2').then(module => module.initSideSculptures()).catch(() => {});
}
if (document.querySelector('[data-cinematic-core]')) {
  // Load the larger scene only on the homepage, and retain its CSS fallback on failure.
  import('./cinematic-core.js?v=4').then(module => module.initCinematicCore()).catch(() => {});
}
// Defer until the optional GSAP scripts have finished loading or failed.
if (document.readyState === 'complete') initScroll();
else window.addEventListener('load', initScroll, {once: true});
