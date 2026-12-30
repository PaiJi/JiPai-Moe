export type Holiday = "christmas" | "newyear" | "none";

function getShanghaiMonthDay(now = new Date()): { month: number; day: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Shanghai",
      month: "numeric",
      day: "numeric",
    }).formatToParts(now);
    const month = Number(parts.find((p) => p.type === "month")?.value);
    const day = Number(parts.find((p) => p.type === "day")?.value);
    if (Number.isFinite(month) && Number.isFinite(day)) {
      return { month, day };
    }
  } catch {
    // fallback below
  }
  return { month: now.getMonth() + 1, day: now.getDate() };
}

/**
 * 按上海当地日期自动判定节日窗口：
 * - 圣诞节：12 月 20 日 ~ 12 月 26 日
 * - 新年：12 月 31 日 ~ 1 月 5 日
 */
export function getShanghaiHoliday(now = new Date()): Holiday {
  const { month, day } = getShanghaiMonthDay(now);
  if (month === 12 && day >= 20 && day <= 26) return "christmas";
  if ((month === 12 && day >= 31) || (month === 1 && day <= 5)) return "newyear";
  return "none";
}

export function parseHolidayParam(value: string | null | undefined): Holiday | null {
  if (value === "christmas" || value === "newyear" || value === "none") {
    return value;
  }
  return null;
}

/** 3×5 整数网格像素数字 SVG path（无重叠 1px 矩形子路径） */
export const PIXEL_DIGITS: Record<string, string> = {
  "0": "M0 0h3v1H0zm0 1h1v3H0zm2 0h1v3H2zM0 4h3v1H0z",
  "1": "M1 0h1v4H1zM0 1h1v1H0zM0 4h3v1H0z",
  "2": "M0 0h3v1H0zm2 1h1v1H2zM0 2h3v1H0zm0 1h1v1H0zm0 1h3v1H0z",
  "3": "M0 0h3v1H0zm2 1h1v1H2zM1 2h2v1H1zm1 1h1v1H2zM0 4h3v1H0z",
  "4": "M0 0h1v3H0zm2 0h1v5H2zM1 2h1v1H1z",
  "5": "M0 0h3v1H0zm0 1h1v1H0zm0 1h3v1H0zm2 1h1v1H2zM0 4h3v1H0z",
  "6": "M0 0h3v1H0zm0 1h1v1H0zm0 1h3v1H0zm0 1h1v1H0zm2 0h1v1H2zM0 4h3v1H0z",
  "7": "M0 0h3v1H0zm2 1h1v1H2zM1 2h1v3H1z",
  "8": "M0 0h3v1H0zm0 1h1v1H0zm2 0h1v1H2zM0 2h3v1H0zm0 1h1v1H0zm2 0h1v1H2zM0 4h3v1H0z",
  "9": "M0 0h3v1H0zm0 1h1v1H0zm2 0h1v1H2zM0 2h3v1H0zm2 1h1v1H2zM0 4h3v1H0z",
};

/**
 * 按上海当地日期计算当前对应的新年年份：
 * - 7 月及以后指向即将到来的下一年（如 2026-12-31 → 2027）
 * - 1~6 月保持当年（如 2027-01-03 → 2027）
 */
export function getShanghaiNewYearNumber(now = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "numeric",
    }).formatToParts(now);
    const year = Number(parts.find((p) => p.type === "year")?.value);
    const month = Number(parts.find((p) => p.type === "month")?.value);
    if (Number.isFinite(year) && Number.isFinite(month)) {
      return month >= 7 ? year + 1 : year;
    }
  } catch {
    // fallback below
  }
  const month = now.getMonth() + 1;
  return month >= 7 ? now.getFullYear() + 1 : now.getFullYear();
}

/**
 * 计算距离上海时间目标新年零点（1 月 1 日 00:00:00+08:00）的倒计时。
 * 仅在距离零点 14 天内且尚未跨年时返回，否则返回 null。
 */
export function getNewYearCountdown(
  now = new Date(),
  targetYear = getShanghaiNewYearNumber(now)
): { remainingMs: number; label: string } | null {
  const midnightUtc = Date.UTC(targetYear - 1, 11, 31, 16, 0, 0);
  const remainingMs = midnightUtc - now.getTime();
  if (remainingMs <= 0 || remainingMs > 14 * 86_400_000) {
    return null;
  }

  const totalSec = Math.ceil(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  let label: string;
  if (days > 0) {
    label = `⏳ 距离 ${targetYear} 新年还有 ${days}天 ${hours}小时 ${minutes}分！`;
  } else if (hours > 0) {
    label = `⏳ 距离 ${targetYear} 零点还有 ${hours}小时 ${minutes}分 ${seconds}秒！`;
  } else if (minutes > 0) {
    label = `⏳ 跨年倒计时 ${minutes}分 ${seconds}秒！准备好迎接 ${targetYear}！`;
  } else {
    label = `⏳ 跨年最后 ${seconds} 秒！！迎接 ${targetYear}！`;
  }

  return { remainingMs, label };
}
