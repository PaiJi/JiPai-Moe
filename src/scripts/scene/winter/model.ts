const GRAVITY = 620; // px/s²，约 0.8 秒下落 200px
export const FALL_DISTANCE = 200;
export const MAX_STEP = 1 / 120;

export interface SnowballState {
  x: number;    // 相对导航栏宽度
  size: number; // 直径，px
  rot: number;  // 弧度
  vx: number;   // px/s
  y: number;    // 向下为正，px
  vy: number;   // px/s
  falling: boolean;
  respawnIn?: number; // 撞碎后等待补球的秒数
  spin?: number; // 离开雪沿后的角速度，rad/s
}

// 推动、松手和重新抓住都沿用球本身的速度，单位为 px/s。
export function rollingVelocity(b: SnowballState, delta: number | null, dt: number) {
  const mass = 1 + (b.size - 11) / 15;
  if (delta === null) {
    // 雪地阻力随速度增大，低速时靠滚动摩擦停稳。
    const speed = Math.abs(b.vx) * Math.exp(-6.2 * dt / Math.sqrt(mass));
    return Math.sign(b.vx) * Math.max(0, speed - 370 * dt);
  }

  if (Math.abs(delta) < 0.05 && Math.abs(b.vx) < 1) return 0;
  // 小位移按临界阻尼收敛。大幅拖动时限制推力，反向也要先抵消惯性。
  const stiffness = 32 ** 2;
  const damping = 2 * Math.sqrt(stiffness * mass);
  const force = stiffness * 32 * Math.tanh(delta / 32) - damping * b.vx;
  const acceleration = 7600 * Math.tanh(force / 7600) / mass;
  return b.vx + acceleration * dt;
}

export function advanceFall(b: SnowballState, width: number, dt: number) {
  const radius = b.size / 2;
  const edge = b.x < 0 ? 0 : 1;
  b.y += b.vy * dt + 0.5 * GRAVITY * dt * dt;
  b.vy += GRAVITY * dt;
  b.x += b.vx * dt / width;

  // 球还贴着雪沿时，让球心绕边角走圆弧，仅保留切向速度。
  const dx = (b.x - edge) * width;
  const dy = b.y - radius;
  const distance = Math.hypot(dx, dy);
  if (distance < radius) {
    const nx = dx / distance;
    const ny = dy / distance;
    b.x = edge + nx * radius / width;
    b.y = radius + ny * radius;
    const tangent = -ny * b.vx + nx * b.vy;
    b.vx = -ny * tangent;
    b.vy = nx * tangent;
    b.spin = tangent / radius;
  }
  b.rot += (b.spin ?? b.vx / radius) * dt;
}

export type SnowLayer = Pick<SnowballState, "size" | "rot">;
export interface Snowman {
  x: number;
  facing: "left" | "right";
  head: SnowLayer;
  body: SnowLayer;
}

// 等级只影响评价和围巾，不限制能否堆成雪人。
const qualities = [
  [95, "完美雪人"], [88, "大师级雪人"], [78, "精雕细琢的雪人"],
  [65, "有模有样的雪人"], [50, "平平无奇的雪人"],
  [30, "略显笨拙的雪人"], [0, "歪歪扭扭的雪人"],
] as const;

export function rateSnowman({ head, body }: Snowman) {
  const proportion = head.size / body.size;
  const score = Math.max(0, Math.round(100 - 165 * Math.abs(proportion - 0.76) - 4 * Math.abs(body.size - 21)));
  const grade = qualities.find(([min]) => score >= min)!;
  return { score, label: grade[1], scarf: grade === qualities[0] ? "#f59e0b" : "#ef4444" };
}

interface SnowState {
  snowmen: Snowman[];
  balls: [SnowballState, SnowballState];
}

declare global {
  interface Window {
    __jipaiSnowState?: SnowState;
  }
}

export function freshBall(x: number, size = 11): SnowballState {
  return { x, size, rot: 0, vx: 0, y: 0, vy: 0, falling: false };
}

export function getDefaultState(): SnowState {
  return {
    snowmen: [{ x: 0.91, facing: "right", head: { size: 14, rot: 0 }, body: { size: 18, rot: 0 } }],
    balls: [freshBall(0.58), freshBall(0.74, 13)],
  };
}

// 最窄的雪地约 600px，预留 33px，缩窄窗口后仍能分别点到雪球和雪人。
export const CLEARANCE = 0.055;
export function openSpaces(occupied: number[]) {
  const spaces: { left: number; right: number }[] = [];
  let left = 0.03;
  for (const x of occupied.sort((a, b) => a - b)) {
    if (x - CLEARANCE > left) spaces.push({ left, right: x - CLEARANCE });
    left = x + CLEARANCE;
  }
  if (left < 0.97) spaces.push({ left, right: 0.97 });
  return spaces.sort((a, b) => (b.right - b.left) - (a.right - a.left));
}
