import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CountryFlag from "@/components/CountryFlag";
import ReadingProgress from "@/components/ReadingProgress";
import SplitHeading from "@/components/SplitHeading";
import ClientEffects from "@/components/ClientEffects";
import OpenChatButton from "@/components/OpenChatButton";
import BlogExplorerClient, {
  type ExplorerPostCard,
} from "@/components/BlogExplorerClient";
import Hero from "@/components/home/Hero";
import ScrollStory from "@/components/home/ScrollStory";
import CookingScience from "@/components/home/CookingScience";
import CulinaryOrbit, {
  type OrbitItem,
} from "@/components/home/CulinaryOrbit";
import KitchenCounters, {
  type KitchenStatItem,
} from "@/components/home/KitchenCounters";
import DayNightSlider from "@/components/home/DayNightSlider";
import MomentsCarousel, {
  type Moment,
} from "@/components/home/MomentsCarousel";
import RecipeCalculatorBlock, {
  type CookingModeOption,
} from "@/components/home/RecipeCalculatorBlock";
import AmazonAffiliateBox from "@/components/AmazonAffiliateBox";
import { getContextualAmazonProducts } from "@/lib/amazon";
import {
  getAllPosts,
  getFeaturedPosts,
  getRecentPosts,
  getAllCategories,
  getPostUrl,
  getImageUrl,
  formatDate,
  generateExcerpt,
  SITE_NAME,
  SITE_URL,
  SITE_DESCRIPTION,
} from "@/lib/data";

export const metadata: Metadata = {
  title: `${SITE_NAME} — Recetas de Cocina, Tips Culinarios y Reseñas de Utensilios`,
  description: SITE_DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/` },
};

const COUNTRY_CATEGORIES = [
  { slug: "espana", label: "España" },
  { slug: "mexico", label: "México" },
  { slug: "colombia", label: "Colombia" },
  { slug: "usa", label: "USA" },
  { slug: "guatemala", label: "Guatemala" },
  { slug: "chile", label: "Chile" },
  { slug: "puerto-rico", label: "Puerto Rico" },
];

const MARQUEE_CUISINES = [
  "Cocina de España · Paellas, Cachopo y Tapas",
  "Cocina de México · Quesabirrias, Moles y Salsas",
  "Cocina de Colombia · Ajiaco, Mote y Arepas",
  "Cocina Internacional · Focaccia, Pastas y Asados",
  "Repostería y Panadería · Harinas W y Fermentación",
  "Cocina de Chile, Guatemala, Puerto Rico y USA",
  "Cocina Saludable y Alta en Proteínas",
  "Cocina Rápida y Fácil en 20 Minutos",
];

const MARQUEE_TECHNIQUES = [
  "Reacción de Maillard a 165 °C+",
  "Sartenes sin Teflón ni PFAS",
  "Acero Inoxidable 18/10 vs Hierro Fundido",
  "Tiempos y Temperaturas en Freidora de Aire",
  "Sustitutos Exactos de Ingredientes",
  "Conservación Segura en Refrigerador",
  "Batch Cooking Semanal en 2 Horas",
  "Rescate Culinario Paso a Paso",
];

const FAQ = [
  {
    q: "¿Qué tipo de sartén es más segura y duradera para cocinar sin teflón?",
    a: "Las tres opciones más seguras y libres de PTFE/PFAS son: el acero inoxidable 18/10 tricapa (ideal para sellar carnes, desglasar salsas y uso diario eterno), el hierro fundido o acero al carbono curado con aceite (retención térmica superior y antiadherencia natural) y las sartenes con recubrimiento cerámico de sol-gel para huevos y pescados delicados a fuego medio-bajo.",
  },
  {
    q: "¿Cómo evitar que la pechuga de pollo o la carne queden secas al cocinarlas?",
    a: "El secreto está en controlar la temperatura interna: el pollo alcanza su punto seguro y jugoso a los 74 °C (165 °F) en el centro. Si lo pasas de 80 °C, las fibras musculares expulsan su agua. Sella primero a fuego medio-alto para lograr la reacción de Maillard y deja reposar la pieza 4 minutos antes de cortarla para que los jugos se redistribuyan.",
  },
  {
    q: "¿Con qué puedo sustituir un ingrediente o especia si no lo tengo en casa?",
    a: "En Chef Experto contamos con cientos de guías de sustitución funcional. Por ejemplo, puedes reemplazar el jengibre fresco por jengibre en polvo (1/4 de cucharadita por cada cucharada fresca) o ralladura cítrica con pimienta blanca; y para espesar salsas sin harina de trigo puedes usar almidón de maíz (maicena) disuelto en líquido frío a razón de 10 g por taza.",
  },
  {
    q: "¿Cuánto tiempo dura el arroz o el pollo cocido en el refrigerador de forma segura?",
    a: "El arroz blanco cocido debe enfriarse rápido (en menos de 1 hora tras la cocción) y guardarse en recipiente hermético a ≤ 4 °C por un máximo de 3 a 4 días para prevenir esporas de Bacillus cereus. La pechuga de pollo cocida se conserva en óptimas condiciones de 3 a 4 días en nevera o hasta 3 meses congelada con su jugo.",
  },
  {
    q: "¿Cómo funciona el Chef Experto IA de la página?",
    a: "Haz clic en el botón flotante 'Chef Experto IA 👨‍🍳' abajo a la derecha y pregúntale qué cocinar con los ingredientes que tienes en casa, cómo arreglar una salsa o guiso salado, qué sartén elegir o cualquier receta de España, México, Colombia y el mundo. Te responderá al instante y te mostrará las tarjetas con enlace directo a nuestras +5,780 recetas y guías.",
  },
  {
    q: "¿Cómo arreglar un guiso o sopa que quedó demasiado salado?",
    a: "La técnica más efectiva es aumentar el volumen con caldo sin sal, agua o leche/crema (según la receta), o equilibrar la percepción en el paladar añadiendo unas gotas de ácido (jugo de limón o vinagre suave) y una pizca de grasa saludable (aceite de oliva o mantequilla sin sal).",
  },
];

const CATEGORY_ICONS: Record<string, string> = {
  internacional: "🌍",
  tecnicas: "🔥",
  ingredientes: "🧄",
  consejos: "💡",
  utensilios: "🥘",
  "cocina-con-bajo-presupuesto": "🪙",
  "cocina-para-personas-mayores": "🍲",
  "cocina-para-ninos": "🧒",
  "cocina-para-deportistas": "💪",
  "cocina-para-acampar": "⛺",
  reposteria: "🍰",
  tendencias: "✨",
  saludable: "🥗",
  tips: "📋",
  blog: "📖",
  "mejores-chef": "👨‍🍳",
  "cocina-para-oficina": "🍱",
  espana: "🇪🇸",
  usa: "🇺🇸",
  chile: "🇨🇱",
  rapida: "⚡",
  "puerto-rico": "🇵🇷",
  mexico: "🇲🇽",
  colombia: "🇨🇴",
  guatemala: "🇬🇹",
  "cocina-para-principiantes": "🥄",
  curiosidades: "🧪",
  resenas: "⭐",
  "cocina-para-la-concentracion-y-el-estudio": "🧠",
  "cocina-sostenible": "🌱",
  "restaurantes-de-america": "🍽️",
  "restaurantes-en-europa": "🍷",
};

export default function HomePage() {
  const allPosts = getAllPosts();
  const totalArticles = allPosts.length;
  const featuredPosts = getFeaturedPosts(6);
  const recentPosts = getRecentPosts(36);
  const categories = getAllCategories().filter((c) => c.count > 0);

  const explorerPosts: ExplorerPostCard[] = recentPosts.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    category: p.category,
    categoryName: p.categoryName,
    url: getPostUrl(p),
    image: getImageUrl(p.featuredImageUrl),
    excerpt: p.excerpt
      ? generateExcerpt(p.excerpt, 130)
      : generateExcerpt(p.content, 130),
    dateFormatted: formatDate(p.date),
  }));

  const orbitItems: OrbitItem[] = [
    {
      k: "tecnicas",
      name: "Técnicas de Cocina",
      img: "/images/Como-mejorar-tu-tecnica-de-costillas-en-casa.jpg",
      icon: "🔥",
      role: "367 guías de tiempos, temperaturas y sellado",
      d: "Tablas exactas para Freidora de Aire, horno, sartén de hierro y sous-vide. Domina el sellado Maillard, el punto interno de carnes y aves y los cortes profesionales.",
      href: "/tecnicas/",
    },
    {
      k: "ingredientes",
      name: "Ingredientes y Sustitutos",
      img: "/images/¿Que-es-el-umami-y-como-potenciarlo-con-cebolla.jpg",
      icon: "🧄",
      role: "349 guías de reemplazos, salsas madre y especias",
      d: "¿Te falta un ingrediente a mitad de la receta? Descubre con qué sustituirlo sin perder textura ni sabor, además de proporciones exactas de roux, bechamel y adobos.",
      href: "/ingredientes/",
    },
    {
      k: "utensilios",
      name: "Utensilios y Sartenes",
      img: "/images/sarten-antiadherente-sin-teflon.jpg",
      icon: "🥘",
      role: "320 análisis de sartenes, ollas, cuchillos y hornos",
      d: "Comparativas honestas entre acero inoxidable 18/10 tricapa, hierro fundido, acero al carbono y cerámica libre de PFAS/teflón para invertir bien en tu cocina.",
      href: "/utensilios/",
    },
    {
      k: "reposteria",
      name: "Repostería y Panadería",
      img: "/images/Receta-de-Queque-de-Zanahoria-1.jpg",
      icon: "🍰",
      role: "193 recetas de masas, harinas W y postres",
      d: "Equivalencias de harina 00, 000, 0000 y de fuerza, hidratación de masas, bizcochos esponjosos, queques, flanes y postres tradicionales paso a paso.",
      href: "/reposteria/",
    },
    {
      k: "internacional",
      name: "Cocina Internacional y Países",
      img: "/images/Receta-de-Birria.jpg",
      icon: "🌎",
      role: "+1,080 recetas de España, México, Colombia y el mundo",
      d: "Recetas tradicionales auténticas de España, México, Colombia, Estados Unidos, Guatemala, Chile, Puerto Rico, Italia y más con ingredientes accesibles.",
      href: "/internacional/",
    },
    {
      k: "saludable",
      name: "Cocina Saludable y Fitness",
      img: "/images/Alimentos-que-ayudan-a-perder-grasa-de-forma-natural.jpg",
      icon: "🥗",
      role: "365 guías de nutrición, puntos de humo y proteínas",
      d: "Platos nutritivos para deportistas, niños y adultos mayores, guía de aceites de cocina según su punto de humo y menús antiinflamatorios llenos de sabor.",
      href: "/saludable/",
    },
    {
      k: "rapida",
      name: "Cocina Rápida y Tupper",
      img: "/images/Recetas-faciles-para-preparar-tupper-en-menos-de-15-minutos.jpg",
      icon: "⚡",
      role: "202 recetas en 15–20 min y Batch Cooking",
      d: "Cómo cocinar en 2 horas el domingo 5 bases versátiles para armar 15 almuerzos distintos para la oficina o la universidad sin aburrirte.",
      href: "/rapida/",
    },
    {
      k: "tips",
      name: "Rescate, Ahorro y Conservación",
      img: "/images/Metodos-para-aprovechar-mejor-las-sobras-de-comida.jpg",
      icon: "🧊",
      role: "657 guías de seguridad alimentaria y bajo presupuesto",
      d: "Cómo salvar una sopa salada o salsa cortada en minutos, y cuánto dura cada alimento cocido en el refrigerador o congelador sin riesgo bacteriano.",
      href: "/tips/",
    },
  ];

  const kitchenStats: KitchenStatItem[] = [
    {
      v: totalArticles,
      dec: 0,
      u: "guías",
      l: "Recetas y artículos verificados",
      pct: 100,
      note: "Enciclopedia completa paso a paso en español",
    },
    {
      v: 32,
      dec: 0,
      u: "temas",
      l: "Categorías gastronómicas",
      pct: 95,
      note: "Países, técnicas, utensilios y dietas",
    },
    {
      v: 165,
      dec: 0,
      u: "°C",
      l: "Inicio Reacción de Maillard",
      pct: 88,
      note: "Dorado, corteza crujiente y aroma umami",
    },
    {
      v: 74,
      dec: 0,
      u: "°C",
      l: "Temperatura interna segura en aves",
      pct: 82,
      note: "Jugosidad máxima y 100% inocuidad alimentaria",
    },
    {
      v: 7,
      dec: 0,
      u: "países",
      l: "Recetarios nacionales destacados",
      pct: 92,
      note: "España, México, Colombia, USA, Chile, Guatemala y PR",
    },
    {
      v: 20,
      dec: 0,
      u: "min",
      l: "Recetas rápidas para el día a día",
      pct: 90,
      note: "Platos completos con ingredientes de casa",
    },
  ];

  const moments: Moment[] = [
    {
      img: "/images/mejores-sartenes-para-la-salud.jpg",
      t: "¿Qué sartén sin teflón elegir?",
      d: "Acero inoxidable 18/10, hierro fundido, acero al carbono o cerámica libre de PFAS.",
      href: "/resenas/descubre-la-mejor-sarten-antiadherente-sin-teflon-para-tu-cocina/",
      alt: "Comparativa de las mejores sartenes saludables sin teflón",
      tag: "Utensilios 🥘",
    },
    {
      img: "/images/¿Que-es-el-umami-y-como-potenciarlo-con-cebolla.jpg",
      t: "Sustitutos de Ingredientes",
      d: "¿Te falta jengibre, clavo de olor, crema o una harina específica? Reemplázalos con éxito.",
      href: "/ingredientes/",
      alt: "Ingredientes aromáticos y especias en la cocina",
      tag: "Sustitutos 🔄",
    },
    {
      img: "/images/Metodos-para-aprovechar-mejor-las-sobras-de-comida.jpg",
      t: "¿Comida salada o salsa cortada?",
      d: "Clínica de rescate culinario: cómo salvar guisos, sopas, arroz y emulsiones en minutos.",
      href: "/tips/como-arreglar-una-sopa-guiso-o-estofado-que-quedo-demasiado-salado-en-minutos-dilucion-con-caldo-sin-sal-almidon-o-equilibrio-acido-graso/",
      alt: "Chef ajustando la sazón de un guiso casero",
      tag: "Rescate 🚑",
    },
    {
      img: "/images/Ideas-de-negocio-con-marmitas-que-puedes-iniciar-hoy-mismo.jpg",
      t: "Conservación en Refrigerador",
      d: "Cuánto dura el arroz, pollo o carne cocida en la nevera y cómo evitar bacterias.",
      href: "/consejos/cuanto-dura-arroz-blanco-cocido-en-el-refrigerador-y-como-evitar-esporas-de-bacillus-cereus-y-mantener-el-grano-suelto/",
      alt: "Recipientes herméticos organizados para conservar alimentos",
      tag: "Inocuidad 🧊",
    },
    {
      img: "/images/Recetas-faciles-para-preparar-tupper-en-menos-de-15-minutos.jpg",
      t: "Batch Cooking y Oficina",
      d: "Cocina 5 bases el domingo en 2 horas y arma 15 almuerzos deliciosos para toda la semana.",
      href: "/cocina-para-oficina/batch-cooking-de-2-horas-el-domingo-como-cocinar-5-bases-versatiles-para-armar-15-almuerzos-distintos/",
      alt: "Tuppers saludables listos para llevar a la oficina",
      tag: "Tupper 🍱",
    },
    {
      img: "/images/Ideas-para-cocinar-hamburguesas-caseras-sin-gastar-mucho.jpg",
      t: "Cocina con Bajo Presupuesto",
      d: "Los alimentos con mayor densidad nutricional y proteína por dólar para ahorrar en casa.",
      href: "/cocina-con-bajo-presupuesto/",
      alt: "Plato casero económico y nutritivo",
      tag: "Ahorro 🪙",
    },
    {
      img: "/images/Como-mejorar-tu-tecnica-de-costillas-en-casa.jpg",
      t: "Freidora de Aire y Horno",
      d: "Tablas exactas de minutos y grados °C para pollo, carnes, pescados y vegetales crujientes.",
      href: "/tecnicas/",
      alt: "Carnes y costillas doradas al punto exacto",
      tag: "Temperaturas 🌡️",
    },
  ];

  const calculatorOptions: CookingModeOption[] = [
    {
      key: "express",
      label: "Cocina Rápida 20 min",
      timeLabel: "15 – 20 min en sartén o Airfryer",
      proteinPerPersonG: 160,
      sidePerPersonG: 90,
      veggiePerPersonG: 130,
      baseMinutes: 18,
      img: "/images/Recetas-perfectas-para-estudiantes-con-poco-tiempo-y-presupuesto.jpg",
      alt: "Receta rápida y saludable preparada en menos de 20 minutos",
      desc: "Cortes delgados o filetes sellados a fuego medio-alto junto con salteados frescos y cereales de cocción rápida. Ideal para almuerzos y cenas entre semana.",
      idealFor: "Días ocupados · Máximo sabor sin complicarse",
      href: "/rapida/",
    },
    {
      key: "familiar",
      label: "Menú Familiar Tradicional",
      timeLabel: "35 – 45 min · Plato completo",
      proteinPerPersonG: 200,
      sidePerPersonG: 110,
      veggiePerPersonG: 160,
      baseMinutes: 35,
      img: "/images/Receta-de-Carne-en-Bistec.jpg",
      alt: "Almuerzo familiar tradicional servido en la mesa",
      desc: "El equilibrio clásico de nuestras recetas de España, México y Latinoamérica: proteína jugosa con su salsa, arroz o papas al punto y ensalada fresca.",
      idealFor: "Almuerzos en familia y fines de semana",
      href: "/internacional/",
    },
    {
      key: "batch",
      label: "Batch Cooking / Oficina",
      timeLabel: "2 h domingo = 15 tuppers listos",
      proteinPerPersonG: 180,
      sidePerPersonG: 100,
      veggiePerPersonG: 150,
      baseMinutes: 45,
      img: "/images/Recetas-faciles-para-preparar-tupper-en-menos-de-15-minutos.jpg",
      alt: "Comidas preparadas en tuppers para toda la semana",
      desc: "Multiplica las porciones para dejar listas tus proteínas al horno, granos sueltos y vegetales asados en recipientes herméticos a 4 °C listos para llevar.",
      idealFor: "Comida para llevar a la oficina y ahorro semanal",
      href: "/cocina-para-oficina/",
    },
  ];

  const catMap = new Map(categories.map((c) => [c.slug, c]));
  const countryCats = COUNTRY_CATEGORIES.map((c) => ({
    ...c,
    data: catMap.get(c.slug),
  }));

  const bentoCategories = [
    catMap.get("tecnicas"),
    catMap.get("ingredientes"),
    catMap.get("utensilios"),
    catMap.get("internacional"),
    catMap.get("reposteria"),
    catMap.get("saludable"),
    catMap.get("cocina-con-bajo-presupuesto"),
    catMap.get("tips"),
    catMap.get("cocina-para-ninos"),
    catMap.get("cocina-para-deportistas"),
  ].filter((c): c is NonNullable<typeof c> => Boolean(c));

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${SITE_URL}/#faq`,
    mainEntity: FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <ReadingProgress />
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <main>
        {/* 1–2. Hero 3D con Partículas Culinarias, Buscador, Países y Tarjeta Tilt */}
        <Hero
          totalArticles={totalArticles}
          totalCategories={categories.length}
        />

        {/* 3. Doble Cinta Marquee de Gastronomías y Técnicas */}
        <div className="relative border-b border-[var(--line)] bg-white py-5">
          <div className="marquee">
            {[0, 1].map((k) => (
              <div
                key={k}
                className="marquee-track text-base sm:text-lg font-extrabold text-[#170e0c]/85"
                aria-hidden={k === 1}
              >
                {MARQUEE_CUISINES.map((t) => (
                  <span
                    key={t}
                    className="flex items-center gap-3 whitespace-nowrap"
                  >
                    <span className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-gradient-to-br from-amber-400 to-[#b91c1c]" />
                    {t}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <div className="marquee reverse mt-3" aria-hidden="true">
            {[0, 1].map((k) => (
              <div
                key={k}
                className="marquee-track text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#991b1b]/75"
              >
                {MARQUEE_TECHNIQUES.map((t) => (
                  <span
                    key={t}
                    className="flex items-center gap-3 whitespace-nowrap"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                    {t}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* 4. Qué es Chef Experto + Mosaico Spotlight */}
        <section id="que-es" className="wrap py-20 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <span className="eyebrow" data-reveal>
                Por qué Chef Experto
              </span>
              <SplitHeading
                text="Cocinar bien no es cuestión de suerte,"
                accent={{
                  text: "es técnica, proporción y buen utensilio",
                  className: "text-[#b91c1c]",
                }}
                className="section-title mt-3 text-[#170e0c]"
              />
              <p
                className="mt-5 text-base sm:text-lg text-[#574844] leading-relaxed"
                data-reveal
              >
                En internet abundan las recetas incompletas donde las salsas se
                cortan o el pollo queda seco. En{" "}
                <strong className="text-[#170e0c]">Chef Experto</strong>{" "}
                combinamos la{" "}
                <strong className="text-[#170e0c]">
                  tradición gastronómica de 7 países con la ciencia culinaria
                  moderna
                </strong>
                : gramos exactos, temperaturas internas en °C, tiempos de
                conservación seguros y pruebas reales de sartenes y equipos.
              </p>

              <div
                className="mt-6 rounded-2xl border border-amber-300/70 bg-amber-50/80 p-5"
                data-reveal
              >
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-amber-800">
                  👨‍🍳 Lo que encuentras en nuestras +{totalArticles.toLocaleString("es-ES")} guías
                </p>
                <ul className="mt-2 space-y-1.5 text-sm sm:text-[0.95rem] text-[#170e0c]">
                  <li className="flex items-center gap-2">
                    <span className="text-amber-600 font-bold">✓</span>
                    Recetas paso a paso con tiempos de preparación, cocción y
                    calorías
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-amber-600 font-bold">✓</span>
                    Sustitutos exactos cuando te falta un ingrediente o especia
                    en casa
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-amber-600 font-bold">✓</span>
                    Comparativas técnicas de sartenes sin teflón, hierro, acero y
                    cerámica
                  </li>
                </ul>
              </div>

              <div className="mt-7 flex flex-wrap gap-3" data-reveal>
                <Link
                  href="/tecnicas/"
                  className="btn btn-buy shine text-sm"
                  data-magnetic
                >
                  Explorar Técnicas de Cocina
                </Link>
                <Link
                  href="/resenas/"
                  className="btn btn-ghost text-sm"
                  data-magnetic
                >
                  Ver Reseñas de Sartenes y Utensilios →
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div
                className="relative col-span-2 aspect-[16/8] overflow-hidden rounded-3xl shadow-[0_30px_60px_-35px_rgba(127,29,29,0.55)]"
                data-reveal
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/sarten-antiadherente-sin-teflon.jpg"
                  alt="Cocina profesional con sartenes y utensilios de Chef Experto"
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-[#991b1b] shadow">
                  +{totalArticles.toLocaleString("es-ES")} Recetas, Técnicas y Reseñas
                </span>
              </div>
              {[
                [
                  "🍲",
                  "Recetas con Precisión",
                  "Ingredientes medidos, tiempos reales y secretos de emplatar.",
                ],
                [
                  "🔄",
                  "Sustitutos al Instante",
                  "Qué usar si te falta una especia, harina, lácteo o hierba.",
                ],
                [
                  "🥘",
                  "Utensilios sin Humo",
                  "Acero inoxidable, hierro fundido y cerámica libre de PFAS.",
                ],
                [
                  "👨‍🍳",
                  "Chef Experto IA 24/7",
                  "Pregúntale cualquier duda culinaria o receta en segundos.",
                ],
              ].map(([e, t, d], i) => (
                <div
                  key={t}
                  className="card spot p-5"
                  data-reveal
                  data-reveal-delay={String(i)}
                >
                  <p className="text-2xl" aria-hidden="true">
                    {e}
                  </p>
                  <p className="mt-2 text-lg font-extrabold leading-tight text-[#170e0c]">
                    {t}
                  </p>
                  <p className="mt-1 text-sm text-[#574844]">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Historia fijada con GSAP ScrollTrigger: Plato de comida → Le ponen la receta → Sale una persona feliz comiendo el plato */}
        <ScrollStory />

        {/* 6. La Ciencia del Sabor y la Cocción (Sección oscura con SVG interactivo) */}
        <section className="relative isolate overflow-hidden bg-[#160a08] py-20 sm:py-24 text-white">
          <div className="pointer-events-none absolute -left-40 top-10 h-[30rem] w-[30rem] rounded-full bg-[#dc2626]/25 blur-3xl" />
          <div className="pointer-events-none absolute -right-40 bottom-0 h-[30rem] w-[30rem] rounded-full bg-amber-500/20 blur-3xl" />
          <div className="hero-grid opacity-50" />
          <div className="wrap relative grid items-center gap-14 lg:grid-cols-2">
            <div>
              <span className="eyebrow !text-amber-300" data-reveal>
                La ciencia detrás de un gran plato
              </span>
              <SplitHeading
                text="Cómo actúan el calor,"
                accent={{
                  text: "la emulsión y el efecto Maillard",
                  className: "text-gradient",
                }}
                className="section-title mt-3 !text-white"
              />
              <p
                className="mt-5 text-base sm:text-lg text-red-100/80 leading-relaxed"
                data-reveal
              >
                A partir de los{" "}
                <strong className="text-white">165 °C en superficie seca</strong>
                , los aminoácidos y azúcares naturales de los alimentos crean
                cientos de compuestos aromáticos nuevos: es la{" "}
                <strong className="text-white">reacción de Maillard</strong>. Si
                después desglasas el fondo de la sartén y controlas la{" "}
                <strong className="text-white">temperatura interna</strong>,
                obtienes corteza dorada por fuera y máxima jugosidad por dentro.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3" data-reveal>
                {[
                  ["🔥", "Sellado 165 °C"],
                  ["🫧", "Emulsión estable"],
                  ["🌿", "Umami natural"],
                ].map(([e, t]) => (
                  <div key={t} className="glass p-4 text-center">
                    <p className="text-2xl" aria-hidden="true">
                      {e}
                    </p>
                    <p className="mt-1 text-xs sm:text-sm font-bold text-white">
                      {t}
                    </p>
                  </div>
                ))}
              </div>

              <div
                className="glass mt-6 p-5 text-sm text-red-100/80"
                data-reveal
              >
                <strong className="text-amber-300">Regla de oro del chef:</strong>{" "}
                secar siempre la superficie de la carne, pescado o vegetal con
                papel absorbente antes de llevarlo a la sartén caliente. La
                humedad superficial frena la temperatura a 100 °C (vapor) e
                impide el dorado.
              </div>

              <div className="mt-7 flex flex-wrap gap-3" data-reveal>
                <Link
                  href="/tecnicas/"
                  className="btn btn-glass text-sm"
                  data-magnetic
                >
                  Ver guías de Técnicas Culinarias
                </Link>
                <Link
                  href="/ingredientes/"
                  className="btn btn-glass text-sm"
                  data-magnetic
                >
                  Química de Ingredientes y Salsas →
                </Link>
              </div>
            </div>

            <div data-reveal>
              <CookingScience />
            </div>
          </div>
        </section>

        {/* 7. Órbita Interactiva de los 8 Pilares Culinarios */}
        <section className="wrap py-20 sm:py-24">
          <CulinaryOrbit
            items={orbitItems}
            centerImg="/images/Receta-de-Birria.jpg"
          />
          <p className="mt-10 text-center text-sm text-[#574844]">
            ¿Buscas una receta de un país específico o cómo usar un utensilio
            nuevo?{" "}
            <Link
              href="/utensilios/"
              className="font-extrabold text-[#b91c1c] underline hover:text-[#7f1d1d]"
            >
              Explorar las 263 guías de Utensilios y Equipos →
            </Link>
          </p>
        </section>

        {/* 8. Contadores Animados + Ficha Maestra de Temperaturas y Equivalencias */}
        <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#450a0a] via-[#170e0c] to-[#5c130e] py-20 sm:py-24 text-white">
          <div className="hero-aurora opacity-40" />
          <div className="wrap relative grid items-start gap-12 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <span className="eyebrow !text-amber-300" data-reveal>
                Precisión gastronómica en cifras
              </span>
              <SplitHeading
                text="La cocina profesional,"
                accent={{ text: "cifra por cifra", className: "text-gradient" }}
                className="section-title mt-3 !text-white"
              />
              <p
                className="mt-4 max-w-xl text-red-100/75 text-base sm:text-lg"
                data-reveal
              >
                Sin aproximaciones ambiguas: documentamos los parámetros
                térmicos, tiempos de cocción y proporciones que garantizan que
                cada receta salga bien a la primera.
              </p>
              <div className="mt-8">
                <KitchenCounters data={kitchenStats} />
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/cocina-para-principiantes/tabla-maestra-de-equivalencias-en-cocina-de-tazas-y-cucharadas-a-gramos-y-mililitros-por-ingrediente/"
                  className="btn btn-amber shine text-sm"
                  data-magnetic
                >
                  Tabla Maestra de Equivalencias
                </Link>
                <Link
                  href="/tecnicas/tabla-de-tiempos-y-temperatura-para-pechuga-de-pollo-entera-y-en-filetes-en-freidora-de-aire-190-c-14-18-min/"
                  className="btn btn-glass text-sm"
                  data-magnetic
                >
                  Tiempos en Freidora de Aire
                </Link>
              </div>
            </div>

            {/* Tarjeta visual: Ficha Maestra de Control Culinario */}
            <div
              className="mx-auto w-full max-w-[420px] rounded-3xl bg-white p-6 text-[#170e0c] shadow-2xl"
              data-reveal
            >
              <div className="flex items-center justify-between border-b-2 border-dashed border-gray-300 pb-4">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#b91c1c]">
                    CHEF EXPERTO · FICHA TÉCNICA
                  </p>
                  <h3 className="text-2xl font-extrabold text-[#170e0c]">
                    Temperaturas & Proporciones
                  </h3>
                </div>
                <span className="rounded-xl bg-[#b91c1c] px-3 py-1.5 text-xs font-extrabold text-white">
                  🌡️ COCINA
                </span>
              </div>

              <dl className="mt-4 divide-y divide-gray-200 text-sm">
                {[
                  [
                    "🍗 Aves (Pollo y Pavo Jugoso)",
                    "74 °C centro",
                    "Reposo de 4 min tras salir del calor",
                  ],
                  [
                    "🥩 Res y Cortes (Punto Medio)",
                    "57 – 60 °C",
                    "Sellado exterior a 180–200 °C",
                  ],
                  [
                    "🐟 Pescados (Salmón / Merluza)",
                    "52 – 58 °C",
                    "Lascas tiernas sin resecar el colágeno",
                  ],
                  [
                    "🥣 Roux Blanco (Salsa Bechamel)",
                    "50 g + 50 g / 1 L",
                    "Mantequilla + harina por litro de leche",
                  ],
                  [
                    "🧊 Refrigeración Segura",
                    "≤ 4 °C (3–4 días)",
                    "Enfriar en < 1 h en envase hermético",
                  ],
                ].map(([k, v, sub]) => (
                  <div
                    key={k}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <dt className="font-extrabold text-[#170e0c]">{k}</dt>
                      <dd className="text-xs text-[#574844]">{sub}</dd>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#fff7f3] border border-[#f5d0c8] px-3 py-1 font-extrabold text-xs text-[#991b1b]">
                      {v}
                    </span>
                  </div>
                ))}
              </dl>

              <div className="mt-4 rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950">
                <strong>✓ Consejo de precisión:</strong> Un termómetro digital de
                lectura instantánea es la inversión más rentable para nunca
                volver a sobrecocinar carnes, aves o almíbares.
              </div>
            </div>
          </div>
        </section>

        {/* 9. Escena Interactiva Día ↔ Noche: Desayuno, Almuerzo y Cena */}
        <section className="wrap py-20 sm:py-24">
          <div className="mb-10 grid items-end gap-6 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <span className="eyebrow" data-reveal>
                Inspiración para cada comida del día
              </span>
              <SplitHeading
                text="De la mañana a la noche,"
                accent={{
                  text: "siempre hay un gran plato en tu mesa",
                  className: "text-[#b91c1c]",
                }}
                className="section-title mt-3 text-[#170e0c]"
              />
            </div>
            <p className="text-base sm:text-lg text-[#574844]" data-reveal>
              Arrastra el control horario de la escena. Pasa del sol de las
              07:00 con pan recién horneado al almuerzo familiar del mediodía y
              la cena reconfortante bajo luz cálida.
            </p>
          </div>

          <div data-reveal>
            <DayNightSlider />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              [
                "Mañanas y Desayunos",
                "Mallorcas, panes caseros, huevos al punto y desayunos fáciles",
                "/images/Desayunos-faciles-para-quienes-recien-comienzan-en-la-cocina.jpg",
                "/cocina-para-principiantes/",
              ],
              [
                "Almuerzos del Mundo",
                "Recetas tradicionales de España, México, Colombia y más",
                "/images/Receta-de-Carne-en-Bistec.jpg",
                "/internacional/",
              ],
              [
                "Cenas Rápidas y Ligeras",
                "Platos nutritivos en 15 minutos que cuidan tu digestión",
                "/images/Alimentos-que-ayudan-a-perder-grasa-de-forma-natural.jpg",
                "/saludable/",
              ],
            ].map(([t, d, src, href], i) => (
              <Link
                key={t}
                href={href}
                className="card spot overflow-hidden group"
                data-reveal
                data-reveal-delay={String(i)}
              >
                <div className="relative aspect-[16/9] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={t}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex items-center gap-4 p-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#dc2626] to-[#991b1b] font-extrabold text-white">
                    0{i + 1}
                  </span>
                  <div>
                    <p className="text-lg font-extrabold leading-tight text-[#170e0c] group-hover:text-[#b91c1c] transition-colors">
                      {t}
                    </p>
                    <p className="text-sm text-[#574844]">{d}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 10. Carrusel Horizontal 4:5 de Momentos y Dudas Reales en la Cocina */}
        <section className="overflow-hidden bg-[#fff7f3] py-20 sm:py-24">
          <div className="wrap">
            <div className="mb-10 max-w-2xl">
              <span className="eyebrow" data-reveal>
                Chef Experto en tu día a día
              </span>
              <SplitHeading
                text="Momentos reales y"
                accent={{
                  text: "soluciones en tu cocina",
                  className: "text-[#991b1b]",
                }}
                className="section-title mt-3 text-[#170e0c]"
              />
            </div>
            <MomentsCarousel items={moments} />
          </div>
        </section>

        {/* 11. Calculadora Interactiva de Porciones, Insumos y Tiempo */}
        <section id="calculadora" className="wrap py-20 sm:py-24">
          <div className="mb-10 grid items-end gap-6 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <span className="eyebrow" data-reveal>
                Planifica tu menú según tus comensales
              </span>
              <SplitHeading
                text="Porciones exactas."
                accent={{
                  text: "Cero desperdicio en tu cocina.",
                  className: "text-[#b91c1c]",
                }}
                className="section-title mt-3 text-[#170e0c]"
              />
            </div>
            <ul className="grid gap-2 text-[#574844]" data-reveal>
              {[
                "Calcula al instante gramos de proteína, guarnición y vegetales",
                "Adapta cualquier receta desde 1 persona hasta 8 comensales",
                "Organiza compras inteligentes y aprovecha tus ingredientes",
                "Pídele al Chef Experto IA el menú completo con lista de compras",
              ].map((t) => (
                <li
                  key={t}
                  className="flex items-center gap-3 text-sm sm:text-base"
                >
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#8cc63f]/25 text-xs font-extrabold text-[#3b630c]">
                    ✓
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div data-reveal>
            <RecipeCalculatorBlock options={calculatorOptions} />
          </div>

          {/* 11.5 Vitrina Oficial Amazon Afiliados en la Home */}
          <div className="mt-14" data-reveal>
            {(() => {
              const homeAmazon = getContextualAmazonProducts(
                "sarten-sin-teflon-acero-inoxidable",
                "utensilios",
                "Equipamiento Oficial Recomendado por Chef Experto"
              );
              return (
                <AmazonAffiliateBox
                  variant="showcase"
                  sectionTitle={homeAmazon.sectionTitle}
                  sectionSubtitle={homeAmazon.sectionSubtitle}
                  products={homeAmazon.products}
                />
              );
            })()}
          </div>
        </section>

        {/* 12. Bento Grid de Categorías + Países con Banderas + Lo Más Consultado */}
        <section className="bg-gradient-to-b from-white to-[#fff7f3] py-20 sm:py-24">
          <div className="wrap">
            {/* Países con Banderas */}
            <div className="mb-14">
              <span className="eyebrow" data-reveal>
                Atlas gastronómico
              </span>
              <SplitHeading
                text="Recetas tradicionales"
                accent={{
                  text: "por país",
                  className: "text-[#b91c1c]",
                }}
                className="section-title mt-3 text-[#170e0c]"
              />
              <div className="mt-7 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
                {countryCats.map((c, i) => (
                  <Link
                    key={c.slug}
                    href={`/${c.slug}/`}
                    className="card spot group p-4 text-center flex flex-col items-center"
                    data-reveal
                    data-reveal-delay={String(i % 4)}
                  >
                    <div className="mb-2.5">
                      <CountryFlag slug={c.slug} className="w-9 h-6 shadow-xs" />
                    </div>
                    <span className="text-sm font-extrabold text-[#170e0c] group-hover:text-[#b91c1c] transition-colors">
                      {c.label}
                    </span>
                    <span className="mt-1 text-xs font-semibold text-[#7c6a65]">
                      {c.data?.count || 90} recetas
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Bento Grid de Especialidades */}
            <div className="mb-10 max-w-2xl">
              <span className="eyebrow" data-reveal>
                Guías especializadas
              </span>
              <SplitHeading
                text="Todo sobre cocina,"
                accent={{
                  text: "ordenado por especialidad",
                  className: "text-[#991b1b]",
                }}
                className="section-title mt-3 text-[#170e0c]"
              />
            </div>

            <div className="grid auto-rows-[minmax(185px,auto)] gap-5 md:grid-cols-2 lg:grid-cols-4">
              {bentoCategories.map((cat, i) => {
                const big = i === 0;
                const wide = i === 1 || i === 4;
                return (
                  <Link
                    key={cat.slug}
                    href={`/${cat.slug}/`}
                    className={`card spot group flex flex-col p-6 sm:p-7 ${
                      big
                        ? "spot-dark border-transparent bg-gradient-to-br from-[#b91c1c] via-[#7f1d1d] to-[#170e0c] text-white md:col-span-2 lg:row-span-2"
                        : ""
                    } ${wide ? "lg:col-span-2" : ""}`}
                    data-reveal
                    data-reveal-delay={String(i % 4)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <span
                        className={`grid h-12 w-12 place-items-center rounded-2xl text-2xl ${
                          big ? "bg-white/15" : "bg-[#fff7f3]"
                        }`}
                        aria-hidden="true"
                      >
                        {CATEGORY_ICONS[cat.slug] || "🍳"}
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${
                          big
                            ? "bg-amber-400/20 text-amber-300"
                            : "bg-[#fff7f3] text-[#991b1b]"
                        }`}
                      >
                        {cat.count} guías
                      </span>
                    </div>

                    <h3
                      className={`mt-5 font-extrabold ${
                        big
                          ? "text-2xl sm:text-3xl !text-white"
                          : "text-xl text-[#170e0c] group-hover:text-[#b91c1c]"
                      }`}
                    >
                      {cat.name}
                    </h3>
                    <p
                      className={`mt-2 text-sm leading-relaxed ${
                        big ? "text-red-100/85" : "text-[#574844]"
                      }`}
                    >
                      {cat.description ||
                        `Explora nuestras ${cat.count} recetas, técnicas y guías verificadas dentro de ${cat.name}.`}
                    </p>

                    {big && (
                      <div className="mt-6 grid grid-cols-2 gap-2.5 text-xs font-semibold text-red-100/90">
                        <span className="rounded-xl bg-white/10 px-3 py-2">
                          → Tiempos en Airfryer y horno
                        </span>
                        <span className="rounded-xl bg-white/10 px-3 py-2">
                          → Sellado Maillard y puntos
                        </span>
                        <span className="rounded-xl bg-white/10 px-3 py-2">
                          → Afilado de cuchillos y cortes
                        </span>
                        <span className="rounded-xl bg-white/10 px-3 py-2">
                          → Emulsiones y salsas sin grumos
                        </span>
                      </div>
                    )}

                    <span
                      className={`mt-auto pt-5 text-sm font-extrabold ${
                        big ? "text-amber-300" : "text-[#b91c1c]"
                      }`}
                    >
                      Explorar categoría →
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Resto de Categorías en Píldoras */}
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/${cat.slug}/`}
                  className="rounded-full border border-[#f1ded8] bg-white px-4 py-2 text-xs font-bold text-[#170e0c] shadow-2xs transition hover:border-[#b91c1c] hover:bg-[#b91c1c] hover:text-white"
                >
                  {CATEGORY_ICONS[cat.slug] || "🍳"} {cat.name} ({cat.count})
                </Link>
              ))}
            </div>

            {/* Lo más consultado / Destacados */}
            <div className="mt-16">
              <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <span className="eyebrow" data-reveal>
                    Lecturas imprescindibles
                  </span>
                  <h3
                    className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#170e0c]"
                    data-reveal
                  >
                    Recetas y Guías{" "}
                    <span className="text-[#b91c1c]">Destacadas</span>
                  </h3>
                </div>
                <Link
                  href="/tecnicas/"
                  className="text-sm font-extrabold text-[#991b1b] hover:text-[#b91c1c]"
                >
                  Ver todas las guías técnicas →
                </Link>
              </div>

              <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
                {featuredPosts.map((post, idx) => {
                  const excerpt = post.excerpt
                    ? generateExcerpt(post.excerpt, 130)
                    : generateExcerpt(post.content, 130);
                  return (
                    <Link
                      key={post.id}
                      href={getPostUrl(post)}
                      className="card spot group flex flex-col overflow-hidden"
                      data-reveal
                      data-reveal-delay={String(idx % 3)}
                    >
                      <div className="aspect-[16/10] overflow-hidden bg-gray-100 relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getImageUrl(post.featuredImageUrl)}
                          alt={post.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                        <span className="absolute top-3 left-3 rounded-full bg-[#b91c1c]/95 px-3 py-1 text-[11px] font-bold text-white shadow">
                          {post.categoryName}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-6">
                        <div className="mb-2 flex items-center gap-2 text-xs text-[#7c6a65] font-medium">
                          <span>{formatDate(post.date)}</span>
                          <span>·</span>
                          <span>{post.categoryName}</span>
                        </div>
                        <h4 className="text-lg font-extrabold text-[#170e0c] transition-colors group-hover:text-[#b91c1c] line-clamp-2">
                          {post.title}
                        </h4>
                        <p className="mt-2 line-clamp-3 text-sm text-[#574844] flex-1">
                          {excerpt}
                        </p>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#b91c1c]">
                          Leer receta / guía →
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 13. Buscador y Explorador Interactivo de Recetas y Guías */}
        <section className="py-20 bg-white">
          <div className="wrap">
            <div className="mb-10 text-center">
              <span className="eyebrow" data-reveal>
                Explorador en tiempo real
              </span>
              <SplitHeading
                text="Filtra nuestras"
                accent={{
                  text: "recetas y guías culinarias",
                  className: "text-[#b91c1c]",
                }}
                className="section-title mt-3 text-[#170e0c]"
              />
              <p
                className="mx-auto mt-3 max-w-2xl text-base text-[#574844]"
                data-reveal
              >
                Selecciona una categoría o escribe el ingrediente, plato,
                técnica o utensilio que quieres consultar.
              </p>
            </div>

            <BlogExplorerClient
              initialPosts={explorerPosts}
              categories={categories}
            />
          </div>
        </section>

        {/* 14. Preguntas Frecuentes (FAQ) + Botón al Chef Experto IA */}
        <section className="wrap py-20 border-t border-[var(--line)]">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <span className="eyebrow" data-reveal>
                Preguntas frecuentes
              </span>
              <SplitHeading
                text="Respuestas rápidas"
                accent={{
                  text: "del Chef Experto",
                  className: "text-[#b91c1c]",
                }}
                className="section-title mt-3 text-[#170e0c]"
              />
              <p className="mt-4 text-[#574844]" data-reveal>
                ¿Estás a mitad de una preparación, quieres sustituir un
                ingrediente o necesitas elegir una sartén? Nuestro Chef Experto
                IA te responde al instante con base en nuestras +{totalArticles.toLocaleString("es-ES")} guías.
              </p>
              <div className="mt-6 flex flex-wrap gap-3" data-reveal>
                <OpenChatButton
                  label="Preguntar al Chef IA 👨‍🍳"
                  className="btn btn-buy shine text-sm"
                />
                <Link href="/hola-hablamos/" className="btn btn-ghost text-sm">
                  Contacto
                </Link>
              </div>
            </div>

            <div className="space-y-3">
              {FAQ.map((f) => (
                <details
                  key={f.q}
                  className="card card-static group p-5 open:shadow-lg"
                  data-reveal
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base sm:text-lg font-extrabold text-[#170e0c]">
                    {f.q}
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#fff7f3] text-[#b91c1c] transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm sm:text-base text-[#574844] leading-relaxed">
                    {f.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 15. CTA Final Gourmet */}
        <section className="wrap pb-16">
          <div className="relative isolate overflow-hidden rounded-[36px] bg-gradient-to-br from-[#b91c1c] via-[#7f1d1d] to-[#170e0c] px-6 py-14 text-white sm:px-14 sm:py-20">
            <div className="hero-grid opacity-60" />
            <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-amber-400/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 left-10 h-80 w-80 rounded-full bg-red-400/25 blur-3xl" />
            <div className="relative grid items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
              <div className="text-center lg:text-left">
                <SplitHeading
                  text="Tu próximo plato inolvidable"
                  accent={{
                    text: "empieza con la técnica correcta",
                    className: "text-amber-300",
                  }}
                  className="text-3xl font-extrabold sm:text-5xl leading-tight !text-white"
                />
                <p className="mt-4 text-base sm:text-lg text-red-100/85">
                  Explora nuestras +{totalArticles.toLocaleString("es-ES")} recetas del mundo,
                  tablas de tiempos y reseñas de utensilios, o conversa en vivo
                  con el Chef Experto IA para resolver cualquier duda en tu
                  cocina.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
                  <Link
                    href="/internacional/"
                    className="btn btn-amber shine text-sm sm:text-base"
                    data-magnetic
                  >
                    🍲 Explorar Recetas del Mundo
                  </Link>
                  <OpenChatButton
                    label="Abrir Chef Experto IA 👨‍🍳"
                    className="btn btn-glass text-sm sm:text-base"
                  />
                </div>
              </div>

              <div className="relative mx-auto w-full max-w-[360px]">
                <div className="absolute inset-[12%] rounded-full bg-amber-400/20 blur-3xl" />
                <div className="float-y relative overflow-hidden rounded-3xl border-2 border-white/25 shadow-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/Receta-de-Birria.jpg"
                    alt="Plato tradicional preparado paso a paso con Chef Experto"
                    className="h-auto w-full object-cover"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <ClientEffects />
    </>
  );
}
