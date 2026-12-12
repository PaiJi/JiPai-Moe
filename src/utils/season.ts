export type BuildSeason = "spring" | "summer" | "autumn" | "winter";

const SEASON_ORDER: BuildSeason[] = ["spring", "summer", "autumn", "winter"];
const SHANGHAI_WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=31.2304&longitude=121.4737&daily=temperature_2m_mean&past_days=5&forecast_days=1&timezone=Asia%2FShanghai";

function getShanghaiMonth(now = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Shanghai",
      month: "numeric",
    }).formatToParts(now);
    const monthPart = parts.find((p) => p.type === "month")?.value;
    const month = monthPart ? Number(monthPart) : now.getMonth() + 1;
    return Number.isFinite(month) && month >= 1 && month <= 12
      ? month
      : now.getMonth() + 1;
  } catch {
    return now.getMonth() + 1;
  }
}

function calendarFallbackSeason(now = new Date()): BuildSeason {
  const month = getShanghaiMonth(now);
  return SEASON_ORDER[Math.floor(((month - 1 + 10) % 12) / 3)];
}

/**
 * 按中国国家标准 GB/T 42074-2022（上海气象季节口径）
 * 近 5 日平均气温：< 10°C 冬，>= 22°C 夏，10~22°C 上半年春 / 下半年秋
 */
function seasonFromTemp(avgTemp: number, now = new Date()): BuildSeason {
  if (avgTemp < 10) return "winter";
  if (avgTemp >= 22) return "summer";
  return getShanghaiMonth(now) <= 6 ? "spring" : "autumn";
}

let cachedSeasonPromise: Promise<BuildSeason> | null = null;

/** 在 Astro 构建期拉取上海近 5 日均温并判定季节（同一次构建仅请求一次） */
export function fetchShanghaiSeason(): Promise<BuildSeason> {
  if (cachedSeasonPromise) return cachedSeasonPromise;

  cachedSeasonPromise = (async () => {
    try {
      const res = await fetch(SHANGHAI_WEATHER_URL, {
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return calendarFallbackSeason();

      const json = (await res.json()) as {
        daily?: { temperature_2m_mean?: Array<number | null> };
      };
      const temps = (json?.daily?.temperature_2m_mean ?? []).filter(
        (v): v is number => typeof v === "number" && Number.isFinite(v)
      );
      if (temps.length === 0) return calendarFallbackSeason();

      const recent = temps.slice(-5);
      const avgTemp = recent.reduce((sum, t) => sum + t, 0) / recent.length;
      return seasonFromTemp(avgTemp);
    } catch {
      return calendarFallbackSeason();
    }
  })();

  return cachedSeasonPromise;
}
