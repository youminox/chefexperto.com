"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AMAZON_TAG_ES,
  AMAZON_TAG_US,
  AmazonProductRecommendation,
  AmazonStoreRegion,
  buildAmazonUrl,
  detectUserAmazonRegion,
} from "@/lib/amazon";
import {
  fetchAmazonBundleES,
  fetchAmazonSearchES,
  fetchAmazonVariationsES,
  formatAmazonTimestampES,
  type LiveAmazonItem,
  type LiveAmazonVariation,
} from "@/lib/amazon-creators-client";

interface AmazonAffiliateBoxProps {
  variant: "inline" | "showcase" | "sidebar" | "verdict" | "vs";
  sectionTitle: string;
  sectionSubtitle: string;
  products:
    | [
        AmazonProductRecommendation,
        AmazonProductRecommendation,
        AmazonProductRecommendation,
      ]
    | AmazonProductRecommendation[];
}

function CategoryIcon({
  type,
  size = "md",
}: {
  type: AmazonProductRecommendation["categoryType"];
  size?: "sm" | "md" | "lg";
}) {
  const boxClass =
    size === "sm"
      ? "h-10 w-10 rounded-lg"
      : size === "lg"
        ? "h-16 w-16 rounded-2xl"
        : "h-12 w-12 rounded-xl";
  const svgClass = size === "sm" ? "h-5 w-5" : size === "lg" ? "h-8 w-8" : "h-6 w-6";

  if (type === "pan") {
    return (
      <div
        className={`flex ${boxClass} shrink-0 items-center justify-center bg-red-600/15 text-red-800 border border-red-300/70`}
      >
        <svg
          className={svgClass}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <circle cx="10" cy="12" r="7" />
          <circle cx="10" cy="12" r="3.5" strokeDasharray="2 2" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 12h5" />
        </svg>
      </div>
    );
  }
  if (type === "appliance") {
    return (
      <div
        className={`flex ${boxClass} shrink-0 items-center justify-center bg-amber-500/15 text-amber-800 border border-amber-300/70`}
      >
        <svg
          className={svgClass}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <rect x="4" y="3" width="16" height="18" rx="3" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 8h8M9 14h6" />
          <circle cx="12" cy="17" r="1" fill="currentColor" />
        </svg>
      </div>
    );
  }
  if (type === "knife") {
    return (
      <div
        className={`flex ${boxClass} shrink-0 items-center justify-center bg-red-600/15 text-red-800 border border-red-300/70`}
      >
        <svg
          className={svgClass}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19 3L6 16l3.5 3.5L21 7.5C21.8 5.8 20.5 4 19 3zM6 16l-3 3 2 2 3-3"
          />
        </svg>
      </div>
    );
  }
  if (type === "scale") {
    return (
      <div
        className={`flex ${boxClass} shrink-0 items-center justify-center bg-amber-500/15 text-amber-800 border border-amber-300/70`}
      >
        <svg
          className={svgClass}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3v4m0 0a5 5 0 100 10 5 5 0 000-10zm-7 14h14"
          />
        </svg>
      </div>
    );
  }
  if (type === "storage") {
    return (
      <div
        className={`flex ${boxClass} shrink-0 items-center justify-center bg-emerald-500/15 text-emerald-800 border border-emerald-300/70`}
      >
        <svg
          className={svgClass}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <rect x="3" y="7" width="18" height="13" rx="2.5" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M2 7h20M8 4h8" />
        </svg>
      </div>
    );
  }
  return (
    <div
      className={`flex ${boxClass} shrink-0 items-center justify-center bg-amber-500/15 text-amber-800 border border-amber-300/70`}
    >
      <svg
        className={svgClass}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 15h16v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zm2-5a6 6 0 0112 0v5H6v-5z"
        />
      </svg>
    </div>
  );
}

interface ResolvedProductState {
  liveItem: LiveAmazonItem | null;
  alternatives: LiveAmazonItem[];
  variations: LiveAmazonVariation[];
  variationDimensions: string[];
}

function ProductThumb({
  imageUrl,
  alt,
  categoryType,
  boxClassName,
  iconSize = "md",
}: {
  imageUrl: string | null;
  alt: string;
  categoryType: AmazonProductRecommendation["categoryType"];
  boxClassName: string;
  iconSize?: "sm" | "md" | "lg";
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (!imageUrl || imgFailed) {
    return <CategoryIcon type={categoryType} size={iconSize} />;
  }

  return (
    <div
      className={`shrink-0 flex items-center justify-center rounded-xl bg-white border border-gray-200/90 p-1.5 overflow-hidden shadow-2xs ${boxClassName}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt={alt}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

function LivePriceAndStockBlock({
  priceDisplay,
  listPriceDisplay,
  savingsPercentage,
  inStock,
  isOutOfStock,
  compact = false,
}: {
  priceDisplay: string | null;
  listPriceDisplay: string | null;
  savingsPercentage: number | null;
  inStock: boolean;
  isOutOfStock: boolean;
  compact?: boolean;
}) {
  const hasPrice = Boolean(priceDisplay);
  const showListPrice = Boolean(
    listPriceDisplay && listPriceDisplay !== priceDisplay
  );
  const showSavings =
    typeof savingsPercentage === "number" && savingsPercentage > 0;

  if (!hasPrice && !isOutOfStock) return null;

  return (
    <div className={compact ? "mt-2 space-y-1" : "mt-3 space-y-1.5"}>
      {hasPrice && (
        <div className="flex flex-wrap items-baseline gap-2">
          <span
            className={`${
              compact ? "text-base" : "text-xl"
            } font-extrabold text-gray-950 tracking-tight`}
          >
            {priceDisplay}
          </span>
          {showListPrice && (
            <span className="text-xs font-medium text-gray-400 line-through">
              {listPriceDisplay}
            </span>
          )}
          {showSavings && (
            <span className="inline-flex items-center rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
              -{savingsPercentage}%
            </span>
          )}
        </div>
      )}

      {isOutOfStock ? (
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900">
          <span>⚠️</span>
          <span>Temporalmente sin stock</span>
        </div>
      ) : inStock && hasPrice ? (
        <p className="text-[11px] font-bold text-emerald-700">✓ En stock</p>
      ) : null}
    </div>
  );
}

function OutOfStockAlternatives({
  alternatives,
}: {
  alternatives: LiveAmazonItem[];
}) {
  if (!alternatives || alternatives.length === 0) return null;

  return (
    <div className="mt-3 rounded-xl border border-amber-300/85 bg-amber-50/75 p-2.5 text-left">
      <p className="text-[11px] font-extrabold text-amber-950 mb-1.5">
        Alternativas en stock ahora en Amazon.es:
      </p>
      <div className="space-y-1.5">
        {alternatives.slice(0, 2).map((alt) => (
          <a
            key={alt.asin}
            href={
              alt.detail_page_url ||
              `https://www.amazon.es/dp/${alt.asin}?tag=${AMAZON_TAG_ES}`
            }
            target="_blank"
            rel="nofollow sponsored noopener noreferrer"
            className="flex items-center gap-2 rounded-lg bg-white border border-amber-200 p-1.5 hover:border-amber-400 transition"
          >
            {alt.image_medium_url || alt.image_large_url ? (
              <div className="h-9 w-9 shrink-0 rounded-md bg-white border border-gray-100 p-0.5 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={alt.image_medium_url || alt.image_large_url || ""}
                  alt={alt.title || "Alternativa en Amazon"}
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
              </div>
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-gray-900 line-clamp-1">
                {alt.title || alt.asin}
              </p>
              <div className="flex items-center gap-2 text-[10px]">
                {alt.price_display && (
                  <span className="font-extrabold text-gray-950">
                    {alt.price_display}
                  </span>
                )}
                <span className="font-bold text-emerald-700">✓ En stock</span>
              </div>
            </div>
            <span className="shrink-0 text-[11px] font-extrabold text-red-800 pr-1">
              Ver →
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

export default function AmazonAffiliateBox({
  variant,
  sectionTitle,
  sectionSubtitle,
  products,
}: AmazonAffiliateBoxProps) {
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [isLiveES, setIsLiveES] = useState(false);
  const [resolvedMap, setResolvedMap] = useState<
    Record<string, ResolvedProductState>
  >({});
  const [selectedVariations, setSelectedVariations] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
  }, []);

  const visibleProducts = useMemo(() => {
    if (variant === "inline") return products.slice(0, 1);
    if (variant === "sidebar") return products.slice(0, 2);
    return products;
  }, [products, variant]);

  const productsSignature = useMemo(
    () =>
      visibleProducts
        .map((p) => `${p.id}:${p.asinES || ""}:${p.queryES || ""}`)
        .join("|"),
    [visibleProducts]
  );

  // Fetch live ES data via deduplicated Creators API client when region === "ES"
  useEffect(() => {
    if (region !== "ES" || visibleProducts.length === 0) {
      return;
    }

    let cancelled = false;

    const asins = visibleProducts
      .map((p) => p.asinES)
      .filter((a): a is string => Boolean(a));

    const searchQueries = visibleProducts
      .filter((p) => !p.asinES && Boolean(p.queryES))
      .map((p) => p.queryES)
      .slice(0, 6);

    const firstExplicitAsin = asins[0];

    fetchAmazonBundleES({
      asins,
      searchQueries,
      variationAsin: firstExplicitAsin,
    }).then(async (bundle) => {
      if (cancelled) return;

      const nextMap: Record<string, ResolvedProductState> = {};
      const outOfStockToSearch: Array<{
        productId: string;
        query: string;
        excludeAsin: string;
      }> = [];

      let fallbackVariationTarget: { productId: string; asin: string } | null =
        null;

      for (const product of visibleProducts) {
        const asinKey = product.asinES?.toUpperCase();
        let liveItem: LiveAmazonItem | null = null;
        let alternatives: LiveAmazonItem[] = [];

        if (asinKey && bundle.items[asinKey]) {
          liveItem = bundle.items[asinKey];
        } else if (product.queryES && bundle.searches[product.queryES]) {
          const hits = bundle.searches[product.queryES] || [];
          liveItem =
            hits.find((h) => h.in_stock && !h.is_out_of_stock) ||
            hits[0] ||
            null;
          if (liveItem?.is_out_of_stock) {
            alternatives = hits.filter(
              (h) => h.in_stock && !h.is_out_of_stock && h.asin !== liveItem?.asin
            );
          }
        }

        const matchedExplicitVar =
          Boolean(firstExplicitAsin) &&
          asinKey === firstExplicitAsin.toUpperCase();

        const variations = matchedExplicitVar ? bundle.variations : [];
        const variationDimensions = matchedExplicitVar ? bundle.dimensions : [];

        if (
          !firstExplicitAsin &&
          !fallbackVariationTarget &&
          liveItem?.asin &&
          (variant === "showcase" ||
            variant === "verdict" ||
            variant === "vs" ||
            variant === "inline")
        ) {
          fallbackVariationTarget = {
            productId: product.id,
            asin: liveItem.asin,
          };
        }

        if (
          liveItem?.is_out_of_stock &&
          alternatives.length === 0 &&
          product.queryES
        ) {
          outOfStockToSearch.push({
            productId: product.id,
            query: product.queryES,
            excludeAsin: liveItem.asin,
          });
        }

        nextMap[product.id] = {
          liveItem,
          alternatives,
          variations,
          variationDimensions,
        };
      }

      setIsLiveES(bundle.live);
      setResolvedMap(nextMap);

      // Fetch in-stock alternatives for any ASIN-based product that is out of stock
      if (outOfStockToSearch.length > 0) {
        const altResults = await Promise.all(
          outOfStockToSearch.map(async (entry) => {
            const res = await fetchAmazonSearchES(entry.query, 3);
            const inStockAlts = res.results.filter(
              (r) =>
                r.in_stock && !r.is_out_of_stock && r.asin !== entry.excludeAsin
            );
            return { productId: entry.productId, inStockAlts };
          })
        );
        if (!cancelled) {
          setResolvedMap((prev) => {
            const copy = { ...prev };
            for (const { productId, inStockAlts } of altResults) {
              if (copy[productId] && inStockAlts.length > 0) {
                copy[productId] = {
                  ...copy[productId],
                  alternatives: inStockAlts,
                };
              }
            }
            return copy;
          });
        }
      }

      // If no product had a hardcoded asinES, try fetching variations for the top resolved search item
      if (fallbackVariationTarget && !cancelled) {
        const target = fallbackVariationTarget;
        const varRes = await fetchAmazonVariationsES(target.asin);
        if (!cancelled && varRes.variations.length > 1) {
          setResolvedMap((prev) => {
            const existing = prev[target.productId];
            if (!existing) return prev;
            return {
              ...prev,
              [target.productId]: {
                ...existing,
                variations: varRes.variations,
                variationDimensions: varRes.dimensions,
              },
            };
          });
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [region, productsSignature, variant, visibleProducts]);

  const primaryProduct = products[0];
  const storeName = region === "ES" ? "Amazon.es" : "Amazon.com";
  const activeTag = region === "ES" ? AMAZON_TAG_ES : AMAZON_TAG_US;

  // Helper to resolve effective display values for a product (strictly NO fake prices in US or when !isLiveES)
  const getEffectiveDisplay = (product: AmazonProductRecommendation) => {
    const state = region === "ES" && isLiveES ? resolvedMap[product.id] : undefined;
    const liveItem = state?.liveItem || null;
    const variations =
      region === "ES" && isLiveES && state?.variations && state.variations.length > 1
        ? state.variations
        : [];
    const selectedVarAsin = selectedVariations[product.id];
    const activeVariation =
      variations.find((v) => v.asin === selectedVarAsin) || null;

    const imageUrl =
      region === "ES" && isLiveES
        ? activeVariation?.image_url ||
          liveItem?.image_large_url ||
          liveItem?.image_medium_url ||
          null
        : null;

    const priceDisplay =
      region === "ES" && isLiveES
        ? activeVariation?.price_display || liveItem?.price_display || null
        : null;

    const listPriceDisplay =
      region === "ES" && isLiveES
        ? activeVariation
          ? activeVariation.list_price_display
          : liveItem?.list_price_display || null
        : null;

    const savingsPercentage =
      region === "ES" && isLiveES
        ? activeVariation
          ? activeVariation.savings_percentage
          : liveItem?.savings_percentage ?? null
        : null;

    const isOutOfStock =
      region === "ES" && isLiveES
        ? activeVariation
          ? activeVariation.is_out_of_stock
          : Boolean(liveItem?.is_out_of_stock)
        : false;

    const inStock =
      region === "ES" && isLiveES
        ? activeVariation
          ? activeVariation.in_stock
          : Boolean(liveItem?.in_stock)
        : false;

    const url =
      region === "ES" && isLiveES
        ? activeVariation?.detail_page_url ||
          liveItem?.detail_page_url ||
          buildAmazonUrl(product, "ES")
        : buildAmazonUrl(product, region);

    const alternatives =
      region === "ES" && isLiveES && isOutOfStock
        ? state?.alternatives || []
        : [];

    const fetchedAt =
      region === "ES" && isLiveES ? liveItem?.fetched_at || null : null;

    return {
      imageUrl,
      priceDisplay,
      listPriceDisplay,
      savingsPercentage,
      inStock,
      isOutOfStock,
      url,
      variations,
      activeVariation,
      alternatives,
      fetchedAt,
    };
  };

  // Compute latest fetched_at timestamp across visible items (only ES live with price)
  const latestFormattedTimestamp = useMemo(() => {
    if (region !== "ES" || !isLiveES) return null;
    for (const p of visibleProducts) {
      const item = resolvedMap[p.id]?.liveItem;
      if (item?.price_display && item.fetched_at) {
        return formatAmazonTimestampES(item.fetched_at);
      }
    }
    return null;
  }, [region, isLiveES, visibleProducts, resolvedMap]);

  // 1. INLINE VARIANT (Appears mid-article for high mobile CTR)
  if (variant === "inline") {
    const eff = getEffectiveDisplay(primaryProduct);

    return (
      <aside
        aria-label="Recomendación destacada de Chef Experto en Amazon"
        className="my-9 rounded-2xl border-2 border-amber-400/85 bg-gradient-to-br from-[#fffdf9] via-[#fff7ed] to-[#fdecd8] p-5 sm:p-6 shadow-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-700/10 px-3 py-1 text-xs font-extrabold text-red-900 border border-red-300/70">
            {primaryProduct.badge}
          </span>
          <div className="inline-flex items-center gap-1 rounded-full bg-white/95 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-gray-600">
            <span>Tienda:</span>
            <button
              type="button"
              onClick={() => setRegion("ES")}
              className={`px-1.5 py-0.5 rounded-full transition cursor-pointer ${
                region === "ES"
                  ? "bg-amber-500 text-gray-950 font-extrabold"
                  : "hover:text-gray-900"
              }`}
              title={`Ver en Amazon España (${AMAZON_TAG_ES})`}
            >
              🇪🇸 ES
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => setRegion("US")}
              className={`px-1.5 py-0.5 rounded-full transition cursor-pointer ${
                region === "US"
                  ? "bg-amber-500 text-gray-950 font-extrabold"
                  : "hover:text-gray-900"
              }`}
              title={`Ver en Amazon USA / Global (${AMAZON_TAG_US})`}
            >
              🇺🇸 US
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <ProductThumb
              imageUrl={eff.imageUrl}
              alt={primaryProduct.title}
              categoryType={primaryProduct.categoryType}
              boxClassName="h-20 w-20 sm:h-24 sm:w-24"
              iconSize="lg"
            />
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-gray-900 leading-snug">
                {primaryProduct.title}
              </h3>
              <p className="mt-1 text-xs text-gray-600 leading-relaxed">
                {primaryProduct.subtitle}
              </p>

              <LivePriceAndStockBlock
                priceDisplay={eff.priceDisplay}
                listPriceDisplay={eff.listPriceDisplay}
                savingsPercentage={eff.savingsPercentage}
                inStock={eff.inStock}
                isOutOfStock={eff.isOutOfStock}
                compact
              />

              {eff.variations.length > 1 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-gray-600">
                    Opciones:
                  </span>
                  {eff.variations.slice(0, 6).map((v) => {
                    const isSel =
                      (eff.activeVariation?.asin ||
                        resolvedMap[primaryProduct.id]?.liveItem?.asin) === v.asin;
                    return (
                      <button
                        key={v.asin}
                        type="button"
                        onClick={() =>
                          setSelectedVariations((prev) => ({
                            ...prev,
                            [primaryProduct.id]: v.asin,
                          }))
                        }
                        className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                          isSel
                            ? "border-red-700 bg-red-700 text-white"
                            : "border-amber-300 bg-white text-gray-800 hover:border-red-600"
                        }`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="sm:shrink-0">
            <a
              href={eff.url}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-3.5 text-sm font-extrabold text-gray-950 shadow-sm transition hover:from-amber-400 hover:to-amber-500 hover:shadow-md"
            >
              <span>{primaryProduct.ctaLabel}</span>
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                />
              </svg>
            </a>
          </div>
        </div>

        {eff.isOutOfStock && (
          <OutOfStockAlternatives alternatives={eff.alternatives} />
        )}

        {latestFormattedTimestamp && (
          <p className="mt-3 text-[10px] text-gray-500">
            Precio y disponibilidad en {storeName} consultados el{" "}
            {latestFormattedTimestamp}. Sujetos a cambios.
          </p>
        )}
      </aside>
    );
  }

  // 2. SIDEBAR VARIANT (Sticky right column on desktop)
  if (variant === "sidebar") {
    return (
      <div className="rounded-2xl border-2 border-amber-400/75 bg-gradient-to-b from-[#fffdf8] to-[#fdf3e4] p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-red-900">
            🛒 Recomendado en {storeName}
          </span>
          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-600 bg-white/85 px-2 py-0.5 rounded-full border border-amber-200">
            <button
              type="button"
              onClick={() => setRegion("ES")}
              className={`cursor-pointer ${
                region === "ES" ? "text-red-700 font-extrabold underline" : ""
              }`}
            >
              🇪🇸 ES
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => setRegion("US")}
              className={`cursor-pointer ${
                region === "US" ? "text-red-700 font-extrabold underline" : ""
              }`}
            >
              🇺🇸 US
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {visibleProducts.map((product) => {
            const eff = getEffectiveDisplay(product);
            return (
              <div
                key={product.id}
                className="rounded-xl border border-amber-200 bg-white/95 p-3.5 shadow-2xs"
              >
                <span className="inline-block text-[10px] font-extrabold text-red-800 mb-1.5">
                  {product.badge}
                </span>
                <div className="flex items-start gap-2.5">
                  <ProductThumb
                    imageUrl={eff.imageUrl}
                    alt={product.title}
                    categoryType={product.categoryType}
                    boxClassName="h-14 w-14"
                    iconSize="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-extrabold text-gray-900 leading-snug line-clamp-3">
                      {product.title}
                    </h4>
                  </div>
                </div>

                <LivePriceAndStockBlock
                  priceDisplay={eff.priceDisplay}
                  listPriceDisplay={eff.listPriceDisplay}
                  savingsPercentage={eff.savingsPercentage}
                  inStock={eff.inStock}
                  isOutOfStock={eff.isOutOfStock}
                  compact
                />

                {eff.isOutOfStock && (
                  <OutOfStockAlternatives alternatives={eff.alternatives} />
                )}

                <a
                  href={eff.url}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 px-3 py-2 text-xs font-extrabold text-gray-950 transition hover:from-amber-400 hover:to-amber-500"
                >
                  <span>Ver en {storeName}</span>
                  <span>→</span>
                </a>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[10px] text-gray-500 leading-tight text-center">
          Enlaces de afiliado oficial de Amazon ({activeTag}).
          {latestFormattedTimestamp
            ? ` Actualizado: ${latestFormattedTimestamp}.`
            : ""}
        </p>
      </div>
    );
  }

  // 3. SHOWCASE / VERDICT / VS VARIANT (Full comparison grid + Tarjetas / Tabla Comparativa toggle)
  return (
    <section
      aria-label="Selección de utensilios y productos de cocina recomendados en Amazon"
      className="my-10 rounded-3xl border-2 border-amber-400/80 bg-gradient-to-br from-[#2a0a08] via-[#450a0a] to-[#170e0c] p-6 sm:p-8 text-white shadow-xl"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/15 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-300">
            🛒{" "}
            {variant === "verdict"
              ? "Veredicto Oficial Chef Experto"
              : variant === "vs"
                ? "Comparativa Directa Chef Experto"
                : "Selección Oficial Chef Experto"}{" "}
            · Disponible en {storeName}
          </span>
          <h2 className="mt-2.5 text-xl sm:text-2xl font-extrabold !text-white">
            {sectionTitle}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-red-100/85">
            {sectionSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
          {/* View Toggle: Tarjetas / Tabla Comparativa */}
          <div
            className="rounded-xl bg-white/10 p-1 border border-white/15 text-xs"
            role="group"
            aria-label="Cambiar vista de comparación"
          >
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`rounded-lg px-2.5 py-1.5 font-bold transition cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-white text-gray-950 shadow-2xs"
                    : "text-red-100 hover:text-white"
                }`}
              >
                Tarjetas
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`rounded-lg px-2.5 py-1.5 font-bold transition cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white text-gray-950 shadow-2xs"
                    : "text-red-100 hover:text-white"
                }`}
              >
                Tabla Comparativa
              </button>
            </div>
          </div>

          {/* Store Switcher (Auto-detected + Manual Override) */}
          <div className="rounded-xl bg-white/10 p-1 border border-white/15 text-xs">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRegion("ES")}
                className={`rounded-lg px-2.5 py-1.5 font-bold transition cursor-pointer ${
                  region === "ES"
                    ? "bg-amber-400 text-gray-950 shadow-2xs"
                    : "text-red-100 hover:text-white"
                }`}
              >
                🇪🇸 Amazon.es
              </button>
              <button
                type="button"
                onClick={() => setRegion("US")}
                className={`rounded-lg px-2.5 py-1.5 font-bold transition cursor-pointer ${
                  region === "US"
                    ? "bg-amber-400 text-gray-950 shadow-2xs"
                    : "text-red-100 hover:text-white"
                }`}
              >
                🇺🇸 Amazon.com
              </button>
            </div>
          </div>
        </div>
      </div>

      {viewMode === "table" ? (
        <div className="mt-6 overflow-x-auto rounded-2xl bg-white text-gray-900 shadow-lg border border-amber-300/60">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-amber-50/90 border-b border-amber-200 text-gray-900">
                <th className="p-3.5 font-extrabold">Producto recomendado</th>
                <th className="p-3.5 font-extrabold">Características clave</th>
                <th className="p-3.5 font-extrabold whitespace-nowrap">
                  Precio / Stock ({storeName})
                </th>
                <th className="p-3.5 font-extrabold text-right">Enlace</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {visibleProducts.map((product, index) => {
                const eff = getEffectiveDisplay(product);
                const isFeatured = index === 0;
                return (
                  <tr
                    key={product.id}
                    className={isFeatured ? "bg-amber-50/40" : "bg-white"}
                  >
                    <td className="p-3.5 align-top max-w-[270px]">
                      <div className="flex items-start gap-3">
                        <ProductThumb
                          imageUrl={eff.imageUrl}
                          alt={product.title}
                          categoryType={product.categoryType}
                          boxClassName="h-16 w-16"
                          iconSize="sm"
                        />
                        <div className="min-w-0">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold mb-1 ${
                              isFeatured
                                ? "bg-amber-500 text-gray-950"
                                : "bg-red-50 text-red-900 border border-red-200"
                            }`}
                          >
                            {product.badge}
                          </span>
                          <p className="font-extrabold text-gray-900 leading-snug">
                            {product.title}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 align-top">
                      <ul className="space-y-1 text-xs text-gray-700">
                        {product.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-1.5">
                            <span className="text-red-700 font-extrabold">✓</span>
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="p-3.5 align-top whitespace-nowrap">
                      {eff.priceDisplay || eff.isOutOfStock ? (
                        <LivePriceAndStockBlock
                          priceDisplay={eff.priceDisplay}
                          listPriceDisplay={eff.listPriceDisplay}
                          savingsPercentage={eff.savingsPercentage}
                          inStock={eff.inStock}
                          isOutOfStock={eff.isOutOfStock}
                          compact
                        />
                      ) : (
                        <span className="inline-block rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                          Consultar en {storeName}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 align-top text-right">
                      <a
                        href={eff.url}
                        target="_blank"
                        rel="nofollow sponsored noopener noreferrer"
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-extrabold whitespace-nowrap transition shadow-2xs ${
                          isFeatured
                            ? "bg-gradient-to-r from-amber-500 to-amber-600 text-gray-950 hover:from-amber-400 hover:to-amber-500"
                            : "bg-[#991b1b] text-white hover:bg-[#7f1d1d]"
                        }`}
                      >
                        <span>Ver en Amazon</span>
                        <span>→</span>
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className={`mt-6 grid gap-5 ${
            visibleProducts.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"
          }`}
        >
          {visibleProducts.map((product, index) => {
            const eff = getEffectiveDisplay(product);
            const isFeatured = index === 0;

            return (
              <div
                key={product.id}
                className={`flex flex-col justify-between rounded-2xl p-5 transition ${
                  isFeatured
                    ? "bg-gradient-to-b from-amber-50 to-white text-gray-900 border-2 border-amber-400 shadow-lg"
                    : "bg-white/95 text-gray-900 border border-gray-200"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        isFeatured
                          ? "bg-amber-500 text-gray-950"
                          : "bg-red-50 text-red-900 border border-red-200"
                      }`}
                    >
                      {product.badge}
                    </span>
                  </div>

                  {/* Official HD Photo Frame (object-contain) or CategoryIcon fallback */}
                  {eff.imageUrl ? (
                    <div className="mt-3.5 flex flex-col gap-3">
                      <ProductThumb
                        imageUrl={eff.imageUrl}
                        alt={product.title}
                        categoryType={product.categoryType}
                        boxClassName="h-44 w-full p-3"
                        iconSize="lg"
                      />
                      <h3 className="text-base font-extrabold text-gray-900 leading-snug">
                        {product.title}
                      </h3>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-start gap-3">
                      <CategoryIcon type={product.categoryType} />
                      <h3 className="text-base font-extrabold text-gray-900 leading-snug">
                        {product.title}
                      </h3>
                    </div>
                  )}

                  {/* Live ES Price, Discount Badge & Stock Status */}
                  <LivePriceAndStockBlock
                    priceDisplay={eff.priceDisplay}
                    listPriceDisplay={eff.listPriceDisplay}
                    savingsPercentage={eff.savingsPercentage}
                    inStock={eff.inStock}
                    isOutOfStock={eff.isOutOfStock}
                  />

                  {/* Interactive Variations Selector (GetVariations) */}
                  {eff.variations.length > 1 && (
                    <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50/80 p-2.5">
                      <p className="text-[11px] font-bold text-gray-600 mb-1.5">
                        Elige formato / capacidad:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {eff.variations.slice(0, 6).map((v) => {
                          const currentAsin =
                            eff.activeVariation?.asin ||
                            resolvedMap[product.id]?.liveItem?.asin;
                          const isSelected = currentAsin === v.asin;
                          return (
                            <button
                              key={v.asin}
                              type="button"
                              onClick={() =>
                                setSelectedVariations((prev) => ({
                                  ...prev,
                                  [product.id]: v.asin,
                                }))
                              }
                              className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                                isSelected
                                  ? "border-red-700 bg-red-700 text-white shadow-2xs"
                                  : "border-gray-300 bg-white text-gray-800 hover:border-red-600"
                              }`}
                            >
                              {v.label}
                              {v.price_display ? ` · ${v.price_display}` : ""}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {eff.isOutOfStock && (
                    <OutOfStockAlternatives alternatives={eff.alternatives} />
                  )}

                  <p className="mt-2.5 text-xs text-gray-600 leading-relaxed">
                    {product.subtitle}
                  </p>

                  <ul className="mt-3.5 space-y-1.5 border-t border-gray-200/80 pt-3 text-xs text-gray-700">
                    {product.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-1.5">
                        <span className="text-red-700 font-extrabold">✓</span>
                        <span className="leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={eff.url}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs sm:text-sm font-extrabold transition shadow-xs ${
                    isFeatured
                      ? "bg-gradient-to-r from-amber-500 to-amber-600 text-gray-950 hover:from-amber-400 hover:to-amber-500"
                      : "bg-[#991b1b] text-white hover:bg-[#7f1d1d]"
                  }`}
                >
                  <span>{product.ctaLabel}</span>
                  <span>→</span>
                </a>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-5 space-y-1 text-center text-[11px] text-red-200/80">
        {latestFormattedTimestamp && (
          <p className="font-medium text-amber-200/90">
            Precios y disponibilidad de Amazon.es consultados el{" "}
            {latestFormattedTimestamp}. Los precios pueden variar en Amazon.
          </p>
        )}
        <p>
          * En calidad de Afiliado de Amazon, ChefExperto.com obtiene ingresos
          por las compras adscritas que cumplen los requisitos aplicables sin
          coste adicional para ti. Tienda detectada automáticamente: {storeName}{" "}
          ({activeTag}).
        </p>
      </div>
    </section>
  );
}
