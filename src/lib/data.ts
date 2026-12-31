import postsBaseData from '../../data/posts.json';
import categoriesData from '../../data/categories.json';
import redirectsData from '../../data/redirects.json';
import routingManifestData from '../../data/routing-manifest.json';
import type { Post, Category } from './types';

export const SITE_NAME = 'Chef Experto';
export const SITE_URL = 'https://chefexperto.com';
export const SITE_DESCRIPTION =
  'Tu guía experta en cocina: recetas, reseñas de sartenes, tips culinarios y las mejores técnicas gastronómicas.';
export const ADSENSE_ID = 'ca-pub-1070738569472471';
export const GA_ID = 'G-HXFSX6XPNB';

export const AUTHOR_PERSON = {
  '@type': 'Person' as const,
  '@id': `${SITE_URL}/carlos-eden-lingan-borja/#person`,
  name: 'Carlos Eden Lingan Borja',
  alternateName: 'Charlie Lingan',
  jobTitle: 'Fundador y Director Editorial',
  url: `${SITE_URL}/carlos-eden-lingan-borja/`,
  sameAs: ['https://charlielingan.com'],
};

const redirectsMap: Record<string, string> = redirectsData as Record<string, string>;
const routingManifest = routingManifestData as {
  redirectsBySlug: Record<string, string>;
  categoryRedirects: Record<string, string>;
};

// data/posts.json now contains ONLY curated, verified, indexable posts.
const posts: Post[] = postsBaseData as Post[];
const categories: Category[] = (categoriesData as Category[]).filter(c => c.count > 0);

const postBySlugMap = new Map<string, Post>();
for (const p of posts) {
  if (!postBySlugMap.has(p.slug)) {
    postBySlugMap.set(p.slug, p);
  }
}

export function isPostIndexable(p: Post): boolean {
  return !p.noindex && postBySlugMap.has(p.slug);
}

export function getAllPosts(): Post[] {
  return posts;
}

export function getIndexablePosts(): Post[] {
  return posts.filter(isPostIndexable);
}

export function getRedirectDestination(categorySlug: string, slug: string): string | null {
  const fullPath = `/${categorySlug}/${slug}/`;
  return redirectsMap[fullPath] || routingManifest.redirectsBySlug[slug] || null;
}

export function getCategoryRedirectDestination(categorySlug: string): string | null {
  return routingManifest.categoryRedirects[categorySlug] || null;
}

export function getPostBySlug(slug: string): Post | undefined {
  return postBySlugMap.get(slug);
}

export function getPostsByCategorySlug(categorySlug: string): Post[] {
  return posts.filter(
    p =>
      isPostIndexable(p) &&
      (p.category === categorySlug || p.categories.some(c => c.slug === categorySlug))
  );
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
    const found = postBySlugMap.get(slug);
    if (found && found.featuredImageUrl) featured.push(found);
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
    if (!isPostIndexable(p) || featuredIds.has(p.slug)) continue;
    const count = catCounts.get(p.category) || 0;
    if (count >= 2) continue;
    selected.push(p);
    catCounts.set(p.category, count + 1);
    if (selected.length >= limit) break;
  }

  return selected.length > 0 ? selected : posts.filter(isPostIndexable).slice(0, limit);
}

export function getRelatedPosts(post: Post, limit: number = 4): Post[] {
  const pool = posts.filter(p => p.category === post.category && isPostIndexable(p));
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
  const pool = posts.filter(p => p.category === post.category && isPostIndexable(p));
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
  return [...categories].sort((a, b) => b.count - a.count);
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return categories.find(c => c.slug === slug);
}

export function getMainNavCategories(): Category[] {
  const countryCategories = [
    'espana',
    'usa',
    'colombia',
    'guatemala',
    'mexico',
    'chile',
    'puerto-rico',
  ];
  const specialCategories = ['curiosidades', 'resenas'];

  return categories.filter(
    c => countryCategories.includes(c.slug) || specialCategories.includes(c.slug)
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
  if (url.includes('chefexperto.com/wp-content/uploads/')) {
    const filename = url.split('/').pop() || '';
    return `/images/${filename}`;
  }
  return url;
}

export function toIsoWithTz(dateStr?: string): string {
  const fallback = '2026-12-11T00:00:00.000Z';
  if (!dateStr) return fallback;
  const trimmed = dateStr.trim();
  // If already has timezone (Z or +HH:MM / -HH:MM), validate and normalize
  if (/(?:Z|[+-]\d{2}:\d{2})$/i.test(trimmed)) {
    const d = new Date(trimmed);
    return Number.isNaN(d.getTime()) ? fallback : d.toISOString();
  }
  // Treat bare local ISO timestamps like "2024-05-31T10:19:39" as UTC
  const withZ = trimmed.includes('T') ? `${trimmed}Z` : `${trimmed}T00:00:00Z`;
  const d = new Date(withZ);
  return Number.isNaN(d.getTime()) ? fallback : d.toISOString();
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(toIsoWithTz(dateStr));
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

const FLUFF_SENTENCE_RE =
  /(aclamad[oa]|venerad[oa]|valorad[oa] durante siglos|desde la antig[uü]edad|m[aá]s que un simple|en el vasto mundo|al adentrarnos en|odisea culinaria|por supuesto,\s*te proporcionar|claro,\s*entendido)/i;

export function generateCleanMetaDescription(post: Post, maxLength: number = 160): string {
  if (post.seoDescription && post.seoDescription.trim().length >= 50) {
    const clean = post.seoDescription.trim();
    if (clean.length <= 175) return clean;
    return clean.slice(0, maxLength - 1).replace(/\s+\S*$/, '') + '…';
  }

  const rawSource = post.content || post.excerpt || '';
  const plain = rawSource
    .replace(/<noscript>[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();

  if (!plain) return SITE_DESCRIPTION;

  const sentences = plain.split(/(?<=[.!?])\s+/).filter(s => s.length >= 25);
  let chosen = '';
  for (const s of sentences) {
    if (!chosen && FLUFF_SENTENCE_RE.test(s) && sentences.length > 1) {
      continue;
    }
    const candidate = chosen ? `${chosen} ${s}` : s;
    if (candidate.length <= maxLength) {
      chosen = candidate;
      if (chosen.length >= 115) break;
    } else if (!chosen) {
      chosen = s.slice(0, maxLength - 1).replace(/\s+\S*$/, '') + '…';
      break;
    } else {
      break;
    }
  }

  if (!chosen) {
    chosen =
      plain.length <= maxLength
        ? plain
        : plain.slice(0, maxLength - 1).replace(/\s+\S*$/, '') + '…';
  }

  return chosen;
}
