import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const SITE = "https://chefexperto.com";
const ALLOWED_MODELS = ["gpt-4o-mini", "gpt-4o"];
const AMAZON_TAG_ES = "chefexperto-21";
const AMAZON_TAG_US = "chefexperto-20";
const AMAZON_PRODUCTS_URL = SUPABASE_URL
  ? `${SUPABASE_URL.replace(/\/+$/, "")}/functions/v1/amazon-products`
  : "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/amazon-products";

export interface ArticleRow {
  slug: string;
  title: string;
  category: string;
  category_name: string;
  excerpt: string | null;
  featured_image: string | null;
  search_text: string | null;
}

export interface ArticleCard {
  slug: string;
  title: string;
  category: string;
  categoryName: string;
  url: string;
  image: string;
  excerpt: string;
}

interface CuratedKitchenProduct {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  asinES?: string;
  asinUS?: string;
  queryES: string;
  queryUS: string;
  ctaLabel: string;
  keywords: string[];
}

export interface ChatProductCard {
  id: string;
  asin: string | null;
  badge: string;
  title: string;
  subtitle: string;
  url: string;
  ctaLabel: string;
  image: string | null;
  price_display: string | null;
  list_price_display: string | null;
  savings_percentage: number | null;
  in_stock: boolean | null;
  is_out_of_stock: boolean | null;
  live: boolean;
  region: "ES" | "US";
  storeName: string;
  fetched_at: string | null;
}

const KITCHEN_CATALOG: CuratedKitchenProduct[] = [
  {
    id: "ceramic-nonstick-pan",
    badge: "🏆 #1 Más Vendida Sin Teflón ni PFAS",
    title: "Sartén Antiadherente de Cerámica Saludable (Libre de PFAS y PFOA)",
    subtitle: "Recubrimiento cerámico mineral con base de inducción rápida para cocina diaria.",
    queryES: "sarten ceramica sin teflon libre de PFAS PFOA induccion",
    queryUS: "ceramic nonstick frying pan PFAS free healthy skillet",
    ctaLabel: "Ver precio en Amazon",
    keywords: [
      "sarten", "sartenes", "antiadherente", "ceramica", "teflon", "xylan", "pfas", "pfoa",
      "sin teflon", "huevo", "tortilla", "pescado", "diaria", "saludable"
    ],
  },
  {
    id: "stainless-triply-pan",
    badge: "👨‍🍳 Favorita de los Chefs Profesionales",
    title: "Sartén de Acero Inoxidable 18/10 Tricapa (Tri-Ply) Profesional",
    subtitle: "Distribución térmica uniforme de borde a borde para sellado Maillard perfecto.",
    queryES: "sarten acero inoxidable 18/10 tricapa profesional induccion",
    queryUS: "tri-ply stainless steel frying pan skillet 12 inch",
    ctaLabel: "Ver oferta en Amazon",
    keywords: [
      "sarten", "sartenes", "acero inoxidable", "tricapa", "inoxidable", "maillard",
      "sellar", "desglasar", "induc", "profesional", "duradera"
    ],
  },
  {
    id: "cast-iron-lodge",
    badge: "🔥 Retención Térmica de por Vida",
    title: "Lodge — Sartén de Hierro Fundido Pre-Curado de 26 cm",
    subtitle: "El icono indestructible para sellar carnes, hornear y cocinar a alta temperatura.",
    asinES: "B00006JSUA",
    asinUS: "B00006JSUA",
    queryES: "Lodge sarten hierro fundido 26 cm precurada",
    queryUS: "Lodge Cast Iron Skillet 10.25 Inch Pre-Seasoned",
    ctaLabel: "Ver precio en Amazon",
    keywords: [
      "hierro fundido", "lodge", "sarten", "carne", "bistec", "filete", "hamburguesa",
      "costilla", "horno", "brasa", "parrilla"
    ],
  },
  {
    id: "carbon-steel-pan",
    badge: "⚡ Ligereza + Sellado Profesional",
    title: "Sartén de Acero al Carbono Profesional para Alta Temperatura",
    subtitle: "Antiadherencia natural sin químicos con respuesta térmica rápida.",
    queryES: "sarten acero al carbono De Buyer mineral B profesional",
    queryUS: "carbon steel frying pan skillet professional",
    ctaLabel: "Ver en Amazon",
    keywords: ["acero al carbono", "carbon steel", "de buyer", "crepe", "salteado", "sarten"],
  },
  {
    id: "chef-knife-damascus",
    badge: "🔪 Corte de Precisión Quirúrgica",
    title: "Cuchillo de Chef Profesional 20 cm — Acero de Alto Carbono / Damasco VG-10",
    subtitle: "Equilibrio perfecto para picar, filetear y cortar en juliana con precisión diaria.",
    queryES: "cuchillo chef profesional 20 cm acero damasco VG10 alto carbono",
    queryUS: "professional chef knife 8 inch high carbon Damascus VG10 steel",
    ctaLabel: "Ver cuchillo en Amazon",
    keywords: [
      "cuchillo", "cuchillos", "chef", "damasco", "vg10", "cortar", "picar",
      "filetear", "juliana", "filo", "santoku"
    ],
  },
  {
    id: "whetstone-1000-6000",
    badge: "💎 Filo de Navaja en 10 Minutos",
    title: "Piedra de Afilar Cuchillos al Agua Doble Cara (Grano 1000/6000)",
    subtitle: "Restaura filos desgastados y pule a espejo con guía de ángulo incluida.",
    queryES: "piedra de afilar cuchillos grano 1000 6000 guia angulo bambu",
    queryUS: "sharpening stone whetstone 1000 6000 grit knife sharpener kit",
    ctaLabel: "Ver kit de afilado en Amazon",
    keywords: ["afilar", "afilador", "piedra", "chaira", "desafilado", "cuchillo"],
  },
  {
    id: "cutting-board-pro",
    badge: "🛡️ Higiene + Cuidado del Filo",
    title: "Tabla de Cortar Profesional con Canal de Jugos (Bambú / Antibacteriana)",
    subtitle: "Superficie higiénica estable que protege el filo de tus cuchillos.",
    queryES: "tabla de cortar cocina profesional canal jugo bambu acero",
    queryUS: "extra large cutting board juice groove kitchen chopping board",
    ctaLabel: "Ver tablas en Amazon",
    keywords: ["tabla", "cortar", "higiene", "contaminacion", "cuchillo"],
  },
  {
    id: "air-fryer-xxl",
    badge: "🔥 #1 en Ventas · Cocina Sin Aceite",
    title: "Freidora de Aire Digital XXL (5.5L – 6.2L) Convección 360°",
    subtitle: "Pollo jugoso a 74 °C, alitas crujientes, salmón y verduras con 85% menos grasa.",
    queryES: "Cosori freidora de aire 5.5L XXL digital sin aceite",
    queryUS: "Cosori Air Fryer 6 Qt XXL digital airfryer",
    ctaLabel: "Ver oferta en Amazon",
    keywords: [
      "freidora", "air fryer", "airfryer", "aire", "cosori", "sin aceite",
      "alitas", "pechuga", "crujiente"
    ],
  },
  {
    id: "instant-meat-thermometer",
    badge: "🌡️ El Secreto del Pollo y Carne Jugosa",
    title: "Termómetro Digital de Cocina de Lectura Instantánea (2 Segundos)",
    subtitle: "Mide al grado exacto 74 °C en aves, 57 °C en carnes y 55 °C en salmón.",
    queryES: "termometro cocina digital lectura instantanea sonda carnes horno",
    queryUS: "instant read digital meat thermometer waterproof kitchen probe",
    ctaLabel: "Ver termómetro en Amazon",
    keywords: [
      "termometro", "temperatura", "grados", "punto", "pollo", "pechuga",
      "carne", "salmon", "horno", "jugoso", "seca"
    ],
  },
  {
    id: "precision-kitchen-scale",
    badge: "⚖️ Precisión Exacta en Gramos y ml",
    title: "Báscula Digital de Cocina de Alta Precisión en Acero Inoxidable",
    subtitle: "Pesa harinas, roux, café, especias y porciones al gramo exacto con tara.",
    queryES: "bascula cocina digital precision acero inoxidable gramos",
    queryUS: "digital kitchen food scale grams and ounces stainless steel",
    ctaLabel: "Ver báscula en Amazon",
    keywords: [
      "bascula", "balanza", "gramos", "pesar", "equivalencia", "harina",
      "reposteria", "pan", "masa", "roux", "bechamel", "tazas"
    ],
  },
  {
    id: "dutch-oven-cocotte",
    badge: "🍲 Reina de los Guisos y Pan Casero",
    title: "Olla Cocotte de Hierro Fundido Esmaltado (5.5L) con Tapa",
    subtitle: "Ideal para estofados lentos, sopas, asados y pan de masa madre.",
    queryES: "olla cocotte hierro fundido esmaltado 5.5 litros",
    queryUS: "enameled cast iron dutch oven 6 quart with lid",
    ctaLabel: "Ver cocotte en Amazon",
    keywords: ["cocotte", "olla", "guiso", "estofado", "sopa", "caldo", "masa madre", "cacerola"],
  },
  {
    id: "electric-pressure-cooker",
    badge: "⏱️ 70% Menos Tiempo de Cocción",
    title: "Olla a Presión Eléctrica Programable 7-en-1 (Acero Inoxidable 5.7L)",
    subtitle: "Olla express, cocción lenta, arrocera y vaporera con control inteligente.",
    queryES: "Instant Pot olla a presion electrica programable 5.7L acero inoxidable",
    queryUS: "Instant Pot Duo 7-in-1 Electric Pressure Cooker 6 Quart",
    ctaLabel: "Ver precio en Amazon",
    keywords: ["olla a presion", "olla express", "instant pot", "legumbres", "rapido", "presion"],
  },
  {
    id: "slow-cooker-ceramic",
    badge: "🍲 Guisos Tiernos a Fuego Lento",
    title: "Olla de Cocción Lenta (Slow Cooker) Cerámica Digital 4.7L",
    subtitle: "Carnes que se deshacen con el tenedor y caldos profundos sin esfuerzo.",
    queryES: "Crock-Pot olla de coccion lenta ceramica digital 4.7L",
    queryUS: "Crock-Pot Programmable Slow Cooker 6 Quart Ceramic",
    ctaLabel: "Ver olla lenta en Amazon",
    keywords: ["coccion lenta", "slow cooker", "crock pot", "fuego lento", "birria"],
  },
  {
    id: "wok-carbon-steel",
    badge: "🥢 Auténtico Wok Hei en Casa",
    title: "Wok de Acero al Carbono de Fondo Plano (32 cm) para Inducción",
    subtitle: "Calentamiento instantáneo para salteados asiáticos, arroz frito y verduras.",
    queryES: "wok acero al carbono fondo plano induccion 32 cm",
    queryUS: "flat bottom carbon steel wok 12.5 inch induction",
    ctaLabel: "Ver wok en Amazon",
    keywords: ["wok", "salteado", "asiatico", "arroz frito", "fajitas", "verduras"],
  },
  {
    id: "high-power-blender",
    badge: "🌪️ Potencia Profesional 1500W",
    title: "Licuadora de Vaso de Vidrio Borosilicato 1500W",
    subtitle: "Tritura hielo, frutos secos, cremas calientes, salsas y smoothies sin grumos.",
    queryES: "batidora de vaso cristal 1500W profesional smoothies salsas",
    queryUS: "professional high speed countertop blender glass jar 1500W",
    ctaLabel: "Ver licuadora en Amazon",
    keywords: ["licuadora", "batidora de vaso", "smoothie", "batido", "crema", "salsa", "triturar"],
  },
  {
    id: "immersion-hand-blender",
    badge: "🥣 Emulsiones y Cremas en la Olla",
    title: "Batidora de Mano / Inmersión 1000W en Acero Inoxidable",
    subtitle: "Emulsiona mayonesa casera, salsas y purés directamente en la olla.",
    queryES: "batidora de mano 1000W acero inoxidable picadora varillas",
    queryUS: "immersion hand blender stainless steel 1000W chopper whisk",
    ctaLabel: "Ver batidora en Amazon",
    keywords: ["batidora de mano", "inmersion", "mayonesa", "emulsion", "pure", "salsa cortada"],
  },
  {
    id: "stand-mixer-planetary",
    badge: "🍰 Imprescindible en Repostería y Pan",
    title: "Batidora Amasadora Planetaria 5.5L en Acero Inoxidable",
    subtitle: "Amasa pan, pizza y brioche y monta merengues y bizcochos sin esfuerzo.",
    queryES: "amasadora batidora planetaria reposteria pan 5.5L acero inoxidable",
    queryUS: "planetary stand mixer 5.5 quart stainless steel bowl bread baking",
    ctaLabel: "Ver amasadora en Amazon",
    keywords: ["amasadora", "planetaria", "reposteria", "bizcocho", "pastel", "tarta", "queque", "pan", "brioche"],
  },
  {
    id: "pizza-cordierite-stone",
    badge: "🍕 Suelo de Horno de Leña en Casa",
    title: "Piedra Refractaria de Cordierita para Pizza y Focaccia con Pala",
    subtitle: "Bases crujientes y alveoladas a alta temperatura en horno doméstico.",
    queryES: "piedra pizza horno cordierita con pala pan focaccia",
    queryUS: "cordierite pizza stone for oven and grill with peel",
    ctaLabel: "Ver piedra en Amazon",
    keywords: ["pizza", "focaccia", "piedra refractaria", "masa madre", "hornear"],
  },
  {
    id: "glass-meal-prep-containers",
    badge: "🧊 #1 para Nevera y Batch Cooking",
    title: "Set de Recipientes Herméticos de Vidrio Borosilicato (Tuppers)",
    subtitle: "Conserva arroz, pollo y guisos a ≤ 4 °C sin olores ni microplásticos.",
    queryES: "recipientes hermeticos cristal vidrio borosilicato tuppers horno nevera",
    queryUS: "glass meal prep containers airtight food storage borosilicate",
    ctaLabel: "Ver pack de vidrio en Amazon",
    keywords: [
      "tupper", "tuppers", "batch cooking", "nevera", "refrigerador", "conservar",
      "sobras", "arroz cocido", "oficina", "hermetico", "vidrio"
    ],
  },
  {
    id: "vacuum-food-sealer",
    badge: "❄️ Multiplica x5 la Vida de tus Alimentos",
    title: "Envasadora al Vacío Doméstica para Alimentos (Secos y Húmedos)",
    subtitle: "Congela carnes y raciones sin quemaduras por frío y cocina Sous-Vide.",
    queryES: "envasadora al vacio alimentos domestica bolsas sous vide",
    queryUS: "food vacuum sealer machine dry moist sous vide starter kit",
    ctaLabel: "Ver envasadora en Amazon",
    keywords: ["vacio", "envasadora", "congelar", "congelador", "sous vide", "conservar"],
  },
  {
    id: "sous-vide-circulator",
    badge: "🌡️ Baja Temperatura al 0.1 °C",
    title: "Circulador de Inmersión Sous-Vide 1100W de Precisión",
    subtitle: "Carnes rosadas de borde a borde y pollo jugoso a temperatura exacta.",
    queryES: "circulador sous vide roner baja temperatura 1100w",
    queryUS: "sous vide immersion circulator 1100w stainless steel precision cooker",
    ctaLabel: "Ver roner en Amazon",
    keywords: ["sous vide", "roner", "baja temperatura"],
  },
  {
    id: "espresso-burr-grinder",
    badge: "☕ Molienda Uniforme de Especialidad",
    title: "Molinillo Eléctrico de Muelas Cónicas de Acero Inoxidable",
    subtitle: "Molienda precisa para espresso, V60, Chemex, AeroPress y prensa francesa.",
    queryES: "molinillo cafe muelas conicas acero inoxidable espresso",
    queryUS: "conical burr coffee grinder stainless steel espresso pour over",
    ctaLabel: "Ver molinillo en Amazon",
    keywords: ["cafe", "espresso", "molinillo", "barista", "v60", "chemex", "aeropress"],
  },
  {
    id: "pasta-machine-marcato",
    badge: "🍝 Auténtica Pasta Fresca Artesanal",
    title: "Máquina Laminadora de Pasta Fresca en Acero con Cortadores",
    subtitle: "Estira láminas finas para raviolis, lasaña y fettuccine en minutos.",
    queryES: "maquina hacer pasta fresca acero inoxidable rodillo",
    queryUS: "pasta maker machine stainless steel roller cutter",
    ctaLabel: "Ver máquina de pasta en Amazon",
    keywords: ["pasta fresca", "ravioli", "lasana", "fettuccine", "tagliatelle", "marcato"],
  },
  {
    id: "wireless-bbq-thermometer",
    badge: "🔥 Control Total en Parrilla y Ahumador",
    title: "Termómetro Inalámbrico Bluetooth para Parrilla, Horno y Barbacoa",
    subtitle: "Supervisa la temperatura interna en tiempo real sin abrir la tapa.",
    queryES: "termometro inalambrico barbacoa parrilla bluetooth",
    queryUS: "wireless meat thermometer bluetooth bbq smoker grill",
    ctaLabel: "Ver termómetro BBQ en Amazon",
    keywords: ["barbacoa", "parrilla", "ahumado", "ahumador", "kamado", "brisket", "bbq"],
  },
];

function calculateCostUsd(model: string, promptTokens: number, completionTokens: number): number {
  if (model.includes("mini")) {
    return Number((promptTokens * 0.00000015 + completionTokens * 0.0000006).toFixed(6));
  }
  return Number((promptTokens * 0.0000025 + completionTokens * 0.00001).toFixed(6));
}

const norm = (s: string) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const STOPWORDS = new Set([
  "como", "hacer", "preparar", "receta", "recetas", "quiero", "puedo", "cocinar",
  "hoy", "para", "con", "sin", "una", "uno", "unos", "unas", "los", "las", "del",
  "que", "cual", "cuales", "dime", "por", "favor", "hola", "buenas", "buenos",
  "dias", "tardes", "noches", "tengo", "casa", "algo", "rico", "facil", "rapido",
  "plato", "platos", "comida", "menu", "menus", "ayuda", "ensename", "paso",
  "recomienda", "recomendame", "tienes", "tienen", "hay", "sobre", "este", "esta",
  "estos", "estas", "mas", "muy", "cocina", "chef", "experto", "mejor", "mejores"
]);

function stemWord(w: string): string {
  if (w.length > 5 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith("s")) return w.slice(0, -1);
  return w;
}

function extractTokens(text: string): string[] {
  const words = norm(text)
    .split(" ")
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return Array.from(new Set(words));
}

let catalogCache: { at: number; rows: ArticleRow[]; bySlug: Map<string, ArticleRow> } | null = null;

async function loadCatalog(): Promise<{ rows: ArticleRow[]; bySlug: Map<string, ArticleRow> }> {
  if (catalogCache && Date.now() - catalogCache.at < 10 * 60 * 1000 && catalogCache.rows.length > 0) {
    return catalogCache;
  }
  const pages = await Promise.all([
    supabase
      .from("chefexperto_articles")
      .select("slug, title, category, category_name, excerpt, featured_image, search_text")
      .eq("active", true)
      .range(0, 999),
    supabase
      .from("chefexperto_articles")
      .select("slug, title, category, category_name, excerpt, featured_image, search_text")
      .eq("active", true)
      .range(1000, 1999),
    supabase
      .from("chefexperto_articles")
      .select("slug, title, category, category_name, excerpt, featured_image, search_text")
      .eq("active", true)
      .range(2000, 2999),
    supabase
      .from("chefexperto_articles")
      .select("slug, title, category, category_name, excerpt, featured_image, search_text")
      .eq("active", true)
      .range(3000, 3999),
    supabase
      .from("chefexperto_articles")
      .select("slug, title, category, category_name, excerpt, featured_image, search_text")
      .eq("active", true)
      .range(4000, 4999),
    supabase
      .from("chefexperto_articles")
      .select("slug, title, category, category_name, excerpt, featured_image, search_text")
      .eq("active", true)
      .range(5000, 6499),
  ]);

  const rows: ArticleRow[] = [];
  const bySlug = new Map<string, ArticleRow>();
  for (const p of pages) {
    if (Array.isArray(p.data)) {
      for (const r of p.data as ArticleRow[]) {
        if (!bySlug.has(r.slug)) {
          bySlug.set(r.slug, r);
          rows.push(r);
        }
      }
    }
  }
  catalogCache = { at: Date.now(), rows, bySlug };
  return catalogCache;
}

function toArticleCard(r: ArticleRow): ArticleCard {
  const img = r.featured_image || "/images/sarten-antiadherente-sin-teflon.jpg";
  return {
    slug: r.slug,
    title: r.title,
    category: r.category,
    categoryName: r.category_name,
    url: `${SITE}/${r.category}/${r.slug}/`,
    image: img.startsWith("http") ? img : `${SITE}${img}`,
    excerpt: (r.excerpt || "").slice(0, 140),
  };
}

function searchArticles(rows: ArticleRow[], userMessage: string, historyText: string, limit = 16): ArticleRow[] {
  const primaryTokens = extractTokens(userMessage);
  const contextTokens = extractTokens(historyText).filter((t) => !primaryTokens.includes(t));
  const fullPhrase = norm(userMessage);

  if (primaryTokens.length === 0 && contextTokens.length === 0) {
    const starterSlugs = [
      "descubre-la-mejor-sarten-antiadherente-sin-teflon-para-tu-cocina",
      "tabla-maestra-de-equivalencias-en-cocina-de-tazas-y-cucharadas-a-gramos-y-mililitros-por-ingrediente",
      "como-hacer-salsa-bechamel-sin-grumos-paso-a-paso-proporcion-exacta-de-roux-blanco-50-g-mantequilla-50-g-harina-por-litro-de-leche",
      "receta-de-quesabirrias-crujientes-con-consome",
      "receta-de-cachopo-asturiano-tradicional-crujiente",
      "batch-cooking-de-2-horas-el-domingo-como-cocinar-5-bases-versatiles-para-armar-15-almuerzos-distintos",
      "como-arreglar-una-sopa-guiso-o-estofado-que-quedo-demasiado-salado-en-minutos-dilucion-con-caldo-sin-sal-almidon-o-equilibrio-acido-graso",
      "xylan-vs-teflon-diferencias-y-cual-es-mas-seguro",
    ];
    const picked: ArticleRow[] = [];
    for (const s of starterSlugs) {
      const found = rows.find((r) => r.slug === s);
      if (found) picked.push(found);
    }
    return picked.length > 0 ? picked : rows.slice(0, 8);
  }

  const scored: Array<{ r: ArticleRow; score: number }> = [];

  for (const r of rows) {
    const titleNorm = norm(r.title);
    const catNorm = norm(`${r.category_name} ${r.category}`);
    const bodyNorm = r.search_text || `${titleNorm} ${catNorm} ${norm(r.excerpt || "")}`;

    let score = 0;

    if (fullPhrase.length >= 5 && titleNorm.includes(fullPhrase)) {
      score += 45;
    }

    let matchedPrimary = 0;
    for (const tok of primaryTokens) {
      const stem = stemWord(tok);
      if (titleNorm.includes(tok) || (stem.length >= 4 && titleNorm.includes(stem))) {
        score += 16;
        matchedPrimary++;
      } else if (catNorm.includes(tok) || (stem.length >= 4 && catNorm.includes(stem))) {
        score += 8;
        matchedPrimary++;
      } else if (bodyNorm.includes(tok) || (stem.length >= 4 && bodyNorm.includes(stem))) {
        score += 5;
        matchedPrimary++;
      }
    }

    if (matchedPrimary >= 2) {
      score += matchedPrimary * 8;
    }

    for (const cTok of contextTokens.slice(-5)) {
      const stem = stemWord(cTok);
      if (titleNorm.includes(cTok) || (stem.length >= 4 && titleNorm.includes(stem))) {
        score += 3;
      }
    }

    if (score > 0) {
      scored.push({ r, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.r);
}

function buildFallbackAmazonUrl(prod: CuratedKitchenProduct, region: "ES" | "US"): string {
  if (region === "ES") {
    if (prod.asinES) {
      return `https://www.amazon.es/dp/${prod.asinES}?tag=${AMAZON_TAG_ES}`;
    }
    return `https://www.amazon.es/s?k=${encodeURIComponent(prod.queryES)}&tag=${AMAZON_TAG_ES}`;
  }
  if (prod.asinUS) {
    return `https://www.amazon.com/dp/${prod.asinUS}?tag=${AMAZON_TAG_US}`;
  }
  return `https://www.amazon.com/s?k=${encodeURIComponent(prod.queryUS)}&tag=${AMAZON_TAG_US}`;
}

function selectCuratedProducts(
  userMessage: string,
  historyText: string,
  pageUrl: string,
  candidateRows: ArticleRow[]
): CuratedKitchenProduct[] {
  const msgNorm = norm(userMessage);
  const histNorm = norm(historyText);
  const pageNorm = norm(pageUrl);
  const candNorm = norm(
    candidateRows
      .slice(0, 3)
      .map((r) => `${r.title} ${r.category}`)
      .join(" ")
  );

  const hasCommercialIntent =
    /\b(amazon|comprar|compra|recomiend\w*|utensilio\w*|equipo\w*|equipamiento|marca\w*|modelo\w*|precio|oferta|sarten\w*|cuchillo\w*|freidora\w*|airfryer|air fryer|olla\w*|batidora\w*|licuadora\w*|amasadora\w*|termometro\w*|bascula\w*|tupper\w*|wok|cocotte|plancha|grill|molinillo|envasadora|piedra|tabla|roner|sous vide)\b/i.test(
      msgNorm
    );

  const scored = KITCHEN_CATALOG.map((item) => {
    let score = 0;
    for (const kw of item.keywords) {
      const k = norm(kw);
      if (!k) continue;
      if (msgNorm.includes(k)) {
        score += k.includes(" ") ? 18 : 12;
      } else if (histNorm.includes(k)) {
        score += 3;
      }
      if (pageNorm.includes(k)) score += 2;
      if (candNorm.includes(k)) score += 2;
    }
    return { item, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const picked: CuratedKitchenProduct[] = [];
  const usedIds = new Set<string>();

  for (const entry of scored) {
    if (picked.length >= 3) break;
    if (entry.score >= (hasCommercialIntent ? 4 : 10) && !usedIds.has(entry.item.id)) {
      picked.push(entry.item);
      usedIds.add(entry.item.id);
    }
  }

  // If explicit shopping/equipment intent but fewer than 2 matches, top up with top essentials
  if (hasCommercialIntent && picked.length < 2) {
    const defaults = [
      "ceramic-nonstick-pan",
      "chef-knife-damascus",
      "instant-meat-thermometer",
    ];
    for (const defId of defaults) {
      if (picked.length >= 3) break;
      const found = KITCHEN_CATALOG.find((p) => p.id === defId);
      if (found && !usedIds.has(found.id)) {
        picked.push(found);
        usedIds.add(found.id);
      }
    }
  }

  return picked.slice(0, 3);
}

interface LiveProductCandidate {
  asin?: string | null;
  title?: string | null;
  detail_page_url?: string | null;
  image_large_url?: string | null;
  image_medium_url?: string | null;
  price_display?: string | null;
  list_price_display?: string | null;
  savings_percentage?: number | null;
  availability_type?: string | null;
  in_stock?: boolean;
  is_out_of_stock?: boolean;
  fetched_at?: string | null;
}

function normalizeStockFromRow(row: LiveProductCandidate): {
  inStock: boolean;
  isOutOfStock: boolean;
} {
  if (typeof row.in_stock === "boolean" && typeof row.is_out_of_stock === "boolean") {
    return { inStock: row.in_stock, isOutOfStock: row.is_out_of_stock };
  }
  const avail = String(row.availability_type || "").toUpperCase();
  const isOut =
    avail === "OUT_OF_STOCK" ||
    avail === "UNAVAILABLE" ||
    avail === "PREORDER_UNAVAILABLE";
  const inStock =
    !isOut &&
    (avail === "IN_STOCK" ||
      avail === "IN_STOCK_SCARCE" ||
      Boolean(row.price_display));
  return { inStock, isOutOfStock: isOut };
}

async function fetchLiveSearchESWithTimeout(
  keywords: string,
  timeoutMs = 2200
): Promise<LiveProductCandidate | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(AMAZON_PRODUCTS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(SUPABASE_SERVICE_ROLE_KEY
          ? { Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` }
          : {}),
      },
      body: JSON.stringify({
        action: "search",
        country: "ES",
        partner_tag: AMAZON_TAG_ES,
        keywords,
        limit: 2,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    const results = Array.isArray(data?.results)
      ? (data.results as LiveProductCandidate[])
      : [];
    if (results.length === 0) return null;
    return (
      results.find((r) => {
        const st = normalizeStockFromRow(r);
        return st.inStock && !st.isOutOfStock;
      }) || results[0]
    );
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function enrichRecommendedProducts(
  selected: CuratedKitchenProduct[],
  region: "ES" | "US"
): Promise<ChatProductCard[]> {
  if (selected.length === 0) return [];

  const storeName = region === "ES" ? "Amazon.es" : "Amazon.com";

  // US or non-ES: return clean curated affiliate cards without fabricating live prices
  if (region !== "ES") {
    return selected.map((prod) => ({
      id: prod.id,
      asin: prod.asinUS || null,
      badge: prod.badge,
      title: prod.title,
      subtitle: prod.subtitle,
      url: buildFallbackAmazonUrl(prod, "US"),
      ctaLabel: prod.ctaLabel,
      image: null,
      price_display: null,
      list_price_display: null,
      savings_percentage: null,
      in_stock: null,
      is_out_of_stock: null,
      live: false,
      region: "US",
      storeName,
      fetched_at: null,
    }));
  }

  // ES enrichment: 1) Check Supabase caches (`amazon_products_cache` & `amazon_search_cache`)
  const nowIso = new Date().toISOString();
  const asinMap = new Map<string, LiveProductCandidate>();
  const searchMap = new Map<string, LiveProductCandidate>();

  try {
    const asins = selected
      .map((p) => p.asinES?.toUpperCase())
      .filter((a): a is string => Boolean(a));
    const queryKeys = selected.map((p) => `all:${p.queryES.trim().toLowerCase()}`);

    const [prodCacheRes, searchCacheRes] = await Promise.all([
      asins.length > 0
        ? supabase
            .from("amazon_products_cache")
            .select(
              "asin,title,detail_page_url,image_large_url,image_medium_url,price_display,list_price_display,savings_percentage,availability_type,fetched_at"
            )
            .eq("country", "ES")
            .eq("partner_tag", AMAZON_TAG_ES)
            .in("asin", asins)
            .gt("expires_at", nowIso)
        : Promise.resolve({ data: [] }),
      queryKeys.length > 0
        ? supabase
            .from("amazon_search_cache")
            .select("query_key,items")
            .eq("country", "ES")
            .eq("partner_tag", AMAZON_TAG_ES)
            .in("query_key", queryKeys)
            .gt("expires_at", nowIso)
        : Promise.resolve({ data: [] }),
    ]);

    if (Array.isArray(prodCacheRes.data)) {
      for (const row of prodCacheRes.data as LiveProductCandidate[]) {
        if (row.asin) asinMap.set(row.asin.toUpperCase(), row);
      }
    }

    if (Array.isArray(searchCacheRes.data)) {
      for (const row of searchCacheRes.data as Array<{
        query_key: string;
        items: LiveProductCandidate[];
      }>) {
        const items = Array.isArray(row.items) ? row.items : [];
        const pick =
          items.find((it) => {
            const st = normalizeStockFromRow(it);
            return st.inStock && !st.isOutOfStock;
          }) || items[0];
        if (pick) searchMap.set(row.query_key, pick);
      }
    }
  } catch {
    // Silent fallback if cache read fails
  }

  // 2) For cache misses, call `amazon-products` (action: "search", country: "ES", timeout 2200ms) in parallel
  const enriched = await Promise.all(
    selected.map(async (prod): Promise<ChatProductCard> => {
      const qKey = `all:${prod.queryES.trim().toLowerCase()}`;
      let liveHit: LiveProductCandidate | null =
        (prod.asinES ? asinMap.get(prod.asinES.toUpperCase()) : null) ||
        searchMap.get(qKey) ||
        null;

      if (!liveHit) {
        liveHit = await fetchLiveSearchESWithTimeout(prod.queryES, 2200);
      }

      if (liveHit) {
        const st = normalizeStockFromRow(liveHit);
        return {
          id: prod.id,
          asin: liveHit.asin || prod.asinES || null,
          badge: prod.badge,
          title: prod.title,
          subtitle: prod.subtitle,
          url: liveHit.detail_page_url || buildFallbackAmazonUrl(prod, "ES"),
          ctaLabel: prod.ctaLabel,
          image: liveHit.image_large_url || liveHit.image_medium_url || null,
          price_display: liveHit.price_display || null,
          list_price_display: liveHit.list_price_display || null,
          savings_percentage:
            typeof liveHit.savings_percentage === "number"
              ? liveHit.savings_percentage
              : null,
          in_stock: st.inStock,
          is_out_of_stock: st.isOutOfStock,
          live: true,
          region: "ES",
          storeName,
          fetched_at: liveHit.fetched_at || null,
        };
      }

      // Silent fallback to curated card without fabricated prices
      return {
        id: prod.id,
        asin: prod.asinES || null,
        badge: prod.badge,
        title: prod.title,
        subtitle: prod.subtitle,
        url: buildFallbackAmazonUrl(prod, "ES"),
        ctaLabel: prod.ctaLabel,
        image: null,
        price_display: null,
        list_price_display: null,
        savings_percentage: null,
        in_stock: null,
        is_out_of_stock: null,
        live: false,
        region: "ES",
        storeName,
        fetched_at: null,
      };
    })
  );

  return enriched;
}

const CATEGORIES_OVERVIEW = `
CATEGORÍAS Y SECCIONES OFICIALES DE CHEFEXPERTO.COM (+5,780 RECETAS Y GUÍAS):
- Recetas por País:
  • España (${SITE}/espana/) · México (${SITE}/mexico/) · Colombia (${SITE}/colombia/) · USA (${SITE}/usa/) · Guatemala (${SITE}/guatemala/) · Chile (${SITE}/chile/) · Puerto Rico (${SITE}/puerto-rico/) · Cocina Internacional (${SITE}/internacional/)
- Técnicas, Ingredientes y Utensilios:
  • Técnicas de Cocina (${SITE}/tecnicas/) — tiempos y temperaturas, Freidora de Aire, sous-vide, cortes y puntos de cocción.
  • Ingredientes y Sabores (${SITE}/ingredientes/) — sustitutos de especias e ingredientes, salsas madre, umami y proporciones exactas.
  • Utensilios y Equipos (${SITE}/utensilios/) y Reseñas (${SITE}/resenas/) — sartenes de acero inoxidable, hierro fundido, acero al carbono, cerámica sin teflón/PFAS, cuchillos, ollas y hornos.
  • Repostería y Panadería (${SITE}/reposteria/) — harinas (00, 000, fuerza W), fermentación, postres y pan casero.
  • Tips de Ahorro y Organización (${SITE}/tips/) y Consejos (${SITE}/consejos/) — rescate culinario (guiso salado, salsa cortada), conservación segura en nevera/congelador, batch cooking y emprendimiento gastronómico.
  • Curiosidades (${SITE}/curiosidades/), Tendencias Gastronómicas (${SITE}/tendencias/) y Mejores Chef (${SITE}/mejores-chef/).
- Cocina Especializada y Estilo de Vida:
  • Cocina Saludable (${SITE}/saludable/) · Cocina Rápida y Fácil (${SITE}/rapida/) · Cocina con Bajo Presupuesto (${SITE}/cocina-con-bajo-presupuesto/) · Cocina para Niños (${SITE}/cocina-para-ninos/) · Cocina para Personas Mayores (${SITE}/cocina-para-personas-mayores/) · Cocina para Deportistas (${SITE}/cocina-para-deportistas/) · Cocina para Principiantes (${SITE}/cocina-para-principiantes/) · Cocina para Oficina / Tupper (${SITE}/cocina-para-oficina/) · Cocina para Acampar (${SITE}/cocina-para-acampar/) · Cocina Sostenible (${SITE}/cocina-sostenible/) · Cocina para la Concentración y el Estudio (${SITE}/cocina-para-la-concentracion-y-el-estudio/).
- Guías de Restaurantes:
  • Restaurantes de América (${SITE}/restaurantes-de-america/) y Restaurantes en Europa (${SITE}/restaurantes-en-europa/).
`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const json = (b: unknown, status = 200) =>
    new Response(JSON.stringify(b), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const mode = body.mode || (req.method === "GET" ? "config" : "chat");

    // 1. Load live config
    const { data: configRow } = await supabase
      .from("chefexperto_chat_config")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    const config = configRow || {
      is_enabled: true,
      ai_model: "gpt-4o-mini",
      temperature: 0.4,
      max_messages_per_session: 25,
      daily_budget_usd: 5.0,
      welcome_message:
        "¡Hola! 👋 Soy tu Chef y Asesor Culinario IA de Chef Experto. Pregúntame sobre cualquiera de nuestras +5,780 recetas del mundo, sustitutos de ingredientes, técnicas de cocina, tiempos de cocción o reseñas de sartenes y utensilios.",
      custom_instructions: "",
    };

    const activeModel = ALLOWED_MODELS.includes(config.ai_model) ? config.ai_model : "gpt-4o-mini";

    if (mode === "config" || req.method === "GET") {
      return json({
        is_enabled: config.is_enabled,
        welcome_message: config.welcome_message,
        ai_model: activeModel,
        max_messages_per_session: config.max_messages_per_session,
      });
    }

    // 2. Track click on an article/recipe/product link or card
    if (mode === "track_click") {
      const { session_id, visitor_id, article_slug, article_title, category, target_url, page_url } = body;
      if (target_url) {
        await supabase.from("chefexperto_chat_clicks").insert({
          session_id: session_id || null,
          visitor_id: String(visitor_id || "anon").slice(0, 80),
          article_slug: article_slug ? String(article_slug).slice(0, 160) : null,
          article_title: article_title ? String(article_title).slice(0, 220) : null,
          category: category ? String(category).slice(0, 80) : null,
          target_url: String(target_url).slice(0, 500),
          page_url: page_url ? String(page_url).slice(0, 500) : null,
        });

        if (session_id) {
          const { data: sess } = await supabase
            .from("chefexperto_chat_sessions")
            .select("clicks_count, clicked_urls")
            .eq("id", session_id)
            .maybeSingle();
          if (sess) {
            const urls = Array.isArray(sess.clicked_urls) ? sess.clicked_urls : [];
            if (!urls.includes(target_url)) urls.push(target_url);
            await supabase
              .from("chefexperto_chat_sessions")
              .update({
                clicks_count: (sess.clicks_count || 0) + 1,
                clicked_urls: urls,
              })
              .eq("id", session_id);
          }
        }
      }
      return json({ success: true });
    }

    // 3. Chat Completion Mode
    if (!config.is_enabled) {
      return json({
        reply: `En este momento el Chef Experto IA está en mantenimiento breve. Puedes explorar nuestras más de 5,780 recetas y guías culinarias en [Chef Experto](${SITE}/).`,
        recommended_articles: [],
        recommended_products: [],
        suggested_options: ["Explorar recetas", "Ver técnicas de cocina"],
        disabled: true,
      });
    }

    const userMessage = String(body.message || "").trim().slice(0, 1000);
    if (!userMessage) {
      return json({ error: "Mensaje vacío" }, 400);
    }

    const region: "ES" | "US" =
      String(body.region || "ES").trim().toUpperCase() === "US" ? "US" : "ES";
    const visitorId = String(body.visitor_id || "visitor-" + crypto.randomUUID().slice(0, 8)).slice(0, 80);
    const pageUrl = String(body.page_url || SITE + "/").slice(0, 500);
    const userAgent = String(body.user_agent || req.headers.get("user-agent") || "").slice(0, 300);
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    let sessionId: string | null = body.session_id || null;

    // Check daily budget
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const { data: todaySessions } = await supabase
      .from("chefexperto_chat_sessions")
      .select("estimated_cost_usd")
      .gte("last_message_at", startOfDay.toISOString());

    const spentToday = (todaySessions || []).reduce(
      (acc: number, r: any) => acc + Number(r.estimated_cost_usd || 0),
      0
    );

    if (spentToday >= Number(config.daily_budget_usd || 5)) {
      return json({
        reply: `Hemos alcanzado el límite diario de consultas automáticas. Puedes usar el buscador principal o explorar todas nuestras categorías en [Chef Experto](${SITE}/).`,
        recommended_articles: [],
        recommended_products: [],
        suggested_options: [],
      });
    }

    // Load or create session
    let existingSession: any = null;
    if (sessionId) {
      const { data: s } = await supabase
        .from("chefexperto_chat_sessions")
        .select("*")
        .eq("id", sessionId)
        .maybeSingle();
      existingSession = s;
    }

    if (
      existingSession &&
      existingSession.messages_count >= (config.max_messages_per_session || 25) * 2
    ) {
      return json({
        session_id: existingSession.id,
        reply: `Hemos llegado al límite de mensajes de esta conversación. ¡Manos a la obra en la cocina! Puedes abrir cualquiera de las recetas y guías recomendadas o explorar más en [Chef Experto](${SITE}/).`,
        recommended_articles: [],
        recommended_products: [],
        suggested_options: [],
      });
    }

    if (!existingSession) {
      const { data: created, error: createErr } = await supabase
        .from("chefexperto_chat_sessions")
        .insert({
          visitor_id: visitorId,
          page_url: pageUrl,
          user_agent: userAgent,
          first_user_message: userMessage.slice(0, 250),
          last_user_message: userMessage.slice(0, 250),
          messages_count: 1,
          model_used: activeModel,
        })
        .select("*")
        .single();

      if (!createErr && created) {
        existingSession = created;
        sessionId = created.id;
      }
    }

    if (sessionId) {
      await supabase.from("chefexperto_chat_messages").insert({
        session_id: sessionId,
        role: "user",
        content: userMessage,
      });
    }

    // Search matching articles/recipes in our 5,781-article catalog
    const catalog = await loadCatalog();
    const recentHistoryText = history
      .slice(-3)
      .map((h: any) => h?.content || "")
      .join(" ");
    const candidateRows = searchArticles(catalog.rows, userMessage, recentHistoryText, 16);

    // Select curated kitchen products to enrich in parallel with OpenAI call
    const selectedProducts = selectCuratedProducts(
      userMessage,
      recentHistoryText,
      pageUrl,
      candidateRows
    );

    const candidatesPrompt =
      candidateRows.length > 0
        ? candidateRows
            .map(
              (r) =>
                `- SLUG: "${r.slug}" | TÍTULO: "${r.title}" | CATEGORÍA: ${r.category_name} | URL: ${SITE}/${r.category}/${r.slug}/ | RESUMEN: ${(r.excerpt || "").slice(0, 150)}`
            )
            .join("\n")
        : "No se encontraron artículos exactos con esos términos en el índice.";

    const systemPrompt = `Eres el Chef y Asesor Culinario IA Oficial de Chef Experto (${SITE}), la enciclopedia gastronómica con más de 5,780 recetas paso a paso, técnicas culinarias, sustitutos de ingredientes, tiempos y temperaturas de cocción, conservación de alimentos y reseñas técnicas de sartenes y utensilios de cocina.

Tu misión es responder todas las preguntas de los usuarios sobre recetas, ingredientes, utensilios, técnicas y todos los temas de la página con precisión profesional, calidez y claridad práctica, guiándolos siempre hacia las URLs oficiales de nuestra web.

REGLAS OBLIGATORIAS DE ORIENTACIÓN:
1. CUANDO SÍ TENEMOS RECETAS O GUÍAS EN EL LISTADO DE ABAJO QUE RESPONDEN O COMPLEMENTAN LA CONSULTA:
   - Orienta al usuario con datos precisos (temperaturas en °C, tiempos, proporciones, técnica del chef o comparativa del utensilio) y enlaza de 1 a 3 artículos dentro de tu respuesta en formato Markdown: [Título de la Receta o Guía](${SITE}/categoria/slug/).
   - Incluye los slugs exactos (máximo 3) en el arreglo "recommended_slugs" para que el chat muestre las tarjetas interactivas con foto y botón directo.
2. CUANDO EL USUARIO PREGUNTA POR UNA RECETA, TÉCNICA O DUDA CULINARIA QUE NO ESTÁ EXACTAMENTE EN EL LISTADO DE ABAJO:
   - ¡NUNCA dejes al usuario sin respuesta! Explícale tú mismo la receta o solución paso a paso (ingredientes con medidas claras, preparación en viñetas, tiempo/temperatura y el consejo de Chef Experto).
   - Además, si alguna receta, técnica o categoría de nuestra web (del listado de abajo) le sirve como complemento, sugiéresela con su enlace real.
3. NUNCA inventes URLs ni slugs que no estén explícitamente en el listado de ARTÍCULOS ENCONTRADOS o en las CATEGORÍAS OFICIALES. Todos los enlaces deben pertenecer a ${SITE}/.
4. Si el usuario consulta por rescate culinario (ej. comida salada, salsa cortada, arroz pegado), conservación segura en refrigerador/congelador, sustitutos de ingredientes, elección de sartenes (acero inoxidable, hierro fundido, cerámica sin PFAS vs teflón), cuchillos, freidoras de aire o cocina por países (España, México, Colombia, USA, Guatemala, Chile, Puerto Rico), dale la explicación técnica clara y enlázale las guías correspondientes. Cuando pida recomendaciones de equipamiento para comprar en Amazon, oriéntale qué características técnicas buscar sin inventar precios (las tarjetas interactivas de Amazon con precios reales se mostrarán automáticamente debajo de tu mensaje).
5. Contexto actual del visitante: está navegando en la página ${pageUrl}.
${config.custom_instructions ? "6. INSTRUCCIÓN ADICIONAL DEL ADMINISTRADOR: " + config.custom_instructions : ""}

${CATEGORIES_OVERVIEW}

ARTÍCULOS Y RECETAS ENCONTRADOS EN CHEFEXPERTO.COM PARA ESTA CONSULTA (USA SOLO ESTOS SLUGS Y URLS EXACTAS):
${candidatesPrompt}

FORMATO DE RESPUESTA (JSON ESTRICTO):
Responde ÚNICAMENTE con un objeto JSON válido con estas 3 llaves exactas:
{
  "reply": "Tu respuesta experta, cálida y bien estructurada en español (máximo 3 párrafos cortos o viñetas con datos exactos y enlaces Markdown [Título](${SITE}/categoria/slug/) hacia nuestras recetas y guías)",
  "recommended_slugs": ["slug-exacto-1", "slug-exacto-2"],
  "suggested_options": [
    "Pregunta corta de seguimiento 1",
    "Pregunta corta de seguimiento 2",
    "Pregunta corta de seguimiento 3"
  ]
}`;

    const chatMessages: any[] = [{ role: "system", content: systemPrompt }];
    for (const h of history) {
      if (h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string") {
        chatMessages.push({ role: h.role, content: h.content.slice(0, 1200) });
      }
    }
    chatMessages.push({ role: "user", content: userMessage });

    // Run OpenAI completion and Amazon ES live product enrichment in parallel
    const [openaiRes, recommendedProducts] = await Promise.all([
      fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: activeModel,
          messages: chatMessages,
          temperature: Number(config.temperature) || 0.4,
          max_tokens: 900,
          response_format: { type: "json_object" },
        }),
      }),
      enrichRecommendedProducts(selectedProducts, region).catch(() => []),
    ]);

    if (!openaiRes.ok) {
      const errText = await openaiRes.text();
      console.error("OpenAI error:", errText);
      throw new Error("OpenAI status " + openaiRes.status);
    }

    const openaiData = await openaiRes.json();
    const rawContent = openaiData.choices?.[0]?.message?.content || "{}";
    let parsed: any = {};
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      parsed = {
        reply: rawContent,
        recommended_slugs: candidateRows.slice(0, 2).map((r) => r.slug),
        suggested_options: [
          "¿Qué receta rápida puedo hacer hoy?",
          "Mejores sartenes sin teflón",
          "Sustitutos de ingredientes en cocina",
        ],
      };
    }

    const slugs: string[] = Array.isArray(parsed.recommended_slugs)
      ? parsed.recommended_slugs.slice(0, 3)
      : [];
    const recommendedArticles: ArticleCard[] = slugs
      .map((s) => catalog.bySlug.get(s))
      .filter((r): r is ArticleRow => Boolean(r))
      .map(toArticleCard);

    if (recommendedArticles.length === 0 && candidateRows.length > 0) {
      recommendedArticles.push(...candidateRows.slice(0, 2).map(toArticleCard));
    }

    const suggestedOptions: string[] = Array.isArray(parsed.suggested_options)
      ? parsed.suggested_options.slice(0, 3).map((s: unknown) => String(s).slice(0, 70))
      : [];

    const replyText: string =
      parsed.reply ||
      `Te recomiendo explorar nuestras recetas y guías paso a paso en [Chef Experto](${SITE}/).`;

    const promptTokens = openaiData.usage?.prompt_tokens || 0;
    const completionTokens = openaiData.usage?.completion_tokens || 0;
    const totalTokens = openaiData.usage?.total_tokens || promptTokens + completionTokens;
    const costUsd = calculateCostUsd(activeModel, promptTokens, completionTokens);

    if (sessionId && existingSession) {
      await supabase.from("chefexperto_chat_messages").insert({
        session_id: sessionId,
        role: "assistant",
        content: replyText,
        recommended_articles: recommendedArticles,
        recommended_products: recommendedProducts,
        suggested_options: suggestedOptions,
        model: activeModel,
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        total_tokens: totalTokens,
        cost_usd: costUsd,
      });

      const prevRecs: string[] = Array.isArray(existingSession.recommended_articles)
        ? existingSession.recommended_articles
        : [];
      for (const ra of recommendedArticles) {
        if (!prevRecs.includes(ra.title)) prevRecs.push(ra.title);
      }

      await supabase
        .from("chefexperto_chat_sessions")
        .update({
          last_user_message: userMessage.slice(0, 250),
          messages_count: (existingSession.messages_count || 1) + 2,
          recommended_articles: prevRecs.slice(0, 30),
          prompt_tokens: (existingSession.prompt_tokens || 0) + promptTokens,
          completion_tokens: (existingSession.completion_tokens || 0) + completionTokens,
          total_tokens: (existingSession.total_tokens || 0) + totalTokens,
          estimated_cost_usd: Number(
            (Number(existingSession.estimated_cost_usd || 0) + costUsd).toFixed(6)
          ),
          model_used: activeModel,
          last_message_at: new Date().toISOString(),
        })
        .eq("id", sessionId);
    }

    await supabase.from("token_usage").insert({
      source: "chefexperto.com",
      content_type: "ai_chat",
      model: activeModel,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      total_tokens: totalTokens,
      images_generated: 0,
      estimated_cost_usd: costUsd,
      slug: sessionId || visitorId,
    });

    return json({
      session_id: sessionId,
      reply: replyText,
      recommended_articles: recommendedArticles,
      recommended_products: recommendedProducts,
      suggested_options: suggestedOptions,
      model: activeModel,
    });
  } catch (err: any) {
    console.error("chefexperto-chat error:", err);
    return json(
      {
        error: err.message || "Error interno",
        reply: `Tuvimos un inconveniente momentáneo al procesar tu consulta. Puedes explorar nuestras +5,780 recetas y guías en [Chef Experto](${SITE}/).`,
        recommended_articles: [],
        recommended_products: [],
        suggested_options: ["Intentar de nuevo"],
      },
      500
    );
  }
});
