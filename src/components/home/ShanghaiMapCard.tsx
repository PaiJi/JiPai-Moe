import clsx from "clsx";
import { ContainerStyle } from "@utils/define";

export default function ShanghaiMapCard() {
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

        {/* 东方明珠像素剪影（陆家嘴）：天线 + 太空舱 + 双粉红圆球 + 中段双柱 + 三脚斜撑 */}
        <g aria-label="东方明珠广播电视塔">
          {/* 塔身结构（天线、双柱、三脚斜撑、底座） */}
          <g fill="var(--ui-text-subtle)" opacity="0.82">
            {/* 顶部天线 */}
            <rect x="181" y="22" width="2" height="13" />
            {/* 太空舱下方短颈 */}
            <rect x="181" y="39" width="2" height="4" />
            {/* 上下球体之间的镂空双柱 */}
            <rect x="179" y="51" width="2" height="10" />
            <rect x="183" y="51" width="2" height="10" />
            {/* 下球体下方中柱 */}
            <rect x="181" y="73" width="2" height="10" />
            {/* 左斜撑 */}
            <rect x="177" y="73" width="2" height="3" />
            <rect x="175" y="76" width="2" height="3" />
            <rect x="173" y="79" width="2" height="4" />
            {/* 右斜撑 */}
            <rect x="185" y="73" width="2" height="3" />
            <rect x="187" y="76" width="2" height="3" />
            <rect x="189" y="79" width="2" height="4" />
            {/* 底座 */}
            <rect x="171" y="83" width="22" height="2" />
          </g>

          {/* 三个标志性球体（阶梯像素圆，非方块） */}
          <g fill="#ec4899" opacity="0.88">
            {/* 顶层太空舱 */}
            <rect x="180" y="35" width="4" height="4" />
            {/* 上球体（8×8 像素圆） */}
            <rect x="180" y="43" width="4" height="8" />
            <rect x="178" y="45" width="8" height="4" />
            {/* 下球体（12×12 像素圆） */}
            <rect x="178" y="61" width="8" height="12" />
            <rect x="176" y="63" width="12" height="8" />
          </g>

          {/* 球体像素高光点 */}
          <g fill="#fce7f3" opacity="0.9">
            <rect x="180" y="45" width="2" height="2" />
            <rect x="178" y="63" width="2" height="2" />
          </g>
        </g>

        {/* 像素定位标记（纯 CSS 阶梯脉冲，GPU 合成几乎零主线程 CPU） */}
        <rect
          x="94"
          y="68"
          width="18"
          height="18"
          fill="var(--ui-accent)"
          className="pixel-radar-pulse"
        />
        <rect x="99" y="73" width="8" height="8" fill="#ef4444" />
        <rect x="101" y="75" width="4" height="4" fill="#ffffff" />
      </svg>

      {/* 底部轻盈浮层信息（阶梯硬切背景，避免平滑线性渐变） */}
      <div className="relative z-10 h-full flex flex-col justify-end">
        <div
          className="px-5 py-4 flex items-end justify-between gap-2"
          style={{
            backgroundColor: "var(--ui-surface)",
            borderTop: "2px solid var(--ui-border-soft)",
          }}
        >
          <div>
            <div className="text-xl font-bold text-slate-700 leading-tight">
              中国 · 上海
            </div>
            <div className="text-[11px] font-pixel text-slate-400 mt-1">
              31.2304°N · 121.4737°E
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
