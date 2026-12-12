import { cycle, initialScene, resolveHoliday, seasons, themes, type Scene } from "./settings";
import { createStream } from "./stream";
import { mountGrove } from "./grove";
import { mountHoliday } from "./holiday";

function renderControls(scene: Scene) {
  const html = document.documentElement;
  html.dataset.streamSeason = scene.season;
  html.dataset.streamTheme = scene.theme;
  for (const field of ["season", "theme"] as const) {
    const button = document.querySelector<HTMLButtonElement>(`[data-pixel-stream-${field}-btn]`);
    if (!button) continue;
    const item = field === "season" ? seasons[scene.season] : themes[scene.theme];
    button.querySelector<HTMLElement>(`[data-${field}-label]`)!.textContent = item.label;
    button.querySelector<HTMLElement>(`[data-${field}-icon]`)!.dataset.icon = item.icon;
    button.setAttribute("aria-label", `${item.label}，切换${field === "season" ? "季节" : "时段"}`);
  }
}

function mountNavigation(season: Scene["season"]) {
  const stage = document.querySelector<HTMLElement>("[data-season-stage]");
  const root = stage?.querySelector<HTMLElement>("[data-nav-scene]");
  if (!stage || !root) return;
  const template = stage.querySelector<HTMLTemplateElement>(`[data-nav-season="${season}"]`);

  let dispose: (() => void) | undefined;
  let active = true;
  const mount = (setup?: (stage: HTMLElement, open: ReturnType<typeof mountGrove>["open"]) => void | (() => void)) => {
    if (!active) return;
    if (template) root.replaceChildren(template.content.cloneNode(true));
    const grove = mountGrove(stage, season);
    const stopGame = setup?.(stage, grove.open);
    dispose = () => {
      stopGame?.();
      grove.destroy();
    };
  };
  if (season === "winter") {
    void import("./winter/game").then(m => mount(m.mountWinter));
  } else if (season === "autumn") {
    void import("./autumn").then(m => mount(m.mountAutumn));
  } else mount();
  return () => {
    active = false;
    dispose?.();
    root.replaceChildren();
  };
}

function initScene() {
  let scene = initialScene();
  const holiday = resolveHoliday();
  document.documentElement.dataset.holiday = holiday;
  renderControls(scene);
  try {
    if (localStorage.getItem("jipai-surface-mode") === "dither") {
      document.documentElement.dataset.surfaceMode = "dither";
    } else {
      delete document.documentElement.dataset.surfaceMode;
    }
  } catch {
    // 使用默认卡片材质。
  }

  const stream = createStream(scene);
  let unmount = mountNavigation(scene.season);
  const unmountHoliday = mountHoliday(holiday);
  const controls = new AbortController();
  for (const field of ["season", "theme"] as const) {
    const button = document.querySelector<HTMLButtonElement>(`[data-pixel-stream-${field}-btn]`);
    button?.addEventListener("click", () => {
      scene = cycle(scene, field);
      renderControls(scene);
      stream?.update(scene);
      if (field === "season") {
        unmount?.();
        unmount = mountNavigation(scene.season);
      }
    }, { signal: controls.signal });
  }

  document.addEventListener("astro:before-swap", () => {
    controls.abort();
    stream?.destroy();
    unmount?.();
    unmountHoliday?.();
  }, { once: true });
}

document.addEventListener("astro:page-load", initScene);
