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

    // 2. Track click on an article/recipe link or card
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
        suggested_options: ["Explorar recetas", "Ver técnicas de cocina"],
        disabled: true,
      });
    }

    const userMessage = String(body.message || "").trim().slice(0, 1000);
    if (!userMessage) {
      return json({ error: "Mensaje vacío" }, 400);
    }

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
4. Si el usuario consulta por rescate culinario (ej. comida salada, salsa cortada, arroz pegado), conservación segura en refrigerador/congelador, sustitutos de ingredientes, elección de sartenes (acero inoxidable, hierro fundido, cerámica sin PFAS vs teflón) o cocina por países (España, México, Colombia, USA, Guatemala, Chile, Puerto Rico), dale la explicación técnica clara y enlázale las guías correspondientes.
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

    const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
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
    });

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
        suggested_options: ["Intentar de nuevo"],
      },
      500
    );
  }
});
