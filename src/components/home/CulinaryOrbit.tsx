"use client";

import Link from "next/link";
import { useState } from "react";

export type OrbitItem = {
  k: string;
  name: string;
  img: string;
  icon: string;
  role: string;
  d: string;
  href: string;
};

/**
 * Órbita interactiva de 8 pilares culinarios (equivalente a IngredientOrbit.tsx de prunex1.com).
 */
export default function CulinaryOrbit({
  items,
  centerImg,
}: {
  items: OrbitItem[];
  centerImg: string;
}) {
  const [active, setActive] = useState(0);
  const a = items[active];

  return (
    <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
      <div className="orbit mx-auto w-full max-w-[540px]">
        <div className="orbit-ring" />
        <div className="orbit-ring r2" />
        <div className="absolute inset-[24%] grid place-items-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-[#fff7f3] via-white to-[#fde8dc] shadow-[0_20px_50px_rgba(127,29,29,0.2)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={a.img || centerImg}
            alt={a.name}
            className="h-full w-full object-cover transition duration-500"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#170e0c]/75 via-transparent to-transparent" />
          <span className="absolute bottom-4 rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-[#991b1b] shadow">
            {a.icon} {a.name}
          </span>
        </div>

        <div className="orbit-spin">
          {items.map((it, i) => {
            const ang = (i / items.length) * Math.PI * 2 - Math.PI / 2;
            const x = 50 + Math.cos(ang) * 44;
            const y = 50 + Math.sin(ang) * 44;
            const on = i === active;
            return (
              <div
                key={it.k}
                className="orbit-item absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    onMouseEnter={() => setActive(i)}
                    aria-pressed={on}
                    aria-label={`Ver ${it.name}`}
                    className={`cursor-pointer group grid h-14 w-14 place-items-center overflow-hidden rounded-full border-[3px] bg-white shadow-lg transition-all duration-300 sm:h-[76px] sm:w-[76px] ${
                      on
                        ? "scale-110 border-[#b91c1c] shadow-[0_12px_30px_-10px_rgba(185,28,28,0.85)]"
                        : "border-white hover:border-[#b91c1c]/60"
                    }`}
                  >
                    {it.img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={it.img}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="text-2xl sm:text-3xl" aria-hidden="true">
                        {it.icon}
                      </span>
                    )}
                  </button>
                  <span
                    className={`pointer-events-none absolute left-1/2 top-full mt-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-extrabold sm:block ${
                      on
                        ? "bg-[#b91c1c] text-white"
                        : "bg-white/95 text-[#170e0c] shadow"
                    }`}
                  >
                    {it.name}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <span className="eyebrow">Los 8 pilares del cocinero experto</span>
        <h2 className="section-title mt-3 text-[#170e0c]">
          Todo lo que necesitas para{" "}
          <span className="text-[#b91c1c]">dominar tu cocina</span>
        </h2>
        <p className="mt-3 text-[#574844]">
          Toca o pasa el cursor por cada especialidad de la órbita para explorar
          sus guías prácticas, recetas y comparativas técnicas.
        </p>

        <div
          key={active}
          className="card card-static spot mt-7 p-6 sm:p-7"
          style={{ animation: "fadeup .45s ease both" }}
        >
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#fff7f3] border border-[#f1ded8]">
              <span className="text-3xl" aria-hidden="true">
                {a.icon}
              </span>
            </div>
            <div>
              <p className="text-2xl font-extrabold leading-tight text-[#170e0c]">
                {a.name}
              </p>
              <p className="text-sm font-bold text-[#b91c1c]">{a.role}</p>
            </div>
          </div>
          <p className="mt-4 text-base sm:text-lg text-[#574844] leading-relaxed">
            {a.d}
          </p>
          <Link
            href={a.href}
            className="mt-5 inline-flex items-center gap-2 font-extrabold text-[#b91c1c] hover:text-[#7f1d1d] hover:underline"
          >
            Explorar {a.name} →
          </Link>
        </div>

        <div
          className="mt-5 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Pilares de Chef Experto"
        >
          {items.map((it, i) => (
            <button
              key={it.k}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                i === active
                  ? "border-[#b91c1c] bg-[#b91c1c] text-white"
                  : "border-[var(--line)] bg-white text-[#170e0c] hover:border-[#b91c1c]"
              }`}
            >
              {it.icon} {it.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
