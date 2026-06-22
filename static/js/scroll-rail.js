const sections = [
  { id: "top", label: "live proof" },
  { id: "revenue", label: "revenue" },
  { id: "examples", label: "examples" },
  { id: "testimonials", label: "community" },
  { id: "faq", label: "answers" },
  { id: "scale", label: "apply" },
];

const spine = document.querySelector(".scroll-spine");
const spineFill = document.querySelector(".scroll-spine-fill");
const dock = document.querySelector(".scroll-dock");
const dockAct = document.querySelector(".scroll-dock-act");
const dockLabel = document.querySelector(".scroll-dock-label");
const toTop = document.querySelector(".to-top");
const sectionNodes = sections
  .map((section) => ({ ...section, el: document.getElementById(section.id) }))
  .filter((section) => section.el);

let activeSectionIndex = 0;

function chromeOffset() {
  return window.getChromeOffset?.() ?? (document.body.classList.contains("banner-dismissed") ? 64 : 96);
}

function updateScrollRail() {
  const scrollY = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = docHeight > 0 ? Math.min(Math.max(scrollY / docHeight, 0), 1) : 0;

  if (spineFill) spineFill.style.height = `${progress * 100}%`;

  let active = sectionNodes[0];
  const mid = window.innerHeight * 0.42;
  sectionNodes.forEach((section, index) => {
    const rect = section.el.getBoundingClientRect();
    if (rect.top <= mid) {
      active = section;
      activeSectionIndex = index;
    }
  });

  if (dockAct) dockAct.textContent = active.label;
  if (dockLabel) {
    dockLabel.textContent = progress > 0.92 ? "apply now" : "explore";
  }

  document.querySelectorAll(".scroll-spine-dot").forEach((dot) => {
    dot.classList.toggle("is-active", dot.dataset.section === active.id);
  });

  if (toTop) {
    toTop.classList.toggle("is-visible", scrollY > window.innerHeight * 0.45);
  }

  if (dock) {
    dock.classList.toggle("is-near-end", progress > 0.88);
  }

  requestAnimationFrame(updateScrollRail);
}

sectionNodes.forEach((section) => {
  const dot = document.createElement("button");
  dot.type = "button";
  dot.className = "scroll-spine-dot";
  dot.dataset.section = section.id;
  dot.setAttribute("aria-label", `Jump to ${section.label}`);
  dot.addEventListener("click", () => {
    if (window.smoothScrollToElement) {
      window.smoothScrollToElement(section.el, chromeOffset());
    } else {
      section.el.scrollIntoView({ behavior: "smooth" });
    }
  });
  spine?.appendChild(dot);
});

dock?.addEventListener("click", () => {
  const next = sectionNodes[Math.min(activeSectionIndex + 1, sectionNodes.length - 1)];
  if (next && window.smoothScrollToElement) {
    window.smoothScrollToElement(next.el, chromeOffset());
  } else {
    next?.el.scrollIntoView({ behavior: "smooth" });
  }
});

toTop?.addEventListener("click", (event) => {
  event.preventDefault();
  if (window.smoothScrollTo) {
    window.smoothScrollTo(0);
  } else {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

requestAnimationFrame(updateScrollRail);
