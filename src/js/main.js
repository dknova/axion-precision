import { initPartSpin } from "./ui/part-spin.js";
import { initPartSelector } from "./ui/part-selector.js";
import { initTextReveal } from "./ui/text-reveal.js";
import { initPhotoMotion } from "./ui/photo-motion.js";
import "../css/base.css";
import "../css/navigation.css";
import "../css/viewer.css";
import "../css/sections.css";
import "../css/contact.css";
import "../css/responsive.css";
import "../css/hero.css";
import "../css/gradients.css";
import "../css/hero-backdrop.css";
import "../css/about.css";
import "../css/capabilities.css";
import "../css/components.css";
import "../css/industries.css";
import "../css/process.css";
import "../css/quality.css";
import "../css/contact-panel.css";
import "../css/footer.css";
import { createViewer } from "./viewer/component-viewer.js";
import { bindViewerUI } from "./viewer/viewer-ui.js";
import { initNavigation } from "./ui/navigation.js";
import { initScrollExplode } from "./ui/scroll.js";
import { initBackdrop } from "./ui/backdrop.js";
import { initCardMotion } from "./ui/card-motion.js";
import { initRfqForm } from "./ui/rfq-form.js";
import { initProcess3D } from "./ui/process-3d.js";
import { initIndustryStory } from "./ui/industry-story.js";

initNavigation();
initRfqForm();
initCardMotion();
try {
  initBackdrop();
} catch (error) {
  console.error(error);
}
try {
  const viewer = (window.partViewer = createViewer(
    document.querySelector("#viewer"),
  ));
  bindViewerUI(viewer);
  initScrollExplode(viewer);
} catch (error) {
  console.error(error);
  document.querySelector("#viewer").textContent =
    "The 3D viewer could not start. Check that WebGL is turned on, then reload.";
}
initPhotoMotion();
initPartSelector();
initPartSpin();
initTextReveal();
initIndustryStory();
initProcess3D();
import "./ui/floor-3d.js";
import "../css/width.css";
import "./ui/quality-motion.js";
import "../css/quality-motion.css";
import "../css/headlines.css";
import "../css/breakpoints.css";
import "../css/motion.css";
import "../css/about-light.css";
import { initSectionMotion } from "./ui/section-motion.js";
initSectionMotion();
