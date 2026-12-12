import type { Season, TimeTheme } from "./settings";

interface Palette {
  grassBg: string;
  grassMid: string;
  grassTufts: [string, string, string];
  sand: string;
  waterShallow: string;
  waterMid: string;
  waterDeep: string;
  stoneDark: string;
  stoneLight: string;
  sparkle: string;
  fishBody: string;
  fishFin: string;
  leafMain: string;
  leafHi: string;
  flowers: [string, string, string];
  flowerStem: string;
}

// 全屏背景配色更柔和清淡，保证页面文字与卡片始终清晰舒适
const PALETTES: Record<TimeTheme, Palette> = {
  day: {
    grassBg: "#f5f9f4",
    grassMid: "#e7f2e5",
    grassTufts: ["#cce3c6", "#b8d7b2", "#d8ead3"],
    sand: "#f2ede0",
    waterShallow: "#c4e4f9",
    waterMid: "#99ccf2",
    waterDeep: "#7eb8e8",
    stoneDark: "#6aa0d0",
    stoneLight: "#a7d2f3",
    sparkle: "rgba(255, 255, 255, 0.8)",
    fishBody: "rgba(44, 88, 132, 0.52)",
    fishFin: "rgba(44, 88, 132, 0.32)",
    leafMain: "#62ae6f",
    leafHi: "#96d89d",
    flowers: ["#ffffff", "#fde047", "#fda4af"],
    flowerStem: "#86bc80",
  },
  sunset: {
    grassBg: "#faf4ee",
    grassMid: "#f0e3d6",
    grassTufts: ["#dcc8b3", "#ccb39a", "#e6d7c7"],
    sand: "#f3e3d3",
    waterShallow: "#fbdcc4",
    waterMid: "#edb4a7",
    waterDeep: "#9eb2ce",
    stoneDark: "#7989a3",
    stoneLight: "#cec2d1",
    sparkle: "rgba(255, 245, 224, 0.85)",
    fishBody: "rgba(76, 65, 92, 0.48)",
    fishFin: "rgba(76, 65, 92, 0.28)",
    leafMain: "#bc8258",
    leafHi: "#e2aa7a",
    flowers: ["#fff7ed", "#fdba74", "#f9a8d4"],
    flowerStem: "#a68e74",
  },
  night: {
    grassBg: "#1b2736",
    grassMid: "#213144",
    grassTufts: ["#293e55", "#314963", "#1e2d3f"],
    sand: "#2f4052",
    waterShallow: "#2f4d70",
    waterMid: "#243f5e",
    waterDeep: "#1a2f4a",
    stoneDark: "#14243a",
    stoneLight: "#36567a",
    sparkle: "rgba(191, 219, 254, 0.65)",
    fishBody: "rgba(10, 20, 34, 0.68)",
    fishFin: "rgba(10, 20, 34, 0.42)",
    leafMain: "#2f6b56",
    leafHi: "#4c967a",
    flowers: ["#cbd5e1", "#fef08a", "#f5d0fe"],
    flowerStem: "#2b4a42",
  },
};

// 时段决定水色和光照，季节只覆盖河岸、植被和随水漂流的细节。
const banks: Record<Season, Record<TimeTheme, Partial<Palette>>> = {
  spring: {
    day: {
      grassBg: "#f0f9df", grassMid: "#d9efb8", grassTufts: ["#c9e6a1", "#b2d68b", "#d9edb4"],
      flowerStem: "#88b957", flowers: ["#f39ab0", "#edb944", "#9594df"],
      leafMain: "#ffbdd0", leafHi: "#fff5f8",
    },
    sunset: {
      grassBg: "#f7f4d9", grassMid: "#e5e6b4", grassTufts: ["#d6d993", "#bdc67e", "#e6e5ae"],
      flowerStem: "#9aa65c", flowers: ["#eb859b", "#efa546", "#a88cc7"],
      leafMain: "#f98ca7", leafHi: "#ffdfeb",
    },
    night: {
      grassBg: "#1c302c", grassMid: "#29443a", grassTufts: ["#395747", "#48674b", "#2e493e"],
      flowerStem: "#547656", flowers: ["#cc89ab", "#c19753", "#8886bd"],
      leafMain: "#b878a2", leafHi: "#ffcfe6",
    },
  },
  summer: { day: {}, sunset: {}, night: {} },
  autumn: {
    day: {
      grassBg: "#fff5e5", grassMid: "#f6dfb8", grassTufts: ["#eac38b", "#e4ad75", "#f1d7a8"],
      flowers: ["#d9763e", "#da9c33", "#b85033"], leafMain: "#cc6430", leafHi: "#ffbd66",
    },
    sunset: {
      grassBg: "#fbe5cf", grassMid: "#efc399", grassTufts: ["#d99a67", "#d78861", "#edbb86"],
      flowers: ["#bf582d", "#eba238", "#aa4634"], leafMain: "#a94e2d", leafHi: "#ffb348",
    },
    night: {
      grassBg: "#2c2428", grassMid: "#413335", grassTufts: ["#593c36", "#654738", "#463438"],
      flowers: ["#c57748", "#e0a751", "#914940"], leafMain: "#a05732", leafHi: "#ffbe72",
    },
  },
  winter: {
    day: {
      grassBg: "#f2f7fc", grassMid: "#dcebf6", grassTufts: ["#c7e1f5", "#b7cfe7", "#d5e4f3"],
      sand: "#fff", flowers: ["#fff", "#d3e6f4", "#fff"], leafMain: "#d2ecff", leafHi: "#fff",
    },
    sunset: {
      grassBg: "#f4eef5", grassMid: "#e6dfe9", grassTufts: ["#e4cfc6", "#cfc4cc", "#e3d6df"],
      sand: "#fff7f3", flowers: ["#fff", "#ffe0cb", "#fff"], leafMain: "#ffe5d9", leafHi: "#fff",
    },
    night: {
      grassBg: "#1c2b42", grassMid: "#314c6b", grassTufts: ["#344e6e", "#405e80", "#2b405b"],
      sand: "#6995ba", flowers: ["#abcce8", "#83acce", "#c8e0f5"], leafMain: "#6695c0", leafHi: "#bedff9",
    },
  },
};

export function getPalette(season: Season, theme: TimeTheme): Palette {
  return { ...PALETTES[theme], ...banks[season][theme] };
}

