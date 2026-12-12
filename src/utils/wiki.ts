import { getCollection, type CollectionEntry } from "astro:content";

interface CategoryJson {
  label?: string;
  position?: number;
  link?: {
    type?: string;
    description?: string;
  };
}

export interface WikiDocNode {
  type: "doc";
  id: string;
  title: string;
  href: string;
  position: number;
  entry: CollectionEntry<"wiki">;
}

export interface WikiCategoryNode {
  type: "category";
  key: string;
  label: string;
  description?: string;
  position: number;
  children: WikiTreeNode[];
}

export type WikiTreeNode = WikiDocNode | WikiCategoryNode;

const categoryJsonModules = import.meta.glob<CategoryJson>(
  "../content/wiki/**/_category_.json",
  { eager: true, import: "default" }
);

const rawDocFiles = import.meta.glob("../content/wiki/**/*.{md,mdx}");

const categoryMetaMap = new Map<string, CategoryJson>();
const originalDirNameMap = new Map<string, string>();

for (const [filePath, meta] of Object.entries(categoryJsonModules)) {
  const rel = filePath
    .replace("../content/wiki/", "")
    .replace(/\/_category_\.json$/, "");
  categoryMetaMap.set(rel.toLowerCase(), meta);
  const parts = rel.split("/");
  parts.forEach((part, idx) => {
    const key = parts
      .slice(0, idx + 1)
      .join("/")
      .toLowerCase();
    if (!originalDirNameMap.has(key)) {
      originalDirNameMap.set(key, part);
    }
  });
}

for (const filePath of Object.keys(rawDocFiles)) {
  const rel = filePath.replace("../content/wiki/", "");
  const parts = rel.split("/");
  parts.slice(0, -1).forEach((part, idx) => {
    const key = parts
      .slice(0, idx + 1)
      .join("/")
      .toLowerCase();
    if (!originalDirNameMap.has(key)) {
      originalDirNameMap.set(key, part);
    }
  });
}

function formatSegmentName(segment: string): string {
  return segment
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function hasMarkdownH1(body?: string): boolean {
  if (!body) return false;
  return /^#\s+.+/m.test(body);
}

export function getWikiTitle(entry: CollectionEntry<"wiki">): string {
  if (entry.data.sidebar_label) return entry.data.sidebar_label;
  if (entry.data.title) return entry.data.title;

  const h1Match = entry.body?.match(/^#\s+(.+)$/m);
  if (h1Match?.[1]) {
    return h1Match[1].trim();
  }

  const lastSegment = entry.id.split("/").pop() ?? entry.id;
  return formatSegmentName(lastSegment);
}

export function getWikiUrl(id: string): string {
  if (id === "intro") return "/wiki";
  return `/wiki/${id}`;
}

export async function getAllWikiDocs(): Promise<CollectionEntry<"wiki">[]> {
  const docs = await getCollection("wiki");
  return docs.filter((doc) => !doc.data.draft);
}

function sortNodes(nodes: WikiTreeNode[]): WikiTreeNode[] {
  return nodes
    .sort((a, b) => {
      if (a.position !== b.position) {
        return a.position - b.position;
      }
      const nameA = a.type === "doc" ? a.title : a.label;
      const nameB = b.type === "doc" ? b.title : b.label;
      return nameA.localeCompare(nameB, "zh-Hans");
    })
    .map((node) => {
      if (node.type === "category") {
        return {
          ...node,
          children: sortNodes(node.children),
        };
      }
      return node;
    });
}

export function buildWikiTree(
  entries: CollectionEntry<"wiki">[]
): WikiTreeNode[] {
  const root: WikiTreeNode[] = [];
  const categoryMap = new Map<string, WikiCategoryNode>();

  function getOrCreateCategory(pathSegments: string[]): WikiCategoryNode {
    const key = pathSegments.join("/").toLowerCase();
    const existing = categoryMap.get(key);
    if (existing) return existing;

    const meta = categoryMetaMap.get(key);
    const originalName =
      originalDirNameMap.get(key) ?? pathSegments[pathSegments.length - 1];
    const label = meta?.label ?? originalName;

    const categoryNode: WikiCategoryNode = {
      type: "category",
      key,
      label,
      description: meta?.link?.description,
      position: meta?.position ?? 999,
      children: [],
    };
    categoryMap.set(key, categoryNode);

    if (pathSegments.length === 1) {
      root.push(categoryNode);
    } else {
      const parent = getOrCreateCategory(pathSegments.slice(0, -1));
      parent.children.push(categoryNode);
    }

    return categoryNode;
  }

  for (const entry of entries) {
    const segments = entry.id.split("/");
    const docNode: WikiDocNode = {
      type: "doc",
      id: entry.id,
      title: entry.id === "intro" ? "首页" : getWikiTitle(entry),
      href: getWikiUrl(entry.id),
      position: entry.data.sidebar_position ?? 999,
      entry,
    };

    if (segments.length === 1) {
      root.push(docNode);
    } else {
      const parentCategory = getOrCreateCategory(segments.slice(0, -1));
      parentCategory.children.push(docNode);
    }
  }

  return sortNodes(root);
}

export function flattenWikiDocs(nodes: WikiTreeNode[]): WikiDocNode[] {
  const result: WikiDocNode[] = [];
  for (const node of nodes) {
    if (node.type === "doc") {
      result.push(node);
    } else {
      result.push(...flattenWikiDocs(node.children));
    }
  }
  return result;
}

export function getWikiBreadcrumbs(
  id: string,
  tree: WikiTreeNode[]
): string[] {
  const segments = id.split("/");
  if (segments.length <= 1) return [];

  const breadcrumbs: string[] = [];
  let currentNodes = tree;

  for (let i = 0; i < segments.length - 1; i++) {
    const key = segments
      .slice(0, i + 1)
      .join("/")
      .toLowerCase();
    const matched = currentNodes.find(
      (n): n is WikiCategoryNode => n.type === "category" && n.key === key
    );
    if (!matched) break;
    breadcrumbs.push(matched.label);
    currentNodes = matched.children;
  }

  return breadcrumbs;
}
