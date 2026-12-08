import { useEffect, useState } from "react";
import clsx from "clsx";
import { ContainerStyle } from "@utils/define";

function getShanghaiTime() {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
}

export default function ShanghaiMapCard() {
  const [clock, setClock] = useState<string>("--:--:--");

  useEffect(() => {
    setClock(getShanghaiTime());
    const timer = setInterval(() => setClock(getShanghaiTime()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className={clsx(
        "relative h-full min-h-[220px] overflow-hidden",
        ContainerStyle
      )}
    >
      {/* 100% 满幅像素上海地图，不再被白边束缚 */}
      <svg
        viewBox="0 0 280 180"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full block"
        shapeRendering="crispEdges"
        aria-label="上海黄浦江像素地图"
      >
        <rect x="0" y="0" width="280" height="180" fill="var(--ui-surface-sub)" />

        {/* 城市像素街道网格 */}
        <g stroke="var(--ui-border-soft)" strokeWidth="1" opacity="0.55">
          <line x1="0" y1="30" x2="280" y2="30" />
          <line x1="0" y1="60" x2="280" y2="60" />
          <line x1="0" y1="90" x2="280" y2="90" />
          <line x1="0" y1="120" x2="280" y2="120" />
          <line x1="0" y1="150" x2="280" y2="150" />
          <line x1="40" y1="0" x2="40" y2="180" />
          <line x1="80" y1="0" x2="80" y2="180" />
          <line x1="120" y1="0" x2="120" y2="180" />
          <line x1="160" y1="0" x2="160" y2="180" />
          <line x1="200" y1="0" x2="200" y2="180" />
          <line x1="240" y1="0" x2="240" y2="180" />
        </g>

        {/* 街区色块 */}
        <g fill="var(--ui-border-soft)" opacity="0.35">
          <rect x="46" y="36" width="28" height="18" />
          <rect x="12" y="68" width="22" height="16" />
          <rect x="46" y="100" width="26" height="16" />
          <rect x="206" y="36" width="28" height="18" />
          <rect x="210" y="96" width="26" height="18" />
          <rect x="170" y="128" width="24" height="16" />
        </g>

        {/* 黄浦江阶梯像素弯道 */}
        <g fill="var(--ui-accent)" opacity="0.4">
          <rect x="148" y="0" width="28" height="24" />
          <rect x="138" y="24" width="30" height="24" />
          <rect x="126" y="48" width="32" height="30" />
          <rect x="132" y="78" width="34" height="28" />
          <rect x="144" y="106" width="34" height="30" />
          <rect x="156" y="136" width="36" height="44" />
        </g>

        {/* 苏州河支流 */}
        <g fill="var(--ui-accent)" opacity="0.28">
          <rect x="0" y="52" width="60" height="10" />
          <rect x="60" y="56" width="68" height="10" />
        </g>

        {/* 东方明珠像素剪影 */}
        <g fill="var(--ui-text-subtle)" opacity="0.7">
          <rect x="176" y="44" width="2" height="28" />
          <rect x="174" y="50" width="6" height="6" />
          <rect x="173" y="60" width="8" height="7" />
          <rect x="171" y="70" width="12" height="2" />
        </g>

        {/* 脉冲红点定位 */}
        <rect
          x="94"
          y="68"
          width="18"
          height="18"
          fill="var(--ui-accent)"
          opacity="0.25"
        >
          <animate
            attributeName="opacity"
            values="0.12;0.45;0.12"
            dur="2.2s"
            repeatCount="indefinite"
          />
        </rect>
        <rect x="99" y="73" width="8" height="8" fill="#ef4444" />
        <rect x="101" y="75" width="4" height="4" fill="#ffffff" />
      </svg>

      {/* 底部轻盈浮层信息 */}
      <div
        className="relative z-10 h-full flex flex-col justify-end p-5 pt-10"
        style={{
          background:
            "linear-gradient(to top, var(--ui-surface) 0%, transparent 62%)",
        }}
      >
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="text-xl font-bold text-slate-700 leading-tight">
              中国 · 上海
            </div>
            <div className="text-[11px] font-pixel text-slate-400 mt-1">
              31.23°N · 121.47°E
            </div>
          </div>
          <div
            className="text-sm font-pixel font-bold"
            style={{ color: "var(--ui-text)" }}
            suppressHydrationWarning
          >
            {clock}
          </div>
        </div>
      </div>
    </div>
  );
}
