import { AMAZON_TAG_ES } from "@/lib/amazon";

export const AMAZON_PRODUCTS_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/amazon-products";

const ASIN_RE = /^[A-Z0-9]{10}$/;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes in-memory cache

export interface LiveAmazonItem {
  asin: string;
  country: string;
  partner_tag: string;
  marketplace: string;
  title: string | null;
  detail_page_url: string | null;
  image_large_url: string | null;
  image_medium_url: string | null;
  price_amount: number | null;
  price_currency: string | null;
  price_display: string | null;
  savings_amount: number | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  availability_type: string | null;
  availability_message: string | null;
  is_buy_box_winner: boolean | null;
  merchant_name: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
  fetched_at: string;
  expires_at?: string;
}

export interface LiveAmazonVariation {
  asin: string;
  title: string | null;
  label: string;
  attributes: Record<string, string>;
  detail_page_url: string;
  image_url: string | null;
  price_amount: number | null;
  price_display: string | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
}

export interface AmazonBundleRequest {
  asins?: string[];
  searchQueries?: string[];
  variationAsin?: string;
}

export interface AmazonBundleResult {
  ok: boolean;
  live: boolean;
  country: "ES";
  partner_tag: string;
  reason?: string;
  items: Record<string, LiveAmazonItem>;
  searches: Record<string, LiveAmazonItem[]>;
  dimensions: string[];
  variations: LiveAmazonVariation[];
}

export interface AmazonVariationsResult {
  ok: boolean;
  live: boolean;
  asin: string;
  dimensions: string[];
  variations: LiveAmazonVariation[];
}

export interface AmazonSearchResult {
  ok: boolean;
  live: boolean;
  results: LiveAmazonItem[];
}

interface CacheEntry<T> {
  at: number;
  data: T;
}

const bundleCache = new Map<string, CacheEntry<AmazonBundleResult>>();
const inFlightBundles = new Map<string, Promise<AmazonBundleResult>>();

const itemCache = new Map<string, CacheEntry<LiveAmazonItem>>();
const searchCache = new Map<string, CacheEntry<LiveAmazonItem[]>>();
const inFlightSearches = new Map<string, Promise<AmazonSearchResult>>();

const variationsCache = new Map<string, CacheEntry<AmazonVariationsResult>>();
const inFlightVariations = new Map<string, Promise<AmazonVariationsResult>>();

function isFresh<T>(entry: CacheEntry<T> | undefined): entry is CacheEntry<T> {
  return Boolean(entry && Date.now() - entry.at < CACHE_TTL_MS);
}

function normalizeAsins(asins?: string[]): string[] {
  if (!Array.isArray(asins)) return [];
  const unique = new Set<string>();
  for (const raw of asins) {
    const clean = String(raw || "").trim().toUpperCase();
    if (ASIN_RE.test(clean)) unique.add(clean);
  }
  return Array.from(unique).sort().slice(0, 10);
}

function normalizeSearchQueries(queries?: string[]): string[] {
  if (!Array.isArray(queries)) return [];
  const unique = new Set<string>();
  for (const raw of queries) {
    const clean = String(raw || "").trim();
    if (clean) unique.add(clean);
  }
  return Array.from(unique).slice(0, 6);
}

function normalizeVariationAsin(asin?: string): string {
  const clean = String(asin || "").trim().toUpperCase();
  return ASIN_RE.test(clean) ? clean : "";
}

function emptyBundle(reason?: string): AmazonBundleResult {
  return {
    ok: false,
    live: false,
    country: "ES",
    partner_tag: AMAZON_TAG_ES,
    reason,
    items: {},
    searches: {},
    dimensions: [],
    variations: [],
  };
}

/**
 * Deduplicated, in-memory cached client for Amazon Creators API (ES, tag chefexperto-21).
 * Supports GetItems (`asins`), up to 6 SearchItems (`search_queries`), and GetVariations (`variation_asin`)
 * in a single bundled Edge Function call.
 */
export async function fetchAmazonBundleES(
  req: AmazonBundleRequest
): Promise<AmazonBundleResult> {
  const asins = normalizeAsins(req.asins);
  const searchQueries = normalizeSearchQueries(req.searchQueries);
  const variationAsin = normalizeVariationAsin(req.variationAsin);

  if (asins.length === 0 && searchQueries.length === 0 && !variationAsin) {
    return emptyBundle("empty_request");
  }

  const cacheKey = JSON.stringify({
    c: "ES",
    t: AMAZON_TAG_ES,
    a: asins,
    q: searchQueries,
    v: variationAsin,
  });

  const cachedBundle = bundleCache.get(cacheKey);
  if (isFresh(cachedBundle)) {
    return cachedBundle.data;
  }

  // Try assembling completely from granular caches
  const cachedItems: Record<string, LiveAmazonItem> = {};
  const missingAsins: string[] = [];
  for (const asin of asins) {
    const hit = itemCache.get(asin);
    if (isFresh(hit)) {
      cachedItems[asin] = hit.data;
    } else {
      missingAsins.push(asin);
    }
  }

  const cachedSearches: Record<string, LiveAmazonItem[]> = {};
  const missingQueries: string[] = [];
  for (const q of searchQueries) {
    const hit = searchCache.get(q.toLowerCase());
    if (isFresh(hit)) {
      cachedSearches[q] = hit.data;
    } else {
      missingQueries.push(q);
    }
  }

  let cachedVar: AmazonVariationsResult | null = null;
  let needVariationAsin = variationAsin;
  if (variationAsin) {
    const hit = variationsCache.get(variationAsin);
    if (isFresh(hit)) {
      cachedVar = hit.data;
      needVariationAsin = "";
    }
  }

  if (
    missingAsins.length === 0 &&
    missingQueries.length === 0 &&
    !needVariationAsin
  ) {
    const variations = cachedVar?.variations || [];
    const dimensions = cachedVar?.dimensions || [];
    const hasAnyLive =
      Object.keys(cachedItems).length > 0 ||
      Object.values(cachedSearches).some((arr) => arr.length > 0) ||
      variations.length > 0;
    const assembled: AmazonBundleResult = {
      ok: true,
      live: hasAnyLive,
      country: "ES",
      partner_tag: AMAZON_TAG_ES,
      items: cachedItems,
      searches: cachedSearches,
      dimensions,
      variations,
    };
    bundleCache.set(cacheKey, { at: Date.now(), data: assembled });
    return assembled;
  }

  const existingPromise = inFlightBundles.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async (): Promise<AmazonBundleResult> => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bundle",
          country: "ES",
          partner_tag: AMAZON_TAG_ES,
          asins: missingAsins,
          search_queries: missingQueries,
          variation_asin: needVariationAsin || undefined,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        return emptyBundle(`http_${res.status}`);
      }

      const raw = (await res.json().catch(() => null)) as
        | Partial<AmazonBundleResult>
        | null;
      if (!raw || raw.ok === false) {
        return emptyBundle(raw?.reason || "invalid_response");
      }

      const now = Date.now();
      const mergedItems: Record<string, LiveAmazonItem> = { ...cachedItems };
      if (raw.items && typeof raw.items === "object") {
        for (const [asin, item] of Object.entries(raw.items)) {
          if (item && item.asin) {
            mergedItems[asin.toUpperCase()] = item;
            itemCache.set(asin.toUpperCase(), { at: now, data: item });
          }
        }
      }

      const mergedSearches: Record<string, LiveAmazonItem[]> = {
        ...cachedSearches,
      };
      if (raw.searches && typeof raw.searches === "object") {
        for (const [q, arr] of Object.entries(raw.searches)) {
          const list = Array.isArray(arr) ? arr : [];
          mergedSearches[q] = list;
          searchCache.set(q.toLowerCase(), { at: now, data: list });
          for (const item of list) {
            if (item && item.asin) {
              itemCache.set(item.asin.toUpperCase(), { at: now, data: item });
            }
          }
        }
      }

      const dimensions = cachedVar
        ? cachedVar.dimensions
        : Array.isArray(raw.dimensions)
          ? raw.dimensions
          : [];
      const variations = cachedVar
        ? cachedVar.variations
        : Array.isArray(raw.variations)
          ? raw.variations
          : [];

      if (needVariationAsin && !cachedVar) {
        variationsCache.set(needVariationAsin, {
          at: now,
          data: {
            ok: true,
            live: variations.length > 0,
            asin: needVariationAsin,
            dimensions,
            variations,
          },
        });
      }

      const hasAnyLive =
        Object.keys(mergedItems).length > 0 ||
        Object.values(mergedSearches).some((arr) => arr.length > 0) ||
        variations.length > 0;

      const result: AmazonBundleResult = {
        ok: true,
        live: hasAnyLive,
        country: "ES",
        partner_tag: AMAZON_TAG_ES,
        reason: hasAnyLive ? undefined : raw.reason,
        items: mergedItems,
        searches: mergedSearches,
        dimensions,
        variations,
      };

      bundleCache.set(cacheKey, { at: now, data: result });
      return result;
    } catch (err) {
      return emptyBundle(err instanceof Error ? err.message : "network_error");
    } finally {
      inFlightBundles.delete(cacheKey);
    }
  })();

  inFlightBundles.set(cacheKey, promise);
  return promise;
}

/**
 * Deduplicated SearchItems call (ES, tag chefexperto-21), useful for out-of-stock alternatives.
 */
export async function fetchAmazonSearchES(
  keywords: string,
  limit = 3
): Promise<AmazonSearchResult> {
  const clean = keywords.trim().slice(0, 140);
  if (!clean) return { ok: false, live: false, results: [] };

  const key = clean.toLowerCase();
  const cached = searchCache.get(key);
  if (isFresh(cached)) {
    return {
      ok: true,
      live: cached.data.length > 0,
      results: cached.data.slice(0, limit),
    };
  }

  const existing = inFlightSearches.get(key);
  if (existing) return existing;

  const promise = (async (): Promise<AmazonSearchResult> => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "search",
          country: "ES",
          partner_tag: AMAZON_TAG_ES,
          keywords: clean,
          limit: Math.min(Math.max(limit, 1), 6),
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) return { ok: false, live: false, results: [] };
      const data = await res.json().catch(() => null);
      const results: LiveAmazonItem[] = Array.isArray(data?.results)
        ? data.results
        : [];
      const now = Date.now();
      searchCache.set(key, { at: now, data: results });
      for (const item of results) {
        if (item?.asin) {
          itemCache.set(item.asin.toUpperCase(), { at: now, data: item });
        }
      }
      return { ok: true, live: results.length > 0, results: results.slice(0, limit) };
    } catch {
      return { ok: false, live: false, results: [] };
    } finally {
      inFlightSearches.delete(key);
    }
  })();

  inFlightSearches.set(key, promise);
  return promise;
}

/**
 * Deduplicated GetVariations call (ES, tag chefexperto-21) for product sizes/capacities.
 */
export async function fetchAmazonVariationsES(
  asin: string
): Promise<AmazonVariationsResult> {
  const clean = normalizeVariationAsin(asin);
  if (!clean) {
    return { ok: false, live: false, asin: "", dimensions: [], variations: [] };
  }

  const cached = variationsCache.get(clean);
  if (isFresh(cached)) return cached.data;

  const existing = inFlightVariations.get(clean);
  if (existing) return existing;

  const promise = (async (): Promise<AmazonVariationsResult> => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "variations",
          country: "ES",
          partner_tag: AMAZON_TAG_ES,
          variation_asin: clean,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        return { ok: false, live: false, asin: clean, dimensions: [], variations: [] };
      }
      const data = await res.json().catch(() => null);
      const result: AmazonVariationsResult = {
        ok: Boolean(data?.ok),
        live: Array.isArray(data?.variations) && data.variations.length > 0,
        asin: clean,
        dimensions: Array.isArray(data?.dimensions) ? data.dimensions : [],
        variations: Array.isArray(data?.variations) ? data.variations : [],
      };
      variationsCache.set(clean, { at: Date.now(), data: result });
      return result;
    } catch {
      return { ok: false, live: false, asin: clean, dimensions: [], variations: [] };
    } finally {
      inFlightVariations.delete(clean);
    }
  })();

  inFlightVariations.set(clean, promise);
  return promise;
}

/**
 * Formats an ISO fetched_at timestamp into Spanish legal price disclaimer format.
 */
export function formatAmazonTimestampES(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 16).replace("T", " ");
  }
}
