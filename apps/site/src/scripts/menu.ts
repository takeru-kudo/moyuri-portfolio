// Mobile menu: dialog toggle with focus trap, Escape to close and body scroll lock.

const FOCUSABLE = "a[href], button:not([disabled])";
const DESKTOP = "(min-width: 768px)";

function setup(root: HTMLElement): void {
  const link = root.querySelector<HTMLAnchorElement>("[data-menu-link]");
  const button = root.querySelector<HTMLButtonElement>("[data-menu-button]");
  const panel = root.querySelector<HTMLElement>("[data-menu-panel]");
  const close = root.querySelector<HTMLAnchorElement>("[data-menu-close]");
  if (!link || !button || !panel || !close) return;

  link.hidden = true;
  button.hidden = false;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-label", "メニュー");
  close.setAttribute("role", "button");
  if (location.hash === `#${panel.id}`) {
    history.replaceState(null, "", location.pathname + location.search);
  }

  const outside = (): Element[] =>
    [...document.body.children].filter((el) => !el.contains(panel));

  const focusables = (): HTMLElement[] =>
    [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);

  function open(): void {
    panel!.dataset.open = "";
    button!.setAttribute("aria-expanded", "true");
    document.body.classList.add("is-locked");
    for (const el of outside()) el.setAttribute("inert", "");
    focusables()[0]?.focus();
  }

  function shut(restoreFocus: boolean): void {
    if (!("open" in panel!.dataset)) return;
    delete panel!.dataset.open;
    button!.setAttribute("aria-expanded", "false");
    document.body.classList.remove("is-locked");
    for (const el of outside()) el.removeAttribute("inert");
    if (restoreFocus) button!.focus();
  }

  button.addEventListener("click", open);
  close.addEventListener("click", (event) => {
    event.preventDefault();
    shut(true);
  });
  close.addEventListener("keydown", (event) => {
    if (event.key !== " ") return;
    event.preventDefault();
    shut(true);
  });
  panel.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    if (target?.closest("a[href]") && !target.closest("[data-menu-close]")) shut(false);
  });
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      shut(true);
      return;
    }
    if (event.key !== "Tab") return;
    const items = focusables();
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  window.matchMedia(DESKTOP).addEventListener("change", (event) => {
    if (event.matches) shut(false);
  });
}

const root = document.querySelector<HTMLElement>("[data-menu]");
if (root) setup(root);
