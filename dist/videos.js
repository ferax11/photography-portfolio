/* Videos del portafolio. Va aparte de data.js porque el panel (Fotos) reescribe ese archivo.
   Cada video lleva su portada (un cuadro del mismo video) para que la página cargue rápido. */
const categoryVideos = {
  "StopMotion": [
    { video: "dist/assets/video/stop-motion/crepa.mp4", poster: "dist/assets/video/stop-motion/crepa.jpg", title: "Crepas" },
    { video: "dist/assets/video/stop-motion/tiramisu.mp4", poster: "dist/assets/video/stop-motion/tiramisu.jpg", title: "Tiramisú" },
  ],
  "Video": [
    { video: "dist/assets/video/corporativo/xplori.mp4", poster: "dist/assets/video/corporativo/xplori.jpg", title: "Video corporativo · Xplori" },
  ],
};
