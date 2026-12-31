import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import routingManifest from '../data/routing-manifest.json';

interface RoutingManifest {
  indexableBySlug: Record<string, string>;
  activeCategories: string[];
  categoryRedirects: Record<string, string>;
  redirects: Record<string, string>;
  redirectsBySlug: Record<string, string>;
  goneSlugs: string[];
}

const manifest = routingManifest as RoutingManifest;
const goneSlugsSet = new Set<string>(manifest.goneSlugs);

const STATIC_TOP_LEVEL = new Set<string>([
  'aviso-legal',
  'privacy-policy',
  'politica-de-cookies',
  'sobre-nosotros',
  'carlos-eden-lingan-borja',
  'hola-hablamos',
]);

const LEGACY_PREFIXES = new Set<string>([
  'category',
  'author',
  'tag',
  'feed',
  'wp-sitemap',
  'wp-json',
  'wp-content',
  'comments',
  'recetas',
]);

function buildGoneHtml(): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, follow" />
  <title>Contenido retirado (410) | Chef Experto</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#fff7f3;color:#1f2937;margin:0;padding:48px 16px;text-align:center}
    main{max-width:560px;margin:0 auto;background:#fff;border:1px solid #f1ded8;border-radius:16px;padding:36px 24px}
    h1{font-size:26px;color:#991b1b;margin:0 0 12px}
    p{font-size:15px;line-height:1.6;color:#4b5563;margin:0 0 24px}
    nav{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
    a{display:inline-block;padding:10px 16px;border-radius:999px;background:#b91c1c;color:#fff;text-decoration:none;font-size:14px;font-weight:600}
    a.alt{background:#f3f4f6;color:#1f2937}
  </style>
</head>
<body>
  <main>
    <h1>Este artículo fue retirado</h1>
    <p>Hemos limpiado y consolidado nuestras guías para mantener solo contenido culinario verificado y útil. Explora nuestras secciones principales:</p>
    <nav>
      <a href="/">Inicio</a>
      <a class="alt" href="/ingredientes/">Ingredientes y Sustitutos</a>
      <a class="alt" href="/resenas/">Reseñas de Sartenes</a>
      <a class="alt" href="/espana/">España</a>
      <a class="alt" href="/mexico/">México</a>
      <a class="alt" href="/colombia/">Colombia</a>
    </nav>
  </main>
</body>
</html>`;
}

const GONE_HTML = buildGoneHtml();

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname === '/' ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/images/') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const trimmed = pathname.replace(/^\/+|\/+$/g, '');
  if (!trimmed) {
    return NextResponse.next();
  }

  const parts = trimmed.split('/');
  const normalizedPath = `/${trimmed}/`;

  // Exact full-path 308 redirect
  const directDest = manifest.redirects[normalizedPath];
  if (directDest) {
    return NextResponse.redirect(new URL(directDest, request.url), 308);
  }

  // 1-segment category handling
  if (parts.length === 1) {
    const seg = parts[0];
    if (STATIC_TOP_LEVEL.has(seg) || LEGACY_PREFIXES.has(seg)) {
      return NextResponse.next();
    }
    const catDest = manifest.categoryRedirects[seg];
    if (catDest) {
      return NextResponse.redirect(new URL(catDest, request.url), 308);
    }
    return NextResponse.next();
  }

  // 2-segment article handling
  if (parts.length === 2) {
    const [cat, slug] = parts;
    if (LEGACY_PREFIXES.has(cat)) {
      return NextResponse.next();
    }

    const slugRedirect = manifest.redirectsBySlug[slug];
    if (slugRedirect) {
      return NextResponse.redirect(new URL(slugRedirect, request.url), 308);
    }

    const correctCat = manifest.indexableBySlug[slug];
    if (correctCat) {
      if (correctCat !== cat) {
        return NextResponse.redirect(new URL(`/${correctCat}/${slug}/`, request.url), 308);
      }
      return NextResponse.next();
    }

    if (goneSlugsSet.has(slug)) {
      return new NextResponse(GONE_HTML, {
        status: 410,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'noindex, follow',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|api/|images/|favicon\\.ico|robots\\.txt|sitemap\\.xml|ads\\.txt|search-index\\.json|.*\\.(?:png|jpg|jpeg|webp|avif|svg|ico|css|js|json|xml|txt|html|woff2)$).*)',
  ],
};
