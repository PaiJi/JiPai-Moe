import { useEffect, useState } from "react";
import clsx from "clsx";
import { FaGithub } from "react-icons/fa";
import { ContainerStyle } from "@utils/define";

interface GitHubEvent {
  id: string;
  type: string;
  repo: { name: string };
  created_at: string;
  payload?: {
    ref?: string;
    ref_type?: string;
    action?: string;
    commits?: { message: string }[];
    pull_request?: { title?: string };
    issue?: { title?: string };
    release?: { tag_name?: string };
  };
}

interface FormattedEvent {
  id: string;
  tag: string;
  repo: string;
  detail: string;
  url: string;
  timeAgo: string;
}

interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface ContributionsResponse {
  contributions: ContributionDay[];
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  );
  if (diffSec < 60) return "刚刚";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

function summarizeEvent(ev: GitHubEvent): FormattedEvent | null {
  const shortRepo = ev.repo.name.replace(/^PaiJi\//, "");
  const url = `https://github.com/${ev.repo.name}`;
  const timeAgo = formatRelativeTime(ev.created_at);

  switch (ev.type) {
    case "PushEvent": {
      const msg = ev.payload?.commits?.[0]?.message?.split("\n")[0];
      return {
        id: ev.id,
        tag: "PUSH",
        repo: shortRepo,
        detail:
          msg ||
          `推送到 ${ev.payload?.ref?.replace("refs/heads/", "") || "main"}`,
        url,
        timeAgo,
      };
    }
    case "CreateEvent":
      return {
        id: ev.id,
        tag: "NEW",
        repo: shortRepo,
        detail: `创建了 ${ev.payload?.ref_type || "仓库"}${ev.payload?.ref ? ` ${ev.payload.ref}` : ""}`,
        url,
        timeAgo,
      };
    case "WatchEvent":
      return {
        id: ev.id,
        tag: "STAR",
        repo: ev.repo.name,
        detail: "点亮了 Star",
        url,
        timeAgo,
      };
    case "ForkEvent":
      return {
        id: ev.id,
        tag: "FORK",
        repo: ev.repo.name,
        detail: "Fork 了仓库",
        url,
        timeAgo,
      };
    case "PullRequestEvent":
      return {
        id: ev.id,
        tag: "PR",
        repo: shortRepo,
        detail:
          ev.payload?.pull_request?.title ||
          `${ev.payload?.action || "updated"} PR`,
        url,
        timeAgo,
      };
    case "IssuesEvent":
      return {
        id: ev.id,
        tag: "ISSUE",
        repo: shortRepo,
        detail:
          ev.payload?.issue?.title ||
          `${ev.payload?.action || "updated"} issue`,
        url,
        timeAgo,
      };
    case "ReleaseEvent":
      return {
        id: ev.id,
        tag: "REL",
        repo: shortRepo,
        detail: `发布了 ${ev.payload?.release?.tag_name || "新版本"}`,
        url,
        timeAgo,
      };
    default:
      return null;
  }
}

async function fetchGitHubActivity(
  signal?: AbortSignal
): Promise<FormattedEvent[]> {
  const res = await fetch(
    "https://api.github.com/users/PaiJi/events/public?per_page=15",
    { headers: { Accept: "application/vnd.github+json" }, signal }
  );
  if (!res.ok) throw new Error("GitHub API unavailable");
  const raw = (await res.json()) as GitHubEvent[];
  return raw
    .map(summarizeEvent)
    .filter((item): item is FormattedEvent => item !== null)
    .slice(0, 3);
}

async function fetchContributions(
  signal?: AbortSignal
): Promise<ContributionDay[]> {
  const res = await fetch(
    "https://github-contributions-api.jogruber.de/v4/PaiJi?y=last",
    { signal }
  );
  if (!res.ok) throw new Error("Contributions API unavailable");
  const json = (await res.json()) as ContributionsResponse;
  const all = json.contributions ?? [];
  // 取最近 20 周（140 天），刚好铺满卡片宽度
  return all.slice(-140);
}

const LEVEL_VARS = [
  "var(--gh-l0)",
  "var(--gh-l1)",
  "var(--gh-l2)",
  "var(--gh-l3)",
  "var(--gh-l4)",
];

export default function GitHubActivityCard() {
  const [view, setView] = useState<"feed" | "tiles">("feed");
  const [hoveredDay, setHoveredDay] = useState<ContributionDay | null>(null);

  const [events, setEvents] = useState<FormattedEvent[] | null>(null);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState(false);

  const [days, setDays] = useState<ContributionDay[] | null>(null);
  const [tilesLoading, setTilesLoading] = useState(false);
  const [tilesError, setTilesError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);

    setEventsLoading(true);
    setEventsError(false);

    fetchGitHubActivity(controller.signal)
      .then((data) => {
        setEvents(data);
        setEventsLoading(false);
      })
      .catch(() => {
        setEventsError(true);
        setEventsLoading(false);
      })
      .finally(() => {
        window.clearTimeout(timer);
      });

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (view !== "tiles" || days !== null) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);

    setTilesLoading(true);
    setTilesError(false);

    fetchContributions(controller.signal)
      .then((data) => {
        setDays(data);
        setTilesLoading(false);
      })
      .catch(() => {
        setTilesError(true);
        setTilesLoading(false);
      })
      .finally(() => {
        window.clearTimeout(timer);
      });

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [view, days]);

  const primary = events?.[0];
  const rest = events?.slice(1) ?? [];
  const totalRecent = days?.reduce((sum, d) => sum + d.count, 0) ?? 0;

  return (
    <div
      className={clsx(
        "relative h-full min-h-[220px] p-6 pt-8 flex flex-col justify-between gap-4",
        ContainerStyle
      )}
    >
      {/* 右上角视图切换：动态 | 瓷砖 */}
      <div
        className="absolute top-3 right-3 z-10 inline-flex items-center font-mono text-[11px] border"
        style={{
          backgroundColor: "var(--ui-surface-sub)",
          borderColor: "var(--ui-border-soft)",
        }}
      >
        <button
          type="button"
          onClick={() => setView("feed")}
          className="px-2 py-0.5 transition-colors font-semibold"
          style={
            view === "feed"
              ? {
                  backgroundColor: "var(--ui-tab-active-bg)",
                  color: "var(--ui-tab-active-text)",
                }
              : { color: "var(--ui-text-subtle)" }
          }
        >
          动态
        </button>
        <button
          type="button"
          onClick={() => setView("tiles")}
          className="px-2 py-0.5 transition-colors font-semibold border-l"
          style={
            view === "tiles"
              ? {
                  backgroundColor: "var(--ui-tab-active-bg)",
                  color: "var(--ui-tab-active-text)",
                  borderColor: "var(--ui-border-soft)",
                }
              : {
                  color: "var(--ui-text-subtle)",
                  borderColor: "var(--ui-border-soft)",
                }
          }
        >
          瓷砖
        </button>
      </div>

      {view === "feed" ? (
        eventsLoading ? (
          <div className="my-auto text-sm font-mono text-slate-400">
            正在拉取 @PaiJi 动态...
          </div>
        ) : eventsError || !primary ? (
          <a
            href="https://github.com/PaiJi"
            target="_blank"
            rel="noreferrer"
            className="my-auto group"
          >
            <div className="text-xl font-bold text-slate-700 group-hover:underline">
              github.com/PaiJi
            </div>
            <p className="text-sm text-slate-500 mt-1.5">
              前往查看最新开源提交与仓库动态 →
            </p>
          </a>
        ) : (
          <div className="flex flex-col gap-4 mt-1">
            <a
              href={primary.url}
              target="_blank"
              rel="noreferrer"
              className="group block"
            >
              <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                <span
                  className="font-bold"
                  style={{ color: "var(--ui-accent-text)" }}
                >
                  {primary.tag}
                </span>
                <span>· {primary.timeAgo}</span>
              </div>
              <h3 className="mt-1 text-xl font-bold text-slate-700 group-hover:underline truncate">
                {primary.repo}
              </h3>
              <p className="mt-1 text-sm text-slate-500 line-clamp-2">
                {primary.detail}
              </p>
            </a>

            {rest.length > 0 && (
              <ul
                className="pt-3 space-y-2 border-t"
                style={{ borderColor: "var(--ui-border-soft)" }}
              >
                {rest.map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 text-xs text-slate-500 hover:underline"
                    >
                      <span className="truncate">
                        <span
                          className="font-mono font-semibold mr-1.5"
                          style={{ color: "var(--ui-accent-text)" }}
                        >
                          {item.tag}
                        </span>
                        <span className="font-medium text-slate-700">
                          {item.repo}
                        </span>
                      </span>
                      <span className="font-mono text-slate-400 shrink-0">
                        {item.timeAgo}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      ) : tilesLoading ? (
        <div className="my-auto text-sm font-mono text-slate-400">
          正在加载贡献瓷砖...
        </div>
      ) : tilesError || !days || days.length === 0 ? (
        <div className="my-auto text-sm text-slate-500">
          暂时无法加载贡献瓷砖，请稍后再试。
        </div>
      ) : (
        <div className="my-auto pt-2 flex flex-col gap-3">
          {/* 7 行 × 20 列像素贡献瓷砖 */}
          <div
            className="grid grid-flow-col grid-rows-7 gap-[3px] w-full"
            onMouseLeave={() => setHoveredDay(null)}
          >
            {days.map((day) => (
              <div
                key={day.date}
                onMouseEnter={() => setHoveredDay(day)}
                className="aspect-square w-full transition-transform hover:scale-125"
                style={{ backgroundColor: LEVEL_VARS[day.level] }}
                title={`${day.date}: ${day.count} 次贡献`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="truncate">
              {hoveredDay
                ? `${hoveredDay.date} · ${hoveredDay.count} 次贡献`
                : `近 20 周共 ${totalRecent} 次贡献`}
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <span>少</span>
              {LEVEL_VARS.map((v, i) => (
                <span
                  key={i}
                  className="inline-block w-2.5 h-2.5"
                  style={{ backgroundColor: v }}
                />
              ))}
              <span>多</span>
            </span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs font-mono text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <FaGithub />
          <span>@PaiJi</span>
        </span>
        <a
          href="https://github.com/PaiJi"
          target="_blank"
          rel="noreferrer"
          className="hover:underline"
          style={{ color: "var(--ui-accent-text)" }}
        >
          GitHub →
        </a>
      </div>
    </div>
  );
}
