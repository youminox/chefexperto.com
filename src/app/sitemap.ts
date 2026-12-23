import { MetadataRoute } from 'next';
import { getIndexablePosts, getAllCategories, getImageUrl, SITE_URL } from '@/lib/data';

const STATIC_LAST_MODIFIED = '2026-12-11T00:00:00.000Z';

function safeIsoDate(dateStr?: string): string {
  if (!dateStr) return STATIC_LAST_MODIFIED;
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? STATIC_LAST_MODIFIED : parsed.toISOString();
}

export default function sitemap(): MetadataRoute.Sitemap {
  const indexablePosts = getIndexablePosts();
  const categories = getAllCategories();

  // Compute real lastModified per category and globally from indexable posts
  const categoryMaxDate = new Map<string, number>();
  const categoryIndexableCount = new Map<string, number>();
  let globalMaxMs = new Date(STATIC_LAST_MODIFIED).getTime();

  for (const post of indexablePosts) {
    const ms = new Date(safeIsoDate(post.modified || post.date)).getTime();
    if (ms > globalMaxMs) globalMaxMs = ms;

    const catSlugs = new Set<string>([post.category]);
    for (const c of post.categories || []) {
      if (c?.slug) catSlugs.add(c.slug);
    }
    for (const slug of catSlugs) {
      categoryIndexableCount.set(slug, (categoryIndexableCount.get(slug) || 0) + 1);
      const prev = categoryMaxDate.get(slug) || 0;
      if (ms > prev) categoryMaxDate.set(slug, ms);
    }
  }

  const postEntries: MetadataRoute.Sitemap = indexablePosts.map(post => {
    const imgPath = post.featuredImageUrl ? getImageUrl(post.featuredImageUrl) : '';
    const encodedImg = imgPath ? `${SITE_URL}${encodeURI(imgPath)}` : '';
    return {
      url: `${SITE_URL}/${post.category}/${post.slug}/`,
      lastModified: safeIsoDate(post.modified || post.date),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
      ...(encodedImg ? { images: [encodedImg] } : {}),
    };
  });

  const categoryEntries: MetadataRoute.Sitemap = categories
    .filter(cat => (categoryIndexableCount.get(cat.slug) || 0) > 0)
    .map(cat => ({
      url: `${SITE_URL}/${cat.slug}/`,
      lastModified: new Date(categoryMaxDate.get(cat.slug) || globalMaxMs).toISOString(),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: new Date(globalMaxMs).toISOString(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/privacy-policy/`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/aviso-legal/`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/politica-de-cookies/`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/sobre-nosotros/`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/carlos-eden-lingan-borja/`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/hola-hablamos/`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
  ];

  return [
    ...staticPages,
    ...categoryEntries,
    ...postEntries,
  ];
}
