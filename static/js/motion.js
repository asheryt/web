const layer = document.querySelector(".motion-layer");
if (layer) {
  const pieces = [
    { w: 40, h: 40, x: 6, y: 14, delay: 0, dur: 22 },
    { w: 32, h: 32, x: 90, y: 18, delay: 2, dur: 24 },
    { w: 26, h: 26, x: 8, y: 82, delay: 3, dur: 26 },
    { w: 36, h: 36, x: 88, y: 78, delay: 1.5, dur: 20 },
  ];

  pieces.forEach((piece, index) => {
    const el = document.createElement("div");
    el.className = "motion-piece motion-box";
    el.style.setProperty("--x", `${piece.x}%`);
    el.style.setProperty("--y", `${piece.y}%`);
    el.style.setProperty("--w", `${piece.w}px`);
    el.style.setProperty("--h", `${piece.h}px`);
    el.style.setProperty("--delay", `${piece.delay}s`);
    el.style.setProperty("--dur", `${piece.dur}s`);
    el.style.setProperty("--rot", `${index * 18}deg`);
    layer.appendChild(el);
  });
}

const banner = document.querySelector(".site-banner");
const bannerDismiss = document.querySelector(".site-banner-dismiss");

if (banner && localStorage.getItem("asherscales-banner-dismissed") === "1") {
  document.body.classList.add("banner-dismissed");
}

bannerDismiss?.addEventListener("click", () => {
  document.body.classList.add("banner-dismissed");
  localStorage.setItem("asherscales-banner-dismissed", "1");
});

document.querySelectorAll("[data-drift]").forEach((node) => {
  const speed = Number(node.dataset.drift || 8);
  let offset = Math.random() * 100;
  function drift() {
    offset += 0.008 * (speed / 8);
    const y = Math.sin(offset) * 6;
    const x = Math.cos(offset * 0.7) * 5;
    node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    requestAnimationFrame(drift);
  }
  requestAnimationFrame(drift);
});
