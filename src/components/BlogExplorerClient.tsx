"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

export interface ExplorerPostCard {
  id: number;
  slug: string;
  title: string;
  category: string;
  categoryName: string;
  url: string;
  image: string;
  excerpt: string;
  dateFormatted: string;
}

export interface ExplorerCategory {
  slug: string;
  name: string;
  count: number;
}

export default function BlogExplorerClient({
  initialPosts,
  categories,
}: {
  initialPosts: ExplorerPostCard[];
  categories: ExplorerCategory[];
}) {
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState<number>(9);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialPosts.filter((p) => {
      if (selectedCat !== "all" && p.category !== selectedCat) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      );
    });
  }, [initialPosts, selectedCat, query]);

  const topCategories = categories.slice(0, 12);

  return (
    <div>
      {/* Search + Category Pills */}
      <div className="mb-8 flex flex-col gap-4">
        <div className="mx-auto w-full max-w-xl relative">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(9);
            }}
            placeholder="Filtra por ingrediente, plato, país, técnica o sartén..."
            className="w-full rounded-full border border-[#e7c7be] bg-[#fffaf8] px-5 py-3.5 text-sm text-[#170e0c] shadow-xs placeholder:text-[#7c6a65] focus:border-[#b91c1c] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCat("all");
              setVisibleCount(9);
            }}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
              selectedCat === "all"
                ? "bg-[#b91c1c] text-white shadow"
                : "border border-[#e7c7be] bg-white text-[#574844] hover:border-[#b91c1c] hover:text-[#b91c1c]"
            }`}
          >
            Todas ({initialPosts.length})
          </button>
          {topCategories.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => {
                setSelectedCat(c.slug);
                setVisibleCount(9);
              }}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                selectedCat === c.slug
                  ? "bg-[#b91c1c] text-white shadow"
                  : "border border-[#e7c7be] bg-white text-[#574844] hover:border-[#b91c1c] hover:text-[#b91c1c]"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#f1ded8] bg-[#fff7f3] p-10 text-center">
          <p className="text-lg font-extrabold text-[#170e0c]">
            No encontramos artículos en esta vista rápida con ese filtro.
          </p>
          <p className="mt-1 text-sm text-[#574844]">
            Prueba otro término o pregúntale directamente a nuestro{" "}
            <strong className="text-[#b91c1c]">Chef Experto IA</strong> en el
            botón flotante para buscar en las 5,781 recetas.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.slice(0, visibleCount).map((post) => (
              <Link
                key={post.id}
                href={post.url}
                className="card spot group flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.image}
                    alt={post.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-[#b91c1c]/95 px-3 py-1 text-[11px] font-bold text-white shadow">
                    {post.categoryName}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-xs text-[#7c6a65] font-medium">
                    {post.dateFormatted}
                  </span>
                  <h4 className="mt-1.5 text-lg font-extrabold text-[#170e0c] group-hover:text-[#b91c1c] transition-colors line-clamp-2 leading-snug">
                    {post.title}
                  </h4>
                  <p className="mt-2 text-sm text-[#574844] line-clamp-2 flex-1">
                    {post.excerpt}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-[#b91c1c]">
                    Ver receta / guía →
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {visibleCount < filtered.length && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 9)}
                className="btn btn-ghost text-sm cursor-pointer"
              >
                Cargar más recetas y guías ({filtered.length - visibleCount}{" "}
                restantes)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
