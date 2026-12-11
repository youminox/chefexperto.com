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
  generateExcerpt,
  SITE_NAME,
  SITE_URL,
} from '@/lib/data';
import type { Post, ArticleLayoutVariant } from '@/lib/types';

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

export async function generateStaticParams() {
  const posts = getAllPosts();
  return posts.map(post => ({
    category: post.category,
    slug: post.slug,
  }));
}

const CHEF_CTR_OVERRIDES: Record<string, { title: string; description: string }> = {
  'receta-de-chupe-de-guatitas': {
    title: 'Chupe de Guatitas a la Chilena: Receta Tradicional Paso a Paso',
    description:
      'Receta casera de chupe de guatitas chileno cremoso con pan remojado, queso gratinado y trucos de cocción para que la guatita quede tierna y sin olor.',
  },
  'receta-de-manjarate': {
    title: 'Manjarate Casero en 15 Minutos: Receta Fácil con Capa de Chocolate',
    description:
      'Prepara el auténtico postre Manjarate chileno en casa: mousse suave de manjar (dulce de leche) con cubierta crujiente de chocolate y medidas exactas.',
  },
  'receta-de-aguardiente-antioqueno': {
    title: 'Cómo se Hace el Aguardiente Antioqueño: Ingredientes y Receta',
    description:
      'Descubre los ingredientes del aguardiente antioqueño (caña de azúcar y esencia de anís), su proceso tradicional y cócteles colombianos paso a paso.',
  },
  'receta-de-tembleque-de-coco': {
    title: 'Tembleque de Coco Puertorriqueño: Receta Cremosa con 5 Ingredientes',
    description:
      'Receta tradicional de tembleque boricua de coco firme y sedoso con canela: proporciones exactas de maicena y leche de coco para que nunca quede con grumos.',
  },
};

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

  const override = CHEF_CTR_OVERRIDES[slug];
  const effectiveTitle = override?.title || post.seoTitle || post.title;
  const titleConfig: Metadata['title'] =
    effectiveTitle.length <= 46 ? effectiveTitle : { absolute: effectiveTitle };

  const description = override?.description
    ? override.description
    : post.excerpt
    ? post.excerpt.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 160)
    : generateExcerpt(post.content);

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
      publishedTime: post.date,
      modifiedTime: post.modified,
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

const COOKWARE_SLUG_REGEX =
  /(sarten|sartén|olla|cacerola|wok|plancha|antiadherente|teflon|teflón|ceramica|cerámica|hierro-fundido|acero-inoxidable|acero-al-carbono|freidora|horno)/i;

function isCookwarePost(post: Post): boolean {
  return COOKWARE_SLUG_REGEX.test(post.slug) || COOKWARE_SLUG_REGEX.test(post.title);
}

interface ExtractedRecipeData {
  ingredients: string[];
  instructions: { name?: string; text: string }[];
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

function extractRecipeStructuredData(post: Post): ExtractedRecipeData | null {
  const html = post.content || '';
  if (!html) return null;

  // Reject clearly non-recipe informational/health/equipment articles
  const nonRecipeSlug =
    /^(errores-|que-no-debes-comer|alimentos-|beneficios-|pros-y-contras|dieta-|ventajas-y-desventajas|comparativa-|comparacion-|diferencia-entre|como-limpiar|como-elegir|guia-completa-para-elegir|con-que-no-se-debe|ingredientes-que-no-debes|sustitutos-|como-reemplazar|cual-es-la-mejor-forma-de-conservar|cuanto-dura-)/i;
  if (nonRecipeSlug.test(post.slug)) return null;

  const ingredients: string[] = [];
  const seenIng = new Set<string>();

  // 1. Look for <ul> immediately after an "Ingredientes" / "Proporciones" heading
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

  // Fallback: if slug starts with receta- and no heading matched, look for first <ul> whose items contain culinary measures
  if (ingredients.length < 3 && (post.slug.startsWith('receta-') || RECIPE_CATEGORY_SLUGS.has(post.category))) {
    const measureRe = /\b(\d+|media|medio|una|un|pizca|cucharad|taza|gramos|gr\b|g\b|ml\b|kg\b|litro|diente|ramita|hoja)/i;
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

  // 2. Extract recipeInstructions from <ol> or step-by-step section
  const instructions: { name?: string; text: string }[] = [];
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

  // Fallback: first <ol> in the document if it looks like recipe steps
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

  // 3. Extract optional real times & servings from text/tables (never invent fake values)
  const plainText = stripTags(html);
  const parseMins = (pattern: RegExp): number | undefined => {
    const m = plainText.match(pattern);
    if (!m) return undefined;
    const val = parseInt(m[1], 10);
    if (!Number.isFinite(val) || val <= 0 || val > 720) return undefined;
    return /hora/i.test(m[2] || '') ? val * 60 : val;
  };

  const prepMinutes = parseMins(/preparaci[oó]n[^0-9]{0,25}(\d{1,3})\s*(min|minutos|hora|horas)/i);
  const cookMinutes = parseMins(/(?:cocci[oó]n|horneado)[^0-9]{0,25}(\d{1,3})\s*(min|minutos|hora|horas)/i);
  const totalMinutes =
    parseMins(/tiempo\s+total[^0-9]{0,25}(\d{1,3})\s*(min|minutos|hora|horas)/i) ||
    (prepMinutes && cookMinutes ? prepMinutes + cookMinutes : undefined);

  const servMatch = plainText.match(/(\d{1,2})\s*(porciones|personas|raciones)/i);
  const servings = servMatch ? `${servMatch[1]} ${servMatch[2].toLowerCase()}` : undefined;

  return {
    ingredients,
    instructions,
    prepMinutes,
    cookMinutes,
    totalMinutes,
    servings,
  };
}

function resolveLayoutVariant(post: Post): ArticleLayoutVariant {
  if (post.layoutVariant) return post.layoutVariant;
  const slug = post.slug.toLowerCase();
  const cat = post.category.toLowerCase();

  if (
    slug.includes('conservar') ||
    slug.includes('dura-') ||
    slug.includes('congelar') ||
    slug.includes('refrigerador') ||
    slug.includes('nevera') ||
    slug.includes('batch-cooking') ||
    cat === 'cocina-para-oficina' ||
    cat === 'cocina-sostenible'
  ) {
    return 'semaforo-conservacion';
  }
  if (
    slug.includes('comparativa') ||
    slug.includes('diferencia-entre') ||
    slug.includes('cual-es-mejor') ||
    slug.includes('vs-') ||
    slug.includes('ventajas-y-desventajas') ||
    cat === 'utensilios' ||
    cat === 'resenas'
  ) {
    return 'duelo-comparativa';
  }
  if (
    slug.includes('air-fryer') ||
    slug.includes('freidora-de-aire') ||
    slug.includes('olla-a-presion') ||
    slug.includes('temperatura') ||
    slug.includes('tiempo') ||
    slug.includes('cortes-de-')
  ) {
    return 'matriz-tiempos-temperatura';
  }
  if (
    slug.includes('errores-') ||
    slug.includes('arreglar') ||
    slug.includes('salvar') ||
    slug.includes('por-que-') ||
    slug.includes('no-se-debe-mezclar') ||
    slug.includes('reemplazar') ||
    slug.includes('sustitutos') ||
    cat === 'tips' ||
    cat === 'curiosidades' ||
    cat === 'ingredientes'
  ) {
    return 'clinica-culinaria-rescate';
  }
  if (
    cat === 'internacional' ||
    cat === 'restaurantes-de-america' ||
    cat === 'restaurantes-en-europa' ||
    cat === 'mejores-chef'
  ) {
    return 'atlas-gastronomico';
  }
  if (RECIPE_CATEGORY_SLUGS.has(cat) || slug.startsWith('receta-')) {
    return 'receta-precision';
  }

  return 'clinica-culinaria-rescate';
}

function getBadgeLabel(post: Post, variant: ArticleLayoutVariant): string {
  if (post.badgeLabel) return post.badgeLabel;
  switch (variant) {
    case 'receta-precision':
      return '👨‍🍳 Receta de Precisión Verificada';
    case 'duelo-comparativa':
      return '⚖️ Laboratorio & Comparativa Técnica';
    case 'semaforo-conservacion':
      return '❄️ Guía de Conservación & Inocuidad';
    case 'matriz-tiempos-temperatura':
      return '🌡️ Tabla Maestra de Cocción Exacta';
    case 'clinica-culinaria-rescate':
      return '🔬 Alquimia & Diagnóstico Culinario';
    case 'atlas-gastronomico':
      return '🌎 Pasaporte Gastronómico Internacional';
  }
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
 * 6 Arquetipos Polimórficos (Layouts A–F) inspirados en GuíaDeBarberías.com y Dinámica.pe
 * para dotar a cada artículo de estructura DOM diferenciada según la intención de búsqueda.
 */
function VariantTopModule({
  post,
  variant,
  extractedRecipe,
}: {
  post: Post;
  variant: ArticleLayoutVariant;
  extractedRecipe: ExtractedRecipeData | null;
}) {
  switch (variant) {
    case 'receta-precision': {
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
          label: 'Rendimiento',
          value: post.recipeMeta?.servings || extractedRecipe?.servings || '',
        });
      }
      if (post.recipeMeta?.temp) {
        cards.push({ label: 'Temperatura', value: post.recipeMeta.temp });
      }
      if (post.recipeMeta?.calories) {
        cards.push({ label: 'Aporte Est.', value: post.recipeMeta.calories, highlight: true });
      }
      if (extractedRecipe && cards.length < 3) {
        cards.push({
          label: 'Ingredientes',
          value: `${extractedRecipe.ingredients.length} elementos`,
        });
        cards.push({
          label: 'Pasos',
          value: `${extractedRecipe.instructions.length} etapas`,
        });
      }
      if (cards.length === 0) {
        cards.push(
          { label: 'Categoría', value: post.categoryName },
          { label: 'Formato', value: 'Guía paso a paso' },
          { label: 'Nivel', value: 'Cocina en casa', highlight: true }
        );
      }

      return (
        <div className="my-6 rounded-2xl border-2 border-red-200 bg-gradient-to-br from-red-950 via-red-900 to-amber-950 p-5 md:p-6 text-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/15">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-xs font-extrabold text-amber-200">
              🍳 Ficha Técnica de Cocina Profesional
            </span>
            <span className="text-xs font-bold text-red-200">
              ✓ Guía Revisada por {SITE_NAME}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {cards.slice(0, 6).map(card => (
              <div
                key={card.label}
                className={
                  card.highlight
                    ? 'rounded-xl bg-amber-500/20 p-3 border border-amber-300/30'
                    : 'rounded-xl bg-white/10 p-3 border border-white/10'
                }
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 block">
                  {card.label}
                </span>
                <p className="mt-1 text-sm font-extrabold text-white">{card.value}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'duelo-comparativa': {
      const cookware = isCookwarePost(post);
      if (!cookware) {
        return (
          <div className="my-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 md:p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <span className="text-xs font-extrabold uppercase tracking-wider text-red-800">
                ⚖️ Análisis Comparativo Culinario • {SITE_NAME}
              </span>
              <span className="text-xs font-bold text-slate-500">
                Sabor & Textura · Aplicación Práctica · Equilibrio Técnico
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <span className="text-[11px] font-extrabold uppercase text-red-800 block">
                  1. Perfil Sensorial
                </span>
                <p className="mt-1 text-xs font-bold text-slate-900">
                  Sabor, aroma y textura final en el plato
                </p>
                <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">
                  Comparamos cómo se comporta cada alternativa en preparaciones reales de casa.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <span className="text-[11px] font-extrabold uppercase text-amber-800 block">
                  2. Uso Práctico
                </span>
                <p className="mt-1 text-xs font-bold text-slate-900">
                  Cuándo elegir cada opción en tu cocina
                </p>
                <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">
                  Criterios claros según receta, técnica disponible y presupuesto diario.
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <span className="text-[11px] font-extrabold uppercase text-emerald-900 block">
                  3. Veredicto del Chef
                </span>
                <p className="mt-1 text-xs font-bold text-slate-900">
                  Equilibrio técnico y conservación
                </p>
                <p className="mt-1 text-[11px] text-emerald-950/90 leading-relaxed">
                  Recomendaciones honestas basadas en resultados reproducibles y sin mitos.
                </p>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="my-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 md:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="text-xs font-extrabold uppercase tracking-wider text-red-800">
              🏆 Evaluación de Equipamiento Culinario • {SITE_NAME}
            </span>
            <span className="text-xs font-bold text-slate-500">
              Conductividad Térmica · Durabilidad · Seguridad Alimentaria
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border-2 border-emerald-600 bg-emerald-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-emerald-900">
                  🥇 Elección de Chef Profesional
                </span>
                <span className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-black text-white">
                  Uso Intensivo
                </span>
              </div>
              <p className="mt-2 text-sm font-extrabold text-slate-900">
                Máxima Retención Térmica y Vida Útil Extendida
              </p>
              <ul className="mt-2 space-y-1 text-xs text-emerald-950 font-medium">
                <li>✓ Distribución uniforme de calor sin puntos fríos</li>
                <li>✓ Materiales inertes libres de recubrimientos con PFOA/PFAS</li>
                <li>✓ Mejor relación costo-durabilidad en uso diario</li>
              </ul>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-slate-600">
                  🥈 Alternativa Práctica / Uso Ligero
                </span>
                <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-black text-white">
                  Uso Diario
                </span>
              </div>
              <p className="mt-2 text-sm font-extrabold text-slate-900">
                Opción Ágil para Cocciones Suaves y Bajo Peso
              </p>
              <ul className="mt-2 space-y-1 text-xs text-slate-600 font-medium">
                <li>• Calentamiento rápido para preparaciones cotidianas</li>
                <li>• Requiere control de llama media y utensilios de silicona</li>
                <li>• Ideal para cocinas compactas o principiantes</li>
              </ul>
            </div>
          </div>
        </div>
      );
    }

    case 'semaforo-conservacion': {
      return (
        <div className="my-6 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 p-5 md:p-6 text-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-extrabold text-emerald-300">
              ❄️ Semáforo Oficial de Conservación e Inocuidad Alimentaria
            </span>
            <span className="text-xs font-bold text-amber-300">
              Estándar de Cadena de Frío Doméstica
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 p-3.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 block">
                🌡️ Temp. Ambiente (20 °C)
              </span>
              <p className="mt-1 text-xs font-bold text-white">
                Máximo 2 horas tras cocción (1 hora en verano &gt;30 °C)
              </p>
              <p className="mt-1 text-[11px] text-amber-100/90">
                Evita la zona de peligro bacteriano entre 5 °C y 60 °C.
              </p>
            </div>
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 p-3.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300 block">
                🧊 Refrigerador (2 °C a 4 °C)
              </span>
              <p className="mt-1 text-xs font-bold text-white">
                3 a 4 días en envase hermético de vidrio (balda central)
              </p>
              <p className="mt-1 text-[11px] text-emerald-100/90">
                Enfriar destapado 20 min antes de cerrar herméticamente.
              </p>
            </div>
            <div className="rounded-xl bg-sky-500/15 border border-sky-400/30 p-3.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300 block">
                ❄️ Congelador (-18 °C)
              </span>
              <p className="mt-1 text-xs font-bold text-white">
                2 a 3 meses porcionado sin cámara de aire interior
              </p>
              <p className="mt-1 text-[11px] text-sky-100/90">
                Descongelar siempre 12–24 h dentro del refrigerador.
              </p>
            </div>
          </div>
        </div>
      );
    }

    case 'matriz-tiempos-temperatura': {
      const stages = [
        {
          method: 'Freidora de Aire (Air Fryer)',
          temp: '185 °C – 200 °C',
          pct: '90%',
          note: 'Precalentar 3 min; no sobrecargar la cesta para lograr convección 360°.',
        },
        {
          method: 'Olla a Presión / Instant Pot',
          temp: 'Alta Presión (115 °C)',
          pct: '85%',
          note: 'Reduce el tiempo de cocción un 70% conservando colágeno y jugos.',
        },
        {
          method: 'Horno Convencional',
          temp: '180 °C – 190 °C',
          pct: '75%',
          note: 'Bandeja a altura media; usar sonda térmica en la parte más gruesa.',
        },
        {
          method: 'Reposo Post-Cocción',
          temp: '5 a 8 minutos',
          pct: '100%',
          note: 'Indispensable para redistribuir jugos internos antes de cortar.',
        },
      ];
      return (
        <div className="my-6 rounded-2xl border border-amber-200 bg-amber-50/50 p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-amber-950 flex items-center gap-2">
              <span>⏱️</span> Parámetros Técnicos de Temperatura y Cocción por Equipo
            </h2>
            <span className="text-xs font-bold text-red-800">
              Control con Termómetro Digital de Sonda
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {stages.map(s => (
              <div
                key={s.method}
                className="rounded-xl border border-amber-200/80 bg-white p-3.5 shadow-2xs"
              >
                <div className="flex items-center justify-between text-[11px] font-extrabold text-red-700">
                  <span>{s.method}</span>
                </div>
                <p className="mt-1 text-xs font-black text-slate-900">{s.temp}</p>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-amber-100 overflow-hidden">
                  <div
                    className="h-full bg-red-700 rounded-full"
                    style={{ width: s.pct }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-600 leading-relaxed">{s.note}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'clinica-culinaria-rescate': {
      return (
        <div className="my-6 rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50/80 via-white to-amber-50/50 p-5 md:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-teal-200/70">
            <span className="text-xs font-extrabold uppercase tracking-wider text-teal-950">
              🔬 Dossier de Ciencia de los Alimentos & Rescate en Cocina
            </span>
            <span className="rounded-full bg-teal-900 px-3 py-0.5 text-[11px] font-bold text-teal-100">
              Química Culinaria Aplicada
            </span>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-3.5 border border-teal-100">
              <span className="text-[11px] font-bold uppercase text-teal-700 block">
                1. Causa Físico-Química
              </span>
              <p className="mt-1 text-xs font-extrabold text-slate-900">
                Equilibrio de Temperatura, pH y Emulsión
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Identificamos por qué se altera la textura o el perfil aromático del plato.
              </p>
            </div>
            <div className="rounded-xl bg-white p-3.5 border border-teal-100">
              <span className="text-[11px] font-bold uppercase text-teal-700 block">
                2. Protocolo de Corrección
              </span>
              <p className="mt-1 text-xs font-extrabold text-slate-900">
                Acción Correctiva en Menos de 2 Minutos
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Ajuste exacto con ingredientes de despensa sin arruinar el sabor base.
              </p>
            </div>
            <div className="rounded-xl bg-white p-3.5 border border-teal-100">
              <span className="text-[11px] font-bold uppercase text-teal-700 block">
                3. Regla de Prevención
              </span>
              <p className="mt-1 text-xs font-extrabold text-slate-900">
                Control de Mise en Place y Orden de Cocción
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Secuencia profesional para que el resultado sea replicable al 100%.
              </p>
            </div>
          </div>
        </div>
      );
    }

    case 'atlas-gastronomico':
    default: {
      return (
        <div className="my-6 rounded-2xl border-2 border-blue-500/25 bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 p-5 md:p-6 text-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🌍</span>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 block">
                  Observatorio Internacional de Gastronomía y Tradición
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Categoría Especializada: {post.categoryName}
                </h2>
              </div>
            </div>
            <span className="rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-amber-300">
              Guía Verificada {SITE_NAME}
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white/5 p-3.5 border border-white/10">
              <span className="text-[11px] font-bold uppercase text-blue-300 block">
                Autenticidad Culinaria
              </span>
              <p className="mt-1 text-xs font-bold text-white leading-relaxed">
                Ingredientes tradicionales, técnicas de origen y variantes locales explicadas.
              </p>
            </div>
            <div className="rounded-xl bg-white/5 p-3.5 border border-white/10">
              <span className="text-[11px] font-bold uppercase text-blue-300 block">
                Adaptación en Casa
              </span>
              <p className="mt-1 text-xs font-bold text-white leading-relaxed">
                Sustitutos accesibles de supermercado sin perder el perfil de sabor original.
              </p>
            </div>
            <div className="rounded-xl bg-amber-500/20 p-3.5 border border-amber-400/40">
              <span className="text-[11px] font-bold uppercase text-amber-300 block">
                Criterio Experto
              </span>
              <p className="mt-1 text-xs font-extrabold text-white leading-relaxed">
                Selección curada para paladares exigentes y cocina práctica diaria.
              </p>
            </div>
          </div>
        </div>
      );
    }
  }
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

  const variant = resolveLayoutVariant(post);
  const badgeLabel = getBadgeLabel(post, variant);
  const category = getCategoryBySlug(post.category);
  const relatedPosts = getRelatedPosts(post, 4);
  const contextualPosts = getContextualRelatedPosts(post, 3);
  const { processedHtml, toc } = injectHeadingIdsAndExtractToc(post.content);
  const [firstHalfContent, secondHalfContent] = splitContentAtThirdH2(processedHtml);
  const faqPairs = extractFaqPairs(post.content);
  const extractedRecipe = extractRecipeStructuredData(post);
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

  const cleanDescription = post.excerpt
    ? post.excerpt.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 200)
    : generateExcerpt(post.content, 200);

  // Article structured data
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    datePublished: post.date,
    dateModified: post.modified || post.date,
    author: {
      "@type": "Organization",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo.png`,
        width: 512,
        height: 512,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/${post.category}/${post.slug}/`,
    },
    ...(absoluteImageUrl && {
      image: {
        "@type": "ImageObject",
        url: absoluteImageUrl,
      },
    }),
    description: cleanDescription,
  };

  // Valid Recipe JSON-LD ONLY when real ingredients (>=3) and instructions (>=2) are extracted
  const recipeSchema =
    extractedRecipe && extractedRecipe.ingredients.length >= 3 && extractedRecipe.instructions.length >= 2
      ? {
          "@context": "https://schema.org",
          "@type": "Recipe",
          name: post.title,
          description: cleanDescription,
          ...(absoluteImageUrl && { image: [absoluteImageUrl] }),
          author: {
            "@type": "Organization",
            name: SITE_NAME,
            url: `${SITE_URL}/`,
          },
          datePublished: post.date,
          ...(extractedRecipe.prepMinutes && { prepTime: `PT${extractedRecipe.prepMinutes}M` }),
          ...(extractedRecipe.cookMinutes && { cookTime: `PT${extractedRecipe.cookMinutes}M` }),
          ...(extractedRecipe.totalMinutes && { totalTime: `PT${extractedRecipe.totalMinutes}M` }),
          ...(extractedRecipe.servings || post.recipeMeta?.servings
            ? { recipeYield: post.recipeMeta?.servings || extractedRecipe.servings }
            : {}),
          recipeCategory: post.categoryName,
          recipeCuisine: post.recipeMeta?.cuisine || post.categoryName,
          recipeIngredient: extractedRecipe.ingredients,
          recipeInstructions: extractedRecipe.instructions.map((step, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            text: step.text,
          })),
          ...(post.recipeMeta?.calories
            ? {
                nutrition: {
                  "@type": "NutritionInformation",
                  calories: post.recipeMeta.calories,
                },
              }
            : {}),
        }
      : null;

  const faqSchema =
    faqPairs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqPairs.map(faq => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        }
      : null;

  const takeaways =
    post.keyTakeaways && post.keyTakeaways.length > 0
      ? post.keyTakeaways
      : [
          cleanDescription,
          `Aplica las temperaturas, tiempos y proporciones exactas de esta guía de ${post.categoryName} para obtener resultados consistentes en casa.`,
          `Revisa nuestra tabla comparativa y las preguntas frecuentes al final del artículo para resolver dudas de conservación y sustituciones.`,
        ];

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
            {/* Main content */}
            <article className="flex-1 min-w-0">
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
                {/* Category & Archetype badges */}
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <Link
                    href={`/${post.category}/`}
                    className="text-xs font-semibold uppercase tracking-wider text-red-700 bg-red-50 px-3 py-1 rounded-full hover:bg-red-100 transition-colors"
                  >
                    {post.categoryName}
                  </Link>
                  <span className="text-xs font-bold text-amber-900 bg-amber-100/80 px-3 py-1 rounded-full">
                    {badgeLabel}
                  </span>
                  <span className="text-xs font-medium text-gray-500">
                    ⏱️ {readTime} de lectura
                  </span>
                </div>

                {/* Title */}
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-4 leading-tight">
                  {post.title}
                </h1>

                {/* Meta */}
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-6 pb-6 border-b border-gray-100">
                  <time dateTime={post.date}>
                    📅 {formatDate(post.date)}
                  </time>
                  <span>✏️ Equipo Editorial {SITE_NAME}</span>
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

                {/* Polymorphic Archetype Top Module (Layouts A-F) */}
                <VariantTopModule post={post} variant={variant} extractedRecipe={extractedRecipe} />

                {/* Key Takeaways & Interactive TOC Grid */}
                <div className="my-6 grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-amber-900 mb-2">
                      💡 Puntos Clave del Chef
                    </p>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-gray-800">
                      {takeaways.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2 leading-relaxed">
                          <span className="text-red-700 font-bold">✓</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {toc.length > 0 && (
                    <nav
                      aria-label="Índice de contenidos"
                      className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                    >
                      <p className="text-xs font-extrabold uppercase tracking-wider text-gray-800 mb-2">
                        📑 Índice de Contenidos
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

                {/* Content (Part 1) */}
                <div
                  className="article-content"
                  dangerouslySetInnerHTML={{ __html: firstHalfContent }}
                />

                {/* Tarjeta Contextual Amazon Afiliados (In-Article solo en guías extensas >= 650 palabras) */}
                {wordCount >= 650 && (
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
                      📖 También te puede interesar en {category?.name || post.categoryName}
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

                {/* Vitrina Final Contextual Amazon Afiliados (3 Productos) */}
                <AmazonAffiliateBox
                  variant="showcase"
                  sectionTitle={amazonContext.sectionTitle}
                  sectionSubtitle={amazonContext.sectionSubtitle}
                  products={amazonContext.products}
                />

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

            {/* Sidebar */}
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
