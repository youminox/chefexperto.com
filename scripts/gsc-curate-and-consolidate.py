#!/usr/bin/env python3
"""
Deterministic GSC curation, cannibalization consolidation, 410 pruning,
slug grammar cleanup, pillar upgrade, and CTR/recipeMeta enrichment
for chefexperto.com.

Fails loudly if GSC source JSON data is missing or empty.
"""

from __future__ import annotations

import collections
import json
import os
import re
import sys
import urllib.parse
from pathlib import Path
from typing import Any

REPO = Path("/home/antigravity/youminox/chefexperto.com")
GSC_DATA_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/"
    "jetski_remote_agents_3p_devbox/b5fc65a0-ae29-43ac-8c62-19dd9cbfdc12/"
    "scratch/data"
)

PAGES_16M_PATH = GSC_DATA_DIR / "pages_16m.json"
PAGES_90D_PATH = GSC_DATA_DIR / "pages_cur90.json"

DATA_DIR = REPO / "data"
POSTS_BASE_PATH = DATA_DIR / "posts.json"
POSTS_EXTRA_PATH = DATA_DIR / "posts-extra.json"
POSTS_EXP200_PATH = DATA_DIR / "posts-expansion-200.json"
CATEGORIES_PATH = DATA_DIR / "categories.json"
REDIRECTS_PATH = DATA_DIR / "redirects.json"
GSC_METRICS_PATH = DATA_DIR / "gsc_16m_metrics.json"
GSC_ACTIVE_PATH = DATA_DIR / "gsc_active_paths.json"
ROUTING_MANIFEST_PATH = DATA_DIR / "routing-manifest.json"
SEARCH_INDEX_PATH = REPO / "public" / "search-index.json"

# Canonical pillars
PILLAR_SARTEN_SIN_TEFLON = (
    "/resenas/descubre-la-mejor-sarten-antiadherente-sin-teflon-para-tu-cocina/"
)
PILLAR_TEFLON_VS_CERAMICA = (
    "/curiosidades/teflon-vs-ceramica-que-sarten-es-mejor-para-cocinar/"
)
PILLAR_SARTEN_ANTIADHERENTE = (
    "/resenas/las-mejores-sartenes-antiadherentes-para-tu-cocina-guia-de-compra/"
)
PILLAR_DARK_KITCHEN = (
    "/consejos/cuanto-cuesta-montar-un-negocio-de-dark-kitchen/"
)
PILLAR_AJO_INCOMPAT = (
    "/ingredientes/ingredientes-que-no-debes-mezclar-con-ajo/"
)

REQUIRED_SLUGS = {
    # FEATURED_SLUGS
    "sustitutos-de-la-clavo-de-olor-para-recetas-saludables",
    "descubre-la-mejor-sarten-antiadherente-sin-teflon-para-tu-cocina",
    "como-reemplazar-la-jengibre-si-no-la-tienes-en-casa",
    "receta-de-aguardiente-antioqueno",
    "receta-de-tembleque-de-coco",
    "receta-de-chupe-de-guatitas",
    # Hardcoded Homepage URLs in src/app/page.tsx
    "batch-cooking-de-2-horas-el-domingo-como-cocinar-5-bases-versatiles-para-armar-15-almuerzos-distintos",
    "tabla-maestra-de-equivalencias-en-cocina-de-tazas-y-cucharadas-a-gramos-y-mililitros-por-ingrediente",
    "cuanto-dura-arroz-blanco-cocido-en-el-refrigerador-y-como-evitar-esporas-de-bacillus-cereus-y-mantener-el-grano-suelto",
    "tabla-de-tiempos-y-temperatura-para-pechuga-de-pollo-entera-y-en-filetes-en-freidora-de-aire-190-c-14-18-min",
    "como-arreglar-una-sopa-guiso-o-estofado-que-quedo-demasiado-salado-en-minutos-dilucion-con-caldo-sin-sal-almidon-o-equilibrio-acido-graso",
    # Consolidated pillars
    "teflon-vs-ceramica-que-sarten-es-mejor-para-cocinar",
    "las-mejores-sartenes-antiadherentes-para-tu-cocina-guia-de-compra",
    "cuanto-cuesta-montar-un-negocio-de-dark-kitchen",
    "ingredientes-que-no-debes-mezclar-con-ajo",
}

COUNTRY_CATEGORIES = [
    "espana",
    "mexico",
    "colombia",
    "usa",
    "guatemala",
    "chile",
    "puerto-rico",
]

EVERGREEN_CAPS = {
    "ingredientes": 26,
    "utensilios": 26,
    "resenas": 12,
    "tecnicas": 24,
    "reposteria": 20,
    "saludable": 16,
    "rapida": 14,
    "curiosidades": 12,
    "consejos": 14,
    "tips": 12,
    "cafe-y-barismo": 5,
    "cocina-sous-vide": 5,
    "fermentacion-y-conservas": 5,
    "parrilla-y-ahumado": 5,
    "seguridad-alimentaria": 5,
    "cocina-sin-alergenos": 5,
    "cocina-para-principiantes": 5,
    "cocina-para-oficina": 5,
    "cocina-sostenible": 4,
    "cocina-para-la-concentracion-y-el-estudio": 4,
    "cocina-con-bajo-presupuesto": 4,
    "cocina-para-personas-mayores": 4,
    "cocina-para-ninos": 4,
    "cocina-para-acampar": 4,
    "cocina-para-deportistas": 0,  # mostly synthetic matrix; only GSC winners redirected
    "internacional": 4,
    "tendencias": 4,
    "mejores-chef": 4,
    "blog": 4,
    "restaurantes-de-america": 0,  # only real GSC winners kept
    "restaurantes-en-europa": 0,   # only real GSC winners kept
}

CUISINE_NAMES = {
    "espana": "Española",
    "mexico": "Mexicana",
    "colombia": "Colombiana",
    "usa": "Estadounidense",
    "guatemala": "Guatemalteca",
    "chile": "Chilena",
    "puerto-rico": "Puertorriqueña",
}


def load_json(path: Path) -> Any:
    if not path.exists():
        print(f"ERROR: Missing required file: {path}", file=sys.stderr)
        sys.exit(1)
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def norm_path(url_or_path: str) -> str:
    p = urllib.parse.urlparse(url_or_path).path
    if not p.startswith("/"):
        p = "/" + p
    if not p.endswith("/"):
        p = p + "/"
    return p


def load_gsc_metrics() -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    p16 = load_json(PAGES_16M_PATH)
    p90 = load_json(PAGES_90D_PATH)
    if not isinstance(p16, list) or len(p16) < 100:
        print(f"ERROR: pages_16m.json looks empty/invalid ({len(p16) if isinstance(p16, list) else 'bad'})", file=sys.stderr)
        sys.exit(1)

    by_path: dict[str, dict[str, Any]] = {}
    by_slug: dict[str, dict[str, Any]] = {}

    for r in p16:
        path = norm_path(r["keys"][0])
        cl = float(r.get("clicks", 0))
        im = float(r.get("impressions", 0))
        pos = float(r.get("position", 99.0))
        entry = by_path.setdefault(
            path, {"clicks_16m": 0, "imps_16m": 0, "best_pos_16m": 999.0, "imps_90d": 0}
        )
        entry["clicks_16m"] += int(round(cl))
        entry["imps_16m"] += int(round(im))
        entry["best_pos_16m"] = min(entry["best_pos_16m"], round(pos, 1))

        parts = [x for x in path.strip("/").split("/") if x]
        if len(parts) == 2:
            sl = parts[1]
            se = by_slug.setdefault(
                sl, {"clicks_16m": 0, "imps_16m": 0, "best_pos_16m": 999.0, "imps_90d": 0}
            )
            se["clicks_16m"] += int(round(cl))
            se["imps_16m"] += int(round(im))
            se["best_pos_16m"] = min(se["best_pos_16m"], round(pos, 1))

    for r in p90:
        path = norm_path(r["keys"][0])
        im90 = int(round(float(r.get("impressions", 0))))
        if path in by_path:
            by_path[path]["imps_90d"] += im90
        else:
            by_path[path] = {
                "clicks_16m": 0,
                "imps_16m": 0,
                "best_pos_16m": round(float(r.get("position", 99.0)), 1),
                "imps_90d": im90,
            }
        parts = [x for x in path.strip("/").split("/") if x]
        if len(parts) == 2:
            sl = parts[1]
            if sl in by_slug:
                by_slug[sl]["imps_90d"] += im90
            else:
                by_slug[sl] = {
                    "clicks_16m": 0,
                    "imps_16m": 0,
                    "best_pos_16m": round(float(r.get("position", 99.0)), 1),
                    "imps_90d": im90,
                }

    return by_path, by_slug


def is_matrix_spam(post: dict[str, Any]) -> bool:
    slug = post["slug"].lower()
    cat = post["category"].lower()

    # Keep explicitly required slugs
    if slug in REQUIRED_SLUGS:
        return False

    # Numbered programmatic clones
    if re.search(r"(opcion-\d+|receta-\d+|-(?:1[0-9]|2[0-9]|[5-9]\d|1\d\d)-para-)", slug):
        return True
    if re.search(r"-(?:4|5)$", slug):
        return True

    # Fitness country x goal matrix
    if re.search(
        r"(menu-semanal-con-influencia-de-|recetas-altas-en-proteina-al-estilo-|"
        r"comidas-rapidas-con-influencia-de-|alimentacion-estilo-|que-comen-los-atletas-)",
        slug,
    ):
        return True

    # Mismatched country x dish hallucinations in internacional
    if cat == "internacional" and re.search(
        r"(comida-callejera-de-|como-preparar-el-autentico-.*-de-|que-lleva-el-autentico-.*-de-|"
        r"los-secretos-del-verdadero-.*-de-|como-se-hace-el-.*-tipico-de-|"
        r"como-se-hace-la-.*-tipic[oa]-de-)",
        slug,
    ):
        return True

    # Budget menu clone matrix
    if slug.startswith("menu-del-dia-barato-"):
        return True

    # Nonsensical culinary comparison / template pairs
    if re.search(
        r"(^diferencias-entre-.*-y-ajo|^comparativa-entre-ajo-y-|^comparativa-entre-vinagre-y-ajo|"
        r"^tecnicas-para-emplatar-ajo|^que-es-ajo-y-como-se-hace-bien|"
        r"^diferencias-entre-.*-y-(?:ajo|perejil|comino|vinagre|cilantro|laurel|clavo|mostaza|romero))",
        slug,
    ):
        return True

    if cat in {"tecnicas", "utensilios"} and re.search(
        r"^(diferencias-entre-|comparativa-entre-)", slug
    ):
        return True

    if cat == "blog" and re.search(r"^(que-es-.*-y-como-se-hace-bien|tecnicas-para-emplatar-)", slug):
        return True

    return False


def classify_sarten_consolidation(post: dict[str, Any]) -> str | None:
    """
    Map overlapping cookware/sartén clones into the 3 canonical pillars.
    Never consolidates non-sartén utensil guides or the 3 pillars themselves.
    """
    slug = post["slug"].lower()
    cat = post["category"].lower()
    if slug in {
        "descubre-la-mejor-sarten-antiadherente-sin-teflon-para-tu-cocina",
        "teflon-vs-ceramica-que-sarten-es-mejor-para-cocinar",
        "las-mejores-sartenes-antiadherentes-para-tu-cocina-guia-de-compra",
    }:
        return None

    # Only consolidate resenas/curiosidades/utensilios/blog/consejos sartén & teflón/cerámica clones
    if cat not in {"resenas", "curiosidades", "utensilios", "blog", "consejos"}:
        return None

    # Pillar B: Cerámica vs Teflón vs Acero / Aluminio comparisons & ceramic pan reviews
    if re.search(
        r"(ceramica-vs-teflon|teflon-o-ceramica|ceramica-o-teflon|teflon-o-el-acero|"
        r"ceramica-o-el-acero|aluminio-o-ceramica|ollas-de-ceramica|sartenes-de-ceramica|"
        r"sarten-de-ceramica|cocinar-en-ceramica|xylan-vs-teflon|ptfe-vs-)",
        slug,
    ):
        return PILLAR_TEFLON_VS_CERAMICA

    # Pillar A: Sin teflón / saludables / menos tóxicas / sin aceite / material más seguro
    if re.search(
        r"(sartenes-para-la-salud|sartenes-son-las-mas-sanas|sartenes-menos-toxicas|"
        r"sarten-que-no-necesita-aceite|sin-teflon|material-mas-seguro-para-cocinar|"
        r"mejor-material-para-ollas-y-sartenes|sartenes-saludables|cocinar-sin-teflon|"
        r"peligros-del-teflon|es-seguro-cocinar-con-teflon|sartenes-libres-de-pfoa)",
        slug,
    ):
        return PILLAR_SARTEN_SIN_TEFLON

    # Pillar C: Antiadherentes / no se pegan / qué usan los chefs / marcas / huevos / freír / Tramontina
    if re.search(
        r"(sarten-que-no-se-pega|sartenes-que-no-se-pegan|sarten-en-el-que-nada-se-pega|"
        r"marca-de-sartenes|sarten-para-freir|sartenes-que-usan-los-chefs|"
        r"mejores-sartenes-para-tu-cocina|sarten-perfecto-para-freir-huevos|"
        r"sartenes-tramontina|antiadherente-que-usa-tramontina|sarten-es-de-buena-calidad|"
        r"sarten-antiadherente-royal-prestige|sartenes-antiadherentes|mejor-sarten-antiadherente)",
        slug,
    ):
        return PILLAR_SARTEN_ANTIADHERENTE

    return None


def strip_ai_preambles(content: str) -> str:
    if not content:
        return content
    # Strip leading leaked LLM chatter paragraphs
    patterns = [
        r"<p[^>]*>\s*(?:Por supuesto,\s*te proporcionar[eé]|Claro,\s*entendido\.|Aqu[ií]\s+tienes\s+el\s+contenido|Como\s+modelo\s+de\s+lenguaje)[\s\S]*?</p>",
        r"<p[^>]*>\s*Play on YouTube\s*</p>",
        r"Play on YouTube\s*",
    ]
    cleaned = content
    for pat in patterns:
        cleaned = re.sub(pat, "", cleaned, count=2, flags=re.I)
    # Remove leading empty paragraphs left over
    cleaned = re.sub(r"^(?:\s*<p[^>]*>\s*</p>)+", "", cleaned, flags=re.I).strip()
    return cleaned


def fix_grammar_in_slug(slug: str) -> str | None:
    """Fix obvious Spanish gender/plural template mistakes on unindexed low-value slugs."""
    replacements = [
        ("los-tabla-de-cortars", "las-tablas-de-cortar"),
        ("molde-de-siliconas", "moldes-de-silicona"),
        ("molde-para-hornears", "moldes-para-hornear"),
        ("el-uso-del-mostaza", "el-uso-de-la-mostaza"),
        ("la-clavo-de-olor", "el-clavo-de-olor"),
        ("la-aceite-de-oliva", "el-aceite-de-oliva"),
        ("la-jengibre", "el-jengibre"),
        ("la-romero", "el-romero"),
        ("la-oregano", "el-oregano"),
        ("la-comino", "el-comino"),
        ("la-vinagre", "el-vinagre"),
        ("la-laurel", "el-laurel"),
        ("la-ajo", "el-ajo"),
        ("la-perejil", "el-perejil"),
        ("la-cilantro", "el-cilantro"),
        ("la-tomillo", "el-tomillo"),
        ("el-pimienta", "la-pimienta"),
        ("el-canela", "la-canela"),
        ("el-cebolla", "la-cebolla"),
        ("el-mostaza", "la-mostaza"),
        ("el-harina", "la-harina"),
        ("el-mantequilla", "la-mantequilla"),
        ("el-sal-", "la-sal-"),
    ]
    new_slug = slug
    for old, new in replacements:
        if old in new_slug:
            new_slug = new_slug.replace(old, new)
    return new_slug if new_slug != slug else None


def clean_spanish_title(text: str) -> str:
    if not text:
        return text
    fixes = [
        (r"\bla clavo de olor\b", "el clavo de olor"),
        (r"\bde la clavo de olor\b", "del clavo de olor"),
        (r"\bla aceite de oliva\b", "el aceite de oliva"),
        (r"\bla jengibre\b", "el jengibre"),
        (r"\bla romero\b", "el romero"),
        (r"\bla orégano\b", "el orégano"),
        (r"\bla comino\b", "el comino"),
        (r"\bla vinagre\b", "el vinagre"),
        (r"\bla laurel\b", "el laurel"),
        (r"\bla ajo\b", "el ajo"),
        (r"\blos tabla de cortars\b", "las tablas de cortar"),
        (r"\bmolde de siliconas\b", "moldes de silicona"),
        (r"\bmolde para hornears\b", "moldes para hornear"),
        (r"\bdel mostaza\b", "de la mostaza"),
    ]
    out = text
    for pat, rep in fixes:
        out = re.sub(pat, rep, out, flags=re.I)
    return out


def is_valid_post_quality(post: dict[str, Any]) -> tuple[bool, int]:
    html = post.get("content") or ""
    if not post.get("title") or len(post["title"]) < 5:
        return False, 0
    if not post.get("featuredImageUrl"):
        return False, 0
    h2_count = len(re.findall(r"<h2[\s>]", html, flags=re.I))
    plain_len = len(re.sub(r"<[^>]+>", " ", html).strip())
    if h2_count < 3 or plain_len < 1800:
        return False, plain_len
    score = plain_len
    if post.get("recipeMeta"):
        score += 1200
    if post.get("keyTakeaways"):
        score += 600
    if re.search(r"<table[\s>]", html, flags=re.I):
        score += 500
    if re.search(r"<ul[\s>]", html, flags=re.I) and re.search(r"<ol[\s>]", html, flags=re.I):
        score += 400
    return True, score


def prepend_html_if_missing(post: dict[str, Any], marker: str, html_block: str) -> None:
    content = post.get("content") or ""
    if marker in content:
        return
    post["content"] = html_block.strip() + "\n\n" + content.strip()


def append_faq_if_missing(post: dict[str, Any], marker: str, faq_html: str) -> None:
    content = post.get("content") or ""
    if marker in content:
        return
    post["content"] = content.strip() + "\n\n" + faq_html.strip()


def enrich_pillars_and_ctr(posts_by_slug: dict[str, dict[str, Any]]) -> None:
    # 1) Pillar A: Sin Teflón / Saludables
    pa = posts_by_slug.get("descubre-la-mejor-sarten-antiadherente-sin-teflon-para-tu-cocina")
    if pa:
        pa["title"] = "Mejores Sartenes sin Teflón ni PFAS: Guía Técnica por Material"
        pa["seoTitle"] = "Mejores Sartenes sin Teflón ni PFAS (Comparativa Real)"
        pa["seoDescription"] = (
            "Comparamos acero inoxidable 18/10, hierro fundido, acero al carbono y cerámica libre de PFAS: "
            "cuál no se pega, dura más y es más segura para cocinar."
        )
        pa["keyTakeaways"] = [
            "El acero inoxidable 18/10 tricapa y el hierro fundido son 100% libres de PTFE/PFAS y duran décadas.",
            "Las sartenes de cerámica sol-gel evitan el teflón tradicional, pero rinden mejor a fuego medio-bajo (≤ 200 °C).",
            "Para que nada se pegue sin recubrimiento, precalienta en seco y usa aceite justo antes del alimento (prueba de la gota).",
        ]
        prepend_html_if_missing(
            pa,
            "data-pillar=\"sartenes-sin-teflon\"",
            """
<div data-pillar="sartenes-sin-teflon">
<p><strong>Respuesta rápida:</strong> si buscas una sartén duradera y libre de teflón (PTFE/PFAS), el <strong>acero inoxidable 18/10 tricapa</strong> es la opción más versátil para uso diario; el <strong>hierro fundido o acero al carbono curado</strong> gana en sellado y antiadherencia natural; y la <strong>cerámica sol-gel</strong> es ideal para huevos y pescado delicado a fuego suave.</p>
<h2>Tabla Comparativa: Mejores Sartenes Saludables sin Teflón ni PFAS</h2>
<table>
<thead><tr><th>Material</th><th>Libre de PFAS/PTFE</th><th>Temp. máxima segura</th><th>Inducción</th><th>Durabilidad real</th><th>Mejor uso</th></tr></thead>
<tbody>
<tr><td>Acero inoxidable 18/10 tricapa</td><td>Sí (100%)</td><td>&gt; 260 °C / Horno</td><td>Sí</td><td>20+ años</td><td>Carnes, salsas, salteados y uso diario</td></tr>
<tr><td>Hierro fundido (curado)</td><td>Sí (100%)</td><td>&gt; 280 °C / Horno</td><td>Sí</td><td>De por vida</td><td>Sellado fuerte, plancha y guisos</td></tr>
<tr><td>Acero al carbono (curado)</td><td>Sí (100%)</td><td>&gt; 260 °C / Horno</td><td>Sí</td><td>20+ años</td><td>Huevos, tortillas, verduras y wok</td></tr>
<tr><td>Cerámica sol-gel</td><td>Sí (si indica PTFE/PFAS-free)</td><td>180–200 °C</td><td>Según base</td><td>1–3 años</td><td>Huevos, crepes y cocina con poco aceite</td></tr>
<tr><td>Teflón clásico (PTFE)</td><td>No (fluoropolímero)</td><td>220–240 °C (no vaciar en seco)</td><td>Según base</td><td>1–2 años</td><td>Cocción delicada a fuego bajo</td></tr>
</tbody>
</table>
</div>
""",
        )
        append_faq_if_missing(
            pa,
            "data-faq=\"sartenes-sin-teflon\"",
            """
<div data-faq="sartenes-sin-teflon">
<h2>Preguntas Frecuentes sobre Sartenes sin Teflón y Materiales Seguros</h2>
<h3>¿Cuál es el material más seguro para cocinar todos los días?</h3>
<p>El acero inoxidable 18/10, el hierro fundido, el acero al carbono y el vidrio templado son inertes, no liberan vapores al sobrecalentarse y no dependen de recubrimientos que se rayen con el tiempo.</p>
<h3>¿Las sartenes de cerámica son realmente mejores que el teflón para la salud?</h3>
<p>Una sartén de cerámica sol-gel certificada libre de PTFE y PFAS evita los fluoropolímeros del teflón convencional. Sin embargo, para que conserve su antiadherencia debes usarla siempre a fuego bajo o medio y lavarla a mano.</p>
<h3>¿Cómo lograr que no se peguen los alimentos en acero inoxidable?</h3>
<p>Calienta la sartén vacía hasta que una gota de agua forme perlas que bailan (efecto Leidenfrost), baja a fuego medio, añade una capa fina de aceite y coloca el alimento seco.</p>
</div>
""",
        )

    # 2) Pillar B: Teflón vs Cerámica vs Acero Inoxidable
    pb = posts_by_slug.get("teflon-vs-ceramica-que-sarten-es-mejor-para-cocinar")
    if pb:
        pb["title"] = "Cerámica vs Teflón vs Acero Inoxidable: Qué Sartén Elegir"
        pb["seoTitle"] = "Cerámica vs Teflón vs Acero Inoxidable (Diferencias Clave)"
        pb["seoDescription"] = (
            "Diferencias reales entre teflón (PTFE), Xylan, cerámica sol-gel y acero inoxidable: "
            "salud, antiadherencia, calor máximo y vida útil antes de comprar."
        )
        pb["keyTakeaways"] = [
            "El teflón (PTFE) y Xylan son recubrimientos de fluoropolímero; no deben sobrecalentarse por encima de 240 °C en vacío.",
            "La cerámica sol-gel resiste mejor el choque sin PFAS, pero pierde antiadherencia más rápido si se usa a fuego alto.",
            "El aluminio desnudo calienta rápido pero requiere recubrimiento; combinado con base de acero ofrece buen reparto térmico.",
        ]
        prepend_html_if_missing(
            pb,
            "data-pillar=\"teflon-vs-ceramica\"",
            """
<div data-pillar="teflon-vs-ceramica">
<p><strong>Resumen directo:</strong> elige <strong>cerámica sol-gel</strong> si cocinas huevos y pescado a fuego medio sin PTFE/PFAS; <strong>acero inoxidable</strong> si buscas la opción más sana y duradera para dorar y desglasar; y recuerda que <strong>Xylan</strong> y <strong>Teflón</strong> pertenecen a la familia de antiadherentes de fluoropolímero (PTFE) con comportamiento similar.</p>
<h2>Comparativa: Teflón (PTFE) vs Xylan vs Cerámica vs Acero Inoxidable</h2>
<table>
<thead><tr><th>Criterio</th><th>Cerámica sol-gel</th><th>Teflón (PTFE) / Xylan</th><th>Acero inoxidable</th><th>Aluminio anodizado</th></tr></thead>
<tbody>
<tr><td>Recubrimiento</td><td>Sílice inorgánica</td><td>Fluoropolímero (PTFE)</td><td>Sin recubrimiento</td><td>Capa oxidada dura</td></tr>
<tr><td>Antiadherencia inicial</td><td>Alta</td><td>Muy alta</td><td>Técnica (precalentado)</td><td>Media</td></tr>
<tr><td>Vida útil media</td><td>1 a 3 años</td><td>1 a 2 años</td><td>Más de 20 años</td><td>5 a 10 años</td></tr>
<tr><td>Apta para fuego alto</td><td>No (degrada el brillo)</td><td>No (máx. 240 °C)</td><td>Sí</td><td>Sí</td></tr>
<tr><td>Riesgo al rayarse</td><td>Bajo</td><td>Se desprende capa</td><td>Inexistente</td><td>Bajo</td></tr>
</tbody>
</table>
</div>
""",
        )
        append_faq_if_missing(
            pb,
            "data-faq=\"teflon-vs-ceramica\"",
            """
<div data-faq="teflon-vs-ceramica">
<h2>Preguntas Frecuentes: Xylan, Cerámica y Teflón</h2>
<h3>¿Cuál es la diferencia entre Xylan y Teflón?</h3>
<p>Ambos son marcas comerciales de recubrimientos antiadherentes a base de PTFE (Teflón de Chemours y Xylan de Whitford/PPG). Ofrecen deslizamiento similar y requieren evitar utensilios metálicos y fuego alto en seco.</p>
<h3>¿Qué es mejor: sartén de cerámica o de acero inoxidable?</h3>
<p>Si buscas una sola sartén eterna para sellar carnes y preparar salsas, el acero inoxidable gana. Si solo necesitas una sartén dedicada para huevos y crepes con mínimo aceite, la cerámica resulta más cómoda.</p>
<h3>¿Cerámica o aluminio para ollas y sartenes?</h3>
<p>Muchas sartenes "de cerámica" tienen núcleo de aluminio para distribuir el calor y recubrimiento cerámico por dentro. Así obtienes el calentamiento rápido del aluminio sin contacto directo del alimento con el metal.</p>
</div>
""",
        )

    # 3) Pillar C: Sartenes Antiadherentes que no se pegan
    pc = posts_by_slug.get("las-mejores-sartenes-antiadherentes-para-tu-cocina-guia-de-compra")
    if pc:
        pc["title"] = "Sartenes que No se Pegan: Marcas, Qué Usan los Chefs y Cómo Elegir"
        pb_t = "Sartenes que No se Pegan: Guía de Marcas y Uso Profesional"
        pc["seoTitle"] = pb_t
        pc["seoDescription"] = (
            "Descubre cómo se llaman las sartenes que no se pegan, qué modelos usan los chefs para "
            "freír huevos y carnes, y cómo evaluar marcas como Tramontina o acero tricapa."
        )
        pc["keyTakeaways"] = [
            "No existe una única sartén eterna antiadherente: los chefs combinan acero inoxidable/hierro para dorar y una antiadherente solo para huevos.",
            "En marcas comerciales (como Tramontina), verifica siempre el grosor del fondo difusor y el tipo de antiadherente (Starflon, cerámica o triple capa).",
            "La mayoría de antiadherentes fallan antes de tiempo por lavavajillas, fuego máximo en seco o choque térmico bajo el grifo.",
        ]
        prepend_html_if_missing(
            pc,
            "data-pillar=\"sartenes-antiadherentes\"",
            """
<div data-pillar="sartenes-antiadherentes">
<p><strong>Lo que usan los chefs en cocina profesional:</strong> la combinación ganadora no es comprar el juego de 12 piezas más caro, sino tener <strong>1 sartén de acero inoxidable tricapa o hierro fundido</strong> para dorar, freír y saltear a fuego vivo, y <strong>1 sartén antiadherente de 24 cm</strong> (cerámica o Starflon/titanio sin PFOA) reservada exclusivamente para huevos, pescado y tortillas.</p>
<h2>Qué Revisar Antes de Comprar una Sartén que No se Pegue</h2>
<table>
<thead><tr><th>Tipo de sartén</th><th>Mejor para</th><th>Fondo recomendado</th><th>Cuidado clave</th></tr></thead>
<tbody>
<tr><td>Antiadherente reforzada (titanio / Starflon)</td><td>Huevos y tortillas diarias</td><td>≥ 3,5 mm con disco de acero</td><td>Solo fuego medio-bajo y espátula de silicona</td></tr>
<tr><td>Cerámica sol-gel</td><td>Cocina ligera sin PTFE</td><td>Aluminio forjado ≥ 4 mm</td><td>Lavar a mano una vez fría</td></tr>
<tr><td>Acero al carbono curado</td><td>Huevos crujientes y crepes</td><td>2,5–3 mm uniforme</td><td>Secar al fuego y aceitar tras lavar</td></tr>
<tr><td>Acero inoxidable tricapa</td><td>Freír carnes, verduras y salsas</td><td>Triple capa hasta el borde</td><td>Precalentar antes de añadir aceite</td></tr>
</tbody>
</table>
</div>
""",
        )
        append_faq_if_missing(
            pc,
            "data-faq=\"sartenes-antiadherentes\"",
            """
<div data-faq="sartenes-antiadherentes">
<h2>Preguntas Frecuentes sobre Sartenes Antiadherentes</h2>
<h3>¿Cómo se llaman las sartenes en las que no se pega nada?</h3>
<p>Se denominan sartenes antiadherentes. Pueden lograr ese efecto por recubrimiento (PTFE sin PFOA, titanio, cerámica sol-gel) o por polimerización natural de aceite sobre hierro fundido o acero al carbono curado.</p>
<h3>¿Qué antiadherente usa Tramontina?</h3>
<p>La mayoría de líneas antiadherentes de Tramontina usan su recubrimiento Starflon (libre de PFOA). Para mayor duración conviene elegir sus líneas de aluminio forjado grueso o su gama de acero inoxidable triple fondo.</p>
</div>
""",
        )

    # 4) Dark Kitchen Pillar
    pdk = posts_by_slug.get("cuanto-cuesta-montar-un-negocio-de-dark-kitchen")
    if pdk:
        pdk["title"] = "Cómo Montar una Dark Kitchen Rentable: Costos, Permisos y Nichos"
        pdk["seoTitle"] = "Cómo Montar una Dark Kitchen: Costos Reales y Nichos"
        pdk["seoDescription"] = (
            "Guía práctica para lanzar una dark kitchen rentable: inversión inicial, permisos sanitarios, "
            "márgenes en apps de delivery y nichos rentables (empanadas, menús, ensaladas)."
        )
        pdk["keyTakeaways"] = [
            "Descuenta siempre la comisión de las apps de reparto (25–35%) y el empaque antes de fijar tu precio de venta.",
            "Los nichos con mejor margen son carta corta de alta rotación: empanadas, bowls/ensaladas, pastas, menús ejecutivos y postres.",
            "Empieza validando un solo menú de 6–10 platos en cocina compartida antes de invertir en equipamiento propio.",
        ]
        prepend_html_if_missing(
            pdk,
            "data-pillar=\"dark-kitchen\"",
            """
<div data-pillar="dark-kitchen">
<p><strong>Clave de rentabilidad:</strong> montar una <em>dark kitchen</em> exige menos capital que un restaurante tradicional, pero el margen depende de controlar el <strong>food cost (25–32%)</strong>, el <strong>empaque antiderrame</strong> y la <strong>comisión de plataformas de delivery (25–35%)</strong>.</p>
<h2>Estructura de Inversión y Nichos Más Rentables en Delivery</h2>
<table>
<thead><tr><th>Partida / Nicho</th><th>Rango orientativo</th><th>Factor crítico</th></tr></thead>
<tbody>
<tr><td>Cocina compartida / alquiler mensual</td><td>Bajo–Medio</td><td>Ubicación en radio de alta demanda delivery</td></tr>
<tr><td>Equipamiento base e inoxidable</td><td>Medio</td><td>Equipos multifunción (horno convección, frío industrial)</td></tr>
<tr><td>Empanadas / hamburguesas / pizzas</td><td>Food cost 24–30%</td><td>Viajan bien y tienen ticket promedio escalable en combos</td></tr>
<tr><td>Ensaladas / comida fitness / box lunch</td><td>Food cost 28–34%</td><td>Recurrentes de lunes a viernes (suscripción semanal)</td></tr>
<tr><td>Permisos sanitarios y registro fiscal</td><td>Obligatorio</td><td>Manipulación de alimentos y licencia comercial vigente</td></tr>
</tbody>
</table>
</div>
""",
        )

    # 5) Ajo Incompatibilities Pillar
    pajo = posts_by_slug.get("ingredientes-que-no-debes-mezclar-con-ajo")
    if pajo:
        pajo["title"] = "Alimentos que No Debes Mezclar con Ajo (Cocina, Digestión y Salud)"
        pajo["seoTitle"] = "Alimentos que No Debes Mezclar con Ajo (Guía Práctica)"
        pajo["seoDescription"] = (
            "Qué ingredientes y medicamentos evitar con ajo: aceite a temperatura ambiente (riesgo de "
            "botulismo), exceso de ácidos en crudo, anticoagulantes y errores de cocción."
        )
        pajo["keyTakeaways"] = [
            "Nunca conserves ajo fresco sumergido en aceite a temperatura ambiente: el entorno anaerobio favorece el riesgo de botulismo.",
            "Evita quemar el ajo en sartén muy caliente: se vuelve amargo en segundos y arruina todo el sofrito.",
            "Si tomas anticoagulantes o sufres reflujo, modera el consumo de ajo crudo en grandes cantidades y consulta a tu médico.",
        ]
        prepend_html_if_missing(
            pajo,
            "data-pillar=\"ajo-incompatibilidades\"",
            """
<div data-pillar="ajo-incompatibilidades">
<p><strong>Respuesta directa:</strong> en la cocina conviene evitar mezclar <strong>ajo crudo con aceite sin refrigerar</strong> (riesgo de botulismo), <strong>sofrito a fuego muy alto</strong> (amargor inmediato) y <strong>exceso de cítricos/lácteos sensibles</strong> que cortan o tapan aromas. En salud, modera el ajo crudo junto a medicamentos anticoagulantes o si tienes gastritis.</p>
<h2>Tabla de Combinaciones y Errores a Evitar con el Ajo</h2>
<table>
<thead><tr><th>Combinación / Práctica</th><th>Motivo</th><th>Qué hacer en su lugar</th></tr></thead>
<tbody>
<tr><td>Ajo crudo en aceite a temp. ambiente</td><td>Riesgo de toxina botulínica (Clostridium botulinum)</td><td>Refrigerar máximo 4 días o usar ajo deshidratado</td></tr>
<tr><td>Ajo picado en aceite humeante</td><td>Se quema y aporta amargor metálico</td><td>Añadir al sofrito a fuego bajo cuando la cebolla esté traslúcida</td></tr>
<tr><td>Dosis altas con anticoagulantes</td><td>Posible efecto aditivo en coagulación</td><td>Consultar al médico y usar dosis culinarias normales</td></tr>
<tr><td>Ajo crudo en exceso con lácteos calientes</td><td>Acidez y olor agresivo desequilibran salsas suaves</td><td>Asar el ajo entero (sabor dulce y cremoso) antes de triturar</td></tr>
<tr><td>Ajo crudo con comidas muy ácidas (estómago sensible)</td><td>Puede acentuar acidez o reflujo</td><td>Cocinarlo previamente para suavizar la alicina</td></tr>
</tbody>
</table>
</div>
""",
        )

    # 6) High-CTR Overrides & RecipeMeta for top GSC opportunities
    ctr_data: dict[str, dict[str, Any]] = {
        "como-reemplazar-la-nuez-moscada-si-no-la-tienes-en-casa": {
            "seoTitle": "6 Sustitutos de la Nuez Moscada (Equivalencias Exactas)",
            "seoDescription": (
                "Sustituye 1 cdta de nuez moscada por macis (1:1), canela + clavo (3:1), pimienta de Jamaica "
                "o jengibre en polvo: tabla exacta para bechamel, purés y postres."
            ),
            "keyTakeaways": [
                "Macis es el reemplazo más fiel en aroma y color: usa proporción exacta 1:1.",
                "Para bechamel o puré de patata funciona mejor pimienta blanca + pizca de pimienta de Jamaica.",
                "En postres mezcla 3 partes de canela con 1 parte de clavo de olor molido.",
            ],
            "lead": "<p><strong>Equivalencia rápida:</strong> por cada 1 cucharadita de nuez moscada puedes usar <strong>1 cdta de macis</strong>, <strong>3/4 cdta de pimienta de Jamaica</strong>, o <strong>3/4 cdta de canela + 1/4 cdta de clavo molido</strong> en postres y cremas.</p>",
        },
        "sustitutos-de-la-clavo-de-olor-para-recetas-saludables": {
            "seoTitle": "6 Sustitutos del Clavo de Olor (Equivalencias 1:1)",
            "seoDescription": (
                "¿Sin clavo de olor? Sustituye 1 cdta por pimienta de Jamaica (1:1), nuez moscada, canela "
                "o anís estrellado con medidas exactas para guisos, infusiones y postres."
            ),
            "keyTakeaways": [
                "La pimienta de Jamaica es el sustituto más parecido al clavo entero o molido (proporción 1:1).",
                "En caldos e infusiones usa 1 estrella de anís o 1/2 rama de canela por cada 3–4 clavos.",
                "Ajusta al final porque el clavo molido concentra mucho aroma dulce y picante.",
            ],
            "lead": "<p><strong>Equivalencia rápida:</strong> para reemplazar <strong>1 cdta de clavo molido</strong> usa <strong>1 cdta de pimienta de Jamaica</strong> o <strong>3/4 cdta de canela + 1/4 cdta de nuez moscada</strong>. En guisos e infusiones, 1 estrella de anís equivale a unos 3 clavos enteros.</p>",
        },
        "cual-es-la-mejor-forma-de-conservar-la-clavo-de-olor": {
            "seoTitle": "Cómo Conservar el Clavo de Olor para que No Pierda Aroma",
            "seoDescription": (
                "Conserva el clavo de olor entero hasta 3–4 años y molido 6–12 meses: frasco hermético de "
                "vidrio, luz, humedad y cómo saber si todavía tiene aceite esencial."
            ),
            "keyTakeaways": [
                "Guárdalo entero en frasco de vidrio opaco y hermético, lejos de la estufa y el vapor.",
                "El clavo entero dura 3–4 años; una vez molido pierde potencia aromática en 6–12 meses.",
                "Prueba rápida: si flota vertical o deja marca aceitosa al presionarlo en papel, sigue fresco.",
            ],
            "lead": "<p><strong>Dato clave:</strong> el <strong>clavo de olor entero conserva su aroma 3 a 4 años</strong> en un frasco hermético de vidrio lejos de la luz y la estufa; el <strong>molido dura 6 a 12 meses</strong>. Comprueba su frescura presionando un clavo sobre papel: si suelta aceite aromático, sigue activo.</p>",
        },
        "como-reemplazar-la-jengibre-si-no-la-tienes-en-casa": {
            "seoTitle": "Sustituto del Jengibre Fresco o en Polvo (Proporciones)",
            "seoDescription": (
                "¿No tienes jengibre? Reemplaza 1 cda fresco por 1/4 cdta en polvo, ralladura de limón + "
                "pimienta blanca, galanga o cardamomo en salteados, tés y repostería."
            ),
            "keyTakeaways": [
                "1 cucharada de jengibre fresco rallado equivale a 1/4 de cucharadita de jengibre en polvo.",
                "En woks y salteados usa ralladura de limón o lima con una pizca de pimienta negra o blanca.",
                "En galletas y bizcochos funcionan muy bien pimienta de Jamaica, canela y cardamomo.",
            ],
            "lead": "<p><strong>Regla rápida:</strong> sustituye <strong>1 cucharada de jengibre fresco rallado</strong> por <strong>1/4 cdta de jengibre molido</strong>. Si tampoco tienes en polvo, combina 1 cdta de ralladura de limón con una pizca de pimienta blanca (ideal en salteados y marinados).</p>",
        },
        "con-que-no-se-debe-mezclar-la-jengibre": {
            "seoTitle": "Qué No Mezclar con Jengibre: Alimentos y Medicamentos",
            "seoDescription": (
                "Evita combinaciones que desequilibran el sabor o interactúan con el jengibre: dosis altas "
                "con anticoagulantes, lácteos hirviendo y exceso de picantes ácidos."
            ),
            "keyTakeaways": [
                "En cocina, el jengibre fresco añadido al inicio pierde frescura; mejor incorporarlo al final o en dos tiempos.",
                "Evita hervirlo con leche fría si no buscas cuajarla por sus enzimas proteolíticas.",
                "Con medicamentos anticoagulantes o para la diabetes, consulta a tu médico antes de tomar infusiones concentradas.",
            ],
        },
        "como-reemplazar-la-laurel-si-no-la-tienes-en-casa": {
            "seoTitle": "5 Sustitutos del Laurel en Guisos y Estofados (Exacto)",
            "seoDescription": (
                "Reemplaza 1 hoja de laurel por 1/4 cdta de tomillo seco, orégano o albahaca en guisos, "
                "legumbres y sopas sin perder el fondo aromático herbal."
            ),
            "keyTakeaways": [
                "1 hoja de laurel seco ≈ 1/4 cucharadita de tomillo seco (la opción más equilibrada en caldos).",
                "Para guisos de tomate y legumbres funciona mejor 1/4 cdta de orégano mexicano o mediterráneo.",
                "Añade hierbas secas desde el inicio de la cocción para que liberen aceites esenciales.",
            ],
            "lead": "<p><strong>Equivalencia exacta:</strong> por cada <strong>1 hoja de laurel</strong> utiliza <strong>1/4 cdta de tomillo seco</strong> (caldos y carnes), <strong>1/4 cdta de orégano</strong> (legumbres y salsas de tomate) o una ramita fresca de romero con moderación.</p>",
        },
        "sustitutos-de-la-romero-para-recetas-saludables": {
            "seoTitle": "6 Sustitutos del Romero Fresco o Seco en Tus Recetas",
            "seoDescription": (
                "Cambia el romero por tomillo (1:1), orégano, salvia o mejorana en carnes, patatas al horno "
                "y panes focaccia: tabla exacta para fresco y seco."
            ),
            "keyTakeaways": [
                "El tomillo es el sustituto más versátil del romero en proporción 1:1 tanto fresco como seco.",
                "La salvia resalta en aves, mantequillas aromáticas y cerdo; úsala en la mitad de cantidad.",
                "Recuerda: 1 cucharada de hierba fresca equivale a 1 cucharadita de hierba seca.",
            ],
            "lead": "<p><strong>Regla rápida:</strong> reemplaza <strong>1 ramita de romero fresco</strong> por <strong>1 ramita de tomillo</strong> o <strong>1/2 cdta de orégano/mejorana seca</strong>. En cerdo, pavo o calabaza asada, la salvia en menor proporción ofrece un perfil aromático excelente.</p>",
        },
        "con-que-no-se-debe-mezclar-la-clavo-de-olor": {
            "seoTitle": "Qué No Mezclar con Clavo de Olor: Errores y Precauciones",
            "seoDescription": (
                "Descubre con qué ingredientes y medicamentos evitar el clavo de olor: exceso de hierbas "
                "delicadas en cocina y precauciones con anticoagulantes en infusiones."
            ),
        },
        "ingredientes-que-no-debes-mezclar-con-pimienta-negra": {
            "seoTitle": "Qué No Mezclar con Pimienta Negra (Cocina y Absorción)",
            "seoDescription": (
                "Errores al combinar pimienta negra en frituras muy calientes, postres delicados y "
                "su interacción con cúrcuma o ciertos medicamentos en dosis altas."
            ),
        },
        "con-que-no-se-debe-mezclar-la-cebolla": {
            "seoTitle": "Qué No Mezclar con Cebolla en Cocina y Digestión",
            "seoDescription": (
                "Evita errores clásicos al cocinar y almacenar cebolla: contacto con patatas en la despensa, "
                "exceso de ajo quemado y mezclas que fermentan en crudo."
            ),
        },
        "con-que-no-se-debe-mezclar-la-aceite-de-oliva": {
            "seoTitle": "Con Qué No Mezclar el Aceite de Oliva (Cocina y Conservación)",
            "seoDescription": (
                "Por qué no conviene mezclar aceite de oliva virgen extra con agua, aceites de baja calidad "
                "para freír a >200 °C o ajo crudo sin refrigerar."
            ),
        },
        "que-especias-combinan-mejor-con-mostaza": {
            "seoTitle": "Qué Especias Combinan Mejor con Mostaza (Salsas y Carnes)",
            "seoDescription": (
                "Mejores combinaciones con mostaza en grano, Dijon o amarilla: miel, ajo, tomillo, cúrcuma, "
                "eneldo y pimienta negra para adobos, vinagretas y cerdo."
            ),
        },
        "que-especias-combinan-mejor-con-romero": {
            "seoTitle": "Qué Especias Combinan Mejor con Romero (Carnes y Horno)",
            "seoDescription": (
                "Combina romero con ajo, tomillo, ralladura de limón, pimienta negra y salvia en patatas "
                "asadas, cordero, pollo al horno y focaccia casera."
            ),
        },
        "que-especias-combinan-mejor-con-comino": {
            "seoTitle": "Qué Especias Combinan Mejor con Comino (Guisos y Sazonadores)",
            "seoDescription": (
                "El comino brilla junto a cilantro en semilla, pimentón, cúrcuma, orégano y chile: "
                "proporciones exactas para tacos, legumbres, curry y carnes."
            ),
        },
        "receta-de-aguardiente-antioqueno": {
            "seoTitle": "Cómo se Hace el Aguardiente Antioqueño: Ingredientes y Receta",
            "seoDescription": (
                "Conoce los ingredientes del aguardiente antioqueño (alcohol extraneutro de caña y esencia "
                "de anís), su proceso tradicional y cócteles colombianos paso a paso."
            ),
            "recipeMeta": {
                "prepTime": "15 min",
                "cookTime": "45 min",
                "totalTime": "1 h",
                "servings": "6 porciones",
                "temp": "Ambiente / Frío",
                "difficulty": "Media",
                "calories": "140 kcal",
                "cuisine": "Colombiana",
            },
        },
        "receta-de-natilla": {
            "seoTitle": "Receta de Natilla Colombiana Tradicional (Sin Grumos)",
            "seoDescription": (
                "Aprende cómo hacer natilla tradicional con maicena, leche, panela y canela: proporciones "
                "exactas, tiempo de cocción y truco para que quede cremosa y sin grumos."
            ),
            "recipeMeta": {
                "prepTime": "10 min",
                "cookTime": "25 min",
                "totalTime": "35 min",
                "servings": "8 porciones",
                "temp": "Fuego medio-bajo",
                "difficulty": "Fácil",
                "calories": "210 kcal",
                "cuisine": "Colombiana",
            },
            "lead": "<p><strong>Proporción base para natilla sin grumos:</strong> disuelve siempre la <strong>maicena en parte de la leche fría</strong> antes de llevarla al fuego con panela, canela y mantequilla. Remueve continuamente con cuchara de madera hasta espesar (20–25 min).</p>",
        },
        "receta-de-tembleque-de-coco": {
            "seoTitle": "Tembleque de Coco Puertorriqueño: Receta con 5 Ingredientes",
            "seoDescription": (
                "Prepara el auténtico tembleque boricua de coco firme y sedoso con canela: medidas exactas "
                "de leche de coco y maicena para desmoldar perfecto sin grumos."
            ),
            "recipeMeta": {
                "prepTime": "10 min",
                "cookTime": "15 min",
                "totalTime": "25 min",
                "servings": "6 porciones",
                "temp": "Fuego medio-bajo",
                "difficulty": "Fácil",
                "calories": "230 kcal",
                "cuisine": "Puertorriqueña",
            },
        },
        "receta-de-chupe-de-guatitas": {
            "seoTitle": "Chupe de Guatitas Chileno: Receta Tradicional Paso a Paso",
            "seoDescription": (
                "Receta casera de chupe de guatitas cremoso con pan remojado, queso gratinado y trucos "
                "de cocción para que la guatita quede tierna, limpia y sin olor fuerte."
            ),
            "recipeMeta": {
                "prepTime": "25 min",
                "cookTime": "90 min",
                "totalTime": "115 min",
                "servings": "6 porciones",
                "temp": "Horno 200 °C",
                "difficulty": "Media",
                "calories": "390 kcal",
                "cuisine": "Chilena",
            },
        },
        "receta-de-manjarate": {
            "seoTitle": "Manjarate Casero en 15 Minutos con Capa de Chocolate",
            "seoDescription": (
                "Prepara Manjarate chileno en casa: mousse ligera de manjar (dulce de leche) con cubierta "
                "crujiente de chocolate y medidas exactas paso a paso."
            ),
            "recipeMeta": {
                "prepTime": "15 min",
                "cookTime": "5 min",
                "totalTime": "20 min",
                "servings": "6 porciones",
                "temp": "Refrigerado 4 °C",
                "difficulty": "Fácil",
                "calories": "295 kcal",
                "cuisine": "Chilena",
            },
        },
        "receta-de-tacos-guatemaltecos": {
            "seoTitle": "Tacos Guatemaltecos Dorados: Receta Tradicional y Salsa",
            "seoDescription": (
                "Cómo hacer tacos guatemaltecos crujientes rellenos de papa y carne con salsa de tomate "
                "casera y curtido de repollo: ingredientes y paso a paso."
            ),
            "recipeMeta": {
                "prepTime": "25 min",
                "cookTime": "25 min",
                "totalTime": "50 min",
                "servings": "6 porciones",
                "temp": "Aceite 180 °C",
                "difficulty": "Fácil",
                "calories": "320 kcal",
                "cuisine": "Guatemalteca",
            },
        },
        "receta-de-chuchitos": {
            "seoTitle": "Chuchitos Guatemaltecos: Receta de Masa, Recado y Envoltura",
            "seoDescription": (
                "Aprende cómo hacer chuchitos tradicionales de Guatemala paso a paso: masa de maíz suave, "
                "recado rojo de tomate y pollo, y cocción en tuza al vapor."
            ),
            "recipeMeta": {
                "prepTime": "45 min",
                "cookTime": "60 min",
                "totalTime": "105 min",
                "servings": "12 porciones",
                "temp": "Vapor 100 °C",
                "difficulty": "Media",
                "calories": "280 kcal",
                "cuisine": "Guatemalteca",
            },
        },
        "receta-de-nacatamales": {
            "seoTitle": "Nacatamales Tradicionales: Receta de Masa, Carne y Cocción",
            "seoDescription": (
                "Receta paso a paso de nacatamales suaves en hoja de plátano: cómo sazonar la masa de "
                "maíz, preparar el relleno de cerdo y tiempo exacto al vapor."
            ),
            "recipeMeta": {
                "prepTime": "60 min",
                "cookTime": "150 min",
                "totalTime": "210 min",
                "servings": "10 porciones",
                "temp": "Vapor 100 °C",
                "difficulty": "Media",
                "calories": "480 kcal",
                "cuisine": "Centroamericana",
            },
        },
        "receta-de-alborotos": {
            "seoTitle": "Alborotos Guatemaltecos: Receta de Dulce de Maicillo y Miel",
            "seoDescription": (
                "Prepara alborotos tradicionales crujientes en casa: punto exacto del caramelo de panela "
                "para formar bolas de maicillo (sorgo) sin que se peguen."
            ),
            "recipeMeta": {
                "prepTime": "15 min",
                "cookTime": "20 min",
                "totalTime": "35 min",
                "servings": "8 porciones",
                "temp": "Fuego medio",
                "difficulty": "Fácil",
                "calories": "190 kcal",
                "cuisine": "Guatemalteca",
            },
        },
        "receta-de-rellenitos-de-platano": {
            "seoTitle": "Rellenitos de Plátano Guatemaltecos: Masa y Frijol Dulce",
            "seoDescription": (
                "Cómo hacer rellenitos de plátano maduro rellenos de frijol negro dulce con canela y "
                "chocolate: truco para que no se abran al freír."
            ),
            "recipeMeta": {
                "prepTime": "25 min",
                "cookTime": "20 min",
                "totalTime": "45 min",
                "servings": "6 porciones",
                "temp": "Aceite 175 °C",
                "difficulty": "Fácil",
                "calories": "265 kcal",
                "cuisine": "Guatemalteca",
            },
        },
        "receta-de-caldo-de-chipilin": {
            "seoTitle": "Caldo de Chipilín Guatemalteco: Receta con Bolitas de Masa",
            "seoDescription": (
                "Receta tradicional de caldo de chipilín con arroz, tomate, queso y bolitas de masa de "
                "maíz suaves: tiempos exactos para conservar su aroma."
            ),
            "recipeMeta": {
                "prepTime": "15 min",
                "cookTime": "35 min",
                "totalTime": "50 min",
                "servings": "4 porciones",
                "temp": "Fuego medio",
                "difficulty": "Fácil",
                "calories": "210 kcal",
                "cuisine": "Guatemalteca",
            },
        },
        "receta-de-habichuelas-guisadas": {
            "seoTitle": "Habichuelas Guisadas Puertorriqueñas: Sofrito y Caldo Espeso",
            "seoDescription": (
                "Aprende cómo hacer habichuelas guisadas boricuas cremosas con sofrito casero, calabaza, "
                "jamón de cocinar y recao: el acompañante perfecto del arroz blanco."
            ),
            "recipeMeta": {
                "prepTime": "15 min",
                "cookTime": "30 min",
                "totalTime": "45 min",
                "servings": "6 porciones",
                "temp": "Fuego medio-bajo",
                "difficulty": "Fácil",
                "calories": "240 kcal",
                "cuisine": "Puertorriqueña",
            },
        },
        "receta-de-arepa-de-huevo": {
            "seoTitle": "Arepa de Huevo Colombiana: Truco para que Quede Inflada",
            "seoDescription": (
                "Cómo hacer arepa de huevo costeña crujiente por fuera y con el huevo cocido al punto: "
                "temperatura del aceite y doble fritura explicada paso a paso."
            ),
            "recipeMeta": {
                "prepTime": "20 min",
                "cookTime": "15 min",
                "totalTime": "35 min",
                "servings": "4 porciones",
                "temp": "Aceite 180 °C",
                "difficulty": "Media",
                "calories": "310 kcal",
                "cuisine": "Colombiana",
            },
        },
        "receta-de-olla-podrida": {
            "seoTitle": "Olla Podrida Española: Receta Tradicional de Burgos Paso a Paso",
            "seoDescription": (
                "Prepara la auténtica olla podrida con alubias rojas de Ibeas y los sacramentos del cerdo: "
                "remojo, cocción lenta y punto exacto del caldo."
            ),
            "recipeMeta": {
                "prepTime": "25 min",
                "cookTime": "150 min",
                "totalTime": "175 min",
                "servings": "6 porciones",
                "temp": "Fuego suave",
                "difficulty": "Media",
                "calories": "560 kcal",
                "cuisine": "Española",
            },
        },
        "receta-de-merluza-a-la-koskera": {
            "seoTitle": "Merluza a la Koskera (en Salsa Verde): Receta Vasca Exacta",
            "seoDescription": (
                "Receta vasca tradicional de merluza a la koskera con almejas, espárragos, huevo duro y "
                "salsa verde ligada con perejil sin que se pase el pescado."
            ),
            "recipeMeta": {
                "prepTime": "20 min",
                "cookTime": "15 min",
                "totalTime": "35 min",
                "servings": "4 porciones",
                "temp": "Fuego medio-bajo",
                "difficulty": "Media",
                "calories": "290 kcal",
                "cuisine": "Española",
            },
        },
        "receta-de-patatas-bravas": {
            "seoTitle": "Patatas Bravas Auténticas: Salsa Brava Real y Fritura Doble",
            "seoDescription": (
                "Cómo hacer patatas bravas crujientes por fuera y tiernas por dentro con salsa brava "
                "tradicional de pimentón y caldo (sin kétchup) en 35 minutos."
            ),
            "recipeMeta": {
                "prepTime": "15 min",
                "cookTime": "20 min",
                "totalTime": "35 min",
                "servings": "4 porciones",
                "temp": "Aceite 150/185 °C",
                "difficulty": "Fácil",
                "calories": "285 kcal",
                "cuisine": "Española",
            },
        },
        "receta-de-tortilla-de-patatas": {
            "seoTitle": "Tortilla de Patatas Española Jugosa: Proporciones y Trucos",
            "seoDescription": (
                "Proporción exacta de patata, huevo y cebolla para lograr una tortilla española jugosa "
                "por dentro, dorada por fuera y con el punto justo de cuajado."
            ),
            "recipeMeta": {
                "prepTime": "15 min",
                "cookTime": "25 min",
                "totalTime": "40 min",
                "servings": "4 porciones",
                "temp": "Fuego medio",
                "difficulty": "Media",
                "calories": "310 kcal",
                "cuisine": "Española",
            },
        },
        "receta-de-key-lime-pie": {
            "seoTitle": "Key Lime Pie Original: Receta Fácil de Tarta de Lima",
            "seoDescription": (
                "Prepara el clásico Key Lime Pie de Florida con base de galleta, leche condensada, yemas "
                "y jugo fresco de lima: punto exacto de horno para textura cremosa."
            ),
            "recipeMeta": {
                "prepTime": "15 min",
                "cookTime": "18 min",
                "totalTime": "33 min",
                "servings": "8 porciones",
                "temp": "Horno 175 °C",
                "difficulty": "Fácil",
                "calories": "360 kcal",
                "cuisine": "Estadounidense",
            },
        },
        "ventajas-y-desventajas-de-usar-licuadora": {
            "seoTitle": "Ventajas y Desventajas de la Licuadora (Guía Práctica)",
            "seoDescription": (
                "Comparativa real: pros y contras de usar licuadora de vaso frente a batidora de mano o "
                "procesador de alimentos (potencia, hielo, ruido y limpieza)."
            ),
            "lead": "<p><strong>Resumen rápido:</strong> la licuadora de vaso destaca por su <strong>potencia para triturar hielo, sopas cremosas y batidos lisos</strong> en segundos; sus principales desventajas son el <strong>ruido, el espacio en encimera</strong> y que no sustituye a un procesador para picar en seco sin líquido.</p>",
        },
        "ventajas-y-desventajas-de-usar-soplete-de-cocina": {
            "seoTitle": "Soplete de Cocina: Ventajas, Desventajas y Cuándo Vale la Pena",
            "seoDescription": (
                "Descubre si te conviene comprar un soplete de cocina: qué platos mejora (crema catalana, "
                "merengue, sellado sous-vide), consumo de gas y consejos de seguridad."
            ),
        },
        "comidas-sin-olor-fuerte-para-llevar-a-la-oficina": {
            "seoTitle": "Comidas sin Olor Fuerte para Llevar a la Oficina (Tupper)",
            "seoDescription": (
                "Ideas prácticas de almuerzos en tupper sin olor intenso: bowls fríos, wraps, pastas y "
                "arroces que se recalientan bien sin molestar en la oficina."
            ),
        },
        "top-restaurantes-con-vista-en-san-jose": {
            "seoTitle": "Restaurantes con Vista y Mirador en San José (Costa Rica)",
            "seoDescription": (
                "Guía de restaurantes con mirador y vistas panorámicas en San José, Escazú y Heredia: "
                "ambiente, tipo de cocina y recomendaciones para cenas o atardeceres."
            ),
        },
        "restaurantes-romanticos-en-barranquilla-para-una-cena-especial": {
            "seoTitle": "Restaurantes Románticos en Barranquilla para Cenas y Aniversarios",
            "seoDescription": (
                "Selección de restaurantes románticos en Barranquilla para parejas, aniversarios y "
                "celebraciones: terrazas, cocina de autor y consejos para reservar."
            ),
        },
        "restaurantes-romanticos-en-mar-del-plata-para-una-cena-especial": {
            "seoTitle": "Restaurantes Románticos en Mar del Plata para Parejas",
            "seoDescription": (
                "Dónde cenar en pareja en Mar del Plata: ambientes íntimos, parrillas de autor, vista al "
                "mar y recomendaciones para fechas especiales."
            ),
        },
        "restaurantes-escondidos-en-medellin-que-sorprenden": {
            "seoTitle": "Restaurantes Escondidos en Medellín Que Vale la Pena Descubrir",
            "seoDescription": (
                "Joyas ocultas de la gastronomía en Medellín: restaurantes íntimos y poco masificados "
                "en El Poblado, Laureles y Envigado con cocina memorable."
            ),
        },
        "restaurantes-escondidos-en-montevideo-que-sorprenden": {
            "seoTitle": "Restaurantes Escondidos en Montevideo: Joyas Poco Conocidas",
            "seoDescription": (
                "Descubre restaurantes escondidos en Montevideo fuera del circuito turístico tradicional: "
                "bistrós, parrillas íntimas y buena cocina local."
            ),
        },
        "restaurantes-pet-friendly-en-la-habana": {
            "seoTitle": "Restaurantes Pet-Friendly en La Habana para Ir con Tu Mascota",
            "seoDescription": (
                "Paladares y cafés con terraza pet-friendly en La Habana (Vedado, Miramar y Habana Vieja): "
                "qué esperar y consejos antes de reservar con tu perro."
            ),
        },
        "los-peores-restaurantes-en-la-habana-segun-resenas": {
            "seoTitle": "Errores y Alertas al Elegir Restaurante en La Habana (Reseñas)",
            "seoDescription": (
                "Qué evitar según reseñas de viajeros en La Habana: señales de alerta de precios inflados, "
                "sobrecostos en cartas turísticas y cómo elegir bien."
            ),
        },
        "donde-desayunar-en-bruselas": {
            "seoTitle": "Dónde Desayunar en Bruselas: Cafés, Brunch y Gofres Auténticos",
            "seoDescription": (
                "Las mejores zonas y tipos de cafeterías para desayunar en Bruselas: panadería belga, "
                "brunch de especialidad y consejos para evitar trampas turísticas."
            ),
        },
        "donde-comer-en-santa-cruz-si-eres-amante-de-la-carne": {
            "seoTitle": "Dónde Comer Carne en Santa Cruz de la Sierra (Parrillas)",
            "seoDescription": (
                "Guía de churrasquerías y parrillas destacadas en Santa Cruz de la Sierra: cortes "
                "recomendados, estilos de brasa y consejos para disfrutar una buena cena."
            ),
        },
        "donde-encontrar-comida-vegana-en-panama": {
            "seoTitle": "Dónde Comer Comida Vegana en Ciudad de Panamá (Guía)",
            "seoDescription": (
                "Opciones y barrios con mejor cocina vegana y plant-based en Ciudad de Panamá: cafés, "
                "bowls saludables y alternativas vegetarianas en restaurantes locales."
            ),
        },
        "donde-comer-barato-en-bariloche": {
            "seoTitle": "Dónde Comer Barato en Bariloche: Opciones Ricas sin Gastar de Más",
            "seoDescription": (
                "Alternativas económicas para comer bien en Bariloche: empanadas, bodegones, cervecerías "
                "con promos y menús del día lejos de los precios turísticos."
            ),
        },
        "donde-comer-barato-en-san-salvador": {
            "seoTitle": "Dónde Comer Barato en San Salvador: Pupusas y Cocina Local",
            "seoDescription": (
                "Opciones económicas y auténticas en San Salvador: pupuserías tradicionales, mercados "
                "limpios y comedores locales recomendados."
            ),
        },
    }

    for slug, patch in ctr_data.items():
        p = posts_by_slug.get(slug)
        if not p:
            continue
        if "seoTitle" in patch:
            p["seoTitle"] = patch["seoTitle"]
        if "seoDescription" in patch:
            p["seoDescription"] = patch["seoDescription"]
        if "keyTakeaways" in patch:
            p["keyTakeaways"] = patch["keyTakeaways"]
        if "recipeMeta" in patch:
            p["recipeMeta"] = patch["recipeMeta"]
        if "lead" in patch:
            marker = f'data-ctr-lead="{slug}"'
            # Remove fluff opening paragraph only when injecting direct-answer lead
            content = p.get("content") or ""
            fluff_re = re.compile(
                r"^\s*<p[^>]*>[^<]{0,600}(?:aclamad[oa] en cocinas|venerad[oa] desde la antig[uü]edad|"
                r"valorad[oa] durante siglos|m[aá]s que un simple electrodom[eé]stico|"
                r"al adentrarnos en la preparaci[oó]n)[\s\S]*?</p>",
                re.I,
            )
            if fluff_re.search(content):
                p["content"] = fluff_re.sub("", content, count=1).strip()
            prepend_html_if_missing(p, marker, f'<div {marker}>{patch["lead"]}</div>')


def main() -> None:
    print("1. Loading real 16m & 90d GSC data...")
    gsc_by_path, gsc_by_slug = load_gsc_metrics()
    print(f"   GSC paths loaded: {len(gsc_by_path)} | unique slugs: {len(gsc_by_slug)}")

    base = load_json(POSTS_BASE_PATH)
    extra = load_json(POSTS_EXTRA_PATH)
    exp200 = load_json(POSTS_EXP200_PATH)
    categories = load_json(CATEGORIES_PATH)
    existing_redirects: dict[str, str] = load_json(REDIRECTS_PATH)

    # Deduplicate all historical posts (priority: exp200 > extra > base)
    all_posts_by_slug: dict[str, dict[str, Any]] = {}
    all_hist_paths_by_slug: dict[str, set[str]] = collections.defaultdict(set)
    for arr in (exp200, extra, base):
        for p in arr:
            sl = p["slug"]
            all_hist_paths_by_slug[sl].add(f"/{p['category']}/{sl}/")
            if sl not in all_posts_by_slug:
                all_posts_by_slug[sl] = dict(p)

    print(f"   Unique historical posts loaded: {len(all_posts_by_slug)}")

    # Strip leaked LLM preambles & fix Spanish titles across all candidates
    for p in all_posts_by_slug.values():
        p["content"] = strip_ai_preambles(p.get("content") or "")
        p["title"] = clean_spanish_title(p.get("title") or "")
        if p.get("seoTitle"):
            p["seoTitle"] = clean_spanish_title(p["seoTitle"])
        if p.get("excerpt"):
            p["excerpt"] = clean_spanish_title(strip_ai_preambles(p["excerpt"]))

    # Track routing decisions
    new_redirects: dict[str, str] = {}
    gone_slugs: set[str] = set()
    redirected_slugs: set[str] = set()

    def get_metrics(post: dict[str, Any]) -> dict[str, Any]:
        path = f"/{post['category']}/{post['slug']}/"
        mp = gsc_by_path.get(path)
        ms = gsc_by_slug.get(post["slug"])
        if mp and ms:
            return {
                "clicks_16m": max(mp["clicks_16m"], ms["clicks_16m"]),
                "imps_16m": max(mp["imps_16m"], ms["imps_16m"]),
                "best_pos_16m": min(mp["best_pos_16m"], ms["best_pos_16m"]),
                "imps_90d": max(mp["imps_90d"], ms["imps_90d"]),
            }
        return mp or ms or {"clicks_16m": 0, "imps_16m": 0, "best_pos_16m": 999.0, "imps_90d": 0}

    # Step 2: Explicit cannibalization consolidations (Sartenes, Ajo, Dark Kitchen, -2 duplicates)
    for sl, p in list(all_posts_by_slug.items()):
        old_path = f"/{p['category']}/{sl}/"

        # A) Sartenes 3-pillar consolidation
        s_dest = classify_sarten_consolidation(p)
        if s_dest:
            new_redirects[old_path] = s_dest
            redirected_slugs.add(sl)
            continue

        # B) Dark kitchen consolidation
        if sl.startswith("como-poner-una-dark-kitchen-especializada-en-"):
            new_redirects[old_path] = PILLAR_DARK_KITCHEN
            redirected_slugs.add(sl)
            continue

        # C) Ajo incompatibility consolidation
        if sl == "con-que-no-se-debe-mezclar-la-ajo":
            new_redirects[old_path] = PILLAR_AJO_INCOMPAT
            redirected_slugs.add(sl)
            continue

        # D) WordPress -2 / -3 duplicate slugs whose base slug exists
        m_dup = re.match(r"^(.*)-[23]$", sl)
        if m_dup and m_dup.group(1) in all_posts_by_slug:
            base_p = all_posts_by_slug[m_dup.group(1)]
            new_redirects[old_path] = f"/{base_p['category']}/{base_p['slug']}/"
            redirected_slugs.add(sl)
            continue

    print(f"   Explicit cluster consolidations queued: {len(redirected_slugs)}")

    # Step 3: Classify matrix spam
    matrix_spam_slugs: set[str] = set()
    for sl, p in all_posts_by_slug.items():
        if sl in redirected_slugs or sl in REQUIRED_SLUGS:
            continue
        if is_matrix_spam(p):
            met = get_metrics(p)
            if met["clicks_16m"] >= 1 or met["imps_16m"] >= 30:
                # Redirect equity-bearing matrix URL to closest legitimate category hub
                cat = p["category"]
                if cat == "cocina-para-deportistas":
                    dest = "/saludable/"
                else:
                    dest = f"/{cat}/"
                new_redirects[f"/{cat}/{sl}/"] = dest
                redirected_slugs.add(sl)
            else:
                matrix_spam_slugs.add(sl)
                gone_slugs.add(sl)

    print(f"   Matrix spam marked 410 Gone: {len(matrix_spam_slugs)}")

    # Step 4: Select curated INDEXABLE set (~450-560 posts)
    selected_slugs: set[str] = set()

    # 4a) Required slugs (featured + homepage + 5 pillars)
    for sl in REQUIRED_SLUGS:
        if sl not in all_posts_by_slug:
            print(f"ERROR: Required slug missing from datasets: {sl}", file=sys.stderr)
            sys.exit(1)
        selected_slugs.add(sl)

    # Also keep the cutting-board guide so Step 5 renames its typo slug and sets up a clean 308
    for typo_keep in ("todo-lo-que-debes-saber-sobre-los-tabla-de-cortars",):
        if typo_keep in all_posts_by_slug:
            selected_slugs.add(typo_keep)

    # 4b) Rescued GSC click-winners (clicks_16m >= 1) and strong impression earners (imps_16m >= 12 or imps_90d >= 2)
    rescued_clicks = 0
    rescued_imps = 0
    for sl, p in all_posts_by_slug.items():
        if sl in redirected_slugs or sl in gone_slugs or sl in selected_slugs:
            continue
        met = get_metrics(p)
        if met["clicks_16m"] >= 1:
            selected_slugs.add(sl)
            rescued_clicks += 1
        elif met["imps_16m"] >= 12 or met["imps_90d"] >= 2:
            # Skip zero-click thin restaurant clones unless >= 15 imps or recent 90d imps >= 2
            if p["category"] in {"restaurantes-de-america", "restaurantes-en-europa"}:
                if met["imps_16m"] >= 15 or met["imps_90d"] >= 2:
                    selected_slugs.add(sl)
                    rescued_imps += 1
            else:
                selected_slugs.add(sl)
                rescued_imps += 1

    print(f"   After required + GSC winners: {len(selected_slugs)} (clicks={rescued_clicks}, imps={rescued_imps})")

    # 4c) Traditional country recipes (target ~22 per country including GSC winners)
    COUNTRY_TARGET = 22
    for cat in COUNTRY_CATEGORIES:
        cur_in_cat = [sl for sl in selected_slugs if all_posts_by_slug[sl]["category"] == cat]
        needed = max(0, COUNTRY_TARGET - len(cur_in_cat))
        if needed == 0:
            continue
        candidates = []
        for sl, p in all_posts_by_slug.items():
            if p["category"] != cat or sl in selected_slugs or sl in redirected_slugs or sl in gone_slugs:
                continue
            ok, sc = is_valid_post_quality(p)
            if not ok:
                continue
            met = get_metrics(p)
            rec_bonus = 800 if sl.startswith("receta-") else 0
            candidates.append((met["imps_16m"] * 50 + rec_bonus + sc, sl))
        candidates.sort(reverse=True)
        for _, sl in candidates[:needed]:
            selected_slugs.add(sl)

    # 4d) Top non-overlapping evergreen guides across other legitimate categories
    for cat, cap in EVERGREEN_CAPS.items():
        if cap == 0:
            continue
        cur_in_cat = [sl for sl in selected_slugs if all_posts_by_slug[sl]["category"] == cat]
        needed = max(0, cap - len(cur_in_cat))
        if needed == 0:
            continue
        candidates = []
        for sl, p in all_posts_by_slug.items():
            if p["category"] != cat or sl in selected_slugs or sl in redirected_slugs or sl in gone_slugs:
                continue
            ok, sc = is_valid_post_quality(p)
            if not ok:
                continue
            met = get_metrics(p)
            # Prefer non-redundant 3-word prefixes
            candidates.append((met["imps_16m"] * 50 + sc, sl))
        candidates.sort(reverse=True)
        seen_prefix = collections.Counter(
            "-".join(sl.split("-")[:3])
            for sl in cur_in_cat
        )
        added = 0
        for _, sl in candidates:
            if added >= needed:
                break
            pref = "-".join(sl.split("-")[:3])
            if seen_prefix[pref] >= 3:
                continue
            seen_prefix[pref] += 1
            selected_slugs.add(sl)
            added += 1

    print(f"   Curated INDEXABLE core before grammar slug fixes: {len(selected_slugs)}")

    # Ensure every non-empty category has at least 3 posts if it's a legitimate category (except restaurantes handled by GSC)
    cat_counts_tmp = collections.Counter(all_posts_by_slug[sl]["category"] for sl in selected_slugs)
    category_redirects: dict[str, str] = {}
    for c in categories:
        cs = c["slug"]
        cnt = cat_counts_tmp[cs]
        if cnt == 0:
            if cs == "cocina-para-deportistas":
                category_redirects[cs] = "/saludable/"
            else:
                category_redirects[cs] = "/"

    # Step 5: Fix grammar-broken slugs ONLY on 0-click & <100-imp kept posts
    renamed_count = 0
    final_posts_by_slug: dict[str, dict[str, Any]] = {}
    for sl in sorted(selected_slugs):
        p = dict(all_posts_by_slug[sl])
        p.pop("noindex", None)
        met = get_metrics(p)
        if sl not in REQUIRED_SLUGS and met["clicks_16m"] == 0 and met["imps_16m"] < 100:
            fixed_sl = fix_grammar_in_slug(sl)
            if fixed_sl and fixed_sl not in final_posts_by_slug and fixed_sl not in all_posts_by_slug:
                old_path = f"/{p['category']}/{sl}/"
                new_path = f"/{p['category']}/{fixed_sl}/"
                p["slug"] = fixed_sl
                new_redirects[old_path] = new_path
                redirected_slugs.add(sl)
                final_posts_by_slug[fixed_sl] = p
                renamed_count += 1
                continue
        final_posts_by_slug[sl] = p

    print(f"   Low-equity bad-grammar slugs cleanly renamed + 308'd: {renamed_count}")

    # All remaining unselected historical posts become 410 Gone
    for sl in all_posts_by_slug:
        if sl not in selected_slugs and sl not in redirected_slugs:
            gone_slugs.add(sl)

    # Step 6: Enrich pillars & top 50 GSC opportunities with CTR titles/descriptions/recipeMeta
    enrich_pillars_and_ctr(final_posts_by_slug)

    # Build final indexable URL set and active category set
    indexable_by_slug = {sl: p["category"] for sl, p in final_posts_by_slug.items()}
    indexable_urls = {f"/{p['category']}/{sl}/" for sl, p in final_posts_by_slug.items()}
    cat_counts = collections.Counter(p["category"] for p in final_posts_by_slug.values())
    active_categories = sorted([cs for cs, cnt in cat_counts.items() if cnt > 0])
    active_cat_urls = {f"/{cs}/" for cs in active_categories}
    valid_dest_urls = indexable_urls | active_cat_urls | {"/"}

    # Step 7: Flatten & repair ALL redirects (existing + new) so 100% resolve in 1 hop to valid indexable URLs!
    combined_raw: dict[str, str] = {}
    for k, v in existing_redirects.items():
        combined_raw[norm_path(k) if "/" in k else k] = norm_path(v)
    for k, v in new_redirects.items():
        combined_raw[norm_path(k)] = norm_path(v)

    def resolve_dest(dest: str, max_hops: int = 8) -> str | None:
        cur = norm_path(dest)
        seen = set()
        for _ in range(max_hops):
            if cur in seen:
                return None
            seen.add(cur)
            if cur in valid_dest_urls:
                return cur
            if cur in combined_raw and combined_raw[cur] != cur:
                cur = norm_path(combined_raw[cur])
                continue
            parts = [x for x in cur.strip("/").split("/") if x]
            if len(parts) == 1 and parts[0] in category_redirects:
                cur = category_redirects[parts[0]]
                continue
            if len(parts) == 2:
                cs, sl = parts
                if sl in indexable_by_slug:
                    return f"/{indexable_by_slug[sl]}/{sl}/"
                if sl in combined_raw and combined_raw[sl] != cur:
                    cur = norm_path(combined_raw[sl])
                    continue
                # Check if old target was a cookware or dark-kitchen or ajo post
                if sl in all_posts_by_slug:
                    sd = classify_sarten_consolidation(all_posts_by_slug[sl])
                    if sd and sd in valid_dest_urls:
                        return sd
                    if sl.startswith("como-poner-una-dark-kitchen-especializada-en-"):
                        return PILLAR_DARK_KITCHEN
            return None
        return None

    clean_redirects: dict[str, str] = {}
    redirects_by_slug: dict[str, str] = {}
    moved_to_410_from_redir = 0

    for src, raw_dest in sorted(combined_raw.items()):
        # Skip if source is now an active indexable page itself!
        if src in indexable_urls or src in active_cat_urls or src == "/":
            continue
        dest = resolve_dest(raw_dest)
        src_parts = [x for x in src.strip("/").split("/") if x]
        src_slug = src_parts[1] if len(src_parts) == 2 else (src_parts[0] if len(src_parts) == 1 else "")

        if dest is None:
            # Check if this source URL actually had GSC impressions/clicks
            met = gsc_by_path.get(src) or gsc_by_slug.get(src_slug)
            if met and (met["clicks_16m"] >= 1 or met["imps_16m"] >= 1):
                # Redirect to closest active category hub
                if len(src_parts) == 2 and src_parts[0] in active_categories:
                    dest = f"/{src_parts[0]}/"
                elif len(src_parts) == 2 and src_parts[0] in category_redirects:
                    dest = category_redirects[src_parts[0]]
                else:
                    dest = "/"
            else:
                if src_slug and src_slug not in indexable_by_slug:
                    gone_slugs.add(src_slug)
                moved_to_410_from_redir += 1
                continue

        if src == dest:
            continue
        if dest not in valid_dest_urls:
            print(f"ERROR: Unresolved redirect dest {src} -> {dest}", file=sys.stderr)
            sys.exit(1)

        if "/" in src:
            clean_redirects[src] = dest
        elif src_slug and src_slug not in indexable_by_slug and src_slug not in redirects_by_slug:
            redirects_by_slug[src_slug] = dest
            gone_slugs.discard(src_slug)
        if len(src_parts) == 2:
            # Only set slug fallback if slug is not itself indexable or already mapped
            if src_slug not in indexable_by_slug and src_slug not in redirects_by_slug:
                redirects_by_slug[src_slug] = dest
                gone_slugs.discard(src_slug)

    # Also ensure no gone slug is simultaneously indexable or explicitly redirected
    gone_slugs -= set(indexable_by_slug.keys())
    gone_slugs -= set(redirects_by_slug.keys())

    # Also ensure every historical slug that IS redirected via full-path doesn't sit in gone_slugs
    for src in clean_redirects:
        parts = [x for x in src.strip("/").split("/") if x]
        if len(parts) == 2:
            gone_slugs.discard(parts[1])

    # Strict assertions
    for src, dest in clean_redirects.items():
        assert src != dest, f"Self-redirect detected: {src}"
        assert dest in valid_dest_urls, f"Redirect target not indexable: {src} -> {dest}"
        assert dest not in clean_redirects, f"Redirect chain detected: {src} -> {dest} -> {clean_redirects[dest]}"

    # Sanitize embedded <a href> links inside post.content so zero links hit 308/410
    static_urls = {
        "/",
        "/aviso-legal/",
        "/privacy-policy/",
        "/politica-de-cookies/",
        "/sobre-nosotros/",
        "/carlos-eden-lingan-borja/",
        "/hola-hablamos/",
    }
    all_valid_internal_urls = valid_dest_urls | static_urls
    internal_link_re = re.compile(
        r'<a\b([^>]*?)\bhref=(["\'])(?:https?://chefexperto\.com)?(/[^"\'#?]+)(#[^"\']*)?\2([^>]*)>([\s\S]*?)</a>',
        re.I,
    )
    links_kept = 0
    links_rewritten = 0
    links_unwrapped = 0

    def _sanitize_anchor(m: re.Match[str]) -> str:
        nonlocal links_kept, links_rewritten, links_unwrapped
        pre_attrs, quote, path_part, anchor, post_attrs, inner = m.groups()
        anchor = anchor or ""
        if path_part.startswith(("/images/", "/wp-content/", "/_next/", "/api/")):
            return m.group(0)
        nh = norm_path(path_part)
        if nh in all_valid_internal_urls:
            links_kept += 1
            return f"<a{pre_attrs}href={quote}{nh}{anchor}{quote}{post_attrs}>{inner}</a>"
        if nh in clean_redirects:
            links_rewritten += 1
            return f"<a{pre_attrs}href={quote}{clean_redirects[nh]}{anchor}{quote}{post_attrs}>{inner}</a>"
        parts = [x for x in nh.strip("/").split("/") if x]
        if len(parts) == 2 and parts[1] in redirects_by_slug:
            links_rewritten += 1
            return f"<a{pre_attrs}href={quote}{redirects_by_slug[parts[1]]}{anchor}{quote}{post_attrs}>{inner}</a>"
        if len(parts) == 1 and parts[0] in category_redirects:
            links_rewritten += 1
            return f"<a{pre_attrs}href={quote}{category_redirects[parts[0]]}{anchor}{quote}{post_attrs}>{inner}</a>"
        links_unwrapped += 1
        return inner

    for p in final_posts_by_slug.values():
        html = p.get("content") or ""
        if "<a" in html.lower():
            p["content"] = internal_link_re.sub(_sanitize_anchor, html)

    # Assert zero remaining embedded internal links point to non-indexable/410/redirect URLs
    bad_links = []
    for p in final_posts_by_slug.values():
        for m in internal_link_re.finditer(p.get("content") or ""):
            path_part = m.group(3)
            if path_part.startswith(("/images/", "/wp-content/", "/_next/", "/api/")):
                continue
            nh = norm_path(path_part)
            if nh not in all_valid_internal_urls:
                bad_links.append((p["slug"], nh))
    assert not bad_links, f"Broken embedded internal links remain: {bad_links[:10]}"
    print(f"   Embedded links sanitized: kept={links_kept}, rewritten_to_dest={links_rewritten}, unwrapped_410={links_unwrapped}")

    # Step 8: Write outputs
    # Sort posts newest-modified first, GSC winners prioritized gently
    final_posts_list = sorted(
        final_posts_by_slug.values(),
        key=lambda p: (
            -(get_metrics(p)["clicks_16m"]),
            -(get_metrics(p)["imps_16m"]),
            p.get("date") or "",
        ),
        reverse=False,
    )
    # Wait: reverse=False puts most clicks first (negative!), then most imps first!
    # Double check category.count updates
    updated_categories = []
    for c in categories:
        nc = dict(c)
        nc["count"] = int(cat_counts.get(nc["slug"], 0))
        updated_categories.append(nc)

    # Compact GSC 16m metrics JSON
    gsc_metrics_out = {
        "source": "Search Console API (2025-08-27 to 2026-12-27)",
        "total_paths": len(gsc_by_path),
        "by_path": {k: v for k, v in sorted(gsc_by_path.items()) if v["imps_16m"] >= 1 or v["clicks_16m"] >= 1},
    }
    gsc_active_out = sorted(
        p for p in indexable_urls
        if (gsc_by_path.get(p, {}).get("imps_16m", 0) >= 1)
        or (gsc_by_path.get(p, {}).get("clicks_16m", 0) >= 1)
        or (gsc_by_slug.get(p.strip("/").split("/")[-1], {}).get("imps_16m", 0) >= 1)
    )

    search_index_out = [
        {"t": p["title"], "s": p["slug"], "c": p["category"], "n": p["categoryName"]}
        for p in final_posts_list
    ]

    routing_manifest = {
        "indexableBySlug": dict(sorted(indexable_by_slug.items())),
        "activeCategories": active_categories,
        "categoryRedirects": dict(sorted(category_redirects.items())),
        "redirects": clean_redirects,
        "redirectsBySlug": dict(sorted(redirects_by_slug.items())),
        "goneSlugs": sorted(gone_slugs),
    }

    with POSTS_BASE_PATH.open("w", encoding="utf-8") as f:
        json.dump(final_posts_list, f, ensure_ascii=False, indent=2)
    with POSTS_EXTRA_PATH.open("w", encoding="utf-8") as f:
        json.dump([], f)
    with POSTS_EXP200_PATH.open("w", encoding="utf-8") as f:
        json.dump([], f)
    with CATEGORIES_PATH.open("w", encoding="utf-8") as f:
        json.dump(updated_categories, f, ensure_ascii=False, indent=2)
    with REDIRECTS_PATH.open("w", encoding="utf-8") as f:
        json.dump(clean_redirects, f, ensure_ascii=False, indent=2)
    with GSC_METRICS_PATH.open("w", encoding="utf-8") as f:
        json.dump(gsc_metrics_out, f, ensure_ascii=False, indent=2)
    with GSC_ACTIVE_PATH.open("w", encoding="utf-8") as f:
        json.dump(gsc_active_out, f, ensure_ascii=False, indent=2)
    with ROUTING_MANIFEST_PATH.open("w", encoding="utf-8") as f:
        json.dump(routing_manifest, f, ensure_ascii=False)
    with SEARCH_INDEX_PATH.open("w", encoding="utf-8") as f:
        json.dump(search_index_out, f, ensure_ascii=False)

    # Report summary stats
    total_clicks_preserved = sum(
        v["clicks_16m"] for k, v in gsc_by_path.items()
        if k in indexable_urls or k in clean_redirects
    )
    total_clicks_all = sum(v["clicks_16m"] for v in gsc_by_path.values())
    total_clicks_indexable = sum(v["clicks_16m"] for k, v in gsc_by_path.items() if k in indexable_urls)
    total_clicks_redir = sum(v["clicks_16m"] for k, v in gsc_by_path.items() if k in clean_redirects)

    print("\n=== CURATION & CONSOLIDATION COMPLETE ===")
    print(f"INDEXABLE posts written to data/posts.json: {len(final_posts_list)}")
    print(f"Active categories (count > 0):              {len(active_categories)}")
    print(f"Category redirects:                         {category_redirects}")
    print(f"Clean 1-hop 308 redirects:                  {len(clean_redirects)} (moved {moved_to_410_from_redir} dead 0-imp to 410)")
    print(f"410 Gone pruned slugs:                      {len(gone_slugs)}")
    print(f"GSC clicks preserved (direct + 308):        {total_clicks_preserved}/{total_clicks_all} (direct={total_clicks_indexable}, via_308={total_clicks_redir})")
    print(f"gsc_active_paths.json entries:              {len(gsc_active_out)}")
    print(f"routing-manifest.json size:                 {ROUTING_MANIFEST_PATH.stat().st_size // 1024} KB")
    print(f"search-index.json size:                     {SEARCH_INDEX_PATH.stat().st_size // 1024} KB")
    print("\nTop categories by post count:")
    for cs, cnt in cat_counts.most_common(40):
        print(f"  {cs:42s}: {cnt}")


if __name__ == "__main__":
    main()
