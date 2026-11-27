// Entrypoint: start the finder once the page is ready.
import { start } from "./render.js";

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}
