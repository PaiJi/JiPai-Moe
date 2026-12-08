import { useState } from "react";
import clsx from "clsx";
import { FaSteam } from "react-icons/fa";
import { ContainerStyle } from "@utils/define";

export interface SteamGameItem {
  name: string;
  cover: string;
  fallbackCover?: string;
  url: string;
  playtime2WeeksHours?: string;
  playtimeTotalHours?: string;
}

export default function SteamCard({
  games,
  isLive,
}: {
  games: SteamGameItem[];
  isLive: boolean;
}) {
  const [index, setIndex] = useState(0);
  const current = games[index] ?? games[0];

  if (!current) return null;

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIndex((prev) => (prev - 1 + games.length) % games.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIndex((prev) => (prev + 1) % games.length);
  };

  return (
    <div
      className={clsx(
        "h-full flex flex-col justify-between overflow-hidden group",
        ContainerStyle
      )}
    >
      {/* 上半段：严格按 Steam header.jpg 460:215 原始比例全宽展示，零裁剪、零遮挡 */}
      <a
        href={current.url || "https://store.steampowered.com"}
        target="_blank"
        rel="noreferrer"
        className="block w-full aspect-[460/215] overflow-hidden bg-slate-900"
        style={{ borderBottom: "2px solid var(--ui-border)" }}
      >
        <img
          key={current.cover}
          src={current.cover}
          alt={current.name}
          referrerPolicy="no-referrer"
          onError={(e) => {
            if (
              current.fallbackCover &&
              e.currentTarget.src !== current.fallbackCover
            ) {
              e.currentTarget.src = current.fallbackCover;
            }
          }}
          className="w-full h-full object-cover object-center block transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </a>

      {/* 下半段：游戏信息 + 复古播放器上下切换按钮 */}
      <div className="flex-1 flex items-center justify-between gap-3 px-4 py-3.5">
        <a
          href={current.url || "https://store.steampowered.com"}
          target="_blank"
          rel="noreferrer"
          className="min-w-0 flex-1 group/title"
        >
          <div className="text-base font-bold text-slate-700 group-hover/title:underline truncate">
            {current.name}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mt-0.5 truncate">
            <FaSteam className="shrink-0" />
            <span>
              {isLive && current.playtime2WeeksHours
                ? `近两周 ${current.playtime2WeeksHours}h · 累计 ${current.playtimeTotalHours}h`
                : current.playtimeTotalHours
                  ? `累计游玩 ${current.playtimeTotalHours}h`
                  : "NOW PLAYING"}
            </span>
          </div>
        </a>

        {games.length > 1 && (
          <div
            className="shrink-0 inline-flex items-center font-mono text-[11px] border"
            style={{
              backgroundColor: "var(--ui-surface-sub)",
              borderColor: "var(--ui-border-soft)",
              color: "var(--ui-text)",
            }}
          >
            <button
              type="button"
              onClick={handlePrev}
              className="px-2 py-1 hover:opacity-75 transition-opacity"
              aria-label="上一款游戏"
              title="上一款"
            >
              ⏮
            </button>
            <span
              className="px-2 py-1 border-x select-none"
              style={{ borderColor: "var(--ui-border-soft)" }}
            >
              {index + 1}/{games.length}
            </span>
            <button
              type="button"
              onClick={handleNext}
              className="px-2 py-1 hover:opacity-75 transition-opacity"
              aria-label="下一款游戏"
              title="下一款"
            >
              ⏭
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
