"use client";

import { useCallback, useRef, useState } from "react";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * Escena arrastrable día ↔ noche en la cocina (equivalente a DayNightSlider.tsx de prunex1.com):
 * Pasa del desayuno energético (07:00) al almuerzo familiar (14:00) y la cena gourmet (21:00).
 */
export default function DayNightSlider() {
  const [v, setV] = useState(22);
  const [touched, setTouched] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const t = v / 100;
  const dusk = clamp(1 - Math.abs(t - 0.5) * 2.4);
  const night = clamp((t - 0.45) / 0.45);
  const stars = clamp((t - 0.62) / 0.3);
  const sunX = 110 + t * 520;
  const sunY = 95 + Math.pow(t, 1.6) * 330;
  const sunO = 1 - clamp((t - 0.55) / 0.2);
  const moonY = 420 - clamp((t - 0.5) / 0.5) * 320;
  const hour = 7 + t * 15;
  const hh = Math.floor(hour);
  const mm = Math.round(((hour - hh) * 60) / 15) * 15;
  const time = `${String(hh + (mm === 60 ? 1 : 0)).padStart(2, "0")}:${String(
    mm === 60 ? 0 : mm
  ).padStart(2, "0")}`;

  const phase =
    t < 0.34
      ? "Mañana · Desayuno y Panadería"
      : t < 0.67
      ? "Mediodía · Almuerzo y Platos Fuertes"
      : "Noche · Cena Ligera y Gourmet";

  const mealAdvice =
    t < 0.34
      ? "Café recién hecho, panes artesanales y desayunos nutritivos en 10 min"
      : t < 0.67
      ? "Carnes selladas al punto, guisos tradicionales, pastas y arroces sueltos"
      : "Cenas saludables, cremas reconfortantes y postres caseros bajo luz cálida";

  const fromPointer = useCallback((clientX: number) => {
    const el = scene.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setV(Math.round(clamp((clientX - r.left) / r.width) * 100));
    setTouched(true);
  }, []);

  return (
    <div className="daynight bg-[#170e0c] shadow-[0_40px_80px_-40px_rgba(23,14,12,0.75)]">
      <div
        ref={scene}
        className="relative aspect-[4/5] cursor-ew-resize select-none sm:aspect-[16/9]"
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") e.preventDefault();
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          fromPointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1 || e.pointerType === "touch") {
            if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId))
              fromPointer(e.clientX);
          }
        }}
      >
        <svg
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ce-dn-day" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7dd3fc" />
              <stop offset="1" stopColor="#fff7ed" />
            </linearGradient>
            <linearGradient id="ce-dn-dusk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7c2d12" />
              <stop offset="0.55" stopColor="#ea580c" />
              <stop offset="1" stopColor="#fde047" />
            </linearGradient>
            <linearGradient id="ce-dn-night" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0f0706" />
              <stop offset="0.68" stopColor="#2a0a08" />
              <stop offset="1" stopColor="#5c130e" />
            </linearGradient>
            <radialGradient id="ce-dn-sun" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#fff7d1" />
              <stop offset="0.5" stopColor="#ffd166" />
              <stop offset="1" stopColor="#ffd166" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ce-dn-lamp" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#fbbf24" stopOpacity="0.55" />
              <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="800" height="450" fill="url(#ce-dn-day)" />
          <rect width="800" height="450" fill="url(#ce-dn-dusk)" opacity={dusk} />
          <rect
            width="800"
            height="450"
            fill="url(#ce-dn-night)"
            opacity={night}
          />

          <g opacity={stars} fill="#fff">
            {[
              [60, 40, 1.6],
              [140, 90, 1.1],
              [230, 30, 1.4],
              [320, 70, 1],
              [410, 25, 1.5],
              [500, 85, 1.1],
              [590, 35, 1.3],
              [690, 70, 1],
              [760, 30, 1.4],
              [100, 160, 1],
              [380, 140, 0.9],
              [720, 150, 1.2],
            ].map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r} />
            ))}
          </g>

          <g opacity={sunO}>
            <circle cx={sunX} cy={sunY} r="90" fill="url(#ce-dn-sun)" />
            <circle cx={sunX} cy={sunY} r="30" fill="#ffe08a" />
          </g>

          <g
            transform={`translate(640 ${moonY})`}
            opacity={clamp((t - 0.5) / 0.25)}
          >
            <circle r="30" fill="#fdf3d8" />
            <circle
              cx="12"
              cy="-8"
              r="26"
              fill="#220908"
              opacity={0.9 * night + 0.1}
            />
          </g>

          {/* Horizonte y silueta de ciudad a través del ventanal de la cocina */}
          <path
            d="M0 330 C120 290 210 300 300 320 C400 280 520 290 620 315 C700 300 760 305 800 310 L800 450 L0 450 Z"
            fill={night > 0.5 ? "#26120f" : "#c29b86"}
            opacity="0.9"
          />
          <g fill={t > 0.5 ? "#1c0d0b" : "#9c725e"}>
            {[
              [40, 300, 40, 150],
              [90, 270, 36, 180],
              [135, 310, 50, 140],
              [520, 285, 40, 165],
              [565, 255, 46, 195],
              [618, 300, 36, 150],
              [660, 275, 44, 175],
              [712, 305, 48, 145],
            ].map(([x, y, w, h], i) => (
              <rect key={i} x={x} y={y} width={w} height={h} rx="3" />
            ))}
          </g>
          <g fill="#ffd27a" opacity={night}>
            {[
              [100, 285],
              [112, 310],
              [100, 335],
              [150, 325],
              [530, 300],
              [578, 270],
              [590, 300],
              [578, 330],
              [672, 290],
              [684, 320],
              [725, 318],
            ].map(([x, y], i) => (
              <rect key={i} x={x} y={y} width="7" height="9" rx="1" />
            ))}
          </g>

          {/* Luz de lámpara de comedor + Mesa de cocina + Sartén/Plato gourmet */}
          <circle cx="400" cy="330" r="200" fill="url(#ce-dn-lamp)" opacity={night} />
          <rect
            x="0"
            y="386"
            width="800"
            height="64"
            fill={night > 0.5 ? "#3b1c12" : "#b8845c"}
          />
          <rect
            x="0"
            y="382"
            width="800"
            height="7"
            fill="#ffffff"
            opacity="0.2"
          />

          {/* Plato y Cacerola / Sartén Gourmet en el centro de la mesa */}
          <ellipse
            cx="400"
            cy="392"
            rx="125"
            ry="18"
            fill="#ffffff"
            opacity="0.95"
          />
          <ellipse cx="400" cy="390" rx="98" ry="12" fill="#fef3c7" />
          {/* Plato servido con comida humeante */}
          <ellipse cx="378" cy="385" rx="34" ry="11" fill="#f59e0b" />
          <ellipse cx="424" cy="386" rx="36" ry="12" fill="#b91c1c" />
          <circle cx="400" cy="380" r="7" fill="#8cc63f" />
          <circle cx="412" cy="382" r="6" fill="#65a30d" />

          {/* Vapor subiendo del plato */}
          <g
            className="steam"
            fill="none"
            stroke="#ffffff"
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity="0.88"
          >
            <path d="M372 365 C360 342 386 326 372 298" />
            <path d="M400 362 C388 336 414 320 400 288" />
            <path d="M428 365 C416 342 442 326 428 298" />
          </g>
        </svg>

        <div className="pointer-events-none absolute left-4 top-4 rounded-2xl border border-white/30 bg-black/35 px-4 py-2 text-white backdrop-blur-md sm:left-6 sm:top-6">
          <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-amber-300">
            {phase}
          </p>
          <p className="text-3xl font-extrabold tabular-nums">{time}</p>
        </div>

        <div className="pointer-events-none absolute right-4 top-4 max-w-[54%] rounded-2xl border border-white/30 bg-black/35 px-4 py-3 text-right text-white backdrop-blur-md sm:right-6 sm:top-6">
          <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-[#bef264]">
            Tu cocina a cada hora
          </p>
          <p className="text-xs font-bold leading-snug sm:text-base">
            {mealAdvice}
          </p>
        </div>

        {!touched && (
          <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 animate-pulse whitespace-nowrap rounded-full bg-white/95 px-3 py-1.5 text-xs font-extrabold text-[#170e0c] shadow-lg sm:bottom-5 sm:px-4 sm:py-2 sm:text-sm">
            ← Arrastra para pasar del desayuno a la cena →
          </div>
        )}
      </div>

      <div className="flex items-center gap-4 bg-[#170e0c] px-5 py-4 text-white sm:px-7">
        <span aria-hidden="true">☀️</span>
        <label className="sr-only" htmlFor="ce-dn-range">
          Hora del día en la cocina
        </label>
        <input
          id="ce-dn-range"
          type="range"
          min={0}
          max={100}
          value={v}
          onChange={(e) => {
            setV(Number(e.target.value));
            setTouched(true);
          }}
          aria-valuetext={`${phase}, ${time}`}
        />
        <span aria-hidden="true">🌙</span>
      </div>
    </div>
  );
}
