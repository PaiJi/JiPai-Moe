import type { KeyboardEvent, MouseEvent } from "react";
import clsx from "clsx";
import { ContainerStyle } from "@utils/define";
import type { Mastodon } from "../../types/api";

const PROFILE_URL = "https://acg.mn/@jipai";

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const ts = date.getTime();
  if (Number.isNaN(ts)) return "";

  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "刚刚";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}.${m}.${d}`;
}

function PixelQuoteMark() {
  return (
    <svg
      className="absolute top-4 right-5 pointer-events-none select-none"
      width="30"
      height="22"
      viewBox="0 0 15 11"
      shapeRendering="crispEdges"
      fill="var(--ui-accent)"
      opacity="0.22"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="6" height="6" />
      <rect x="3" y="6" width="3" height="2" />
      <rect x="1" y="8" width="3" height="2" />
      <rect x="9" y="0" width="6" height="6" />
      <rect x="12" y="6" width="3" height="2" />
      <rect x="10" y="8" width="3" height="2" />
    </svg>
  );
}

export default function MastodonCard({
  latestTweet,
  loading,
  error,
}: {
  loading: boolean;
  error?: boolean;
  latestTweet?: Mastodon;
}) {
  if (loading) {
    return (
      <div
        className={clsx(
          "relative h-full min-h-[220px] p-6 pt-9 flex flex-col justify-between",
          ContainerStyle
        )}
      >
        <PixelQuoteMark />
        <div
          className="my-auto text-sm font-mono"
          style={{ color: "var(--ui-text-subtle)" }}
        >
          加载中...
        </div>
      </div>
    );
  }

  if (error || !latestTweet?.content) {
    return (
      <a
        href={PROFILE_URL}
        target="_blank"
        rel="noreferrer"
        className={clsx(
          "relative h-full min-h-[220px] p-6 pt-9 flex flex-col justify-between transition-transform duration-150 hover:translate-x-[1px] hover:translate-y-[1px]",
          ContainerStyle
        )}
      >
        <PixelQuoteMark />
        <p
          className="my-auto text-[15px] leading-7"
          style={{ color: "var(--ui-text-muted)" }}
        >
          暂时没有拉取到最新碎碎念，点这里去时间线看看 →
        </p>
      </a>
    );
  }

  const postUrl = latestTweet.url || PROFILE_URL;
  const relativeTime = formatRelativeTime(latestTweet.created_at);
  const fullTime = new Date(latestTweet.created_at).toLocaleString("zh-CN", {
    hour12: false,
  });

  const imageAttachments = (latestTweet.media_attachments || []).filter(
    (m) => m.type === "image" && (m.preview_url || m.url)
  );
  const firstImage = imageAttachments[0];
  const extraImageCount = imageAttachments.length - 1;

  const openPost = () => {
    window.open(postUrl, "_blank", "noopener,noreferrer");
  };

  const handleCardClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("a")) return;
    if (window.getSelection()?.toString()) return;
    openPost();
  };

  const handleCardKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPost();
    }
  };

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={handleCardKeyDown}
      className={clsx(
        "relative h-full min-h-[220px] p-6 pt-9 flex flex-col justify-between cursor-pointer transition-transform duration-150 hover:translate-x-[1px] hover:translate-y-[1px]",
        ContainerStyle
      )}
    >
      <PixelQuoteMark />

      <div className="my-auto flex items-center gap-4 min-w-0">
        <div className="flex-1 min-w-0">
          {latestTweet.spoiler_text && (
            <div
              className="text-xs font-mono font-semibold mb-1.5 truncate"
              style={{ color: "var(--ui-accent-text)" }}
            >
              [CW] {latestTweet.spoiler_text}
            </div>
          )}
          <div
            className="mastodon-content text-[15px] leading-7 break-words line-clamp-4"
            style={{ color: "var(--ui-text)" }}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: latestTweet.content }}
          />
        </div>

        {firstImage && (
          <div
            className="relative w-16 h-16 shrink-0 overflow-hidden border-2"
            style={{ borderColor: "var(--ui-border-soft)" }}
          >
            <img
              src={firstImage.preview_url || firstImage.url}
              alt={firstImage.description || "附图"}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover block"
            />
            {extraImageCount > 0 && (
              <span
                className="absolute bottom-0 right-0 px-1 font-mono text-[10px] leading-tight"
                style={{
                  backgroundColor: "var(--ui-tab-active-bg)",
                  color: "var(--ui-tab-active-text)",
                }}
              >
                +{extraImageCount}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 mt-4">
        <div className="flex items-center gap-2 min-w-0">
          {latestTweet.account?.avatar && (
            <div
              className="w-7 h-7 shrink-0 overflow-hidden border-2"
              style={{
                borderColor: "var(--ui-border)",
                backgroundColor: "var(--ui-surface-sub)",
              }}
            >
              <img
                src={latestTweet.account.avatar}
                alt={latestTweet.account.display_name || "jipai"}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover block"
              />
            </div>
          )}
          {latestTweet.account?.display_name && (
            <span
              className="text-xs font-semibold truncate"
              style={{ color: "var(--ui-text-muted)" }}
            >
              {latestTweet.account.display_name}
            </span>
          )}
        </div>

        {relativeTime && (
          <time
            dateTime={latestTweet.created_at}
            title={fullTime}
            className="text-xs font-mono shrink-0"
            style={{ color: "var(--ui-text-subtle)" }}
          >
            {relativeTime}
          </time>
        )}
      </div>
    </div>
  );
}
