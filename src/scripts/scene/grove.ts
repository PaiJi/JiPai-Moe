import type { Season } from "./settings";

export function mountGrove(stage: HTMLElement, season: Season) {
  const layout = stage.closest<HTMLElement>("[data-scene-layout]")!;
  const squirrel = stage.querySelector<HTMLButtonElement>("[data-squirrel]");
  const buttons = stage.querySelectorAll<HTMLButtonElement>("[data-grove-tree], [data-squirrel]");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const controls = new AbortController();
  const { signal } = controls;
  let expanded = false;
  let slide: Animation | undefined;
  let hoverTimer = 0;

  function cancelHover() {
    clearTimeout(hoverTimer);
    hoverTimer = 0;
  }

  function updateButtons() {
    for (const button of buttons) {
      const shake = season === "autumn" && button.hasAttribute("data-pine-tree");
      button.setAttribute("aria-expanded", String(expanded));
      button.title = shake ? "点一下或左右摇树，松果就会掉下来" : expanded ? "收起树林" : "看看树梢";
      button.setAttribute("aria-label", shake ? "摇树，摇落松果" : expanded ? "收起树林" : "展开树林");
    }
  }

  function setOpen(open: boolean, animate = true) {
    cancelHover();
    if (open === expanded) return;
    expanded = open;
    updateButtons();
    // 一次性留出树冠的空间，再平移镜头。中途反向从屏幕上的当前位置出发。
    const before = layout.getBoundingClientRect().top;
    slide?.cancel();
    layout.toggleAttribute("data-pine-open", open);
    if (window.scrollY > 0) {
      const top = open ? 0 : window.scrollY + layout.getBoundingClientRect().top - before;
      window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    }
    const offset = before - layout.getBoundingClientRect().top;
    if (!animate || reduce.matches || Math.abs(offset) <= 1) return;
    slide = layout.animate([{ transform: `translateY(${offset}px)` }, { transform: "none" }], {
      duration: open ? 1150 : 700, easing: "ease-in-out",
    });
    return slide;
  }

  updateButtons();
  for (const button of buttons) {
    if (season === "autumn" && button.hasAttribute("data-pine-tree")) continue;
    button.addEventListener("click", e => setOpen(!expanded, !!e.detail), { signal });
  }
  // 松鼠自己跑过静止的指针不会展开页面。
  squirrel?.addEventListener("pointermove", e => {
    if (expanded || hoverTimer || e.buttons || e.pointerType !== "mouse") return;
    hoverTimer = window.setTimeout(() => setOpen(true), 180);
  }, { signal });
  squirrel?.addEventListener("pointerleave", cancelHover, { signal });
  squirrel?.addEventListener("pointerdown", cancelHover, { signal });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") setOpen(false, false);
  }, { signal });
  document.addEventListener("click", e => {
    if (!expanded || !(e.target instanceof Element) || stage.contains(e.target)) return;
    if (!e.target.closest("[data-pixel-stream-theme-btn]")) setOpen(false, !!e.detail);
  }, { signal });

  return {
    open: (animate: boolean) => setOpen(true, animate),
    destroy() {
      controls.abort();
      setOpen(false, false);
      slide?.cancel();
    },
  };
}
