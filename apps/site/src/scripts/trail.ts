// Hero image trail: spawns tilted images along the mouse path from a small pool.

const MAX_LIVE = 6;
const STEP_PX = 90;
const LIFE_MS = 1000;

function parseSources(value: string | undefined): string[] {
  try {
    const parsed: unknown = JSON.parse(value ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function start(hero: HTMLElement, layer: HTMLElement, sources: string[]): void {
  const pool = Array.from({ length: MAX_LIVE }, () => {
    const img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    img.draggable = false;
    img.className = "trail-img";
    layer.append(img);
    return img;
  });
  let slot = 0;
  let source = 0;
  let lastX = Number.NaN;
  let lastY = Number.NaN;

  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const rect = layer.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (Math.hypot(x - lastX, y - lastY) < STEP_PX) return;
    lastX = x;
    lastY = y;
    const img = pool[slot]!;
    slot = (slot + 1) % pool.length;
    img.src = sources[source]!;
    source = (source + 1) % sources.length;
    const tilt = `rotate(${(Math.random() * 24 - 12).toFixed(1)}deg)`;
    for (const animation of img.getAnimations()) animation.cancel();
    img.style.left = `${x}px`;
    img.style.top = `${y}px`;
    img.animate(
      [
        { opacity: 0, transform: `translate(-50%, -50%) ${tilt} scale(0.8)` },
        { opacity: 1, transform: `translate(-50%, -50%) ${tilt} scale(1)`, offset: 0.15 },
        { opacity: 0, transform: `translate(-50%, -30%) ${tilt} scale(0.95)` },
      ],
      { duration: LIFE_MS, easing: "ease-out", fill: "forwards" },
    );
  });
}

const hero = document.querySelector<HTMLElement>("[data-trail]");
const layer = hero?.querySelector<HTMLElement>("[data-trail-layer]");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (hero && layer && finePointer && !reduced) {
  const sources = parseSources(hero.dataset.trail);
  if (sources.length > 0) start(hero, layer, sources);
}
