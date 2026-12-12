import {
  getShanghaiHoliday,
  parseHolidayParam,
  type Holiday,
} from "@utils/holiday";

export const seasons = {
  spring: { label: "春天", icon: "tree" },
  summer: { label: "夏天", icon: "sunglasses" },
  autumn: { label: "秋天", icon: "leaf" },
  winter: { label: "冬天", icon: "snowflake" },
};

export const themes = {
  day: { label: "白天", icon: "sun" },
  sunset: { label: "傍晚", icon: "sunset" },
  night: { label: "夜晚", icon: "moon" },
};

export type Season = keyof typeof seasons;
export type TimeTheme = keyof typeof themes;
export interface Scene {
  season: Season;
  theme: TimeTheme;
}

const seasonOrder = Object.keys(seasons) as Season[];
const themeOrder = Object.keys(themes) as TimeTheme[];
const keys = { season: "jipai-stream-season", theme: "jipai-stream-theme" };

function getShanghaiPart(
  partType: "month" | "hour",
  now = new Date()
): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Shanghai",
      ...(partType === "month"
        ? { month: "numeric" }
        : { hour: "numeric", hourCycle: "h23" }),
    }).formatToParts(now);
    const val = Number(parts.find((p) => p.type === partType)?.value);
    if (Number.isFinite(val)) return val;
  } catch {
    // fallback below
  }
  return partType === "month" ? now.getMonth() + 1 : now.getHours();
}

function prefersDarkMode(): boolean {
  try {
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  } catch {
    return false;
  }
}

function buildTimeSeason(): Season | null {
  try {
    const attr = document.documentElement.dataset.defaultSeason;
    return seasonOrder.find((option) => option === attr) ?? null;
  } catch {
    return null;
  }
}

function preference<T extends string>(key: string, options: T[], fallback: T): T {
  try {
    const saved = sessionStorage.getItem(key);
    return options.find((option) => option === saved) ?? fallback;
  } catch {
    return fallback;
  }
}

export function initialScene(now = new Date()): Scene {
  const shanghaiMonth = getShanghaiPart("month", now);
  const calendarFallback =
    seasonOrder[Math.floor(((shanghaiMonth - 1 + 10) % 12) / 3)];
  // 优先读取 Astro 构建期根据上海气温写入的季节
  const defaultSeason = buildTimeSeason() ?? calendarFallback;

  // 时段优先响应浏览器暗色偏好，否则按上海当地时间划分
  const shanghaiHour = getShanghaiPart("hour", now);
  const defaultTheme: TimeTheme = prefersDarkMode()
    ? "night"
    : shanghaiHour < 6 || shanghaiHour >= 20
      ? "night"
      : shanghaiHour < 17
        ? "day"
        : "sunset";

  return {
    season: preference(keys.season, seasonOrder, defaultSeason),
    theme: preference(keys.theme, themeOrder, defaultTheme),
  };
}

function next<T>(order: T[], current: T) {
  return order[(order.indexOf(current) + 1) % order.length];
}

export function cycle(scene: Scene, field: keyof Scene): Scene {
  const updated =
    field === "season"
      ? { ...scene, season: next(seasonOrder, scene.season) }
      : { ...scene, theme: next(themeOrder, scene.theme) };
  try {
    sessionStorage.setItem(keys[field], updated[field]);
  } catch {
    // 禁用浏览器存储时，当前页面仍可切换。
  }
  return updated;
}

/**
 * 解析当前生效的节日：
 * 1. URL 参数 ?holiday=christmas|newyear|none（用于随时预览，存入 sessionStorage 方便跨页查看）
 * 2. 否则按上海当地日期自动生效（12/20–12/26 圣诞节，12/31–1/5 新年）
 */
export function resolveHoliday(now = new Date()): Holiday {
  try {
    const param = parseHolidayParam(
      new URLSearchParams(window.location.search).get("holiday")
    );
    if (param) {
      sessionStorage.setItem("jipai-holiday-preview", param);
      return param;
    }
    const saved = parseHolidayParam(
      sessionStorage.getItem("jipai-holiday-preview")
    );
    if (saved) return saved;
  } catch {
    // 忽略存储不可用
  }
  return getShanghaiHoliday(now);
}

