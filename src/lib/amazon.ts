export const AMAZON_TAG_US = "chefexperto-20";
export const AMAZON_TAG_ES = "chefexperto-21";

export type AmazonStoreRegion = "ES" | "US";

export type AmazonCulinaryCategoryType =
  | "pan"
  | "appliance"
  | "knife"
  | "scale"
  | "storage"
  | "baking";

export interface AmazonProductRecommendation {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  features: string[];
  categoryType: AmazonCulinaryCategoryType;
  /** Direct ASIN on Amazon.com if fixed product */
  asinUS?: string;
  /** Direct ASIN on Amazon.es if fixed product */
  asinES?: string;
  /** Search query fallback or primary dynamic search on Amazon.com */
  queryUS: string;
  /** Search query fallback or primary dynamic search on Amazon.es */
  queryES: string;
  ctaLabel: string;
}

/**
 * Generates an official Amazon Affiliate link with automatic geolocation store support:
 * - Spain & Europe (ES): amazon.es with tag=chefexperto-21
 * - USA & Latin America (US): amazon.com with tag=chefexperto-20
 */
export function buildAmazonUrl(
  product: AmazonProductRecommendation,
  region: AmazonStoreRegion
): string {
  if (region === "ES") {
    if (product.asinES) {
      return `https://www.amazon.es/dp/${product.asinES}?tag=${AMAZON_TAG_ES}`;
    }
    const q = encodeURIComponent(product.queryES);
    return `https://www.amazon.es/s?k=${q}&tag=${AMAZON_TAG_ES}`;
  }

  if (product.asinUS) {
    return `https://www.amazon.com/dp/${product.asinUS}?tag=${AMAZON_TAG_US}`;
  }
  const q = encodeURIComponent(product.queryUS);
  return `https://www.amazon.com/s?k=${q}&tag=${AMAZON_TAG_US}`;
}

/**
 * Detects whether the user is browsing from Spain/Europe or Americas
 * based on browser timezone and language locale.
 */
export function detectUserAmazonRegion(): AmazonStoreRegion {
  if (typeof window === "undefined") {
    return "ES";
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const lang = (navigator.language || "").toLowerCase();

    if (
      tz === "Europe/Madrid" ||
      tz === "Atlantic/Canary" ||
      tz === "Europe/Ceuta" ||
      lang === "es-es"
    ) {
      return "ES";
    }

    if (tz.startsWith("Europe/")) {
      return "ES";
    }

    return "US";
  } catch {
    return "ES";
  }
}

// ============================================================================
// CURATED CULINARY & KITCHENWARE CATALOG (BEST SELLERS ON AMAZON.ES & AMAZON.COM)
// ============================================================================

export const CATALOG = {
  CERAMIC_NONSTICK_PAN: {
    id: "ceramic-nonstick-pan",
    badge: "🏆 #1 Más Vendida Sin Teflón ni PFAS",
    title: "Sartén Antiadherente de Cerámica Saludable (100% Libre de PFAS, PFOA, Plomo y Cadmio)",
    subtitle:
      "La alternativa saludable al teflón tradicional: recubrimiento cerámico mineral con base de inducción rápida.",
    features: [
      "Recubrimiento cerámico Thermolon/Sol-Gel libre de tóxicos incluso a altas temperaturas",
      "Apta para todo tipo de cocinas: Inducción, Gas, Vitrocerámica y Horno",
      "Ideal para huevos, pescados, tortillas y salteados con mínimo aceite",
    ],
    categoryType: "pan",
    queryES: "sarten ceramica sin teflon libre de PFAS PFOA induccion",
    queryUS: "ceramic nonstick frying pan PFAS free healthy skillet",
    ctaLabel: "Ver precio en Amazon",
  } satisfies AmazonProductRecommendation,

  STAINLESS_TRIPLY_PAN: {
    id: "stainless-triply-pan",
    badge: "👨‍🍳 La Favorita de los Chefs Profesionales",
    title: "Sartén de Acero Inoxidable 18/10 Tricapa (Tri-Ply Clad) con Núcleo de Aluminio",
    subtitle:
      "Distribución térmica uniforme de borde a borde para lograr un sellado Maillard perfecto y salsas de desglasado.",
    features: [
      "Construcción multicapa 18/10 sin recubrimientos químicos que se desgasten",
      "Resiste hasta 260 °C en horno, apta para inducción, gas y lavavajillas",
      "Mango ergonómico remachado en frío de acero inoxidable profesional",
    ],
    categoryType: "pan",
    queryES: "sarten acero inoxidable 18/10 tricapa profesional induccion",
    queryUS: "tri-ply stainless steel frying pan skillet 12 inch",
    ctaLabel: "Ver oferta en Amazon",
  } satisfies AmazonProductRecommendation,

  CAST_IRON_LODGE: {
    id: "cast-iron-lodge",
    badge: "🔥 Retención Térmica de por Vida",
    title: "Lodge — Sartén de Hierro Fundido Pre-Curado de 26 cm / 10.25 Pulgadas",
    subtitle:
      "El icono indestructible para sellar carnes, asar al horno, hacer pan de maíz y cocinar a la brasa.",
    features: [
      "Pre-curada en fábrica con aceite 100% vegetal: antiadherencia natural que mejora con el uso",
      "Inercia térmica insuperable para lograr costra dorada y jugosidad interior",
      "Compatible con inducción, gas, horno, parrilla y fuego directo de campamento",
    ],
    categoryType: "pan",
    asinUS: "B00006JSUA",
    asinES: "B00006JSUA",
    queryES: "Lodge sarten hierro fundido 26 cm precurada",
    queryUS: "Lodge Cast Iron Skillet 10.25 Inch Pre-Seasoned",
    ctaLabel: "Ver precio en Amazon",
  } satisfies AmazonProductRecommendation,

  CARBON_STEEL_PAN: {
    id: "carbon-steel-pan",
    badge: "⚡ Ligereza + Sellado Profesional",
    title: "Sartén de Acero al Carbono (Carbon Steel) Profesional para Alta Temperatura",
    subtitle:
      "Combina la antiadherencia natural del hierro fundido con la ligereza y respuesta rápida del acero inoxidable.",
    features: [
      "100% natural libre de PFAS y PTFE: se cura con una fina capa de aceite",
      "Ideal para sellar filetes, tortillas francesas, crepes y salteados de restaurante",
      "Apta para fuego alto, placa de inducción y horno",
    ],
    categoryType: "pan",
    queryES: "sarten acero al carbono De Buyer mineral B profesional",
    queryUS: "carbon steel frying pan skillet professional",
    ctaLabel: "Ver en Amazon",
  } satisfies AmazonProductRecommendation,

  DUTCH_OVEN_COCOTTE: {
    id: "dutch-oven-cocotte",
    badge: "🍲 Reina de los Guisos y Pan Casero",
    title: "Olla Cocotte de Hierro Fundido Esmaltado (5.5 Litros) con Tapa de Condensación",
    subtitle:
      "Concentra los aromas y mantiene la humedad perfecta en estofados lentos, sopas, asados y pan de masa madre.",
    features: [
      "Esmalte vitrificado interior antiácido que no requiere curado y se limpia fácilmente",
      "Tapa pesada con relieve interior que rocía continuamente los jugos sobre el alimento",
      "Del fuego o placa de inducción directamente al horno y a la mesa",
    ],
    categoryType: "pan",
    queryES: "olla cocotte hierro fundido esmaltado 5.5 litros",
    queryUS: "enameled cast iron dutch oven 6 quart with lid",
    ctaLabel: "Ver colores y precio en Amazon",
  } satisfies AmazonProductRecommendation,

  WOK_CARBON_STEEL: {
    id: "wok-carbon-steel",
    badge: "🥢 Auténtico Wok Hei en Casa",
    title: "Wok de Acero al Carbono de Fondo Plano (32 cm) para Inducción y Gas",
    subtitle:
      "Paredes altas de calentamiento instantáneo para salteados asiáticos, arroz frito, verduras crujientes y fajitas.",
    features: [
      "Base plana estable compatible con placas de inducción, vitrocerámica y quemadores de gas",
      "Acero al carbono nitrurado libre de químicos que soporta fuego intenso",
      "Incluye mango ergonómico de madera fría al tacto y tapa/accesorios",
    ],
    categoryType: "pan",
    queryES: "wok acero al carbono fondo plano induccion 32 cm",
    queryUS: "flat bottom carbon steel wok 12.5 inch induction",
    ctaLabel: "Ver wok en Amazon",
  } satisfies AmazonProductRecommendation,

  CAST_IRON_GRILL_GRIDDLE: {
    id: "cast-iron-grill-griddle",
    badge: "🥩 Marcas de Parrilla Perfectas",
    title: "Plancha Grill Reversible y Sartén Acanalada de Hierro Fundido Pre-Curado",
    subtitle:
      "Doble cara (lisa para arepas, smash burgers y tortitas + acanalada para carnes, verduras y pescados a la brasa).",
    features: [
      "Canales elevados que separan la grasa extra y sellan marcas de parrilla de restaurante",
      "Hierro fundido de alto espesor con distribución térmica sin puntos fríos",
      "Apta para dos hornillas, horno, barbacoa e inducción",
    ],
    categoryType: "pan",
    queryES: "plancha sarten grill hierro fundido acanalada reversible",
    queryUS: "cast iron grill pan reversible griddle pre-seasoned",
    ctaLabel: "Ver grill en Amazon",
  } satisfies AmazonProductRecommendation,

  AIR_FRYER_XXL: {
    id: "air-fryer-xxl",
    badge: "🔥 #1 en Ventas · Cocina Sin Aceite",
    title: "Freidora de Aire Digital XXL (5.5L – 6.2L) con Convección 360° de Alta Velocidad",
    subtitle:
      "Cocina pechugas jugosas a 74 °C internos, alitas extra crujientes, salmón y papas con un 85% menos de grasa.",
    features: [
      "Control digital exacto de temperatura (75 °C a 205 °C) y temporizador con aviso de agitado",
      "Cesta antiadherente libre de BPA/PFOA desmontable y apta para lavavajillas",
      "Capacidad familiar para 4 a 6 raciones con precalentamiento en 3 minutos",
    ],
    categoryType: "appliance",
    queryES: "Cosori freidora de aire 5.5L XXL digital sin aceite",
    queryUS: "Cosori Air Fryer 6 Qt XXL digital airfryer",
    ctaLabel: "Ver oferta en Amazon",
  } satisfies AmazonProductRecommendation,

  ELECTRIC_PRESSURE_COOKER: {
    id: "electric-pressure-cooker",
    badge: "⏱️ 70% Menos Tiempo de Cocción",
    title: "Olla a Presión Eléctrica Programable Multifunción 7-en-1 (Acero Inoxidable 5.7L)",
    subtitle:
      "Olla express, cocción lenta, arrocera, vaporera y salteado en un solo equipo con control térmico inteligente.",
    features: [
      "Ablanda cortes fibrosos, legumbres, caldos y guisos en una fracción del tiempo",
      "Cubeta interior de acero inoxidable 18/10 con fondo tricapa antiadherencia",
      "Más de 10 sistemas de seguridad certificados y mantenimiento automático de calor",
    ],
    categoryType: "appliance",
    queryES: "Instant Pot olla a presion electrica programable 5.7L acero inoxidable",
    queryUS: "Instant Pot Duo 7-in-1 Electric Pressure Cooker 6 Quart",
    ctaLabel: "Ver precio en Amazon",
  } satisfies AmazonProductRecommendation,

  SLOW_COOKER_CERAMIC: {
    id: "slow-cooker-ceramic",
    badge: "🍲 Guisos Tiernos a Fuego Lento",
    title: "Olla de Cocción Lenta (Slow Cooker) con Vasija Cerámica Desmontable de 4.7L",
    subtitle:
      "Deja tus ingredientes por la mañana y regresa a casa con carnes que se deshacen con el tenedor y caldos profundos.",
    features: [
      "2 niveles de temperatura (Alta/Baja) + Función mantener caliente automática",
      "Recipiente cerámico de gres apto para servir en la mesa, meter al horno y lavavajillas",
      "Consumo eléctrico mínimo (similar a una bombilla) y máxima retención de nutrientes",
    ],
    categoryType: "appliance",
    queryES: "Crock-Pot olla de coccion lenta ceramica digital 4.7L",
    queryUS: "Crock-Pot Programmable Slow Cooker 6 Quart Ceramic",
    ctaLabel: "Ver olla lenta en Amazon",
  } satisfies AmazonProductRecommendation,

  HIGH_POWER_BLENDER: {
    id: "high-power-blender",
    badge: "🌪️ Potencia Profesional 1500W",
    title: "Licuadora de Vaso de Vidrio Borosilicato de Alto Rendimiento (1500W) y Cuchillas de Titanio",
    subtitle:
      "Tritura hielo, frutos secos, salsas emulsionadas, cremas calientes y smoothies sin dejar fibras ni grumos.",
    features: [
      "Jarra de vidrio termorresistente de 1.8L que no absorbe olores ni manchas",
      "Cuchillas de 6/8 hojas en acero inoxidable para texturas sedosas en segundos",
      "Control de velocidad variable + programa de pulso y autolimpieza",
    ],
    categoryType: "appliance",
    queryES: "batidora de vaso cristal 1500W profesional smoothies salsas",
    queryUS: "professional high speed countertop blender glass jar 1500W",
    ctaLabel: "Ver licuadora en Amazon",
  } satisfies AmazonProductRecommendation,

  IMMERSION_HAND_BLENDER: {
    id: "immersion-hand-blender",
    badge: "🥣 Emulsiones y Cremas en la Olla",
    title: "Batidora de Mano / Inmersión 1000W+ en Acero Inoxidable con Picadora y Varillas",
    subtitle:
      "Emulsiona mayonesa casera en 15 segundos, tritura sopas directamente en la cacerola caliente y pica verduras.",
    features: [
      "Campana antisalpicaduras de acero inoxidable que no raya tus ollas",
      "Incluye vaso medidor de 600 ml, picadora de frutos secos/hierbas y batidor de claras",
      "Regulador electrónico de velocidad progresiva + botón Turbo",
    ],
    categoryType: "appliance",
    queryES: "batidora de mano 1000W acero inoxidable picadora varillas",
    queryUS: "immersion hand blender stainless steel 1000W chopper whisk",
    ctaLabel: "Ver batidora en Amazon",
  } satisfies AmazonProductRecommendation,

  STAND_MIXER_PLANETARY: {
    id: "stand-mixer-planetary",
    badge: "🍰 Imprescindible en Repostería y Pan",
    title: "Batidora Amasadora Planetaria de Pedestal (1200W–1500W) con Bol de Acero Inoxidable 5.5L",
    subtitle:
      "Amasa pan de alta hidratación, pizza y brioche, y monta merengues y nata firme sin esfuerzo.",
    features: [
      "Movimiento planetario con 6 velocidades + gancho amasador, pala mezcladora y batidor de globo",
      "Bol de acero inoxidable 304 con tapa transparente antisalpicaduras",
      "Ventosas de alta estabilidad y motor silencioso con protección térmica",
    ],
    categoryType: "baking",
    queryES: "amasadora batidora planetaria reposteria pan 5.5L acero inoxidable",
    queryUS: "planetary stand mixer 5.5 quart stainless steel bowl bread baking",
    ctaLabel: "Ver amasadora en Amazon",
  } satisfies AmazonProductRecommendation,

  CHEF_KNIFE_DAMASCUS: {
    id: "chef-knife-damascus",
    badge: "🔪 Corte de Precisión Quirúrgica",
    title: "Cuchillo de Chef Profesional 20 cm (8\") — Acero de Alto Carbono / Damasco VG-10",
    subtitle:
      "Equilibrio perfecto entre hoja y espiga completa para picar, filetear y cortar en juliana sin aplastar las fibras.",
    features: [
      "Filo pulido a mano a 15° por lado con retención de corte de larga duración",
      "Hoja forjada de acero inoxidable de alto carbono resistente a la corrosión",
      "Mango ergonómico antideslizante que reduce la fatiga en la muñeca",
    ],
    categoryType: "knife",
    queryES: "cuchillo chef profesional 20 cm acero damasco VG10 alto carbono",
    queryUS: "professional chef knife 8 inch high carbon Damascus VG10 steel",
    ctaLabel: "Ver cuchillo en Amazon",
  } satisfies AmazonProductRecommendation,

  WHETSTONE_1000_6000: {
    id: "whetstone-1000-6000",
    badge: "💎 Filo de Navaja en 10 Minutos",
    title: "Piedra de Afilar Cuchillos al Agua Doble Cara (Grano 1000/6000) con Guía de Ángulo",
    subtitle:
      "El método japonés profesional para restaurar cuchillos desafilados (grano 1000) y pulir el filo a espejo (grano 6000).",
    features: [
      "Corindón blanco de grado profesional: solo requiere agua, nunca aceite",
      "Incluye base de bambú antideslizante, piedra niveladora y guía de ángulo de 15°/20°",
      "Multiplica la seguridad en la cocina evitando resbalones por cuchillos sin filo",
    ],
    categoryType: "knife",
    queryES: "piedra de afilar cuchillos grano 1000 6000 guia angulo bambu",
    queryUS: "sharpening stone whetstone 1000 6000 grit knife sharpener kit",
    ctaLabel: "Ver kit de afilado en Amazon",
  } satisfies AmazonProductRecommendation,

  CUTTING_BOARD_PRO: {
    id: "cutting-board-pro",
    badge: "🛡️ Higiene + Cuidado del Filo",
    title: "Tabla de Cortar Profesional con Canal de Jugos (Bambú Orgánico / Acero Antibacteriano)",
    subtitle:
      "Superficie higiénica no porosa que no absorbe olores ni desafila tus cuchillos de cocina.",
    features: [
      "Canal perimetral profundo que retiene los jugos de carnes, asados y tomates",
      "Doble cara para separar carnes crudas de vegetales y evitar contaminación cruzada",
      "Estable, fácil de higienizar y ultra resistente a cortes profundos",
    ],
    categoryType: "knife",
    queryES: "tabla de cortar cocina profesional canal jugo bambu acero",
    queryUS: "extra large cutting board juice groove kitchen chopping board",
    ctaLabel: "Ver tablas en Amazon",
  } satisfies AmazonProductRecommendation,

  INSTANT_MEAT_THERMOMETER: {
    id: "instant-meat-thermometer",
    badge: "🌡️ El Secreto del Pollo y Carne Jugosa",
    title: "Termómetro Digital de Cocina de Lectura Instantánea (2 Segundos) con Sonda Plegable",
    subtitle:
      "Mide al grado exacto los 74 °C en aves, 57 °C en carnes al punto, 55 °C en salmón, aceite de fritura y repostería.",
    features: [
      "Sonda ultrafina de acero inoxidable grado alimenticio con lectura en 2–3 segundos",
      "Pantalla retroiluminada con tabla de temperaturas recomendadas e imán para nevera",
      "Resistente al agua IP67: indispensable para Air Fryer, horno, sartén y barbacoa",
    ],
    categoryType: "scale",
    queryES: "termometro cocina digital lectura instantanea sonda carnes horno",
    queryUS: "instant read digital meat thermometer waterproof kitchen probe",
    ctaLabel: "Ver termómetro en Amazon",
  } satisfies AmazonProductRecommendation,

  PRECISION_KITCHEN_SCALE: {
    id: "precision-kitchen-scale",
    badge: "⚖️ Precisión Exacta en Gramos y ml",
    title: "Báscula Digital de Cocina de Alta Precisión (1 g / 0.1 g hasta 5 kg) en Acero Inoxidable",
    subtitle:
      "Olvídate de las tazas imprecisas: pesa harinas, roux, café, especias y porciones nutricionales al gramo.",
    features: [
      "Función TARA instantánea para pesar múltiples ingredientes en el mismo bol",
      "Conversión con un botón entre gramos (g), mililitros (ml), onzas (oz) y libras",
      "Superficie higiénica de acero inoxidable antihuellas de perfil ultradelgado",
    ],
    categoryType: "scale",
    queryES: "bascula cocina digital precision acero inoxidable gramos",
    queryUS: "digital kitchen food scale grams and ounces stainless steel",
    ctaLabel: "Ver báscula en Amazon",
  } satisfies AmazonProductRecommendation,

  STAINLESS_MEASURING_SET: {
    id: "stainless-measuring-set",
    badge: "🥄 Equivalencias Grabadas de por Vida",
    title: "Juego Profesional de Tazas y Cucharas Medidoras en Acero Inoxidable 18/8 Grabadas",
    subtitle:
      "Medidas duales grabadas en láser (tazas/cucharadas + mililitros) que nunca se borran con los lavados.",
    features: [
      "Acero inoxidable de una sola pieza que no se dobla al medir mantequilla o harinas densas",
      "Incluye medidas desde 1/8 de cucharadita (0.6 ml) hasta 1 taza completa (240 ml)",
      "Anillo organizador desmontable y 100% aptas para lavavajillas",
    ],
    categoryType: "scale",
    queryES: "juego tazas y cucharas medidoras acero inoxidable cocina",
    queryUS: "stainless steel measuring cups and spoons set engraved",
    ctaLabel: "Ver set medidor en Amazon",
  } satisfies AmazonProductRecommendation,

  PIZZA_CORDIERITE_STONE: {
    id: "pizza-cordierite-stone",
    badge: "🍕 Suelo de Horno de Leña en Casa",
    title: "Piedra Refractaria de Cordierita / Acero de Hornear para Pizza Napolitana y Focaccia",
    subtitle:
      "Absorbe la humedad de la masa al instante y transfiere calor a 400 °C para bases crujientes y alveoladas.",
    features: [
      "Cordierita natural termorresistente a choques térmicos para horno doméstico y barbacoa",
      "Ideal para pizzas artesanales, focaccia genovesa de alta hidratación y pan de masa madre",
      "Incluye pala para deslizar la masa con seguridad como en una pizzería",
    ],
    categoryType: "baking",
    queryES: "piedra pizza horno cordierita con pala pan focaccia",
    queryUS: "cordierite pizza stone for oven and grill with peel",
    ctaLabel: "Ver piedra para horno en Amazon",
  } satisfies AmazonProductRecommendation,

  BAKING_MOLDS_SILICONE_KIT: {
    id: "baking-molds-silicone-kit",
    badge: "🧁 Desmoldado Perfecto Sin Pegarse",
    title: "Set de Moldes Desmontables Antiadherentes para Repostería + Tapete de Hornear",
    subtitle:
      "Hornea queques, bizcochos, tartas de queso y galletas con cocción uniforme y desmoldado limpio en segundos.",
    features: [
      "Cierre lateral de acero reforzado a prueba de fugas y revestimiento libre de PFOA",
      "Tapete de fibra de vidrio y silicona platino reutilizable para más de 3.000 horneados",
      "Distribución térmica homogénea que evita bordes quemados y centros crudos",
    ],
    categoryType: "baking",
    queryES: "moldes desmontables reposteria bizcocho tapete silicona horno",
    queryUS: "springform cake pan set nonstick silicone baking mat",
    ctaLabel: "Ver set de repostería en Amazon",
  } satisfies AmazonProductRecommendation,

  GLASS_MEAL_PREP_CONTAINERS: {
    id: "glass-meal-prep-containers",
    badge: "🧊 #1 para Refrigerador y Batch Cooking",
    title: "Set de Recipientes Herméticos de Vidrio Borosilicato con Cierre al Vacío Siliconado",
    subtitle:
      "Conserva arroz, pollo cocido y tuppers de oficina a ≤ 4 °C durante días sin riesgo bacteriano ni olores.",
    features: [
      "Vidrio borosilicato que pasa directo del congelador (-20 °C) al horno o microondas (400 °C)",
      "Tapas con junta de silicona hermética a prueba de fugas para llevar en mochila a la oficina",
      "No libera microplásticos ni BPA y mantiene los granos y carnes jugosos al recalentar",
    ],
    categoryType: "storage",
    queryES: "recipientes hermeticos cristal vidrio borosilicato tuppers horno nevera",
    queryUS: "glass meal prep containers airtight food storage borosilicate",
    ctaLabel: "Ver pack de vidrio en Amazon",
  } satisfies AmazonProductRecommendation,

  VACUUM_FOOD_SEALER: {
    id: "vacuum-food-sealer",
    badge: "❄️ Multiplica x5 la Vida de tus Alimentos",
    title: "Envasadora al Vacío Doméstica para Alimentos (Secos y Húmedos) con Cortador y Bolsas",
    subtitle:
      "Elimina el oxígeno al 99% para congelar carnes, pescados y raciones de Batch Cooking sin quemaduras por frío.",
    features: [
      "Modo dual para alimentos secos y húmedos (guisos, marinados y salsas) + compatible con Sous-Vide",
      "Ahorra presupuesto comprando en formato familiar y porcionando al vacío para 3–6 meses",
      "Sellado térmico reforzado de 30 cm con cúter integrado",
    ],
    categoryType: "storage",
    queryES: "envasadora al vacio alimentos domestica bolsas sous vide",
    queryUS: "food vacuum sealer machine dry moist sous vide starter kit",
    ctaLabel: "Ver envasadora en Amazon",
  } satisfies AmazonProductRecommendation,

  ELECTRIC_LUNCH_BOX_OFFICE: {
    id: "electric-lunch-box-office",
    badge: "🍱 Comida Caliente sin Microondas",
    title: "Fiambrera Eléctrica Calentadora de Comida en Acero Inoxidable 304 (Oficina y Coche)",
    subtitle:
      "Calienta tu almuerzo casero de forma uniforme en tu escritorio o vehículo sin hacer cola en el microondas.",
    features: [
      "Bandeja interior extraíble de acero inoxidable 18/10 fácil de lavar + compartimento para fruta",
      "Doble cable incluido: enchufe estándar de oficina/casa (220V/110V) + toma de coche (12V/24V)",
      "Incluye bolsa térmica isotérmica de transporte y cubiertos de acero",
    ],
    categoryType: "storage",
    queryES: "fiambrera electrica acero inoxidable oficina coche tupper calentador",
    queryUS: "electric heated lunch box stainless steel office car portable warmer",
    ctaLabel: "Ver fiambrera en Amazon",
  } satisfies AmazonProductRecommendation,

  CAMPING_STOVE_COOKSET: {
    id: "camping-stove-cookset",
    badge: "⛺ Cocina Completa al Aire Libre",
    title: "Hornillo de Gas Portátil con Maletín + Set de Ollas y Sartén Anodizadas para Camping",
    subtitle:
      "Prepara café caliente, guisos y carnes a la plancha en la montaña, playa o acampada con encendido piezoeléctrico.",
    features: [
      "Quemador de alta eficiencia con cortavientos y encendido sin cerillas",
      "Batería de cocina ultraligera apilable en bolsa de malla (olla, sartén, tetera y cubiertos)",
      "Válvula de seguridad de sobrepresión para cartuchos de gas estándar",
    ],
    categoryType: "appliance",
    queryES: "hornillo gas camping portatil maletin set cocina acampada ollas",
    queryUS: "portable camping gas stove with case camping cookware mess kit",
    ctaLabel: "Ver equipo de camping en Amazon",
  } satisfies AmazonProductRecommendation,

  OIL_SPRAYER_SPICE_RACK: {
    id: "oil-sprayer-spice-rack",
    badge: "🌿 Sazón y Control de Caloría Exacta",
    title: "Pulverizador de Aceite de Oliva en Vidrio + Organizador de Especias con Frascos Herméticos",
    subtitle:
      "Dosifica una niebla fina de aceite en tu sartén o Air Fryer y conserva el aroma fresco de todas tus especias.",
    features: [
      "Boquilla atomizadora en abanico (1g de aceite por pulsación) en botella de vidrio oscuro anti-UV",
      "Frascos de vidrio herméticos que evitan que las hierbas y especias pierdan aceites esenciales",
      "Ideal para adobos, ensaladas, plancha y control de calorías en cocina saludable",
    ],
    categoryType: "scale",
    queryES: "pulverizador spray aceite oliva cristal especiero cocina frascos",
    queryUS: "olive oil sprayer mister glass cooking spice rack organizer jars",
    ctaLabel: "Ver en Amazon",
  } satisfies AmazonProductRecommendation,

  ESPRESSO_BURR_GRINDER: {
    id: "espresso-burr-grinder",
    badge: "☕ Molienda Uniforme de Especialidad",
    title: "Molinillo Eléctrico de Muelas Cónicas de Acero Inoxidable (40+ Ajustes)",
    subtitle:
      "Molienda precisa sin recalentar el grano para espresso, V60, Chemex, AeroPress y prensa francesa.",
    features: [
      "Muelas cónicas de acero endurecido con baja retención y tecnología antiestática",
      "Ajustes escalonados y microajustes desde molienda fina espresso hasta gruesa cold brew",
      "Tolva hermética con filtro UV para preservar los aceites aromáticos del café",
    ],
    categoryType: "appliance",
    queryES: "molinillo cafe muelas conicas acero inoxidable espresso",
    queryUS: "conical burr coffee grinder stainless steel espresso pour over",
    ctaLabel: "Ver molinillo en Amazon",
  } satisfies AmazonProductRecommendation,

  GOOSENECK_KETTLE_PID: {
    id: "gooseneck-kettle-pid",
    badge: "💧 Precisión Térmica Grado a Grado",
    title: "Hervidor Eléctrico Cuello de Cisne con Control Digital de Temperatura",
    subtitle:
      "Vertido lento laminar para V60, Chemex y té verde Matcha sin quemar los aromas delicados.",
    features: [
      "Control PID de 40 °C a 100 °C con función mantener temperatura durante 60 minutos",
      "Boquilla estrecha cuello de cisne de acero 304 libre de plásticos en contacto con agua",
      "Calentamiento rápido de 1200W con cronómetro integrado para extracciones pour-over",
    ],
    categoryType: "appliance",
    queryES: "hervidor cuello de cisne electrico control temperatura",
    queryUS: "electric gooseneck kettle variable temperature control pour over",
    ctaLabel: "Ver hervidor en Amazon",
  } satisfies AmazonProductRecommendation,

  SOUS_VIDE_CIRCULATOR: {
    id: "sous-vide-circulator",
    badge: "🌡️ Baja Temperatura al 0.1 °C",
    title: "Circulador de Inmersión Sous-Vide 1100W Ultra Silencioso con Temporizador",
    subtitle:
      "Logra carnes rosadas de borde a borde, pollo ultra jugoso a 63 °C y huevos poché perfectos.",
    features: [
      "Control térmico de alta precisión (±0.1 °C) entre 20 °C y 95 °C con bomba de flujo 360°",
      "Pinza ajustable para cualquier olla o contenedor de policarbonato hasta 20 litros",
      "Cuerpo de acero inoxidable desmontable IPX7 fácil de limpiar y descalcificar",
    ],
    categoryType: "appliance",
    queryES: "circulador sous vide roner baja temperatura 1100w",
    queryUS: "sous vide immersion circulator 1100w stainless steel precision cooker",
    ctaLabel: "Ver roner en Amazon",
  } satisfies AmazonProductRecommendation,

  FERMENTATION_AIRLOCK_KIT: {
    id: "fermentation-airlock-kit",
    badge: "🫙 Fermentación Anaeróbica Segura",
    title: "Kit de Fermentación con Frascos de Boca Ancha, Válvulas Airlock y Pesas de Vidrio",
    subtitle:
      "Prepara chucrut, kimchi, encurtidos y salsas fermentadas sin moho ni levadura kahm.",
    features: [
      "Tapas con válvula airlock unidireccional que libera CO2 sin dejar entrar oxígeno",
      "Pesas gruesas de vidrio sin plomo que mantienen los vegetales 100% sumergidos en salmuera",
      "Compatible con frascos estándar de boca ancha (Wide Mouth) para uso repetido",
    ],
    categoryType: "storage",
    queryES: "kit fermentacion frascos valvula airlock pesas vidrio",
    queryUS: "fermentation kit wide mouth lids airlock glass weights",
    ctaLabel: "Ver kit de fermentación en Amazon",
  } satisfies AmazonProductRecommendation,

  FOOD_DEHYDRATOR_STEEL: {
    id: "food-dehydrator-steel",
    badge: "🍎 Deshidratación Uniforme Sin Plásticos",
    title: "Deshidratador de Alimentos con Bandejas de Acero Inoxidable y Flujo Horizontal",
    subtitle:
      "Conserva frutas, tomates, hierbas, polvos umami y cecina casera con temperatura regulable.",
    features: [
      "Bandejas extraíbles de acero inoxidable 304 aptas para lavavajillas (libres de BPA)",
      "Termostato digital de 35 °C a 75 °C con temporizador hasta 48 horas y apagado automático",
      "Ventilador trasero de flujo horizontal que seca de forma pareja sin rotar bandejas",
    ],
    categoryType: "appliance",
    queryES: "deshidratador alimentos bandejas acero inoxidable",
    queryUS: "stainless steel food dehydrator horizontal airflow trays",
    ctaLabel: "Ver deshidratador en Amazon",
  } satisfies AmazonProductRecommendation,

  WIRELESS_BBQ_THERMOMETER: {
    id: "wireless-bbq-thermometer",
    badge: "🔥 Control Total en Parrilla y Ahumador",
    title: "Termómetro Inalámbrico Bluetooth / Wi-Fi Multipunto para Parrilla y Horno",
    subtitle:
      "Supervisa la temperatura interna del corte y de la cámara de humo sin abrir la tapa.",
    features: [
      "Sondas sin cables resistentes hasta 300 °C con alerta en tiempo real al móvil",
      "Ideal para reverse sear, brisket ahumado, método 3-2-1 y asados en kamado",
      "Batería recargable de larga duración para sesiones largas de hasta 24 horas",
    ],
    categoryType: "scale",
    queryES: "termometro inalambrico barbacoa parrilla bluetooth",
    queryUS: "wireless meat thermometer bluetooth bbq smoker grill",
    ctaLabel: "Ver termómetro BBQ en Amazon",
  } satisfies AmazonProductRecommendation,

  COLOR_CODED_CUTTING_BOARDS: {
    id: "color-coded-cutting-boards",
    badge: "🛡️ Cero Contaminación Cruzada",
    title: "Juego de Tablas de Cortar Codificadas por Colores en Polietileno HDPE con Soporte",
    subtitle:
      "Separa carnes crudas, aves, pescados y vegetales con estándar higiénico profesional.",
    features: [
      "4 a 6 tablas no porosas codificadas con pestañas de icono (carne, ave, pescado, verdura)",
      "Aptas para lavavajillas a alta temperatura sin deformarse ni desafilar cuchillos",
      "Estuche ventilado con separación inferior para secado rápido libre de humedad",
    ],
    categoryType: "knife",
    queryES: "juego tablas de cortar por colores cocina soporte",
    queryUS: "color coded cutting board set with stand dishwasher safe",
    ctaLabel: "Ver set de tablas en Amazon",
  } satisfies AmazonProductRecommendation,

  GLUTEN_FREE_BREAD_MAKER: {
    id: "gluten-free-bread-maker",
    badge: "🌾 Programa Dedicado Sin Gluten",
    title: "Panificadora Automática Programable con Ciclo Específico Sin Gluten y Masa Madre",
    subtitle:
      "Hornea pan de molde sin gluten esponjoso y sin contaminación cruzada en tu propia cocina.",
    features: [
      "Programa optimizado para masas sin gluten con un solo ciclo de amasado y levado",
      "Cubeta antiadherente cerámica libre de PFAS de fácil extracción y limpieza",
      "Temporizador de 15 horas y selector de corteza clara, media u oscura",
    ],
    categoryType: "baking",
    queryES: "panificadora automatica programa sin gluten",
    queryUS: "bread maker machine gluten free setting ceramic pan",
    ctaLabel: "Ver panificadora en Amazon",
  } satisfies AmazonProductRecommendation,

  PASTA_MACHINE_MARCATO: {
    id: "pasta-machine-marcato",
    badge: "🍝 Auténtica Pasta Fresca Artesanal",
    title: "Máquina Laminadora de Pasta Fresca en Acero con 10 Niveles de Grosor y Cortadores",
    subtitle:
      "Estira láminas uniformes para raviolis, lasaña, tagliatelle y fettuccine en minutos.",
    features: [
      "Rodillos de aleación anodizada segura que aportan textura rugosa para retener mejor la salsa",
      "Regulador numérico de 10 posiciones desde 4.8 mm hasta 0.6 mm ultra fino",
      "Incluye accesorio doble cortador para fettuccine y tagliolini más pinza de mesa",
    ],
    categoryType: "baking",
    queryES: "maquina hacer pasta fresca acero inoxidable rodillo",
    queryUS: "pasta maker machine stainless steel roller cutter",
    ctaLabel: "Ver máquina de pasta en Amazon",
  } satisfies AmazonProductRecommendation,

  ICE_CREAM_MAKER_COMPRESSOR: {
    id: "ice-cream-maker-compressor",
    badge: "🍨 Helado Artesanal Sin Congelar Cubeta",
    title: "Heladera Eléctrica Doméstica con Compresor Integrado (Autorefrigerante)",
    subtitle:
      "Prepara helados cremosos, sorbetes de fruta y gelato en 40 minutos sin esperar 24 horas.",
    features: [
      "Compresor integrado que enfría hasta -35 °C de forma continua tanda tras tanda",
      "Cubeta extraíble de acero o aluminio anodizado de 1.5 a 2 litros fácil de lavar",
      "Función de mantenimiento en frío automática al finalizar el mantecado",
    ],
    categoryType: "appliance",
    queryES: "heladera electrica con compresor integrado domestica",
    queryUS: "ice cream maker with built in compressor stainless steel",
    ctaLabel: "Ver heladera en Amazon",
  } satisfies AmazonProductRecommendation,
};

// ============================================================================
// DYNAMIC REGIONAL & RECIPE EQUIPMENT DETECTOR (COVERS ALL 5,781 ARTICLES)
// ============================================================================

function buildDynamicCulinaryProduct(
  slug: string,
  title: string,
  category: string
): AmazonProductRecommendation {
  const s = `${slug} ${title.toLowerCase()} ${category.toLowerCase()}`;

  // 1. SPAIN RECIPES (/espana/, paella, cachopo, tortilla, croquetas, jamon)
  if (
    category === "espana" ||
    s.includes("paella") ||
    s.includes("cachopo") ||
    s.includes("espanol") ||
    s.includes("español") ||
    s.includes("asturian") ||
    s.includes("galleg")
  ) {
    return {
      id: "dynamic-spain-cookware",
      badge: "🇪🇸 Tradición Gastronómica de España",
      title: "Paellera Valenciana y Sartén Honda Tradicional de Acero Pulido / Inoxidable",
      subtitle:
        "El equipamiento auténtico para lograr el socarrat perfecto en arroces, frituras crujientes, cachopos y guisos españoles.",
      features: [
        "Distribución térmica rápida para evaporación uniforme del caldo y sellado crujiente",
        "Disponible para gas, leña, vitrocerámica y placas de inducción",
        "Fabricación española de alta durabilidad para reuniones familiares",
      ],
      categoryType: "pan",
      queryES: "paellera valenciana induccion sarten honda cocina española",
      queryUS: "Spanish paella pan carbon steel induction deep skillet",
      ctaLabel: "Ver equipamiento de cocina española en Amazon",
    };
  }

  // 2. MEXICO RECIPES (/mexico/, birria, quesabirria, tacos, mole, tortilla, chile, salsa)
  if (
    category === "mexico" ||
    s.includes("birria") ||
    s.includes("taco") ||
    s.includes("mexican") ||
    s.includes("mole") ||
    s.includes("tamal") ||
    s.includes("elote")
  ) {
    return {
      id: "dynamic-mexico-cookware",
      badge: "🇲🇽 Auténtica Cocina Mexicana en Casa",
      title: "Prensa de Hierro Fundido para Tortillas + Comal Antiadherente y Molcajete",
      subtitle:
        "Los utensilios tradicionales para dorar quesabirrias crujientes, calentar tortillas de maíz y asar chiles y salsas.",
      features: [
        "Comal de hierro fundido pre-curado que retiene el calor para un dorado uniforme sin pegar",
        "Prensa pesada de hierro de 20 cm para tortillas recién hechas en 3 segundos",
        "Ideal para tacos, quesadillas, fajitas, gorditas y salsas tatemadas",
      ],
      categoryType: "pan",
      queryES: "prensa tortillas hierro fundido comal mexicano cocina",
      queryUS: "cast iron tortilla press comal griddle Mexican cooking",
      ctaLabel: "Ver utensilios de cocina mexicana en Amazon",
    };
  }

  // 3. COLOMBIA & CARIBBEAN RECIPES (/colombia/, /puerto-rico/, /guatemala/, /chile/, arepa, ajiaco, mote, mallorca, tembleque)
  if (
    category === "colombia" ||
    category === "puerto-rico" ||
    category === "guatemala" ||
    category === "chile" ||
    s.includes("arepa") ||
    s.includes("mote") ||
    s.includes("ajiaco") ||
    s.includes("antioquen") ||
    s.includes("chupe") ||
    s.includes("tembleque") ||
    s.includes("mallorca")
  ) {
    return {
      id: "dynamic-latam-cookware",
      badge: "🌎 Sazón Tradicional Latinoamericana",
      title: "Caldero de Hierro/Aluminio Fundido + Plancha Budare para Arepas, Arroces y Guisos",
      subtitle:
        "El caldero clásico de paredes gruesas que garantiza arroces sueltos con pega dorada, sopas cremosas y asados criollos.",
      features: [
        "Paredes de fundición gruesa que mantienen el hervor constante sin pegar el fondo",
        "Tapa ajustada que conserva todos los aromas de hierbas, sofritos y especias",
        "Apto para estufa de gas, eléctrica, vitrocerámica y horno",
      ],
      categoryType: "pan",
      queryES: "caldero fundido olla guisos plancha arepas budare hierro",
      queryUS: "cast aluminum caldero dutch oven stockpot Latin cooking",
      ctaLabel: "Ver calderos y planchas en Amazon",
    };
  }

  // 4. USA & BBQ / GRILL / MAC & CHEESE (/usa/, burger, hamburguesa, costillas, steak, macaroni)
  if (
    category === "usa" ||
    s.includes("macaroni") ||
    s.includes("cheese") ||
    s.includes("hamburguesa") ||
    s.includes("costilla") ||
    s.includes("bbq") ||
    s.includes("bistec")
  ) {
    return CATALOG.CAST_IRON_LODGE;
  }

  // 5. INGREDIENTS, SPICES & SUBSTITUTES (/ingredientes/, sustituto, reemplazar, clavo, jengibre, bechamel, umami)
  if (
    category === "ingredientes" ||
    s.includes("sustituto") ||
    s.includes("reemplazar") ||
    s.includes("bechamel") ||
    s.includes("umami") ||
    s.includes("especia")
  ) {
    return CATALOG.OIL_SPRAYER_SPICE_RACK;
  }

  // Default culinary star product
  return CATALOG.STAINLESS_TRIPLY_PAN;
}

/**
 * Main context engine for ChefExperto.com:
 * Given any of the 5,781 articles or 32 categories (slug, category, title),
 * returns the 3 highest-converting Amazon affiliate products tailored to that exact page.
 */
export function getContextualAmazonProducts(
  slug: string,
  category: string,
  title: string
): {
  sectionTitle: string;
  sectionSubtitle: string;
  products: [
    AmazonProductRecommendation,
    AmazonProductRecommendation,
    AmazonProductRecommendation,
  ];
} {
  const s = `${slug.toLowerCase()} ${title.toLowerCase()} ${category.toLowerCase()}`;

  // 0. NEW EXPANSION CLUSTERS (Café, Sous-Vide, Fermentación, Parrilla, Seguridad, Alérgenos)
  if (category === "cafe-y-barismo" || s.includes("espresso") || s.includes("v60") || s.includes("chemex") || s.includes("aeropress") || s.includes("prensa-francesa") || s.includes("barista")) {
    return {
      sectionTitle: "☕ Equipamiento Barista y de Extracción Recomendado en Amazon",
      sectionSubtitle:
        "Molienda uniforme de muelas, control térmico al grado y báscula de 0.1 g para lograr extracciones dulces y limpias:",
      products: [
        CATALOG.ESPRESSO_BURR_GRINDER,
        CATALOG.GOOSENECK_KETTLE_PID,
        CATALOG.PRECISION_KITCHEN_SCALE,
      ],
    };
  }

  if (category === "cocina-sous-vide" || s.includes("sous-vide") || s.includes("baja-temperatura") || s.includes("roner")) {
    return {
      sectionTitle: "🌡️ Equipo Esencial para Cocina Sous-Vide y Baja Temperatura",
      sectionSubtitle:
        "Controla el baño térmico a ±0.1 °C, sella al vacío sin aire residual y verifica el punto interno con precisión:",
      products: [
        CATALOG.SOUS_VIDE_CIRCULATOR,
        CATALOG.VACUUM_FOOD_SEALER,
        CATALOG.INSTANT_MEAT_THERMOMETER,
      ],
    };
  }

  if (category === "fermentacion-y-conservas" || s.includes("ferment") || s.includes("kefir") || s.includes("chucrut") || s.includes("encurtido") || s.includes("deshidrat")) {
    return {
      sectionTitle: "🫙 Equipamiento Seguro para Fermentación, Deshidratado y Conservas",
      sectionSubtitle:
        "Controla la salmuera al gramo, evita el oxígeno en tus frascos y deshidrata alimentos sin plásticos:",
      products: [
        CATALOG.FERMENTATION_AIRLOCK_KIT,
        CATALOG.FOOD_DEHYDRATOR_STEEL,
        CATALOG.PRECISION_KITCHEN_SCALE,
      ],
    };
  }

  if (category === "parrilla-y-ahumado" || s.includes("parrilla") || s.includes("ahumad") || s.includes("kamado") || s.includes("brisket") || s.includes("reverse-sear")) {
    return {
      sectionTitle: "🔥 Equipamiento Maestro para Parrilla, Kamado y Ahumado",
      sectionSubtitle:
        "Clava la temperatura interna en cortes gruesos y logra costras Maillard perfectas sobre brasas o hierro fundido:",
      products: [
        CATALOG.WIRELESS_BBQ_THERMOMETER,
        CATALOG.CAST_IRON_GRILL_GRIDDLE,
        CATALOG.INSTANT_MEAT_THERMOMETER,
      ],
    };
  }

  if (category === "seguridad-alimentaria" || s.includes("anisakis") || s.includes("botulismo") || s.includes("contaminacion-cruzada") || s.includes("haccp")) {
    return {
      sectionTitle: "🛡️ Herramientas de Higiene y Seguridad Alimentaria en Cocina",
      sectionSubtitle:
        "Evita la contaminación cruzada, controla la cadena de frío y conserva tus alimentos en vidrio libre de tóxicos:",
      products: [
        CATALOG.COLOR_CODED_CUTTING_BOARDS,
        CATALOG.INSTANT_MEAT_THERMOMETER,
        CATALOG.GLASS_MEAL_PREP_CONTAINERS,
      ],
    };
  }

  if (category === "cocina-sin-alergenos" || s.includes("sin-gluten") || s.includes("celiac") || s.includes("xantana") || s.includes("psyllium") || s.includes("sin-lactosa")) {
    return {
      sectionTitle: "🌾 Equipamiento Dedicado para Cocina Sin Gluten y Libre de Alérgenos",
      sectionSubtitle:
        "Evita trazas cruzadas y dosifica con exactitud harinas, xantana y psyllium en casa:",
      products: [
        CATALOG.GLUTEN_FREE_BREAD_MAKER,
        CATALOG.PRECISION_KITCHEN_SCALE,
        CATALOG.BAKING_MOLDS_SILICONE_KIT,
      ],
    };
  }

  if (s.includes("pasta-fresca") || s.includes("ravioli") || s.includes("tortellini") || s.includes("semola")) {
    return {
      sectionTitle: "🍝 Equipamiento Profesional para Pasta Fresca Artesanal en Amazon",
      sectionSubtitle:
        "Estira láminas finas y uniformes en minutos y pesa tus harinas al gramo exacto:",
      products: [
        CATALOG.PASTA_MACHINE_MARCATO,
        CATALOG.PRECISION_KITCHEN_SCALE,
        CATALOG.CUTTING_BOARD_PRO,
      ],
    };
  }

  if (s.includes("helado") || s.includes("sorbete") || s.includes("gelato") || s.includes("heladera")) {
    return {
      sectionTitle: "🍨 Heladeras y Herramientas de Precisión para Helados Artesanales",
      sectionSubtitle:
        "Logra textura sedosa sin cristales de hielo controlando frío continuo y proporciones exactas:",
      products: [
        CATALOG.ICE_CREAM_MAKER_COMPRESSOR,
        CATALOG.PRECISION_KITCHEN_SCALE,
        CATALOG.IMMERSION_HAND_BLENDER,
      ],
    };
  }

  // 1. AIR FRYER / FREIDORA DE AIRE (300+ articles on times, temperatures, chicken breast, wings, salmon)
  if (
    s.includes("freidora-de-aire") ||
    s.includes("freidora de aire") ||
    s.includes("air-fryer") ||
    s.includes("air fryer") ||
    s.includes("airfryer")
  ) {
    return {
      sectionTitle: "🔥 Equipamiento Recomendado para Freidora de Aire (Cocción Jugosa y Exacta)",
      sectionSubtitle:
        "Logra el punto interno exacto en pollo (74 °C), salmón (58 °C) y carnes crujientes sin resecar con estos 3 esenciales en Amazon:",
      products: [
        CATALOG.AIR_FRYER_XXL,
        CATALOG.INSTANT_MEAT_THERMOMETER,
        CATALOG.OIL_SPRAYER_SPICE_RACK,
      ],
    };
  }

  // 2. NON-STICK / CERAMIC / TEFLON / XYLAN / HEALTHY PANS
  if (
    s.includes("teflon") ||
    s.includes("teflón") ||
    s.includes("xylan") ||
    s.includes("pfas") ||
    s.includes("pfoa") ||
    s.includes("ceramica") ||
    s.includes("cerámica") ||
    s.includes("antiadherente") ||
    s.includes("no-se-pega") ||
    s.includes("sarten-saludable") ||
    s.includes("sartenes-menos-toxicas")
  ) {
    return {
      sectionTitle: "🥘 Las 3 Sartenes Más Saludables y Libres de Teflón/PFAS en Amazon",
      sectionSubtitle:
        "Cocina con total seguridad alimentaria sin recubrimientos tóxicos: cerámica mineral, acero inoxidable 18/10 tricapa y hierro fundido natural:",
      products: [
        CATALOG.CERAMIC_NONSTICK_PAN,
        CATALOG.STAINLESS_TRIPLY_PAN,
        CATALOG.CAST_IRON_LODGE,
      ],
    };
  }

  // 3. STAINLESS STEEL vs CAST IRON vs CARBON STEEL PANS & WOKS & GRILLS
  if (
    s.includes("wok")
  ) {
    return {
      sectionTitle: "🥢 Los Mejores Woks y Sartenes de Alta Temperatura en Amazon",
      sectionSubtitle:
        "Alcanza el sellado profesional sin que los alimentos se cuezan en su propio vapor:",
      products: [
        CATALOG.WOK_CARBON_STEEL,
        CATALOG.CARBON_STEEL_PAN,
        CATALOG.INSTANT_MEAT_THERMOMETER,
      ],
    };
  }

  if (
    s.includes("cocotte") ||
    s.includes("hierro-fundido-esmaltado") ||
    s.includes("fondo-difusor")
  ) {
    return {
      sectionTitle: "🍲 Las Mejores Ollas Cocotte de Hierro Fundido y Acero en Amazon",
      sectionSubtitle:
        "Retención de calor superior para guisos lentos, estofados, arroces caldosos y pan artesanal:",
      products: [
        CATALOG.DUTCH_OVEN_COCOTTE,
        CATALOG.CAST_IRON_LODGE,
        CATALOG.STAINLESS_TRIPLY_PAN,
      ],
    };
  }

  if (
    s.includes("grill") ||
    s.includes("plancha") ||
    s.includes("acanalada")
  ) {
    return {
      sectionTitle: "🥩 Las Mejores Planchas Grill y Sartenes de Hierro Fundido en Amazon",
      sectionSubtitle:
        "Consigue marcas de parrilla de restaurante y sellado Maillard a 180 °C+ en tu propia cocina:",
      products: [
        CATALOG.CAST_IRON_GRILL_GRIDDLE,
        CATALOG.CAST_IRON_LODGE,
        CATALOG.INSTANT_MEAT_THERMOMETER,
      ],
    };
  }

  if (
    s.includes("sarten") ||
    s.includes("sartén") ||
    s.includes("acero-inoxidable") ||
    s.includes("hierro-fundido") ||
    s.includes("acero-al-carbono") ||
    s.includes("carbon-steel")
  ) {
    return {
      sectionTitle: "🏆 Las 3 Sartenes Profesionales Mejor Valoradas por Chefs en Amazon",
      sectionSubtitle:
        "Comparativa directa de las sartenes que duran toda la vida: Acero Inoxidable 18/10 Tricapa, Hierro Fundido Pre-Curado y Cerámica sin PFAS:",
      products: [
        CATALOG.STAINLESS_TRIPLY_PAN,
        CATALOG.CAST_IRON_LODGE,
        CATALOG.CERAMIC_NONSTICK_PAN,
      ],
    };
  }

  // 4. KNIVES, DAMASCUS VG-10, SHARPENING STONES & CUTTING BOARDS
  if (
    s.includes("cuchillo") ||
    s.includes("damasco") ||
    s.includes("afilar") ||
    s.includes("afilador") ||
    s.includes("chaira") ||
    s.includes("piedra-de-afilar") ||
    s.includes("tabla-de-cortar")
  ) {
    return {
      sectionTitle: "🔪 Cuchillos de Chef, Piedras de Afilar 1000/6000 y Tablas Profesionales",
      sectionSubtitle:
        "El trío esencial de corte seguro: acero de alto carbono/Damasco VG-10, piedra al agua japonesa y tabla con canal de jugos:",
      products: [
        CATALOG.CHEF_KNIFE_DAMASCUS,
        CATALOG.WHETSTONE_1000_6000,
        CATALOG.CUTTING_BOARD_PRO,
      ],
    };
  }

  // 5. PRESSURE COOKERS, INSTANT POT & SLOW COOKERS
  if (
    s.includes("olla-a-presion") ||
    s.includes("olla-de-presion") ||
    s.includes("olla-express") ||
    s.includes("coccion-lenta") ||
    s.includes("slow-cooker") ||
    s.includes("robot-de-cocina")
  ) {
    return {
      sectionTitle: "⏱️ Las Mejores Ollas a Presión Programables y de Cocción Lenta en Amazon",
      sectionSubtitle:
        "Reduce un 70% el tiempo de cocción o cocina a fuego lento con control automático de temperatura y máxima seguridad:",
      products: [
        CATALOG.ELECTRIC_PRESSURE_COOKER,
        CATALOG.SLOW_COOKER_CERAMIC,
        CATALOG.DUTCH_OVEN_COCOTTE,
      ],
    };
  }

  // 6. BLENDERS, IMMERSION BLENDERS & FOOD PROCESSORS
  if (
    s.includes("licuadora") ||
    s.includes("batidora-de-inmersion") ||
    s.includes("batidora-de-mano") ||
    s.includes("procesador-de-alimentos") ||
    s.includes("smoothie") ||
    s.includes("batido")
  ) {
    return {
      sectionTitle: "🌪️ Las Mejores Licuadoras de Vidrio y Batidoras de Mano en Amazon",
      sectionSubtitle:
        "Consigue emulsiones sedosas, cremas sin fibras y salsas perfectas con motores de alto rendimiento y vaso de borosilicato:",
      products: [
        CATALOG.HIGH_POWER_BLENDER,
        CATALOG.IMMERSION_HAND_BLENDER,
        CATALOG.PRECISION_KITCHEN_SCALE,
      ],
    };
  }

  // 7. PIZZA, FOCACCIA, BREAD & BAKING (/reposteria/, harina, queque, bizcocho, pastel, torta, postre)
  if (
    s.includes("pizza") ||
    s.includes("focaccia") ||
    s.includes("piedra-refractaria") ||
    s.includes("baking-steel") ||
    s.includes("masa-madre")
  ) {
    return {
      sectionTitle: "🍕 Equipamiento Profesional para Pizza Napolitana, Focaccia y Pan en Casa",
      sectionSubtitle:
        "Hornea masas de alta hidratación con base crujiente y miga alveolada usando piedra de cordierita y pesaje al gramo:",
      products: [
        CATALOG.PIZZA_CORDIERITE_STONE,
        CATALOG.PRECISION_KITCHEN_SCALE,
        CATALOG.STAND_MIXER_PLANETARY,
      ],
    };
  }

  if (
    category === "reposteria" ||
    s.includes("batidora-planetaria") ||
    s.includes("amasadora") ||
    s.includes("reposteria") ||
    s.includes("harina") ||
    s.includes("queque") ||
    s.includes("bizcocho") ||
    s.includes("torta") ||
    s.includes("postre") ||
    s.includes("galleta")
  ) {
    return {
      sectionTitle: "🍰 Los 3 Imprescindibles de Repostería y Panadería de Precisión en Amazon",
      sectionSubtitle:
        "En repostería la exactitud lo es todo: amasadora planetaria, báscula digital al gramo y moldes desmontables antiadherentes:",
      products: [
        CATALOG.STAND_MIXER_PLANETARY,
        CATALOG.PRECISION_KITCHEN_SCALE,
        CATALOG.BAKING_MOLDS_SILICONE_KIT,
      ],
    };
  }

  // 8. FOOD STORAGE, REFRIGERATOR, FREEZING, BACILLUS CEREUS, BATCH COOKING & OFFICE
  if (
    category === "cocina-para-oficina" ||
    s.includes("refrigerador") ||
    s.includes("nevera") ||
    s.includes("congelar") ||
    s.includes("congelador") ||
    s.includes("bacillus") ||
    s.includes("cuanto-dura") ||
    s.includes("batch-cooking") ||
    s.includes("tupper") ||
    s.includes("marmita") ||
    s.includes("sobras") ||
    s.includes("conservar")
  ) {
    return {
      sectionTitle: "🧊 Equipamiento para Conservación Segura, Batch Cooking y Oficina",
      sectionSubtitle:
        "Mantén la cadena de frío a ≤ 4 °C, evita bacterias y lleva tus comidas caseras con frescura recién hecha:",
      products: [
        CATALOG.GLASS_MEAL_PREP_CONTAINERS,
        CATALOG.VACUUM_FOOD_SEALER,
        CATALOG.ELECTRIC_LUNCH_BOX_OFFICE,
      ],
    };
  }

  // 9. CAMPING & OUTDOOR COOKING (/cocina-para-acampar/)
  if (
    category === "cocina-para-acampar" ||
    s.includes("acampar") ||
    s.includes("camping")
  ) {
    return {
      sectionTitle: "⛺ El Mejor Equipamiento de Cocina para Acampar y Aire Libre en Amazon",
      sectionSubtitle:
        "Cocina platos calientes, cafés y asados en la naturaleza con equipo compacto, seguro y resistente:",
      products: [
        CATALOG.CAMPING_STOVE_COOKSET,
        CATALOG.CAST_IRON_LODGE,
        CATALOG.INSTANT_MEAT_THERMOMETER,
      ],
    };
  }

  // 10. THERMOMETERS, SCALES, EQUIVALENCES & COOKING TECHNIQUES
  if (
    s.includes("termometro") ||
    s.includes("termómetro") ||
    s.includes("temperatura") ||
    s.includes("bascula") ||
    s.includes("báscula") ||
    s.includes("equivalencia") ||
    s.includes("gramos") ||
    s.includes("mililitros")
  ) {
    return {
      sectionTitle: "🌡️ Instrumentos de Precisión Culinaria Recomendados por Chef Experto",
      sectionSubtitle:
        "Controla la temperatura interna al grado exacto y las proporciones en gramos como en una cocina profesional:",
      products: [
        CATALOG.INSTANT_MEAT_THERMOMETER,
        CATALOG.PRECISION_KITCHEN_SCALE,
        CATALOG.STAINLESS_MEASURING_SET,
      ],
    };
  }

  // 11. HEALTHY, SPORTS, KIDS, SENIORS & LOW BUDGET
  if (
    category === "saludable" ||
    category === "cocina-para-deportistas" ||
    category === "cocina-para-ninos" ||
    category === "cocina-para-personas-mayores" ||
    category === "cocina-para-la-concentracion-y-el-estudio"
  ) {
    return {
      sectionTitle: "🥗 Equipamiento Recomendado para Cocina Saludable, Rápida y Nutritiva",
      sectionSubtitle:
        "Cocina con mínimo aceite, mide tus macronutrientes en gramos y prepara cremas y batidos naturales en minutos:",
      products: [
        CATALOG.AIR_FRYER_XXL,
        CATALOG.PRECISION_KITCHEN_SCALE,
        CATALOG.CERAMIC_NONSTICK_PAN,
      ],
    };
  }

  if (
    category === "utensilios" ||
    category === "resenas" ||
    category === "curiosidades"
  ) {
    return {
      sectionTitle: "🏆 Los 3 Utensilios de Cocina Más Vendidos y Recomendados en Amazon",
      sectionSubtitle:
        "Equipamiento probado libre de tóxicos y con garantía de durabilidad para elevar el nivel de tu cocina:",
      products: [
        CATALOG.CERAMIC_NONSTICK_PAN,
        CATALOG.STAINLESS_TRIPLY_PAN,
        CATALOG.CHEF_KNIFE_DAMASCUS,
      ],
    };
  }

  // 12. ALL COUNTRY RECIPES, INTERNATIONAL, INGREDIENTS & GENERAL CULINARY GUIDES
  const dynamicProduct = buildDynamicCulinaryProduct(slug, title, category);

  return {
    sectionTitle: "👨‍🍳 Equipamiento Recomendado por Chef Experto para tus Recetas",
    sectionSubtitle:
      "Prepara esta y todas tus recetas con cocción uniforme, control exacto de temperatura y utensilios profesionales en Amazon:",
    products: [
      dynamicProduct,
      CATALOG.INSTANT_MEAT_THERMOMETER,
      CATALOG.CERAMIC_NONSTICK_PAN,
    ],
  };
}
