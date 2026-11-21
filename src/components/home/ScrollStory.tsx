"use client";

import { useEffect, useRef } from "react";

const STEPS = [
  {
    n: "01",
    t: "El plato listo y la receta paso a paso",
    d: "Comienzas con tu plato en la mesa y despliegas la receta de Chef Experto con medidas en gramos, tiempos y temperatura exacta.",
  },
  {
    n: "02",
    t: "Le ponen la receta: ingredientes, cocción y sazón",
    d: "La receta cobra vida en el plato: entran la guarnición dorada, la proteína sellada al punto, vegetales frescos, salsa brillante y hierbas aromáticas humeantes.",
  },
  {
    n: "03",
    t: "¡A disfrutar! Persona feliz comiendo el plato",
    d: "El resultado final: un plato irresistible que saca una gran sonrisa desde el primer bocado en tu mesa.",
  },
];

/**
 * Escena fijada con GSAP ScrollTrigger (reemplaza la sección de la taza de prunex1.com):
 * 1) Aparece el plato de comida en la mesa mientras se despliega la ficha de la receta arriba.
 * 2) De la receta caen y se emplatan los ingredientes, la salsa y las hierbas con vapor caliente.
 * 3) Al final aparece una persona feliz con tenedor en mano comiendo y disfrutando el plato.
 */
export default function ScrollStory() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    let ctx: { revert: () => void } | null = null;
    let cancelled = false;
    let io: IntersectionObserver | null = null;

    const init = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      ctx = gsap.context(() => {
        const q = gsap.utils.selector(el);
        if (reduce) {
          gsap.set(q(".step"), { opacity: 1 });
          gsap.set(q(".bar"), { scaleX: 1 });
          gsap.set(q(".recipe-card"), { opacity: 0 });
          gsap.set(
            q(
              ".dish-item, .sauce-drizzle, .steam-g, .happy-bg, .happy-person, .happy-badges, .done"
            ),
            { opacity: 1 }
          );
          return;
        }

        // Initial states
        gsap.set(q(".recipe-card"), {
          opacity: 0,
          y: -50,
          scale: 0.88,
          rotate: -4,
        });
        gsap.set(q(".recipe-ray"), { opacity: 0, scaleY: 0 });
        gsap.set(q(".dish-item"), { opacity: 0, y: -90, scale: 0.7 });
        gsap.set(q(".sauce-drizzle"), { opacity: 0, scale: 0.6 });
        gsap.set(q(".spice-drop"), { opacity: 0, y: -40 });
        gsap.set(q(".steam-g"), { opacity: 0 });
        gsap.set(q(".happy-bg, .happy-sparkles, .happy-badges"), {
          opacity: 0,
        });
        gsap.set(q(".happy-person"), { opacity: 0, y: 55, scale: 0.9 });
        gsap.set(q(".fork-arm"), { rotate: 12, svgOrigin: "285 255" });

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: "+=2300",
            scrub: 0.7,
            pin: q(".pin")[0],
            anticipatePin: 1,
          },
        });

        // PASO 1: Plato listo en la mesa + aparece la Receta de Chef Experto (0 -> 1.1)
        tl.to(q(".step-0"), { opacity: 1, duration: 0.2 }, 0)
          .to(
            q(".step-0 .dot"),
            { backgroundColor: "#b91c1c", color: "#fff", duration: 0.2 },
            0
          )
          .to(
            q(".recipe-card"),
            {
              opacity: 1,
              y: 0,
              scale: 1,
              rotate: -2,
              svgOrigin: "200 95",
              duration: 0.65,
              ease: "back.out(1.4)",
            },
            0.08
          )
          .to(
            q(".recipe-ray"),
            {
              opacity: 0.85,
              scaleY: 1,
              svgOrigin: "200 165",
              duration: 0.4,
            },
            0.55
          )
          .to(q(".step-0"), { opacity: 0.75, duration: 0.2 }, 1.1)

          // PASO 2: Le ponen la receta al plato (ingredientes + salsa + hierbas + vapor) (1.1 -> 2.45)
          .to(q(".step-1"), { opacity: 1, duration: 0.2 }, 1.1)
          .to(
            q(".step-1 .dot"),
            { backgroundColor: "#f59e0b", color: "#170e0c", duration: 0.2 },
            1.1
          )
          .to(
            q(".dish-item"),
            {
              opacity: 1,
              y: 0,
              scale: 1,
              stagger: 0.14,
              duration: 0.55,
              ease: "back.out(1.35)",
            },
            1.18
          )
          .fromTo(
            q(".spice-drop"),
            { y: -30, opacity: 0 },
            {
              y: 115,
              opacity: 1,
              stagger: 0.03,
              duration: 0.45,
              ease: "power1.in",
            },
            1.45
          )
          .to(
            q(".spice-drop"),
            { opacity: 0, duration: 0.18, stagger: 0.02 },
            1.85
          )
          .to(
            q(".sauce-drizzle"),
            {
              opacity: 1,
              scale: 1,
              svgOrigin: "200 328",
              duration: 0.4,
              ease: "back.out(1.5)",
            },
            1.85
          )
          .to(q(".steam-g"), { opacity: 1, duration: 0.4 }, 2.0)
          .to(
            q(".recipe-ray"),
            { opacity: 0, duration: 0.25 },
            2.15
          )
          .to(
            q(".recipe-card"),
            {
              opacity: 0,
              y: -55,
              scale: 0.75,
              svgOrigin: "200 95",
              duration: 0.4,
            },
            2.25
          )
          .to(q(".step-1"), { opacity: 0.75, duration: 0.2 }, 2.5)

          // PASO 3: Aparece la persona feliz comiendo el plato (2.5 -> 3.8)
          .to(q(".step-2"), { opacity: 1, duration: 0.2 }, 2.5)
          .to(
            q(".step-2 .dot"),
            { backgroundColor: "#8CC63F", color: "#1a2e05", duration: 0.2 },
            2.5
          )
          .to(q(".happy-bg"), { opacity: 1, duration: 0.55 }, 2.5)
          .to(
            q(".happy-person"),
            {
              opacity: 1,
              y: 0,
              scale: 1,
              svgOrigin: "200 185",
              duration: 0.65,
              ease: "back.out(1.3)",
            },
            2.58
          )
          // El brazo con el tenedor sube un bocado delicioso hacia la boca sonriente
          .to(
            q(".fork-arm"),
            {
              rotate: -18,
              x: -14,
              y: -26,
              svgOrigin: "285 255",
              duration: 0.65,
              ease: "power2.out",
            },
            2.95
          )
          .to(q(".happy-sparkles"), { opacity: 1, duration: 0.45 }, 3.05)
          .fromTo(
            q(".happy-badges"),
            { opacity: 0, y: 16, scale: 0.85 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.45,
              ease: "back.out(1.5)",
            },
            3.12
          )
          .to(q(".done"), { opacity: 1, y: 0, duration: 0.4 }, 3.25)
          .to(q(".bar"), { scaleX: 1, duration: 3.85 }, 0);
      }, el);
    };

    io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io?.disconnect();
          init();
        }
      },
      { rootMargin: "600px 0px" }
    );
    io.observe(el);

    return () => {
      cancelled = true;
      io?.disconnect();
      ctx?.revert();
    };
  }, []);

  return (
    <section
      id="de-la-receta-a-tu-plato"
      ref={root}
      className="relative bg-gradient-to-b from-white via-[#fff7f3] to-white"
    >
      <div className="pin flex min-h-[100svh] items-center overflow-hidden py-10 lg:py-14">
        <div className="wrap grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <span className="eyebrow">De la receta a tu mesa</span>
            <h2 className="section-title mt-3 text-[#170e0c]">
              Un plato, una gran receta{" "}
              <span className="text-[#b91c1c]">
                y la felicidad de comer rico.
              </span>
            </h2>
            <div className="mt-4 h-1.5 w-full max-w-sm overflow-hidden rounded bg-[var(--line)]">
              <div className="bar h-full origin-left scale-x-0 bg-gradient-to-r from-[#b91c1c] via-[#f59e0b] to-[#8cc63f]" />
            </div>

            <ol className="mt-6 space-y-3 sm:mt-8 sm:space-y-5">
              {STEPS.map((s, i) => (
                <li
                  key={s.n}
                  className={`step step-${i} flex gap-4`}
                  style={{ opacity: 0.78 }}
                >
                  <span className="dot grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white font-extrabold text-[#170e0c] shadow-md border border-[#f1ded8]">
                    {s.n}
                  </span>
                  <div>
                    <p className="text-lg font-extrabold text-[#170e0c] sm:text-xl">
                      {s.t}
                    </p>
                    <p className="text-sm text-[#574844] sm:text-base">
                      {s.d}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <p
              className="done mt-6 hidden text-sm text-[#7f1d1d] font-semibold sm:block"
              style={{ opacity: 0, transform: "translateY(10px)" }}
            >
              👨‍🍳 Secreto de Chef Experto: “Cuando respetas la proporción de los
              ingredientes, la temperatura de sellado y el tiempo de reposo, cada
              plato casero se convierte en una experiencia inolvidable.”
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-[260px] sm:max-w-[360px] lg:max-w-[430px]">
            <svg
              viewBox="0 0 400 440"
              className="relative w-full drop-shadow-[0_30px_50px_rgba(127,29,29,0.22)]"
              role="img"
              aria-label="Animación interactiva: un plato recibe una receta paso a paso con sus ingredientes y al final aparece una persona feliz comiendo el plato"
            >
              <defs>
                <linearGradient id="ce-kitchen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fde8dc" />
                  <stop offset="1" stopColor="#fff9f5" />
                </linearGradient>
                <linearGradient id="ce-happy-bg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#2b0908" />
                  <stop offset="0.58" stopColor="#6b1411" />
                  <stop offset="1" stopColor="#b45309" />
                </linearGradient>
                <linearGradient id="ce-steak" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#b45309" />
                  <stop offset="0.5" stopColor="#92400e" />
                  <stop offset="1" stopColor="#5c2408" />
                </linearGradient>
                <linearGradient id="ce-rice" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fef08a" />
                  <stop offset="1" stopColor="#f59e0b" />
                </linearGradient>
                <clipPath id="ce-panel">
                  <rect x="0" y="0" width="400" height="440" rx="36" />
                </clipPath>
              </defs>

              <g clipPath="url(#ce-panel)">
                {/* Fondo Cocina Luminosa (Pasos 1 y 2) */}
                <rect width="400" height="440" fill="url(#ce-kitchen)" />
                <circle
                  cx="336"
                  cy="62"
                  r="30"
                  fill="#fbbf24"
                  opacity="0.32"
                />

                {/* Fondo Cálido Gourmet cuando sale la persona feliz comiendo (Paso 3) */}
                <rect
                  className="happy-bg"
                  width="400"
                  height="440"
                  fill="url(#ce-happy-bg)"
                  opacity="0"
                />

                {/* Destellos de felicidad (Paso 3) */}
                <g className="happy-sparkles" opacity="0">
                  {[
                    [48, 56, 3.5],
                    [350, 66, 3.5],
                    [75, 130, 2.5],
                    [332, 138, 2.8],
                    [44, 210, 2.5],
                    [356, 218, 2.5],
                  ].map(([x, y, r], i) => (
                    <circle key={i} cx={x} cy={y} r={r} fill="#fde047" />
                  ))}
                  <text x="42" y="102" fontSize="20">
                    ✨
                  </text>
                  <text x="336" y="106" fontSize="20">
                    ❤️
                  </text>
                  <text x="58" y="182" fontSize="18">
                    😋
                  </text>
                </g>

                {/* ==================== PERSONA FELIZ COMIENDO (PASO 3) ==================== */}
                <g className="happy-person" opacity="0">
                  {/* Halo cálido detrás de la persona */}
                  <circle
                    cx="200"
                    cy="170"
                    r="105"
                    fill="#fbbf24"
                    opacity="0.16"
                  />

                  {/* Torso / Camisa y Delantal Gourmet */}
                  <path
                    d="M105 292 C105 224 142 204 200 204 C258 204 295 224 295 292 Z"
                    fill="#dc2626"
                  />
                  {/* Delantal blanco con detalle dorado */}
                  <path
                    d="M148 214 L252 214 L264 292 L136 292 Z"
                    fill="#ffffff"
                  />
                  <rect
                    x="170"
                    y="238"
                    width="60"
                    height="8"
                    rx="4"
                    fill="#f59e0b"
                  />

                  {/* Cuello */}
                  <rect
                    x="182"
                    y="178"
                    width="36"
                    height="32"
                    rx="14"
                    fill="#f7c59f"
                  />

                  {/* Cabello */}
                  <path
                    d="M138 130 C138 82 165 64 200 64 C238 64 262 84 262 130 C262 145 256 154 248 156 L152 156 C144 154 138 145 138 130 Z"
                    fill="#2b1712"
                  />

                  {/* Orejas */}
                  <circle cx="144" cy="144" r="11" fill="#f7c59f" />
                  <circle cx="256" cy="144" r="11" fill="#f7c59f" />

                  {/* Rostro sonriente */}
                  <rect
                    x="148"
                    y="92"
                    width="104"
                    height="98"
                    rx="46"
                    fill="#ffdbb5"
                  />

                  {/* Flequillo / Cabello superior */}
                  <path
                    d="M148 122 C154 88 182 78 212 82 C234 85 248 98 252 120 C236 106 214 102 192 106 C172 109 158 115 148 122 Z"
                    fill="#2b1712"
                  />

                  {/* Ojos felices (^ ^) */}
                  <path
                    d="M170 132 Q180 120 190 132"
                    fill="none"
                    stroke="#2b1712"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M210 132 Q220 120 230 132"
                    fill="none"
                    stroke="#2b1712"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* Mejillas sonrojadas de felicidad */}
                  <ellipse
                    cx="166"
                    cy="146"
                    rx="10"
                    ry="6"
                    fill="#f87171"
                    opacity="0.6"
                  />
                  <ellipse
                    cx="234"
                    cy="146"
                    rx="10"
                    ry="6"
                    fill="#f87171"
                    opacity="0.6"
                  />

                  {/* Gran sonrisa feliz saboreando el plato */}
                  <path
                    d="M176 152 Q200 178 224 152 Z"
                    fill="#991b1b"
                  />
                  <path
                    d="M186 162 Q200 173 214 162"
                    fill="#fb7185"
                  />
                  <path
                    d="M179 153 L221 153"
                    stroke="#ffffff"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />

                  {/* Mano izquierda apoyada con gusto */}
                  <circle cx="118" cy="268" r="14" fill="#ffdbb5" />

                  {/* Brazo derecho levantando el tenedor con un bocado del plato */}
                  <g className="fork-arm">
                    <path
                      d="M282 260 Q268 225 244 195"
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="22"
                      strokeLinecap="round"
                    />
                    <circle cx="240" cy="190" r="13" fill="#ffdbb5" />
                    {/* Tenedor con bocado gourmet */}
                    <line
                      x1="242"
                      y1="192"
                      x2="212"
                      y2="168"
                      stroke="#e2e8f0"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                    {/* Bocado en la punta del tenedor */}
                    <circle cx="208" cy="165" r="8" fill="#b45309" />
                    <circle cx="212" cy="161" r="4" fill="#8cc63f" />
                  </g>
                </g>

                {/* Badge flotante de felicidad en Paso 3 */}
                <g className="happy-badges" opacity="0">
                  <rect
                    x="110"
                    y="16"
                    width="180"
                    height="36"
                    rx="18"
                    fill="#ffffff"
                  />
                  <text
                    x="200"
                    y="39"
                    textAnchor="middle"
                    fontSize="12.5"
                    fontWeight="800"
                    fill="#991b1b"
                  >
                    😋 ¡Delicioso! Receta 10/10 ⭐
                  </text>
                </g>

                {/* ==================== TARJETA DE LA RECETA (PASOS 1 Y 2) ==================== */}
                {/* Haz luminoso desde la receta hacia el plato */}
                <polygon
                  className="recipe-ray"
                  points="135,165 265,165 305,310 95,310"
                  fill="url(#ce-rice)"
                  opacity="0"
                  style={{ mixBlendMode: "multiply" }}
                />

                <g className="recipe-card" opacity="0">
                  <rect
                    x="86"
                    y="24"
                    width="228"
                    height="146"
                    rx="20"
                    fill="#ffffff"
                    stroke="#f59e0b"
                    strokeWidth="3.5"
                  />
                  {/* Encabezado de la Receta */}
                  <rect
                    x="86"
                    y="24"
                    width="228"
                    height="36"
                    rx="18"
                    fill="#b91c1c"
                  />
                  <text
                    x="200"
                    y="47"
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="800"
                    fill="#ffffff"
                  >
                    📖 RECETA CHEF EXPERTO · PASO A PASO
                  </text>

                  {/* Pasos e ingredientes dentro de la tarjeta de receta */}
                  <rect
                    x="104"
                    y="72"
                    width="14"
                    height="14"
                    rx="4"
                    fill="#fef3c7"
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                  />
                  <text
                    x="111"
                    y="83"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill="#b45309"
                  >
                    ✓
                  </text>
                  <text
                    x="126"
                    y="83"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#170e0c"
                  >
                    1. Proteína sellada a 180 °C (Maillard)
                  </text>

                  <rect
                    x="104"
                    y="94"
                    width="14"
                    height="14"
                    rx="4"
                    fill="#fef3c7"
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                  />
                  <text
                    x="111"
                    y="105"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill="#b45309"
                  >
                    ✓
                  </text>
                  <text
                    x="126"
                    y="105"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#170e0c"
                  >
                    2. Guarnición al punto + vegetales frescos
                  </text>

                  <rect
                    x="104"
                    y="116"
                    width="14"
                    height="14"
                    rx="4"
                    fill="#dcfce7"
                    stroke="#8cc63f"
                    strokeWidth="1.5"
                  />
                  <text
                    x="111"
                    y="127"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill="#3b630c"
                  >
                    ✓
                  </text>
                  <text
                    x="126"
                    y="127"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#170e0c"
                  >
                    3. Reducción de salsa y hierbas frescas
                  </text>

                  {/* Chips de tiempo y temperatura en la receta */}
                  <rect
                    x="104"
                    y="140"
                    width="88"
                    height="18"
                    rx="9"
                    fill="#fff1f2"
                  />
                  <text
                    x="148"
                    y="152"
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="800"
                    fill="#b91c1c"
                  >
                    ⏱️ 20 MIN · 180 °C
                  </text>
                  <rect
                    x="202"
                    y="140"
                    width="94"
                    height="18"
                    rx="9"
                    fill="#fef3c7"
                  />
                  <text
                    x="249"
                    y="152"
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="800"
                    fill="#92400e"
                  >
                    👨‍🍳 SAZÓN EXACTA
                  </text>
                </g>

                {/* ==================== MESA Y PLATO DE COMIDA (SIEMPRE PRESENTES) ==================== */}
                {/* Superficie de la mesa */}
                <rect
                  x="0"
                  y="300"
                  width="400"
                  height="140"
                  fill="#8c4a27"
                  opacity="0.18"
                />
                <ellipse
                  cx="200"
                  cy="352"
                  rx="172"
                  ry="56"
                  fill="#7f1d1d"
                  opacity="0.14"
                />

                {/* Cubiertos a los lados del plato */}
                {/* Tenedor izquierdo */}
                <g opacity="0.85">
                  <rect
                    x="36"
                    y="296"
                    width="7"
                    height="86"
                    rx="3.5"
                    fill="#cbd5e1"
                  />
                  <rect
                    x="31"
                    y="274"
                    width="3"
                    height="24"
                    rx="1.5"
                    fill="#cbd5e1"
                  />
                  <rect
                    x="38"
                    y="274"
                    width="3"
                    height="24"
                    rx="1.5"
                    fill="#cbd5e1"
                  />
                  <rect
                    x="45"
                    y="274"
                    width="3"
                    height="24"
                    rx="1.5"
                    fill="#cbd5e1"
                  />
                </g>
                {/* Cuchillo derecho */}
                <g opacity="0.85">
                  <rect
                    x="356"
                    y="296"
                    width="7"
                    height="86"
                    rx="3.5"
                    fill="#cbd5e1"
                  />
                  <path
                    d="M356 272 C366 272 366 298 363 298 L356 298 Z"
                    fill="#e2e8f0"
                  />
                </g>

                {/* Sombra del plato */}
                <ellipse
                  cx="200"
                  cy="352"
                  rx="144"
                  ry="48"
                  fill="#170e0c"
                  opacity="0.22"
                />

                {/* Plato de porcelana gourmet */}
                <ellipse
                  cx="200"
                  cy="342"
                  rx="140"
                  ry="46"
                  fill="#ffffff"
                  stroke="#f1ded8"
                  strokeWidth="4"
                />
                {/* Borde dorado interior del plato */}
                <ellipse
                  cx="200"
                  cy="342"
                  rx="114"
                  ry="35"
                  fill="#fffaf7"
                  stroke="#f59e0b"
                  strokeWidth="1.8"
                  strokeDasharray="6 4"
                />

                {/* ==================== INGREDIENTES DE LA RECETA EMPLATADOS (PASO 2) ==================== */}
                {/* 1. Guarnición dorada / Arroz al azafrán */}
                <g className="dish-item">
                  <ellipse
                    cx="154"
                    cy="334"
                    rx="46"
                    ry="22"
                    fill="url(#ce-rice)"
                  />
                  <ellipse
                    cx="150"
                    cy="328"
                    rx="36"
                    ry="15"
                    fill="#fde047"
                    opacity="0.7"
                  />
                </g>

                {/* 2. Proteína principal sellada con marcas de parrilla (Maillard) */}
                <g className="dish-item">
                  <ellipse
                    cx="232"
                    cy="340"
                    rx="52"
                    ry="24"
                    fill="url(#ce-steak)"
                  />
                  <ellipse
                    cx="232"
                    cy="335"
                    rx="46"
                    ry="19"
                    fill="#b45309"
                  />
                  {/* Marcas de sellado */}
                  <line
                    x1="204"
                    y1="326"
                    x2="220"
                    y2="344"
                    stroke="#451a03"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <line
                    x1="222"
                    y1="324"
                    x2="240"
                    y2="344"
                    stroke="#451a03"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <line
                    x1="242"
                    y1="326"
                    x2="258"
                    y2="342"
                    stroke="#451a03"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </g>

                {/* 3. Vegetales frescos y coloridos (Tomates cherry + verdes) */}
                <g className="dish-item">
                  <circle cx="182" cy="316" r="11" fill="#dc2626" />
                  <circle cx="179" cy="313" r="3" fill="#fca5a5" />
                  <circle cx="202" cy="312" r="10" fill="#ef4444" />
                  <circle cx="199" cy="309" r="2.8" fill="#fca5a5" />
                  <ellipse
                    cx="134"
                    cy="348"
                    rx="18"
                    ry="8"
                    fill="#65a30d"
                    transform="rotate(-14 134 348)"
                  />
                  <ellipse
                    cx="155"
                    cy="354"
                    rx="16"
                    ry="7"
                    fill="#84cc16"
                    transform="rotate(8 155 354)"
                  />
                </g>

                {/* 4. Reducción de salsa brillante y hojas de albahaca */}
                <g className="sauce-drizzle" opacity="0">
                  <path
                    d="M135 338 Q168 322 204 338 T268 334"
                    fill="none"
                    stroke="#991b1b"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  {/* Hojas de albahaca fresca en el centro */}
                  <ellipse
                    cx="196"
                    cy="330"
                    rx="11"
                    ry="6"
                    fill="#8cc63f"
                    transform="rotate(-25 196 330)"
                  />
                  <ellipse
                    cx="208"
                    cy="332"
                    rx="11"
                    ry="6"
                    fill="#65a30d"
                    transform="rotate(20 208 332)"
                  />
                </g>

                {/* Partículas de sazón y especias cayendo de la receta al plato */}
                {Array.from({ length: 16 }).map((_, i) => (
                  <circle
                    key={i}
                    className="spice-drop"
                    cx={140 + ((i * 21) % 125)}
                    cy={185 + (i % 5) * 8}
                    r={2.4 + (i % 3)}
                    fill={
                      i % 3 === 0
                        ? "#dc2626"
                        : i % 3 === 1
                        ? "#f59e0b"
                        : "#8cc63f"
                    }
                    opacity="0"
                  />
                ))}

                {/* Vapor caliente subiendo del plato recién hecho */}
                <g
                  className="steam-g steam"
                  opacity="0"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                >
                  <path d="M160 296 C148 272 174 256 160 228" />
                  <path d="M200 290 C188 264 214 248 200 216" />
                  <path d="M240 296 C228 272 254 256 240 228" />
                </g>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
