(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.style.scrollBehavior = "smooth";
    return;
  }

  let current = window.scrollY;
  let target = window.scrollY;
  let velocity = 0;
  let isPointerDown = false;

  // Slower follow + longer coast = floaty inertia feel
  const ease = 0.052;
  const friction = 0.94;
  const wheelGain = 0.72;
  const momentumGain = 0.14;

  const maxScroll = () => Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
  const clamp = (value) => Math.min(Math.max(value, 0), maxScroll());

  const normalizeDelta = (event) => {
    let delta = event.deltaY;
    if (event.deltaMode === 1) delta *= 18;
    if (event.deltaMode === 2) delta *= window.innerHeight;
    return delta;
  };

  const tick = () => {
    velocity *= friction;
    target = clamp(target + velocity);

    const diff = target - current;
    current += diff * ease;

    if (Math.abs(diff) < 0.04 && Math.abs(velocity) < 0.03) {
      current = target;
      velocity = 0;
    }

    window.scrollTo(0, current);
    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);

  window.smoothScrollTo = (y) => {
    target = clamp(y);
    velocity = 0;
  };

  window.smoothScrollToElement = (element, offset = 0) => {
    if (!element) return;
    const y = element.getBoundingClientRect().top + window.scrollY - offset;
    window.smoothScrollTo(y);
  };

  window.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || event.metaKey) return;
      event.preventDefault();

      const delta = normalizeDelta(event);
      const impulse = delta * wheelGain;

      target = clamp(target + impulse);
      velocity += impulse * momentumGain;
    },
    { passive: false },
  );

  let touchLastY = 0;

  window.addEventListener(
    "touchstart",
    (event) => {
      isPointerDown = true;
      touchLastY = event.touches[0]?.clientY ?? 0;
      velocity = 0;
    },
    { passive: true },
  );

  window.addEventListener(
    "touchmove",
    (event) => {
      if (!isPointerDown) return;
      const touchY = event.touches[0]?.clientY ?? touchLastY;
      const delta = touchLastY - touchY;
      touchLastY = touchY;

      target = clamp(target + delta * 1.1);
      velocity += delta * 0.08;
    },
    { passive: true },
  );

  window.addEventListener(
    "touchend",
    () => {
      isPointerDown = false;
    },
    { passive: true },
  );

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute("href");
    if (!hash || hash === "#") return;
    const section = document.querySelector(hash);
    if (!section) return;
    event.preventDefault();
    const offset = getChromeOffset();
    window.smoothScrollToElement(section, offset);
    history.pushState(null, "", hash);
  });

  window.addEventListener("resize", () => {
    target = clamp(target);
    current = clamp(current);
  });

  function getChromeOffset() {
    const bannerVisible = !document.body.classList.contains("banner-dismissed");
    return bannerVisible ? 96 : 64;
  }

  window.getChromeOffset = getChromeOffset;
})();
