import React, { useEffect, useRef } from "react";
import clsx from "clsx";

const BIRTHDAY = new Date("1996-12-30T00:00:00");
const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;

function formatAge() {
  return ((Date.now() - BIRTHDAY.getTime()) / MS_PER_YEAR).toFixed(8);
}

// 真实 ISO/IEC 15438 PDF417 二维堆叠条码（编码内容：EVERYTHING IS CODE HERE，零运行时依赖）
const BARCODE_TEXT = "EVERYTHING IS CODE HERE";
const PDF417_PATH =
  "M0 28L16 28L16 0L0 0ZM18 28L20 28L20 0L18 0ZM22 28L24 28L24 0L22 0ZM26 28L28 28L28 0L26 0ZM34 28L40 28L40 24L42 24L42 28L44 28L44 20L42 20L42 12L40 12L40 20L38 20L38 12L36 12L36 8L38 8L38 12L40 12L40 8L42 8L42 12L44 12L44 0L34 0ZM48 28L54 28L54 24L56 24L56 28L66 28L66 24L64 24L64 20L60 20L60 24L58 24L58 20L50 20L50 24L48 24ZM68 28L78 28L78 24L80 24L80 20L76 20L76 24L70 24L70 20L72 20L72 16L70 16L70 8L76 8L76 4L74 4L74 0L68 0ZM82 28L84 28L84 24L82 24ZM86 28L88 28L88 24L86 24ZM90 28L100 28L100 24L94 24L94 20L96 20L96 16L94 16L94 12L88 12L88 16L86 16L86 12L84 12L84 8L86 8L86 4L84 4L84 0L80 0L80 4L82 4L82 8L76 8L76 12L80 12L80 16L82 16L82 20L84 20L84 24L86 24L86 20L88 20L88 24L90 24ZM102 28L106 28L106 20L110 20L110 28L114 28L114 24L112 24L112 16L114 16L114 8L110 8L110 0L108 0L108 4L106 4L106 0L102 0ZM120 28L124 28L124 24L128 24L128 28L132 28L132 24L134 24L134 16L132 16L132 20L128 20L128 16L126 16L126 20L122 20L122 24L120 24ZM136 28L140 28L140 24L142 24L142 12L144 12L144 4L142 4L142 0L140 0L140 8L138 8L138 0L136 0ZM142 28L146 28L146 24L148 24L148 20L150 20L150 24L156 24L156 28L158 28L158 24L162 24L162 20L158 20L158 16L156 16L156 20L152 20L152 16L144 16L144 24L142 24ZM166 28L168 28L168 24L166 24ZM170 28L176 28L176 24L178 24L178 4L180 4L180 0L170 0ZM178 28L180 28L180 24L178 24ZM184 28L190 28L190 24L192 24L192 20L190 20L190 16L188 16L188 12L182 12L182 4L180 4L180 24L182 24L182 16L184 16ZM192 28L202 28L202 20L200 20L200 24L192 24ZM204 28L218 28L218 0L204 0ZM220 28L222 28L222 0L220 0ZM228 28L230 28L230 0L228 0ZM232 28L234 28L234 0L232 0ZM238 28L240 28L240 0L238 0ZM46 24L48 24L48 20L50 20L50 16L52 16L52 12L56 12L56 8L52 8L52 0L50 0L50 8L48 8L48 12L44 12L44 20L46 20ZM114 24L118 24L118 20L120 20L120 16L126 16L126 12L120 12L120 4L118 4L118 16L116 16L116 20L114 20ZM164 24L166 24L166 20L164 20ZM58 20L60 20L60 16L66 16L66 12L56 12L56 16L58 16ZM74 20L76 20L76 16L74 16ZM90 20L90 16L92 16L92 20ZM138 20L138 12L140 12L140 20ZM194 20L200 20L200 16L202 16L202 12L198 12L198 8L192 8L192 4L200 4L200 0L190 0L190 8L188 8L188 12L192 12L192 16L194 16ZM72 16L74 16L74 12L72 12ZM104 16L104 8L106 8L106 16ZM128 16L130 16L130 4L128 4ZM152 16L156 16L156 12L160 12L160 8L162 8L162 16L166 16L166 12L164 12L164 8L168 8L168 4L166 4L166 0L162 0L162 4L156 4L156 8L152 8ZM174 16L174 8L176 8L176 16ZM86 12L88 12L88 8L86 8ZM98 12L100 12L100 8L98 8ZM146 12L148 12L148 8L146 8ZM46 8L48 8L48 0L46 0ZM58 8L62 8L62 4L64 4L64 0L54 0L54 4L58 4ZM90 8L94 8L94 0L86 0L86 4L90 4ZM96 8L98 8L98 4L96 4ZM114 8L116 8L116 4L114 4ZM150 8L152 8L152 4L150 4ZM184 8L186 8L186 4L184 4ZM76 4L78 4L78 0L76 0ZM122 4L124 4L124 0L122 0ZM130 4L134 4L134 0L130 0ZM152 4L156 4L156 0L152 0ZM182 4L184 4L184 0L182 0ZM186 4L188 4L188 0L186 0Z";

const Header: React.FC = () => {
  const ageRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const tick = () => {
      if (!document.hidden && ageRef.current) {
        ageRef.current.textContent = formatAge();
      }
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full">
      <div className="site-profile-chamfer-wrap relative">
        <div className="site-profile-chamfer">
          <header className={clsx("site-profile-chamfer-inner flex flex-col w-full select-none")}>
      {/* 主体：桌面端纵向工牌 / 移动端横向工牌 */}
      <div className="flex flex-row lg:flex-col items-stretch">
        {/* 全幅证件照框（无 padding，四角战地风红色 L 型描边） */}
        <div
          className="site-profile-portrait relative aspect-square w-28 min-[360px]:w-32 sm:w-40 lg:w-full shrink-0 bg-white overflow-hidden lg:border-b-2"
          style={{ borderColor: "var(--ui-border)" }}
        >
          <img
            className="absolute inset-0 w-full h-full object-contain lg:object-cover block"
            src="https://avatars.githubusercontent.com/u/3956400?v=4"
            alt="JiPai avatar"
          />
          {/* 四角红色 L 型瞄准描边（内收留白） */}
          <span
            className="pointer-events-none absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-[3px] border-l-[3px] border-red-500 z-10"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-[3px] border-r-[3px] border-red-500 z-10"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-[3px] border-l-[3px] border-red-500 z-10"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-[3px] border-r-[3px] border-red-500 z-10"
            aria-hidden="true"
          />
        </div>

        {/* 持卡人信息字段 */}
        <div className="py-2 px-2 min-[360px]:px-3.5 lg:px-4 lg:py-3.5 border-l-2 border-[var(--ui-border)] lg:border-l-0 min-w-0 flex-1 flex flex-col justify-center">
          <a
            href="/"
            className="text-2xl sm:text-3xl lg:text-4xl font-black leading-none tracking-tight inline-block"
          >
            JiPa<span className="text-red-400">i</span>
          </a>

          <dl
            className="mt-1 pt-1 space-y-1 min-[360px]:mt-2 min-[360px]:pt-2 min-[360px]:space-y-1.5 lg:mt-3 lg:pt-2.5 text-xs"
            style={{ borderTop: "1px dashed var(--ui-border-soft)" }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <dt
                className="text-[10px] font-pixel font-bold uppercase shrink-0"
                style={{ color: "var(--ui-text-subtle)" }}
              >
                ROLE
              </dt>
              <dd
                className="font-semibold truncate text-right"
                style={{ color: "var(--ui-text)" }}
              >
                Web Developer
              </dd>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <dt
                className="text-[10px] font-pixel font-bold uppercase shrink-0"
                style={{ color: "var(--ui-text-subtle)" }}
              >
                AGE
              </dt>
              <dd
                ref={ageRef}
                className="font-pixel text-[11px] truncate text-right tabular-nums"
                style={{ color: "var(--ui-text-muted)", contain: "layout style" }}
                suppressHydrationWarning
              >
                {formatAge()}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-1 min-[360px]:gap-2">
              <dt
                className="text-[10px] font-pixel font-bold uppercase shrink-0"
                style={{ color: "var(--ui-text-subtle)" }}
              >
                CLEARANCE
              </dt>
              <dd>
                <span
                  className="inline-block whitespace-nowrap px-0.5 py-0.5 mr-2.5 text-[9px] min-[360px]:mr-0 min-[360px]:px-1.5 min-[360px]:text-[10px] font-pixel font-bold leading-none"
                  style={{
                    backgroundColor: "var(--ui-note-bg)",
                    color: "var(--ui-note-text)",
                    border: "1px solid var(--ui-border)",
                  }}
                >
                  TS / SCI
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* 底部真实可扫 PDF417 二维堆叠条码（美军 CAC 同款，编码内容：EVERYTHING IS CODE HERE） */}
      <div
        className="hidden lg:block px-5 py-4"
        style={{
          backgroundColor: "var(--ui-surface-sub)",
          borderTop: "2px solid var(--ui-border-soft)",
        }}
      >
        <svg
          viewBox="0 0 240 28"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          className="w-full h-9 block"
          style={{ color: "var(--ui-text)", opacity: 0.92 }}
          aria-label={`${BARCODE_TEXT} PDF417 条形码`}
        >
          <path d={PDF417_PATH} fill="currentColor" fillRule="evenodd" />
        </svg>
        <div
          className="mt-2 text-center font-mono text-[9px] font-semibold tracking-[0.12em] whitespace-nowrap"
          style={{ color: "var(--ui-text-subtle)" }}
        >
          {BARCODE_TEXT}
        </div>
      </div>
          </header>
        </div>

        {/* 放进同一个 drop-shadow 容器内：与剪角卡片共享统一投影，卡片阴影不再压住小红三角 */}
        <svg
          viewBox="0 0 20 20"
          className="pointer-events-none absolute bottom-0 right-0 w-5 h-5"
          aria-hidden="true"
        >
          <polygon points="20,0 20,20 0,20" fill="#ef4444" />
        </svg>
      </div>
    </div>
  );
};

export default Header;
