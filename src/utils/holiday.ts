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
