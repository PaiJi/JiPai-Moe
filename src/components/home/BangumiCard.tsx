import clsx from "clsx";
import { ContainerStyle } from "@utils/define";
import type { BangumiCollectionItem } from "@utils/bangumi";

function formatProgress(item: BangumiCollectionItem): string {
  if (item.epStatus > 0 && item.eps > 0) {
    return `${item.epStatus}/${item.eps}`;
  }
  if (item.epStatus > 0) {
    return `EP ${item.epStatus}`;
  }
  return item.statusLabel;
}

export default function BangumiCard({
  items,
}: {
  items: BangumiCollectionItem[];
}) {
  if (!items || items.length === 0) {
    return (
      <div
        className={clsx(
          "p-6 pt-8 text-sm",
          ContainerStyle
        )}
      >
        <a
          href="https://bgm.tv/user/338144"
          target="_blank"
          rel="noreferrer"
          className="hover:underline"
          style={{ color: "var(--ui-text-muted)" }}
        >
          暂时没有拉取到 Bangumi 记录，去主页看看 →
        </a>
      </div>
    );
  }

  const displayItems = items.slice(0, 5);

  return (
    <div className={clsx("p-5 pt-8", ContainerStyle)}>
      <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
        {displayItems.map((item) => {
          const progress = formatProgress(item);
          return (
            <li key={item.id} className="min-w-0">
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="group block"
                title={item.name}
              >
                <div
                  className="relative aspect-[3/4] w-full overflow-hidden border-2 bg-slate-900"
                  style={{
                    borderColor: "var(--ui-border-soft)",
                    boxShadow: "3px 3px 0 0 var(--ui-shadow)",
                  }}
                >
                  {item.cover ? (
                    <img
                      src={item.cover}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={(e) => {
                        if (
                          item.fallbackCover &&
                          e.currentTarget.src !== item.fallbackCover
                        ) {
                          e.currentTarget.src = item.fallbackCover;
                        }
                      }}
                      className="w-full h-full object-cover object-center block transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center p-3 text-center text-xs font-bold text-white"
                      style={{
                        background:
                          "radial-gradient(circle at 30% 30%, #1e293b 0%, #090d16 80%)",
                      }}
                    >
                      {item.name}
                    </div>
                  )}

                  {/* 左上角分类/状态标签 */}
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-slate-950/85 text-[10px] font-mono text-white leading-none">
                    {item.subjectTypeLabel}
                  </span>

                  {/* 右上角评分 */}
                  {item.rate > 0 && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-slate-950/85 text-[10px] font-pixel font-bold text-amber-300 leading-none">
                      ★{item.rate}
                    </span>
                  )}
                </div>

                <div className="mt-2 min-w-0">
                  <div
                    className="text-xs sm:text-sm font-bold leading-snug truncate group-hover:underline"
                    style={{ color: "var(--ui-text)" }}
                  >
                    {item.name}
                  </div>
                  <div
                    className="mt-0.5 text-[11px] font-mono truncate"
                    style={{ color: "var(--ui-text-subtle)" }}
                  >
                    {item.displayStatusLabel}
                    {progress !== item.statusLabel ? ` · ${progress}` : ""}
                  </div>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
