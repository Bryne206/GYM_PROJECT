/* Smooth scrolling and the reveals, shared by every page. With reduced motion
   switched on, nothing here runs and everything is simply visible. */
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const lenis = new Lenis({ lerp: 0.1, anchors: true });
  const drifting = $$("[data-drift]");
  /* A phone's address bar changes the window height while scrolling. Only a
     change of width counts, so photos don't jump when it hides. */
  let tall = innerHeight;
  let wide = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth !== wide) { wide = innerWidth; tall = innerHeight; }
  });
  const drift = () => {
    for (const img of drifting) {
      const box = img.parentElement.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) continue;
      const mid = (box.top + box.height / 2 - tall / 2) / tall;
      img.style.translate = `0 ${(mid * -9).toFixed(2)}%`;
    }
  };
  requestAnimationFrame(function tick(t) {
    lenis.raf(t);
    drift();
    requestAnimationFrame(tick);
  });

  /* A dumbbell rolls across each heading and uncovers it. */
  const DUMBBELL = `<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="currentColor"><rect x="12" y="21" width="24" height="6" rx="2"/><rect x="7" y="9" width="8" height="30" rx="3"/><rect x="33" y="9" width="8" height="30" rx="3"/><rect x="1" y="15" width="5" height="18" rx="2.5"/><rect x="42" y="15" width="5" height="18" rx="2.5"/></g></svg>`;
  for (const h of $$("[data-roll]")) h.innerHTML = `<span class="roll-text">${h.innerHTML}</span><span class="roll-bell">${DUMBBELL}</span>`;

  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    seen.unobserve(e.target);
  }), { threshold: 0.2, rootMargin: "0px 0px -6% 0px" });
  document.documentElement.classList.add("moves");
  $$("[data-roll], [data-open], [data-roll-in]").forEach(el => seen.observe(el));
}

const header = $(".top");
const onScroll = () => header.classList.toggle("scrolled", scrollY > 12);
addEventListener("scroll", onScroll, { passive: true });
onScroll();
