import React, { useEffect, useRef } from "react";
import clsx from "clsx";

const BIRTHDAY = new Date("1996-12-30T00:00:00");
const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;

function formatAge() {
  return ((Date.now() - BIRTHDAY.getTime()) / MS_PER_YEAR).toFixed(8);
}

const BARCODE_BARS = [
  [0, 3], [5, 1.5], [9, 3], [14, 1.5], [17, 2], [22, 4], [28, 1.5], [32, 2.5],
  [37, 1.5], [40, 3], [46, 1.5], [49, 2], [53, 3.5], [59, 1.5], [63, 2],
  [68, 4], [74, 1.5], [78, 2.5], [83, 1.5], [87, 3], [92, 1.5], [96, 2],
  [101, 3.5], [107, 1.5], [111, 2.5], [116, 1.5], [120, 3], [126, 2],
  [130, 1.5], [134, 4], [140, 1.5], [144, 2], [149, 3], [154, 1.5],
  [158, 2.5], [163, 1.5], [167, 3.5], [173, 1.5], [177, 2.5], [182, 1.5],
  [186, 4], [192, 1.5], [196, 2], [200, 3], [205, 1.5], [209, 2.5],
  [214, 1.5], [218, 3.5], [224, 1.5], [228, 2], [232, 3], [237, 3],
] as const;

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
    <header className={clsx("flex flex-col w-full select-none")}>
      {/* 顶部证件卡头 + 挂绳孔 */}
      <div
        className="px-3.5 pt-2.5 pb-2 flex flex-col items-center gap-1.5"
        style={{
          backgroundColor: "var(--ui-note-bg)",
          color: "var(--ui-note-text)",
          borderBottom: "2px solid var(--ui-border)",
        }}
      >
        {/* 挂绳打孔槽 */}
        <div
          className="w-11 h-2"
          style={{
            backgroundColor: "var(--ui-surface-aside)",
            border: "2px solid var(--ui-border)",
          }}
          aria-hidden="true"
        />
        <div className="w-full flex items-center justify-between text-[10px] font-pixel font-bold tracking-[0.06em] uppercase">
          <span>JIPAI.MOE // CAC</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-emerald-500 inline-block" />
            ACTIVE
          </span>
        </div>
      </div>

      {/* CAC 身份识别色带 */}
      <div
        className="w-full h-[3px]"
        style={{ backgroundColor: "var(--ui-accent)" }}
        aria-hidden="true"
      />

      {/* 主体：桌面端纵向工牌 / 移动端横向工牌 */}
      <div className="flex flex-row lg:flex-col items-stretch">
        {/* 证件照框 */}
        <div className="p-3 lg:p-3.5 lg:pb-2 shrink-0 flex items-center">
          <div
            className="site-profile-portrait relative w-20 h-20 sm:w-24 sm:h-24 lg:w-full lg:h-auto lg:aspect-square bg-white overflow-hidden"
            style={{ border: "1.5px solid var(--ui-border)" }}
          >
            <img
              className="w-full h-full object-cover block"
              src="https://avatars.githubusercontent.com/u/3956400?v=4"
              alt="JiPai avatar"
            />
            <span
              className="hidden lg:inline-block absolute bottom-1.5 right-1.5 px-1.5 py-0.5 text-[9px] font-pixel font-bold tracking-wider"
              style={{
                backgroundColor: "rgba(15, 23, 42, 0.82)",
                color: "#f8fafc",
              }}
            >
              ID-961230
            </span>
          </div>
        </div>

        {/* 持卡人信息字段 */}
        <div className="py-3 pr-3.5 pl-0.5 lg:px-4 lg:pt-2 lg:pb-3.5 min-w-0 flex-1 flex flex-col justify-center">
          <a
            href="/"
            className="text-2xl sm:text-3xl lg:text-4xl font-black leading-none tracking-tight inline-block"
          >
            JiPa<span className="text-red-400">i</span>
          </a>
          <div
            className="hidden sm:block mt-1 text-xs leading-snug truncate"
            style={{ color: "var(--ui-text-subtle)" }}
          >
            Everything is code here.
          </div>

          <dl
            className="mt-2 lg:mt-3 pt-2 lg:pt-2.5 space-y-1.5 text-xs"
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

            <div className="flex items-center justify-between gap-2">
              <dt
                className="text-[10px] font-pixel font-bold uppercase shrink-0"
                style={{ color: "var(--ui-text-subtle)" }}
              >
                CLEARANCE
              </dt>
              <dd>
                <span
                  className="inline-block px-1.5 py-0.5 text-[10px] font-pixel font-bold leading-none"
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

            <div className="hidden lg:flex items-baseline justify-between gap-2">
              <dt
                className="text-[10px] font-pixel font-bold uppercase shrink-0"
                style={{ color: "var(--ui-text-subtle)" }}
              >
                EXPIRES
              </dt>
              <dd
                className="font-pixel text-[11px] text-right"
                style={{ color: "var(--ui-text-muted)" }}
              >
                INDEF
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* 底部条形码与通行证编号（桌面端展示） */}
      <div
        className="hidden lg:block px-4 py-2.5"
        style={{
          backgroundColor: "var(--ui-surface-sub)",
          borderTop: "2px solid var(--ui-border-soft)",
        }}
      >
        <svg
          viewBox="0 0 240 22"
          preserveAspectRatio="none"
          className="w-full h-5 block"
          style={{ color: "var(--ui-text)", opacity: 0.78 }}
          aria-hidden="true"
        >
          {BARCODE_BARS.map(([x, w], i) => (
            <rect key={i} x={x} y={0} width={w} height={22} fill="currentColor" />
          ))}
        </svg>
      </div>
    </header>
  );
};

export default Header;
