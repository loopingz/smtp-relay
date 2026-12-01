// "The life of an email": scroll-driven motion on top of the static diagram. The page is complete without it.
// Everything hidden-then-revealed in CSS hangs on the `js-motion` class added here, and only when motion is allowed.

const LANES: Record<string, string> = { support: "support", archive: "archive", out1: "out1", out2: "out2" };

export function initJourney(root: HTMLElement): () => void {
  const noop = () => {};
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return noop;
  const steps = Array.from(root.querySelectorAll<HTMLElement>("[data-step]"));
  const main = root.querySelector<SVGGElement>("[data-journey-envelope]");
  if (!steps.length) return noop;

  // The route's other envelopes: the same email, copied for each flow that takes it and each output.
  const clones: SVGGElement[] = [];
  if (main) {
    main.dataset.lane = "billing";
    for (const lane of Object.keys(LANES)) {
      const clone = main.cloneNode(true) as SVGGElement;
      clone.dataset.lane = lane;
      clone.setAttribute("aria-hidden", "true");
      main.after(clone);
      clones.push(clone);
    }
  }

  root.classList.add("js-motion");
  const visible = new Set<HTMLElement>();
  let current: string | null = null;
  let frame = 0;

  const activate = (step: HTMLElement) => {
    const name = step.dataset.step ?? "";
    if (name === current) return;
    current = name;
    for (const s of steps) {
      if (s === step) s.setAttribute("data-active", "");
      else s.removeAttribute("data-active");
    }
    root.dataset.current = name;
  };

  // Of the steps in view, the one nearest the middle of the viewport is the current one.
  const update = () => {
    frame = 0;
    const middle = window.innerHeight / 2;
    let best: HTMLElement | null = null;
    let bestDistance = Infinity;
    for (const step of visible) {
      const rect = step.getBoundingClientRect();
      const distance = Math.abs(rect.top + rect.height / 2 - middle);
      if (distance < bestDistance) {
        best = step;
        bestDistance = distance;
      }
    }
    if (best) activate(best);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  // Only steps at least 60% in view take part, so a step peeking in at the edge never steals the highlight.
  const filtered = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.6) visible.add(entry.target as HTMLElement);
        else visible.delete(entry.target as HTMLElement);
      }
      schedule();
    },
    { threshold: [0.6] }
  );
  for (const step of steps) filtered.observe(step);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  // Start on the first step so the diagram reads from the beginning.
  activate(steps[0]);

  return () => {
    filtered.disconnect();
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    if (frame) cancelAnimationFrame(frame);
    root.classList.remove("js-motion");
    delete root.dataset.current;
    for (const s of steps) s.removeAttribute("data-active");
    for (const clone of clones) clone.remove();
    if (main) delete main.dataset.lane;
  };
}
