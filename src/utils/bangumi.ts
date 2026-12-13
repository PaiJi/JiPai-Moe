export type BangumiSubjectType = 1 | 2 | 3 | 4 | 6;
export type BangumiCollectionStatus = 1 | 2 | 3 | 4 | 5;

export interface BangumiCollectionItem {
  id: number;
  name: string;
  originalName: string;
  subjectType: BangumiSubjectType;
  subjectTypeLabel: string;
  status: BangumiCollectionStatus;
  /** 用于统一筛选的状态名：在看 / 看过 / 想看 / 搁置 / 抛弃 */
  statusLabel: string;
  /** 按品类自然展示的状态名：如游戏显示「在玩 / 玩过」，书籍显示「在读 / 读过」 */
  displayStatusLabel: string;
  cover: string;
  fallbackCover?: string;
  url: string;
  rate: number;
  epStatus: number;
  eps: number;
  comment: string;
  updatedAt: string;
  score?: number;
  tags: string[];
}

const SUBJECT_TYPE_LABELS: Record<number, string> = {
  1: "书籍",
  2: "动画",
  3: "音乐",
  4: "游戏",
  6: "三次元",
};

const COLLECTION_STATUS_LABELS: Record<number, string> = {
  1: "想看",
  2: "看过",
  3: "在看",
  4: "搁置",
  5: "抛弃",
};

function getDisplayStatusLabel(
  subjectType: BangumiSubjectType,
  status: BangumiCollectionStatus
): string {
  if (status === 4) return "搁置";
  if (status === 5) return "抛弃";
  const verbMap: Record<BangumiSubjectType, string> = {
    1: "读",
    2: "看",
    3: "听",
    4: "玩",
    6: "看",
  };
  const verb = verbMap[subjectType] ?? "看";
  if (status === 1) return `想${verb}`;
  if (status === 2) return `${verb}过`;
  return `在${verb}`;
}

interface RawBangumiCollection {
  subject_id: number;
  subject_type: number;
  rate?: number;
  type: number;
  comment?: string | null;
  ep_status?: number;
  updated_at?: string;
  tags?: string[];
  subject?: {
    id: number;
    name?: string;
    name_cn?: string;
    eps?: number;
    score?: number;
    tags?: { name?: string; count?: number }[];
    images?: {
      large?: string;
      common?: string;
      medium?: string;
      small?: string;
      grid?: string;
    };
  };
}

interface RawBangumiResponse {
  total?: number;
  data?: RawBangumiCollection[];
}

function normalizeImageUrl(url?: string): string {
  if (!url) return "";
  if (url.startsWith("//")) return `https:${url}`;
  return url.replace(/^http:\/\//i, "https://");
}

function mapCollectionItem(
  raw: RawBangumiCollection
): BangumiCollectionItem | null {
  const subject = raw.subject;
  if (!subject || !raw.subject_id) return null;

  const subjectType = (SUBJECT_TYPE_LABELS[raw.subject_type]
    ? raw.subject_type
    : 2) as BangumiSubjectType;
  const status = (COLLECTION_STATUS_LABELS[raw.type]
    ? raw.type
    : 2) as BangumiCollectionStatus;

  const originalName = subject.name?.trim() || "";
  const name = subject.name_cn?.trim() || originalName || `#${raw.subject_id}`;
  const cover = normalizeImageUrl(
    subject.images?.large || subject.images?.common || subject.images?.medium
  );
  const fallbackCover = normalizeImageUrl(
    subject.images?.common || subject.images?.medium || subject.images?.small
  );

  const tagSet = new Set<string>();
  if (Array.isArray(raw.tags)) {
    for (const t of raw.tags) {
      const cleaned = t?.trim();
      if (cleaned) tagSet.add(cleaned);
    }
  }
  if (Array.isArray(subject.tags)) {
    for (const t of subject.tags) {
      const cleaned = t?.name?.trim();
      if (cleaned) tagSet.add(cleaned);
    }
  }

  return {
    id: raw.subject_id,
    name,
    originalName,
    subjectType,
    subjectTypeLabel: SUBJECT_TYPE_LABELS[subjectType],
    status,
    statusLabel: COLLECTION_STATUS_LABELS[status],
    displayStatusLabel: getDisplayStatusLabel(subjectType, status),
    cover,
    fallbackCover:
      fallbackCover && fallbackCover !== cover ? fallbackCover : undefined,
    url: `https://bgm.tv/subject/${raw.subject_id}`,
    rate: typeof raw.rate === "number" ? raw.rate : 0,
    epStatus: typeof raw.ep_status === "number" ? raw.ep_status : 0,
    eps: typeof subject.eps === "number" ? subject.eps : 0,
    comment: raw.comment?.trim() || "",
    updatedAt: raw.updated_at || "",
    score: typeof subject.score === "number" ? subject.score : undefined,
    tags: Array.from(tagSet),
  };
}

// 同一构建进程内缓存，避免首页和 /bangumi 页面重复请求
const buildCache = new Map<string, Promise<BangumiCollectionItem[]>>();

export function fetchBangumiCollections(
  userId = "338144",
  limit = 50,
  subjectType?: BangumiSubjectType
): Promise<BangumiCollectionItem[]> {
  const cacheKey = `${userId}:${limit}:${subjectType ?? "all"}`;
  const existing = buildCache.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    const token = import.meta.env.BANGUMI_ACCESS_TOKEN;
    const headers: Record<string, string> = {
      Accept: "application/json",
      "User-Agent": "PaiJi/jipai-moe (https://jipai.moe)",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    try {
      const params = new URLSearchParams({
        limit: String(limit),
        offset: "0",
      });
      if (subjectType !== undefined) {
        params.set("subject_type", String(subjectType));
      }

      const url = `https://api.bgm.tv/v0/users/${encodeURIComponent(userId)}/collections?${params.toString()}`;
      const res = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        console.warn(`[bangumi] API responded with ${res.status}`);
        return [];
      }

      const json = (await res.json()) as RawBangumiResponse;
      if (!Array.isArray(json?.data)) return [];

      return json.data
        .map(mapCollectionItem)
        .filter((item): item is BangumiCollectionItem => item !== null)
        .sort(
          (a, b) =>
            new Date(b.updatedAt || 0).getTime() -
            new Date(a.updatedAt || 0).getTime()
        );
    } catch (err) {
      console.warn(
        "[bangumi] Build-time fetch failed, falling back to empty list:",
        err
      );
      return [];
    }
  })();

  buildCache.set(cacheKey, promise);
  return promise;
}

/** 首页「最近在看什么」：排除游戏，优先展示「在看/在读/在听」 */
export function selectHomeBangumiWatchItems(
  items: BangumiCollectionItem[],
  max = 5
): BangumiCollectionItem[] {
  const nonGames = items.filter((item) => item.subjectType !== 4);
  const doing = nonGames.filter((item) => item.status === 3);
  const rest = nonGames.filter((item) => item.status !== 3);
  return [...doing, ...rest].slice(0, max);
}

/** 首页「最近在玩什么」：优先展示「在玩」，不足则按最近更新补齐 */
export function selectHomeBangumiGameItems(
  items: BangumiCollectionItem[],
  max = 6
): BangumiCollectionItem[] {
  const doing = items.filter((item) => item.status === 3);
  const rest = items.filter((item) => item.status !== 3);
  return [...doing, ...rest].slice(0, max);
}
