"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef } from "react";
import HeroSearch from "@/components/HeroSearch";
import CountryFlag from "@/components/CountryFlag";
import { openChefChat } from "@/lib/chat-constants";

const COUNTRY_PILLS = [
  { slug: "espana", label: "España" },
  { slug: "mexico", label: "México" },
  { slug: "colombia", label: "Colombia" },
  { slug: "usa", label: "USA" },
  { slug: "guatemala", label: "Guatemala" },
  { slug: "chile", label: "Chile" },
  { slug: "puerto-rico", label: "Puerto Rico" },
];

/** Partículas culinarias en canvas (azafrán / pimentón / albahaca / crema) que reaccionan al puntero. */
function Particles() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let running = false;
    let w = 0,
      h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const COLORS = [
      "251,191,36",
      "245,158,11",
      "239,68,68",
      "252,165,165",
      "140,198,63",
      "255,247,237",
    ];
    const N = w < 700 ? 42 : 100;
    const ps = Array.from({ length: N }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2.3 + 0.5,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -Math.random() * 0.35 - 0.05,
      c: COLORS[(Math.random() * COLORS.length) | 0],
      a: Math.random() * 0.55 + 0.25,
    }));
    let mx = -999,
      my = -999;
    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    };
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        const dx = p.x - mx,
          dy = p.y - my,
          d2 = dx * dx + dy * dy;
        if (d2 < 16000) {
          const f = (16000 - d2) / 16000;
          p.vx += (dx / 4000) * f;
          p.vy += (dy / 4000) * f;
        }
        p.vx *= 0.975;
        p.vy = p.vy * 0.975 - 0.006;
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${p.c},${p.a})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    const play = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const pause = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver(([e]) =>
      e.isIntersecting ? play() : pause()
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ric =
      (window as any).requestIdleCallback ||
      ((f: () => void) => setTimeout(f, 300));
    ric(() => io.observe(c));
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      pause();
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  return (
    <canvas
      ref={ref}
      className="pointer-events-none absolute inset-0 -z-[1] h-full w-full"
      aria-hidden="true"
    />
  );
}

export default function Hero({
  totalArticles,
  totalCategories,
}: {
  totalArticles: number;
  totalCategories: number;
}) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = card.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    let tx = 0,
      ty = 0,
      cx = 0,
      cy = 0,
      raf = 0;
    const loop = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      el.style.transform = `rotateY(${cx}deg) rotateX(${cy}deg)`;
      if (Math.abs(tx - cx) > 0.01 || Math.abs(ty - cy) > 0.01)
        raf = requestAnimationFrame(loop);
      else raf = 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = (e.clientX / window.innerWidth - 0.5) * 20;
      ty = -(e.clientY / window.innerHeight - 0.5) * 15;
      kick();
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      tx = Math.max(-16, Math.min(16, e.gamma / 2));
      ty = Math.max(-12, Math.min(12, (e.beta - 45) / 3));
      kick();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("deviceorientation", onOrient, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onOrient);
    };
  }, []);

  const words = ["Chef", "Experto"];
  const subWords = ["Recetas,", "técnicas", "culinarias", "y", "utensilios"];

  return (
    <section className="hero min-h-[calc(100svh-56px)] py-12 lg:py-16">
      <div className="hero-aurora" />
      <div className="hero-grid" />
      <Particles />
      <div className="wrap grid min-h-[calc(100svh-120px)] items-center gap-10 lg:grid-cols-[1.12fr_0.95fr]">
        <div className="relative z-10">
          <span className="chip">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />{" "}
            👨‍🍳 Enciclopedia Gastronómica · +{totalArticles.toLocaleString("es-ES")} Recetas y Guías
          </span>

          <h1 className="hero-title mt-6 !text-white">
            <span className="block">
              {words.map((w, i) => (
                <span key={w}>
                  <span
                    className="hw"
                    style={{
                      animationDelay: `${0.08 + i * 0.12}s, ${-i * 1.2}s`,
                    }}
                  >
                    {w}
                  </span>
                  {i < words.length - 1 ? " " : ""}
                </span>
              ))}
            </span>{" "}
            <span className="mt-4 block text-[0.42em] font-bold leading-[1.22] tracking-[-0.02em] text-white/90">
              {subWords.map((w, i) => (
                <Fragment key={w + i}>
                  <span className="reveal-word">
                    <span style={{ animationDelay: `${0.42 + i * 0.06}s` }}>
                      {w}
                    </span>
                  </span>{" "}
                </Fragment>
              ))}
              <span className="reveal-word">
                <span
                  style={{ animationDelay: "0.82s" }}
                  className="text-amber-300"
                >
                  paso a paso y sin secretos
                </span>
              </span>
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-red-100/85">
            Domina las{" "}
            <strong className="text-white">
              mejores recetas del mundo, tiempos y temperaturas exactas de
              cocción, sustitutos de ingredientes y comparativas técnicas de
              sartenes y utensilios
            </strong>{" "}
            para cocinar en casa como un verdadero profesional.
          </p>

          {/* Search Bar */}
          <div className="mt-7 max-w-xl">
            <HeroSearch />
          </div>

          {/* Primary CTAs */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/tecnicas/"
              className="btn btn-amber shine text-sm sm:text-base"
              data-magnetic
            >
              🔥 Técnicas y Tiempos de Cocción
            </Link>
            <button
              type="button"
              onClick={() => openChefChat()}
              className="btn btn-glass text-sm sm:text-base cursor-pointer"
              data-magnetic
            >
              Preguntar al Chef IA 👨‍🍳
            </button>
          </div>

          {/* Country Pills with Flags */}
          <div className="mt-6 flex flex-wrap gap-2">
            {COUNTRY_PILLS.map((c) => (
              <Link
                key={c.slug}
                href={`/${c.slug}/`}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white hover:text-[#7f1d1d]"
              >
                <CountryFlag slug={c.slug} className="w-4 h-3" />
                <span>{c.label}</span>
              </Link>
            ))}
          </div>

          {/* Key Stats */}
          <ul
            className="mt-8 grid max-w-lg grid-cols-3 gap-2.5 sm:gap-3"
            aria-label="Cifras clave de Chef Experto"
          >
            {[
              [totalArticles.toLocaleString("es-ES"), "+", "Recetas y guías"],
              [String(totalCategories), "temas", "Categorías culinarias"],
              ["7", "países", "Cocina internacional"],
            ].map(([v, u, l], i) => (
              <li
                key={l}
                className="glass px-3 py-3 sm:px-4"
                style={{
                  animation: `fadeup .8s ${0.85 + i * 0.1}s cubic-bezier(.2,.8,.2,1) both`,
                }}
              >
                <p className="text-xl font-extrabold text-white sm:text-2xl">
                  {v}
                  {u && (
                    <span className="ml-1 text-xs font-bold text-amber-300">
                      {u}
                    </span>
                  )}
                </p>
                <p className="text-[0.72rem] leading-tight text-red-100/75 sm:text-xs">
                  {l}
                </p>
              </li>
            ))}
          </ul>
        </div>

        {/* 3D Tilt Stage */}
        <div className="tilt-stage relative z-10 mx-auto w-full max-w-[540px]">
          <div ref={card} className="tilt-card relative">
            <div className="tilt-glow" />
            <div className="halo-ring" />
            <div
              className="relative"
              style={{ transform: "translateZ(50px)" }}
            >
              <div className="float-y glass p-4 sm:p-5 shadow-[0_40px_70px_rgba(0,0,0,0.55)]">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#170e0c]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/Receta-de-Birria.jpg"
                    alt="Plato gourmet preparado paso a paso con las recetas de Chef Experto"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#170e0c]/90 via-[#170e0c]/25 to-transparent" />
                  <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        ✓ Precisión Gastronómica
                      </span>
                      <p className="mt-1.5 text-base sm:text-lg font-extrabold text-white leading-tight">
                        Recetas Reales + Ciencia Culinaria y Utensilios
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Rotating Circular Badge */}
            <div
              className="price-badge -right-1 -top-4 sm:right-2 sm:-top-5"
              aria-label="Más de 530 recetas y guías culinarias verificadas"
            >
              <svg viewBox="0 0 124 124" aria-hidden="true">
                <defs>
                  <path
                    id="pb-circle"
                    d="M62,62 m-49,0 a49,49 0 1,1 98,0 a49,49 0 1,1 -98,0"
                  />
                </defs>
                <text fontSize="8.8" fontWeight="800" fill="#170e0c">
                  <textPath
                    href="#pb-circle"
                    textLength="300"
                    lengthAdjust="spacing"
                  >
                    CHEF EXPERTO · RECETAS Y TÉCNICAS ·
                  </textPath>
                </text>
              </svg>
              <div className="relative">
                <p className="text-[1.35rem] font-extrabold leading-none">
                  530+
                </p>
                <p className="mt-0.5 text-[0.62rem] font-extrabold">
                  GUÍAS CURADAS
                </p>
              </div>
            </div>

            <div
              className="absolute -left-2 -bottom-4 hidden rounded-2xl border border-white/20 bg-[#170e0c]/90 px-4 py-3 shadow-xl backdrop-blur sm:block"
              style={{ transform: "translateZ(80px)" }}
            >
              <p className="text-[0.68rem] uppercase tracking-wider text-amber-300">
                Reseñas de Utensilios
              </p>
              <p className="font-extrabold text-sm text-white">
                🥘 Sartenes sin Teflón · Hierro y Acero
              </p>
            </div>

            <div
              className="absolute bottom-[36%] -right-3 hidden rounded-full border border-white/20 bg-[#170e0c]/85 px-3.5 py-1.5 text-xs font-bold text-amber-300 backdrop-blur md:block shadow-lg"
              style={{ transform: "translateZ(110px)" }}
            >
              🌡️ Tiempos, Temperaturas y Sustitutos
            </div>
          </div>
        </div>
      </div>

      <a
        href="#que-es"
        className="absolute bottom-4 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs text-white/50 lg:flex"
        aria-label="Bajar a qué es Chef Experto"
      >
        <span className="h-10 w-6 rounded-full border border-white/30 p-1">
          <span className="block h-2 w-full animate-bounce rounded-full bg-amber-400" />
        </span>
      </a>
    </section>
  );
}
