import { getCollection } from "astro:content";
import { PAGE_SIZE } from "@src/consts";

type TaxonomyField = "tags" | "categories";

export interface TaxonomyCountItem {
  name: string;
  count: number;
}

export async function getAllPost() {
  return (await getCollection("blog", (post) => !post.data.draft)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf()
  );
}

export async function getFirstPage() {
  const posts = await getAllPost();
  return posts.slice(0, PAGE_SIZE);
}

export async function getTargetPage(page: number) {
  const posts = await getAllPost();
  return posts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
}

export async function getAllTag(): Promise<string[]> {
  const posts = await getAllPost();
  const tagsSet: Set<string> = new Set();

  posts.forEach((post) => {
    if (post.data.tags) {
      post.data.tags.forEach((c) => tagsSet.add(c));
    }
  });

  return Array.from(tagsSet);
}

export async function getAllCategory(): Promise<string[]> {
  const posts = await getAllPost();
  const categoriesSet: Set<string> = new Set();

  posts.forEach((post) => {
    if (post.data.categories) {
      post.data.categories.forEach((c) => categoriesSet.add(c));
    }
  });

  return Array.from(categoriesSet);
}

function sortTaxonomy(items: TaxonomyCountItem[]) {
  return items.sort((a, b) => {
    if (b.count !== a.count) {
      return b.count - a.count;
    }

    return a.name.localeCompare(b.name, "zh-Hans-CN");
  });
}

async function getTaxonomyWithCount(
  field: TaxonomyField
): Promise<TaxonomyCountItem[]> {
  const posts = await getAllPost();
  const countMap = new Map<string, number>();

  posts.forEach((post) => {
    const values = post.data[field];
    values?.forEach((value) => {
      countMap.set(value, (countMap.get(value) || 0) + 1);
    });
  });

  return sortTaxonomy(
    Array.from(countMap.entries()).map(([name, count]) => ({ name, count }))
  );
}

export async function getAllTagWithCount() {
  return getTaxonomyWithCount("tags");
}

export async function getAllCategoryWithCount() {
  return getTaxonomyWithCount("categories");
}

export async function getTagPosts(tag: string) {
  return (
    await getCollection(
      "blog",
      (p) => p.data.tags?.includes(tag) && !p.data.draft
    )
  ).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export async function getCategoryPosts(category: string) {
  return (
    await getCollection(
      "blog",
      (p) => p.data.categories?.includes(category) && !p.data.draft
    )
  ).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function getPostUrl(permalink: string) {
  return `/blog/${permalink}`;
}

export function getTagUrl(tag: string) {
  return `/blog/tags/${encodeURIComponent(tag)}`;
}

export function getCategoryUrl(category: string) {
  return `/blog/categories/${encodeURIComponent(category)}`;
}
