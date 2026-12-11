import postsBaseData from '../../data/posts.json';
import postsExtraData from '../../data/posts-extra.json';
import postsExpansion200Data from '../../data/posts-expansion-200.json';
import categoriesData from '../../data/categories.json';
import redirectsData from '../../data/redirects.json';
import gscActivePathsData from '../../data/gsc_active_paths.json';
import type { Post, Category } from './types';

const redirectsMap: Record<string, string> = redirectsData as Record<string, string>;

const posts: Post[] = [
  ...(postsExpansion200Data as Post[]),
  ...(postsExtraData as Post[]),
  ...(postsBaseData as Post[]),
];
const categories: Category[] = categoriesData as Category[];

const postBySlugMap = new Map<string, Post>();
for (const p of posts) {
  if (!postBySlugMap.has(p.slug)) {
    postBySlugMap.set(p.slug, p);
  }
}

const gscActivePathsSet = new Set<string>(gscActivePathsData as string[]);
const expansionSlugsSet = new Set<string>((postsExpansion200Data as Post[]).map(p => p.slug));

const FEATURED_SLUGS_SET = new Set<string>([
  'sustitutos-de-la-clavo-de-olor-para-recetas-saludables',
  'descubre-la-mejor-sarten-antiadherente-sin-teflon-para-tu-cocina',
  'como-reemplazar-la-jengibre-si-no-la-tienes-en-casa',
  'receta-de-aguardiente-antioqueno',
  'receta-de-tembleque-de-coco',
  'receta-de-chupe-de-guatitas',
]);

function buildIndexableSlugSet(): Set<string> {
  const allowed = new Set<string>();
  const legacyCandidates: { post: Post; score: number; prefix: string }[] = [];

  for (const p of postBySlugMap.values()) {
    if (p.noindex || !p.title || p.title.length < 3) continue;
    const postPath = `/${p.category}/${p.slug}/`;
    if (
      gscActivePathsSet.has(postPath) ||
      FEATURED_SLUGS_SET.has(p.slug) ||
      expansionSlugsSet.has(p.slug)
    ) {
      allowed.add(p.slug);
      continue;
    }

    if (!p.featuredImageUrl) continue;
    const html = p.content || '';
    const h2Count = (html.match(/<h2[\s>]/gi) || []).length;
    if (h2Count < 3) continue;
    const plainLen = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().length;
    if (plainLen < 2200) continue;

    const prefix = `${p.category}:${p.slug.split('-').slice(0, 3).join('-')}`;
    const score =
      plainLen +
      (p.recipeMeta ? 1200 : 0) +
      (p.keyTakeaways && p.keyTakeaways.length > 0 ? 800 : 0);
    legacyCandidates.push({ post: p, score, prefix });
  }

  legacyCandidates.sort((a, b) => b.score - a.score);
  const prefixCounts = new Map<string, number>();
  let legacyAdded = 0;

  for (const c of legacyCandidates) {
    if (legacyAdded >= 750) break;
    const cnt = prefixCounts.get(c.prefix) || 0;
    if (cnt >= 4) continue;
    prefixCounts.set(c.prefix, cnt + 1);
    allowed.add(c.post.slug);
    legacyAdded++;
  }

  return allowed;
}

const indexableSlugSet = buildIndexableSlugSet();

export function isPostIndexable(p: Post): boolean {
  return indexableSlugSet.has(p.slug);
}

export function getAllPosts(): Post[] {
  return posts;
}

export function getIndexablePosts(): Post[] {
  return Array.from(postBySlugMap.values()).filter(isPostIndexable);
}

export function getRedirectDestination(categorySlug: string, slug: string): string | null {
  const fullPath = `/${categorySlug}/${slug}/`;
  return redirectsMap[fullPath] || redirectsMap[slug] || null;
}

export function getPostBySlug(slug: string): Post | undefined {
  return postBySlugMap.get(slug);
}

export function getPostsByCategorySlug(categorySlug: string): Post[] {
  return posts.filter(p => p.category === categorySlug || p.categories.some(c => c.slug === categorySlug));
}

const FEATURED_SLUGS = [
  'sustitutos-de-la-clavo-de-olor-para-recetas-saludables',
  'descubre-la-mejor-sarten-antiadherente-sin-teflon-para-tu-cocina',
  'como-reemplazar-la-jengibre-si-no-la-tienes-en-casa',
  'receta-de-aguardiente-antioqueno',
  'receta-de-tembleque-de-coco',
  'receta-de-chupe-de-guatitas',
];

export function getFeaturedPosts(limit: number = 6): Post[] {
  const featured: Post[] = [];
  for (const slug of FEATURED_SLUGS) {
    const found = posts.find(p => p.slug === slug && p.featuredImageUrl);
    if (found) featured.push(found);
    if (featured.length >= limit) return featured;
  }
  for (const p of posts) {
    if (p.featuredImageUrl && !featured.some(f => f.id === p.id)) {
      featured.push(p);
      if (featured.length >= limit) break;
    }
  }
  return featured;
}

export function getRecentPosts(limit: number = 12): Post[] {
  const featuredIds = new Set(FEATURED_SLUGS);
  const catCounts = new Map<string, number>();
  const selected: Post[] = [];

  for (const p of posts) {
    if (p.noindex || featuredIds.has(p.slug)) continue;
    const count = catCounts.get(p.category) || 0;
    if (count >= 2) continue;
    selected.push(p);
    catCounts.set(p.category, count + 1);
    if (selected.length >= limit) break;
  }

  return selected.length > 0 ? selected : posts.filter(p => !p.noindex).slice(0, limit);
}

export function getRelatedPosts(post: Post, limit: number = 4): Post[] {
  const sameCategoryIndexable = posts.filter(p => p.category === post.category && !p.noindex);
  const pool = sameCategoryIndexable.length > 1 ? sameCategoryIndexable : posts.filter(p => p.category === post.category);
  if (pool.length <= 1) return [];

  const currentIndex = pool.findIndex(p => p.id === post.id);
  const startIndex = currentIndex >= 0 ? currentIndex + 1 : 0;
  const related: Post[] = [];

  for (let i = 0; i < pool.length && related.length < limit; i++) {
    const candidate = pool[(startIndex + i) % pool.length];
    if (candidate.id !== post.id) {
      related.push(candidate);
    }
  }

  return related;
}

export function getContextualRelatedPosts(post: Post, limit: number = 3): Post[] {
  const sameCategoryIndexable = posts.filter(p => p.category === post.category && !p.noindex);
  const pool = sameCategoryIndexable.length > 1 ? sameCategoryIndexable : posts.filter(p => p.category === post.category);
  if (pool.length <= 1) return [];

  const currentIndex = pool.findIndex(p => p.id === post.id);
  // Offset by +4 so contextual in-article links differ from bottom Related Posts
  const startIndex = currentIndex >= 0 ? currentIndex + 5 : 4;
  const related: Post[] = [];

  for (let i = 0; i < pool.length && related.length < limit; i++) {
    const candidate = pool[(startIndex + i) % pool.length];
    if (candidate.id !== post.id) {
      related.push(candidate);
    }
  }

  return related;
}

export function getAllCategories(): Category[] {
  return categories.sort((a, b) => b.count - a.count);
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return categories.find(c => c.slug === slug);
}

export function getMainNavCategories(): Category[] {
  // Categories for the main navigation - top ones by count
  const countryCategories = ['espana', 'usa', 'colombia', 'guatemala', 'mexico', 'chile', 'puerto-rico'];
  const specialCategories = ['curiosidades', 'resenas'];
  
  return categories.filter(c => 
    countryCategories.includes(c.slug) || specialCategories.includes(c.slug)
  );
}

export function getAllPostSlugs(): { category: string; slug: string }[] {
  return posts.map(p => ({ category: p.category, slug: p.slug }));
}

export function getAllCategorySlugs(): string[] {
  return categories.map(c => c.slug);
}

export function getPostUrl(post: Post): string {
  return `/${post.category}/${post.slug}/`;
}

export function getCategoryUrl(category: Category | { slug: string } | string): string {
  const slug = typeof category === 'string' ? category : category.slug;
  return `/${slug}/`;
}

export function getImageUrl(url: string): string {
  if (!url) return '/images/placeholder.jpg';
  // Convert WordPress URL to local path
  if (url.includes('chefexperto.com/wp-content/uploads/')) {
    const filename = url.split('/').pop() || '';
    return `/images/${filename}`;
  }
  return url;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function generateExcerpt(content: string, maxLength: number = 160): string {
  const cleaned = content.replace(/<noscript>[\s\S]*?<\/noscript>/gi, ' ');
  const text = cleaned.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).replace(/\s+\S*$/, '') + '...';
}

export const SITE_NAME = 'Chef Experto';
export const SITE_URL = 'https://chefexperto.com';
export const SITE_DESCRIPTION = 'Tu guía experta en cocina: recetas, reseñas de sartenes, tips culinarios y las mejores técnicas gastronómicas.';
export const ADSENSE_ID = 'ca-pub-1070738569472471';
export const GA_ID = 'G-HXFSX6XPNB';
