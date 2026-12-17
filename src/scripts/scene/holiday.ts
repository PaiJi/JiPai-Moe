import type { Holiday } from "@utils/holiday";

const XMAS_QUOTES = [
  "🎄 Merry Christmas! 圣诞快乐！",
  "🎁 企鹅小队偷偷塞了条咸鱼进圣诞袜…",
  "✨ Ho Ho Ho! 愿你今年不加班！",
  "❄️ 拆开一份像素雪花和热可可！",
];

const DROP_GIFT_QUOTES = [
  "🪂 接住了圣诞老人空投的礼物！",
  "🎁 空投拆开：一碗热腾腾的像素拉面！",
  "✨ 圣诞老人路过给你留了个彩蛋！",
];

const NEWYEAR_QUOTES = [
  "🎆 Happy New Year! 新年快乐！",
  "🧧 新年大吉，Bug 全退散！",
  "✨ 岁岁常欢愉，万事皆胜意！",
  "🎇 放一发像素烟花迎接新的一年！",
];

const XMAS_COLORS = ["#ef4444", "#22c55e", "#facc15", "#ffffff", "#38bdf8"];
const GIFT_PALETTES = [
  { box: "#ef4444", ribbon: "#facc15" },
  { box: "#3b82f6", ribbon: "#f8fafc" },
  { box: "#22c55e", ribbon: "#fef08a" },
];
const FIREWORK_PALETTES = [
  ["#facc15", "#fef08a", "#f97316", "#ffffff"],
  ["#ef4444", "#fb7185", "#facc15", "#ffffff"],
  ["#38bdf8", "#a855f7", "#f472b6", "#ffffff"],
];

export function mountHoliday(holiday: Holiday): (() => void) | undefined {
  if (holiday === "none") return;

  const stage = document.querySelector<HTMLElement>("[data-holiday-stage]");
  const fx = stage?.querySelector<HTMLElement>("[data-holiday-fx]");
  if (!stage || !fx) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ac = new AbortController();
  const timers = new Set<number>();

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };

  const showToast = (text: string, leftPct = 44) => {
    stage.querySelector(".holiday-toast")?.remove();
    const el = document.createElement("span");
    el.className = "holiday-toast";
    el.style.setProperty("--toast-left", `${Math.max(16, Math.min(84, leftPct))}%`);
    el.setAttribute("role", "status");
    el.textContent = text;
    stage.appendChild(el);
    schedule(() => el.remove(), 1950);
  };

  const spawnBurst = (
    leftPct: number,
    bottomPx: number,
    colors: string[],
    count = 14,
    radius = 36
  ) => {
    if (reduceMotion.matches) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const dist = radius * (0.55 + Math.random() * 0.55);
      const dx = Math.round(Math.cos(angle) * dist);
      const dy = Math.round(Math.sin(angle) * dist);
      const dur = Math.round(700 + Math.random() * 300);
      const dot = document.createElement("span");
      dot.className = "holiday-spark";
      dot.style.left = `${leftPct}%`;
      dot.style.bottom = `${bottomPx}px`;
      dot.style.background = colors[i % colors.length];
      fx.appendChild(dot);
      dot.animate(
        [
          { transform: "translate3d(0, 0, 0)", opacity: 1 },
          { transform: `translate3d(${Math.round((dx * 0.75) / 2) * 2}px, ${Math.round((dy * 0.75) / 2) * 2}px, 0)`, opacity: 1, offset: 0.7 },
          { transform: `translate3d(${Math.round(dx / 2) * 2}px, ${Math.round(dy / 2) * 2}px, 0)`, opacity: 0 },
        ],
        { duration: dur, easing: "steps(10, end)", fill: "forwards" }
      );
      schedule(() => dot.remove(), dur + 60);
    }
  };

  if (holiday === "christmas") {
    const giftBtn = stage.querySelector<HTMLButtonElement>("[data-holiday-gift]");
    const sleigh = stage.querySelector<HTMLElement>("[data-santa-sleigh]");
    let quoteIdx = 0;
    let dropIdx = 0;

    const dropParachuteGift = (leftPct: number) => {
      if (reduceMotion.matches || ac.signal.aborted) return;
      const palette = GIFT_PALETTES[dropIdx % GIFT_PALETTES.length];
      dropIdx += 1;

      const stageH = stage.getBoundingClientRect().height || 236;
      const dropDist = Math.max(90, Math.round(stageH - 64));

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "santa-drop-gift";
      btn.style.left = `${leftPct}%`;
      btn.title = "点击拆开空投礼物 🪂🎁";
      btn.setAttribute("aria-label", "拆开圣诞老人空投礼物");
      btn.innerHTML = `
        <svg width="24" height="32" viewBox="0 0 12 16" shape-rendering="crispEdges" class="block">
          <g class="gift-chute">
            <path fill="#f8fafc" d="M2 1h8v1h1v2H1V2h1Z" />
            <path fill="#ef4444" d="M4 1h4v3H4Z" />
            <path fill="#cbd5e1" d="M2 4h1v2H2zm7 0h1v2H9zM3 6h1v2H3zm5 0h1v2H8z" />
          </g>
          <rect x="2" y="8" width="8" height="8" fill="${palette.box}" />
          <rect x="5" y="8" width="2" height="8" fill="${palette.ribbon}" />
          <rect x="2" y="11" width="8" height="2" fill="${palette.ribbon}" />
        </svg>
      `;

      let opened = false;
      const openDrop = () => {
        if (opened) return;
        opened = true;
        btn.remove();
        spawnBurst(leftPct, 22, XMAS_COLORS, 14, 34);
        showToast(DROP_GIFT_QUOTES[dropIdx % DROP_GIFT_QUOTES.length], leftPct);
      };

      btn.addEventListener("click", openDrop, { signal: ac.signal });
      fx.appendChild(btn);

      // 用 Web Animations API 直接传具体像素值，整格左右摆动飘落（无斜角旋转）
      btn.animate(
        [
          { transform: "translate3d(-50%, 0px, 0)", opacity: 0 },
          { transform: `translate3d(-50%, ${Math.round((dropDist * 0.08) / 2) * 2}px, 0)`, opacity: 1, offset: 0.08 },
          { transform: `translate3d(calc(-50% + 10px), ${Math.round((dropDist * 0.3) / 2) * 2}px, 0)`, opacity: 1, offset: 0.3 },
          { transform: `translate3d(calc(-50% - 10px), ${Math.round((dropDist * 0.56) / 2) * 2}px, 0)`, opacity: 1, offset: 0.56 },
          { transform: `translate3d(calc(-50% + 6px), ${Math.round((dropDist * 0.82) / 2) * 2}px, 0)`, opacity: 1, offset: 0.82 },
          { transform: `translate3d(-50%, ${Math.round(dropDist / 2) * 2}px, 0)`, opacity: 1 },
        ],
        { duration: 4500, easing: "steps(30, end)", fill: "forwards" }
      );

      // 落地后收起降落伞，停留几秒若没人点再悄悄消失
      schedule(() => {
        if (opened || !btn.isConnected) return;
        btn.classList.add("is-landed");
        spawnBurst(leftPct, 10, ["#ffffff", "#bae6fd"], 5, 16);
      }, 4500);

      schedule(() => {
        if (!opened) btn.remove();
      }, 10500);
    };

    const flySanta = () => {
      if (!sleigh || reduceMotion.matches) return;
      sleigh.classList.remove("is-flying");
      void sleigh.offsetWidth;
      sleigh.classList.add("is-flying");

      // 飞行途中在中段空投 1~2 个降落伞礼物
      schedule(() => dropParachuteGift(36 + Math.round(Math.random() * 10)), 2500);
      schedule(() => dropParachuteGift(60 + Math.round(Math.random() * 12)), 4400);
    };

    sleigh?.addEventListener(
      "animationend",
      () => sleigh.classList.remove("is-flying"),
      { signal: ac.signal }
    );

    const scheduleSanta = (delayMs: number) => {
      schedule(() => {
        if (ac.signal.aborted) return;
        flySanta();
        scheduleSanta(26000 + Math.round(Math.random() * 10000));
      }, delayMs);
    };

    scheduleSanta(3500);

    giftBtn?.addEventListener(
      "click",
      () => {
        spawnBurst(44, 18, XMAS_COLORS, 14, 34);
        showToast(XMAS_QUOTES[quoteIdx % XMAS_QUOTES.length], 44);
        quoteIdx += 1;
        flySanta();
      },
      { signal: ac.signal }
    );
  } else if (holiday === "newyear") {
    const fwBtn = stage.querySelector<HTMLButtonElement>("[data-holiday-firework]");
    let quoteIdx = 0;
    let paletteIdx = 0;

    const launchFirework = (leftPct?: number) => {
      const x = leftPct ?? 18 + Math.round(Math.random() * 64);
      const y = 96 + Math.round(Math.random() * 72);
      const palette = FIREWORK_PALETTES[paletteIdx % FIREWORK_PALETTES.length];
      paletteIdx += 1;
      spawnBurst(x, y, palette, 16, 44);
    };

    const scheduleFirework = (delayMs: number) => {
      schedule(() => {
        if (ac.signal.aborted) return;
        launchFirework();
        scheduleFirework(5500 + Math.round(Math.random() * 4500));
      }, delayMs);
    };

    scheduleFirework(1800);

    fwBtn?.addEventListener(
      "click",
      () => {
        launchFirework(44);
        schedule(() => launchFirework(28 + Math.round(Math.random() * 44)), 220);
        showToast(NEWYEAR_QUOTES[quoteIdx % NEWYEAR_QUOTES.length], 44);
        quoteIdx += 1;
      },
      { signal: ac.signal }
    );
  }

  return () => {
    ac.abort();
    timers.forEach((id) => window.clearTimeout(id));
    timers.clear();
    fx.replaceChildren();
  };
}
