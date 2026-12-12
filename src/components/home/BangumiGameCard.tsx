import { useState } from "react";
import clsx from "clsx";
import { ContainerStyle } from "@utils/define";
import type { BangumiCollectionItem } from "@utils/bangumi";

const PAGE_SIZE = 3;

export default function BangumiGameCard({
  games,
}: {
  games: BangumiCollectionItem[];
}) {
  const [page, setPage] = useState(0);

  if (!games || games.length === 0) {
    return (
      <div
        className={clsx(
          "h-full min-h-[220px] p-6 pt-8 flex flex-col justify-center",
          ContainerStyle
        )}
      >
        <a
          href="https://bgm.tv/game/list/338144/do"
          target="_blank"
          rel="noreferrer"
          className="text-sm hover:underline"
          style={{ color: "var(--ui-text-muted)" }}
        >
          暂时没有拉取到 Bangumi 游戏记录，去主页看看 →
        </a>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(games.length / PAGE_SIZE));
  const safePage = page % totalPages;
  const start = safePage * PAGE_SIZE;

  const visibleGames: BangumiCollectionItem[] =
    games.length <= PAGE_SIZE
      ? games
      : Array.from(
          { length: PAGE_SIZE },
          (_, i) => games[(start + i) % games.length]
        );

  const gridColsClass =
    visibleGames.length === 1
      ? "grid-cols-1"
      : visibleGames.length === 2
        ? "grid-cols-2"
        : "grid-cols-3";

  const handleNextPage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPage((prev) => (prev + 1) % totalPages);
  };

  return (
    <div
      className={clsx(
        "relative h-full min-h-[220px] overflow-hidden",
        ContainerStyle
      )}
    >
      {totalPages > 1 && (
        <button
          type="button"
          onClick={handleNextPage}
          className="absolute top-2.5 right-2.5 z-20 px-2 py-0.5 bg-slate-950/80 border border-white/25 text-[11px] font-mono text-white hover:bg-slate-900 transition-colors cursor-pointer"
          aria-label="切换下一组游戏"
          title="换一组"
        >
          {safePage + 1}/{totalPages} ⏭
        </button>
      )}

      <div
        className={clsx(
          "grid h-full min-h-[220px] w-full divide-x-2 divide-slate-950/60",
          gridColsClass
        )}
      >
        {visibleGames.map((game) => (
          <a
            key={`${safePage}-${game.id}`}
            href={game.url}
            target="_blank"
            rel="noreferrer"
            title={game.name}
            className="group/item relative block h-full overflow-hidden bg-slate-900"
          >
            {game.cover ? (
              <img
                src={game.cover}
                alt={game.name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  if (
                    game.fallbackCover &&
                    e.currentTarget.src !== game.fallbackCover
                  ) {
                    e.currentTarget.src = game.fallbackCover;
                  }
                }}
                className="w-full h-full object-cover object-center block transition-transform duration-300 group-hover/item:scale-105"
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center p-3 text-center text-xs font-bold text-white"
                style={{
                  background:
                    "radial-gradient(circle at 30% 30%, #1e293b 0%, #090d16 80%)",
                }}
              >
                {game.name}
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/15 to-transparent pointer-events-none" />

            {game.rate > 0 && (
              <span className="absolute top-2 left-2 px-1.5 py-0.5 bg-slate-950/80 text-[10px] font-pixel font-bold text-amber-300 leading-none">
                ★{game.rate}
              </span>
            )}

            <div className="absolute bottom-2.5 left-2.5 right-2.5">
              <div className="text-xs sm:text-sm font-bold text-white leading-tight truncate group-hover/item:underline">
                {game.name}
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
