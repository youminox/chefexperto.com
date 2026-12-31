import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound, permanentRedirect } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Breadcrumbs from '@/components/Breadcrumbs';
import Sidebar from '@/components/Sidebar';
import ArticleEnhancer from '@/components/ArticleEnhancer';
import AmazonAffiliateBox from '@/components/AmazonAffiliateBox';
import { getContextualAmazonProducts } from '@/lib/amazon';
import {
  AUTHOR_PERSON,
  getAllPosts,
  getPostBySlug,
  isPostIndexable,
  getRedirectDestination,
  getCategoryBySlug,
  getRelatedPosts,
  getContextualRelatedPosts,
  getPostUrl,
  getImageUrl,
  formatDate,
  toIsoWithTz,
  generateCleanMetaDescription,
  SITE_NAME,
  SITE_URL,
} from '@/lib/data';
import type { Post } from '@/lib/types';

type Params = Promise<{ category: string; slug: string }>;

const RECIPE_CATEGORY_SLUGS = new Set([
  'espana',
  'mexico',
  'colombia',
  'usa',
  'chile',
  'puerto-rico',
  'guatemala',
  'reposteria',
  'rapida',
  'saludable',
]);

const CUISINE_BY_CATEGORY: Record<string, string> = {
  espana: 'Española',
  mexico: 'Mexicana',
  colombia: 'Colombiana',
  usa: 'Estadounidense',
  chile: 'Chilena',
  'puerto-rico': 'Puertorriqueña',
  guatemala: 'Guatemalteca',
};

const COOKWARE_SLUG_REGEX =
  /(sarten|sartén|olla|cacerola|wok|plancha|antiadherente|teflon|teflón|ceramica|cerámica|hierro-fundido|acero-inoxidable|acero-al-carbono|freidora|horno|licuadora|soplete)/i;

function isCookwarePost(post: Post): boolean {
  return COOKWARE_SLUG_REGEX.test(post.slug) || COOKWARE_SLUG_REGEX.test(post.title);
}

export async function generateStaticParams() {
  const posts = getAllPosts();
  return posts.map(post => ({
    category: post.category,
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category: categorySlug, slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) {
    const dest = getRedirectDestination(categorySlug, slug);
    if (dest) {
      permanentRedirect(dest);
    }
    return {};
  }

  const effectiveTitle = post.seoTitle || post.title;
  const titleConfig: Metadata['title'] =
    effectiveTitle.length <= 46 ? effectiveTitle : { absolute: effectiveTitle };

  const description = generateCleanMetaDescription(post, 156);

  const absoluteImageUrl = post.featuredImageUrl
    ? `${SITE_URL}${encodeURI(getImageUrl(post.featuredImageUrl))}`
    : undefined;

  const indexable = isPostIndexable(post);

  return {
    title: titleConfig,
    description,
    ...(!indexable
      ? {
          robots: {
            index: false,
            follow: true,
            googleBot: {
              index: false,
              follow: true,
            },
          },
        }
      : {}),
    openGraph: {
      title: effectiveTitle,
      description,
      url: `${SITE_URL}/${post.category}/${post.slug}/`,
      type: 'article',
      publishedTime: toIsoWithTz(post.date),
      modifiedTime: toIsoWithTz(post.modified || post.date),
      authors: [AUTHOR_PERSON.name],
      ...(absoluteImageUrl && {
        images: [{ url: absoluteImageUrl, width: 1200, height: 630 }],
      }),
    },
    twitter: {
      card: 'summary_large_image',
      title: effectiveTitle,
      description,
      ...(absoluteImageUrl && { images: [absoluteImageUrl] }),
    },
    alternates: {
      canonical: `${SITE_URL}/${post.category}/${post.slug}/`,
    },
  };
}

interface ExtractedRecipeData {
  ingredients: string[];
  instructions: { text: string }[];
  prepMinutes?: number;
  cookMinutes?: number;
  totalMinutes?: number;
  servings?: string;
}

function stripTags(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function parseMinutesFromMetaString(raw?: string): number | undefined {
  if (!raw) return undefined;
  const hMatch = raw.match(/(\d+)\s*h/i);
  const mMatch = raw.match(/(\d+)\s*(?:min|m\b)/i);
  let total = 0;
  if (hMatch) total += parseInt(hMatch[1], 10) * 60;
  if (mMatch) total += parseInt(mMatch[1], 10);
  if (total === 0) {
    const bare = raw.match(/^(\d{1,3})$/);
    if (bare) total = parseInt(bare[1], 10);
  }
  return total > 0 && total <= 720 ? total : undefined;
}

function extractRecipeStructuredData(post: Post): ExtractedRecipeData | null {
  const html = post.content || '';
  if (!html) return null;

  const nonRecipeSlug =
    /^(errores-|que-no-debes-comer|alimentos-|beneficios-|pros-y-contras|dieta-|ventajas-y-desventajas|comparativa-|comparacion-|diferencia-entre|como-limpiar|como-elegir|guia-completa-para-elegir|con-que-no-se-debe|ingredientes-que-no-debes|sustitutos-|como-reemplazar|cual-es-la-mejor-forma-de-conservar|cuanto-dura-|que-especias-combinan)/i;
  if (nonRecipeSlug.test(post.slug)) return null;

  const ingredients: string[] = [];
  const seenIng = new Set<string>();

  const ingHeadingRe =
    /<h[23][^>]*>[^<]*(?:ingredientes|proporciones)[^<]*<\/h[23]>([\s\S]*?)(?=<h2\b|$)/gi;
  let ingMatch: RegExpExecArray | null;
  while ((ingMatch = ingHeadingRe.exec(html)) !== null) {
    const block = ingMatch[1];
    const ulMatch = block.match(/<ul[^>]*>([\s\S]*?)<\/ul>/i);
    if (ulMatch) {
      const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let li: RegExpExecArray | null;
      while ((li = liRe.exec(ulMatch[1])) !== null && ingredients.length < 25) {
        const clean = stripTags(li[1]);
        if (clean.length >= 3 && clean.length <= 180 && !seenIng.has(clean.toLowerCase())) {
          seenIng.add(clean.toLowerCase());
          ingredients.push(clean);
        }
      }
    }
  }

  if (
    ingredients.length < 3 &&
    (post.slug.startsWith('receta-') || RECIPE_CATEGORY_SLUGS.has(post.category))
  ) {
    const measureRe =
      /\b(\d+|media|medio|una|un|pizca|cucharad|taza|gramos|gr\b|g\b|ml\b|kg\b|litro|diente|ramita|hoja)/i;
    const ulAllRe = /<ul[^>]*>([\s\S]*?)<\/ul>/gi;
    let uMatch: RegExpExecArray | null;
    while ((uMatch = ulAllRe.exec(html)) !== null) {
      const candidateItems: string[] = [];
      const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let li: RegExpExecArray | null;
      while ((li = liRe.exec(uMatch[1])) !== null) {
        const clean = stripTags(li[1]);
        if (clean.length >= 3 && clean.length <= 180) candidateItems.push(clean);
      }
      const measuredCount = candidateItems.filter(it => measureRe.test(it)).length;
      if (candidateItems.length >= 3 && measuredCount >= 3) {
        for (const it of candidateItems.slice(0, 25)) {
          if (!seenIng.has(it.toLowerCase())) {
            seenIng.add(it.toLowerCase());
            ingredients.push(it);
          }
        }
        break;
      }
    }
  }

  const instructions: { text: string }[] = [];
  const stepHeadingRe =
    /<h[23][^>]*>[^<]*(?:preparaci[oó]n|paso a paso|instrucciones|elaboraci[oó]n|ejecuci[oó]n|c[oó]mo\s+(?:hacer|preparar))[^<]*<\/h[23]>([\s\S]*?)(?=<h2\b|$)/gi;
  let stepMatch: RegExpExecArray | null;
  while ((stepMatch = stepHeadingRe.exec(html)) !== null && instructions.length < 2) {
    const block = stepMatch[1];
    const olMatch = block.match(/<ol[^>]*>([\s\S]*?)<\/ol>/i);
    if (olMatch) {
      const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let li: RegExpExecArray | null;
      while ((li = liRe.exec(olMatch[1])) !== null && instructions.length < 15) {
        const clean = stripTags(li[1]);
        if (clean.length >= 15) {
          instructions.push({ text: clean });
        }
      }
    } else {
      const pRe = /<p[^>]*>([\s\S]*?)<\/p>/gi;
      let pm: RegExpExecArray | null;
      while ((pm = pRe.exec(block)) !== null && instructions.length < 12) {
        const clean = stripTags(pm[1]);
        if (clean.length >= 25) {
          instructions.push({ text: clean });
        }
      }
    }
  }

  if (instructions.length < 2) {
    const firstOl = html.match(/<ol[^>]*>([\s\S]*?)<\/ol>/i);
    if (firstOl) {
      const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let li: RegExpExecArray | null;
      while ((li = liRe.exec(firstOl[1])) !== null && instructions.length < 15) {
        const clean = stripTags(li[1]);
        if (clean.length >= 15) instructions.push({ text: clean });
      }
    }
  }

  if (ingredients.length < 3 || instructions.length < 2) {
    return null;
  }

  const plainText = stripTags(html);
  const parseMins = (pattern: RegExp): number | undefined => {
    const m = plainText.match(pattern);
    if (!m) return undefined;
    const val = parseInt(m[1], 10);
    if (!Number.isFinite(val) || val <= 0 || val > 720) return undefined;
    return /hora/i.test(m[2] || '') ? val * 60 : val;
  };

  const prepMinutes =
    parseMinutesFromMetaString(post.recipeMeta?.prepTime) ||
    parseMins(/preparaci[oó]n[^0-9]{0,25}(\d{1,3})\s*(min|minutos|hora|horas)/i);
  const cookMinutes =
    parseMinutesFromMetaString(post.recipeMeta?.cookTime) ||
    parseMins(/(?:cocci[oó]n|horneado)[^0-9]{0,25}(\d{1,3})\s*(min|minutos|hora|horas)/i);
  const totalMinutes =
    parseMinutesFromMetaString(post.recipeMeta?.totalTime) ||
    parseMins(/tiempo\s+total[^0-9]{0,25}(\d{1,3})\s*(min|minutos|hora|horas)/i) ||
    (prepMinutes && cookMinutes ? prepMinutes + cookMinutes : undefined);

  const servMatch = plainText.match(/(\d{1,2})\s*(porciones|personas|raciones)/i);
  const servings =
    post.recipeMeta?.servings ||
    (servMatch ? `${servMatch[1]} ${servMatch[2].toLowerCase()}` : undefined);

  return {
    ingredients,
    instructions,
    prepMinutes,
    cookMinutes,
    totalMinutes,
    servings,
  };
}

function slugifyHeading(text: string, index: number): string {
  const clean = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .substring(0, 60);
  return clean ? `${clean}-${index + 1}` : `seccion-${index + 1}`;
}

function injectHeadingIdsAndExtractToc(htmlContent: string): {
  processedHtml: string;
  toc: { id: string; label: string }[];
} {
  const toc: { id: string; label: string }[] = [];
  let idx = 0;
  const processedHtml = htmlContent.replace(
    /<h2([^>]*)>([\s\S]*?)<\/h2>/gi,
    (fullMatch, attrs, innerHtml) => {
      const plainText = innerHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      if (!plainText) return fullMatch;
      const existingIdMatch = attrs.match(/id=['"]([^'"]+)['"]/i);
      const id = existingIdMatch ? existingIdMatch[1] : slugifyHeading(plainText, idx);
      idx++;
      toc.push({ id, label: plainText });
      if (existingIdMatch) return fullMatch;
      return `<h2${attrs} id="${id}">${innerHtml}</h2>`;
    }
  );
  return { processedHtml, toc };
}

function extractFaqPairs(htmlContent: string): { question: string; answer: string }[] {
  const faqs: { question: string; answer: string }[] = [];
  const regex = /<h3[^>]*>\s*(¿[^<]+\?)\s*<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(htmlContent)) !== null && faqs.length < 6) {
    const question = match[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const answer = match[2].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (question.length > 10 && answer.length > 20) {
      faqs.push({ question, answer });
    }
  }
  return faqs;
}

function splitContentAtThirdH2(htmlContent: string): [string, string | null] {
  const h2Matches = [...htmlContent.matchAll(/<h2[^>]*>/gi)];
  if (h2Matches.length < 3) {
    return [htmlContent, null];
  }
  const splitIndex = h2Matches[2].index;
  if (splitIndex === undefined || splitIndex <= 0) {
    return [htmlContent, null];
  }
  return [htmlContent.slice(0, splitIndex), htmlContent.slice(splitIndex)];
}

/**
 * Render recipe quick-facts card ONLY when real recipe metrics exist.
 * No boilerplate generic boxes above the fold.
 */
function RealRecipeMetricsCard({
  post,
  extractedRecipe,
}: {
  post: Post;
  extractedRecipe: ExtractedRecipeData | null;
}) {
  const isRecipeContext =
    RECIPE_CATEGORY_SLUGS.has(post.category) || post.slug.startsWith('receta-');
  if (!isRecipeContext) return null;

  const cards: { label: string; value: string; highlight?: boolean }[] = [];
  if (post.recipeMeta?.prepTime || extractedRecipe?.prepMinutes) {
    cards.push({
      label: 'Preparación',
      value: post.recipeMeta?.prepTime || `${extractedRecipe?.prepMinutes} min`,
    });
  }
  if (post.recipeMeta?.cookTime || extractedRecipe?.cookMinutes) {
    cards.push({
      label: 'Cocción',
      value: post.recipeMeta?.cookTime || `${extractedRecipe?.cookMinutes} min`,
    });
  }
  if (post.recipeMeta?.totalTime || extractedRecipe?.totalMinutes) {
    cards.push({
      label: 'Tiempo Total',
      value: post.recipeMeta?.totalTime || `${extractedRecipe?.totalMinutes} min`,
    });
  }
  if (post.recipeMeta?.servings || extractedRecipe?.servings) {
    cards.push({
      label: 'Porciones',
      value: post.recipeMeta?.servings || extractedRecipe?.servings || '',
    });
  }
  if (post.recipeMeta?.temp) {
    cards.push({ label: 'Temperatura', value: post.recipeMeta.temp });
  }
  if (post.recipeMeta?.calories) {
    cards.push({ label: 'Aporte Est.', value: post.recipeMeta.calories, highlight: true });
  }

  if (cards.length < 2) return null;

  return (
    <div className="my-6 rounded-2xl border border-red-200 bg-gradient-to-br from-red-950 via-red-900 to-amber-950 p-5 text-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/15">
        <span className="text-xs font-extrabold uppercase tracking-wider text-amber-200">
          Ficha de Receta
        </span>
        {post.recipeMeta?.cuisine || CUISINE_BY_CATEGORY[post.category] ? (
          <span className="text-xs font-semibold text-red-100">
            Cocina {post.recipeMeta?.cuisine || CUISINE_BY_CATEGORY[post.category]}
          </span>
        ) : null}
      </div>
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {cards.slice(0, 6).map(card => (
          <div
            key={card.label}
            className={
              card.highlight
                ? 'rounded-xl bg-amber-500/20 p-2.5 border border-amber-300/30'
                : 'rounded-xl bg-white/10 p-2.5 border border-white/10'
            }
          >
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 block">
              {card.label}
            </span>
            <p className="mt-0.5 text-sm font-extrabold text-white">{card.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function RelatedPostCard({ post }: { post: Post }) {
  return (
    <article className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow duration-300 group">
      <Link href={getPostUrl(post)} className="block">
        <div className="aspect-video relative overflow-hidden bg-gray-200">
          {post.featuredImageUrl ? (
            <Image
              src={getImageUrl(post.featuredImageUrl)}
              alt={post.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400 text-4xl">🍳</div>
          )}
        </div>
      </Link>
      <div className="p-3">
        <h3 className="font-semibold text-sm text-gray-900 line-clamp-2 group-hover:text-red-700 transition-colors">
          <Link href={getPostUrl(post)}>{post.title}</Link>
        </h3>
      </div>
    </article>
  );
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { category: categorySlug, slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    const dest = getRedirectDestination(categorySlug, slug);
    if (dest) {
      permanentRedirect(dest);
    }
    notFound();
  }

  if (categorySlug !== post.category) {
    permanentRedirect(`/${post.category}/${post.slug}/`);
  }

  const category = getCategoryBySlug(post.category);
  const relatedPosts = getRelatedPosts(post, 4);
  const contextualPosts = getContextualRelatedPosts(post, 3);
  const { processedHtml, toc } = injectHeadingIdsAndExtractToc(post.content);
  const [firstHalfContent, secondHalfContent] = splitContentAtThirdH2(processedHtml);
  const faqPairs = extractFaqPairs(post.content);
  const extractedRecipe = extractRecipeStructuredData(post);
  const showCommercialInline =
    post.category === 'resenas' || post.category === 'utensilios' || isCookwarePost(post);
  const amazonContext = getContextualAmazonProducts(post.slug, post.category, post.title);

  const wordCount = post.content.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
  const readTime = post.readTime || `${Math.max(4, Math.round(wordCount / 190))} min`;

  const breadcrumbItems = [
    { label: 'Inicio', href: '/' },
    { label: category?.name || post.categoryName, href: `/${post.category}/` },
    { label: post.title },
  ];

  const absoluteImageUrl = post.featuredImageUrl
    ? `${SITE_URL}${encodeURI(getImageUrl(post.featuredImageUrl))}`
    : undefined;

  const cleanDescription = generateCleanMetaDescription(post, 156);
  const datePublishedIso = toIsoWithTz(post.date);
  const dateModifiedIso = toIsoWithTz(post.modified || post.date);
  const recipeCuisine =
    post.recipeMeta?.cuisine || CUISINE_BY_CATEGORY[post.category] || post.categoryName;

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    datePublished: datePublishedIso,
    dateModified: dateModifiedIso,
    author: AUTHOR_PERSON,
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
        width: 512,
        height: 512,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/${post.category}/${post.slug}/`,
    },
    ...(absoluteImageUrl && {
      image: {
        '@type': 'ImageObject',
        url: absoluteImageUrl,
        width: 1200,
        height: 675,
      },
    }),
    description: cleanDescription,
    inLanguage: 'es',
  };

  const recipeSchema =
    extractedRecipe &&
    extractedRecipe.ingredients.length >= 3 &&
    extractedRecipe.instructions.length >= 2
      ? {
          '@context': 'https://schema.org',
          '@type': 'Recipe',
          name: post.title,
          description: cleanDescription,
          ...(absoluteImageUrl && { image: [absoluteImageUrl] }),
          author: AUTHOR_PERSON,
          datePublished: datePublishedIso,
          ...(extractedRecipe.prepMinutes && { prepTime: `PT${extractedRecipe.prepMinutes}M` }),
          ...(extractedRecipe.cookMinutes && { cookTime: `PT${extractedRecipe.cookMinutes}M` }),
          ...(extractedRecipe.totalMinutes && { totalTime: `PT${extractedRecipe.totalMinutes}M` }),
          ...(extractedRecipe.servings && { recipeYield: extractedRecipe.servings }),
          recipeCategory: post.categoryName,
          recipeCuisine,
          keywords: `${post.title}, receta ${recipeCuisine.toLowerCase()}, cocina casera`,
          recipeIngredient: extractedRecipe.ingredients,
          recipeInstructions: extractedRecipe.instructions.map((step, i) => ({
            '@type': 'HowToStep',
            position: i + 1,
            text: step.text,
          })),
          ...(post.recipeMeta?.calories && {
            nutrition: {
              '@type': 'NutritionInformation',
              calories: post.recipeMeta.calories,
            },
          }),
        }
      : null;

  const faqSchema =
    faqPairs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqPairs.map(faq => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        }
      : null;

  const realTakeaways =
    post.keyTakeaways && post.keyTakeaways.length >= 2 ? post.keyTakeaways : null;

  return (
    <>
      <Header />
      <main className="min-h-screen">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
        />
        {recipeSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(recipeSchema) }}
          />
        )}
        {faqSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
          />
        )}

        <div className="container mx-auto px-4 py-6">
          <Breadcrumbs items={breadcrumbItems} />
        </div>

        <div className="container mx-auto px-4 pb-12">
          <div className="flex flex-col lg:flex-row gap-8">
            <article className="flex-1 min-w-0">
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
                {/* Category badge & read time */}
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <Link
                    href={`/${post.category}/`}
                    className="text-xs font-semibold uppercase tracking-wider text-red-700 bg-red-50 px-3 py-1 rounded-full hover:bg-red-100 transition-colors"
                  >
                    {post.categoryName}
                  </Link>
                  <span className="text-xs font-medium text-gray-500">
                    {readTime} de lectura
                  </span>
                </div>

                {/* Title */}
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-4 leading-tight">
                  {post.title}
                </h1>

                {/* E-E-A-T Byline */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600 mb-6 pb-5 border-b border-gray-100">
                  <span>
                    Por{' '}
                    <Link
                      href="/carlos-eden-lingan-borja/"
                      rel="author"
                      className="font-semibold text-gray-900 hover:text-red-700 underline underline-offset-2"
                    >
                      {AUTHOR_PERSON.name}
                    </Link>{' '}
                    — Dirección Editorial
                  </span>
                  <time dateTime={dateModifiedIso}>
                    Actualizado: {formatDate(post.modified || post.date)}
                  </time>
                </div>

                {/* Featured Image */}
                {post.featuredImageUrl && (
                  <div className="mb-6 rounded-lg overflow-hidden">
                    <Image
                      src={getImageUrl(post.featuredImageUrl)}
                      alt={post.title}
                      width={1200}
                      height={675}
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 66vw, 800px"
                      preload={true}
                      className="w-full h-auto rounded-lg"
                    />
                  </div>
                )}

                {/* Real Recipe Metrics ONLY when actual recipe metadata exists */}
                <RealRecipeMetricsCard post={post} extractedRecipe={extractedRecipe} />

                {/* Key Takeaways (real only) & compact TOC */}
                {(realTakeaways || toc.length >= 2) && (
                  <div className={`my-6 grid gap-4 ${realTakeaways && toc.length >= 2 ? 'md:grid-cols-2' : ''}`}>
                    {realTakeaways && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-amber-900 mb-2">
                          En resumen
                        </p>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-gray-800">
                          {realTakeaways.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2 leading-relaxed">
                              <span className="text-red-700 font-bold">✓</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {toc.length >= 2 && (
                      <nav
                        aria-label="Índice de contenidos"
                        className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                      >
                        <p className="text-xs font-extrabold uppercase tracking-wider text-gray-800 mb-2">
                          Índice de Contenidos
                        </p>
                        <ol className="space-y-1.5 text-xs sm:text-sm text-gray-700">
                          {toc.slice(0, 6).map((item, idx) => (
                            <li key={item.id} className="truncate">
                              <a
                                href={`#${item.id}`}
                                className="hover:text-red-700 hover:underline font-medium transition-colors"
                              >
                                {idx + 1}. {item.label}
                              </a>
                            </li>
                          ))}
                        </ol>
                      </nav>
                    )}
                  </div>
                )}

                {/* Content (Part 1) */}
                <div
                  className="article-content"
                  dangerouslySetInnerHTML={{ __html: firstHalfContent }}
                />

                {/* Inline Amazon box ONLY on commercial review/utensil/cookware pages */}
                {showCommercialInline && wordCount >= 650 && (
                  <AmazonAffiliateBox
                    variant="inline"
                    sectionTitle={amazonContext.sectionTitle}
                    sectionSubtitle={amazonContext.sectionSubtitle}
                    products={amazonContext.products}
                  />
                )}

                {/* Contextual Internal Links Box */}
                {secondHalfContent && contextualPosts.length > 0 && (
                  <aside className="my-8 p-5 bg-red-50/70 border-l-4 border-red-700 rounded-r-xl">
                    <p className="text-sm font-bold uppercase tracking-wider text-red-800 mb-3">
                      También te puede interesar en {category?.name || post.categoryName}
                    </p>
                    <ul className="space-y-2">
                      {contextualPosts.map(cp => (
                        <li key={cp.id} className="text-sm">
                          <Link
                            href={getPostUrl(cp)}
                            className="font-medium text-gray-900 hover:text-red-700 underline decoration-red-300 hover:decoration-red-700 transition-colors"
                          >
                            → {cp.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </aside>
                )}

                {/* Content (Part 2) */}
                {secondHalfContent && (
                  <div
                    className="article-content"
                    dangerouslySetInnerHTML={{ __html: secondHalfContent }}
                  />
                )}

                {/* Single contextual Amazon showcase at bottom */}
                <AmazonAffiliateBox
                  variant="showcase"
                  sectionTitle={amazonContext.sectionTitle}
                  sectionSubtitle={amazonContext.sectionSubtitle}
                  products={amazonContext.products}
                />

                {/* Author / Editorial Review Box (E-E-A-T) */}
                <section
                  aria-label="Sobre el autor"
                  className="mt-8 rounded-xl border border-gray-200 bg-gray-50/80 p-5 flex flex-col sm:flex-row gap-4 items-start"
                >
                  <div className="w-12 h-12 rounded-full bg-red-800 text-white font-extrabold flex items-center justify-center flex-shrink-0 text-sm">
                    CL
                  </div>
                  <div className="text-sm text-gray-700 leading-relaxed">
                    <p className="font-bold text-gray-900">
                      Revisado por{' '}
                      <Link
                        href="/carlos-eden-lingan-borja/"
                        rel="author"
                        className="text-red-800 hover:underline"
                      >
                        {AUTHOR_PERSON.name} ({AUTHOR_PERSON.alternateName})
                      </Link>
                    </p>
                    <p className="mt-1">
                      Fundador y director editorial de {SITE_NAME}. Supervisa la precisión técnica,
                      las proporciones culinarias y la independencia en nuestras recomendaciones de
                      menaje. Conoce más en{' '}
                      <Link href="/sobre-nosotros/" className="text-red-700 hover:underline font-medium">
                        Sobre Nosotros
                      </Link>
                      .
                    </p>
                  </div>
                </section>

                <ArticleEnhancer />
              </div>

              {/* Related Posts */}
              {relatedPosts.length > 0 && (
                <section className="mt-12">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">
                    Artículos Relacionados
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {relatedPosts.map(rp => (
                      <RelatedPostCard key={rp.id} post={rp} />
                    ))}
                  </div>
                </section>
              )}
            </article>

            <aside className="lg:w-80 flex-shrink-0">
              <Sidebar
                slug={post.slug}
                category={post.category}
                title={post.title}
              />
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
