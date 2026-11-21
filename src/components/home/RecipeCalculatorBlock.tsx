"use client";

import Link from "next/link";
import { useState } from "react";
import { openChefChat } from "@/lib/chat-constants";

export type CookingModeOption = {
  key: string;
  label: string;
  timeLabel: string;
  proteinPerPersonG: number;
  sidePerPersonG: number;
  veggiePerPersonG: number;
  baseMinutes: number;
  img: string;
  alt: string;
  desc: string;
  idealFor: string;
  href: string;
};

/**
 * Calculadora interactiva de porciones, gramos e insumos según comensales
 * (equivalente a PriceBlock.tsx de prunex1.com).
 */
export default function RecipeCalculatorBlock({
  options,
}: {
  options: CookingModeOption[];
}) {
  const [k, setK] = useState(options[0].key);
  const [diners, setDiners] = useState(4);
  const p = options.find((o) => o.key === k) || options[0];

  const totalProteinKg = ((p.proteinPerPersonG * diners) / 1000).toFixed(2);
  const totalSideG = p.sidePerPersonG * diners;
  const totalVeggieG = p.veggiePerPersonG * diners;
  const estMinutes = p.baseMinutes + Math.max(0, diners - 2) * 4;

  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="card card-static spot relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative">
          <div
            className="inline-flex flex-wrap rounded-full bg-[#fff7f3] p-1 border border-[#f1ded8]"
            role="tablist"
            aria-label="Estilo de menú"
          >
            {options.map((o) => (
              <button
                key={o.key}
                role="tab"
                type="button"
                aria-selected={o.key === k}
                onClick={() => setK(o.key)}
                className={`cursor-pointer rounded-full px-4 py-2 text-xs sm:text-sm font-extrabold transition ${
                  o.key === k
                    ? "bg-[#b91c1c] text-white shadow"
                    : "text-[#574844] hover:text-[#170e0c]"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>

          <div className="mt-6 grid items-center gap-6 sm:grid-cols-[1fr_1.15fr]">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-[240px] overflow-hidden rounded-2xl shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={p.img}
                src={p.img}
                alt={p.alt}
                className="h-full w-full object-cover"
                style={{ animation: "fadeup .45s ease both" }}
                loading="lazy"
              />
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#b91c1c]">
                {p.idealFor}
              </p>
              <p
                className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#170e0c]"
                aria-live="polite"
              >
                {p.timeLabel}
              </p>
              <p className="mt-2 text-sm text-[#574844] leading-relaxed">
                {p.desc}
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={p.href}
              className="btn btn-buy shine flex-1 text-sm"
              data-magnetic
            >
              Ver recetas de {p.label} →
            </Link>
            <button
              type="button"
              onClick={() =>
                openChefChat(
                  `Dame un menú de ${p.label} para ${diners} personas con lista de ingredientes`
                )
              }
              className="btn btn-ghost text-sm cursor-pointer"
            >
              Pedir menú al Chef IA 👨‍🍳
            </button>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#450a0a] via-[#170e0c] to-[#5c130e] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-amber-300">
          Calculadora de porciones e insumos
        </p>
        <h3 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
          ¿Para cuántas personas cocinas hoy?
        </h3>
        <p className="mt-2 text-sm text-red-100/75">
          Desliza el número de comensales para calcular al instante las
          cantidades recomendadas de proteína en crudo, guarnición, vegetales y
          tiempo estimado en cocina.
        </p>

        <label
          htmlFor="ce-diners"
          className="mt-6 flex items-center justify-between text-sm font-bold"
        >
          <span>Comensales en la mesa</span>
          <span className="rounded-full bg-white/15 px-3.5 py-1 text-lg font-extrabold text-amber-300">
            {diners} {diners === 1 ? "persona" : "personas"}
          </span>
        </label>
        <input
          id="ce-diners"
          type="range"
          min={1}
          max={8}
          step={1}
          value={diners}
          onChange={(e) => setDiners(Number(e.target.value))}
          className="mt-3 w-full accent-[#f59e0b]"
        />
        <div className="mt-1 flex justify-between text-[0.7rem] text-white/50">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <span key={n}>{n}</span>
          ))}
        </div>

        <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
          {[
            ["Proteína cruda", `${totalProteinKg} kg`],
            ["Guarnición / Base", `${totalSideG} g`],
            ["Vegetales frescos", `${totalVeggieG} g`],
          ].map(([l, val], i) => (
            <div
              key={l}
              className={`glass flex flex-col-reverse p-3 ${
                i === 0 ? "border-amber-300/50 bg-amber-400/10" : ""
              }`}
            >
              <dt className="mt-1 text-[0.7rem] leading-tight text-red-100/70">
                {l}
              </dt>
              <dd
                className={`font-extrabold ${
                  i === 0
                    ? "text-xl text-amber-300 sm:text-2xl"
                    : "text-xl text-white sm:text-2xl"
                }`}
              >
                {val}
              </dd>
            </div>
          ))}
        </dl>

        <p className="mt-4 text-xs text-red-100/65">
          ⏱️ Tiempo total estimado para {diners}{" "}
          {diners === 1 ? "porción" : "porciones"}: ~{estMinutes} minutos (base{" "}
          {p.proteinPerPersonG} g proteína + {p.sidePerPersonG} g guarnición por
          persona).
        </p>
      </div>
    </div>
  );
}
