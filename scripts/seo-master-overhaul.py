#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
SEO Master Overhaul for ChefExperto.com
1. Assigns 2 newly generated WebP covers.
2. Consolidates 1,000 thin (~381w) multi-angle posts in posts-extra.json into ~263 rich pillar guides + 308 redirects.
3. Resolves critical GSC keyword cannibalization clusters (sartenes, ajo, aguardiente, ingredient incompatibilities).
4. Removes ~40 nonsensical cross-country posts (0 clicks) with redirects to authentic recipes/categories.
5. Deduplicates exact duplicate titles and marks low-value numbered doorway & zero-traffic restaurant listicles noindex.
6. Fixes Spanish gender/article grammar errors, wrong diacritics, double pipes, and sets CTR-optimized seoTitle on Quick Wins.
7. Covers 100% of historical GSC article URLs with zero 404s, flattens redirect chains, updates internal links, categories.json, and search-index.json.
"""

import html
import json
import os
import re
import sys
from collections import defaultdict

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT_DIR, "scripts"))
from seeds_1000 import generate_1000_high_cpc_seeds

BASE_PATH = os.path.join(ROOT_DIR, "data", "posts.json")
EXTRA_PATH = os.path.join(ROOT_DIR, "data", "posts-extra.json")
EXP_PATH = os.path.join(ROOT_DIR, "data", "posts-expansion-200.json")
CATS_PATH = os.path.join(ROOT_DIR, "data", "categories.json")
REDIRECTS_PATH = os.path.join(ROOT_DIR, "data", "redirects.json")
SEARCH_INDEX_PATH = os.path.join(ROOT_DIR, "public", "search-index.json")
GSC_16M_PATH = "/Users/charlie/.gemini/antigravity/brain/05044875-c706-4c6b-b3fd-11d137db0bc6/.system_generated/steps/92/output.txt"

PROTECTED_SLUGS = {
    # Homepage hardcoded article links
    "descubre-la-mejor-sarten-antiadherente-sin-teflon-para-tu-cocina",
    "como-arreglar-una-sopa-guiso-o-estofado-que-quedo-demasiado-salado-en-minutos-dilucion-con-caldo-sin-sal-almidon-o-equilibrio-acido-graso",
    "cuanto-dura-arroz-blanco-cocido-en-el-refrigerador-y-como-evitar-esporas-de-bacillus-cereus-y-mantener-el-grano-suelto",
    "batch-cooking-de-2-horas-el-domingo-como-cocinar-5-bases-versatiles-para-armar-15-almuerzos-distintos",
    "tabla-maestra-de-equivalencias-en-cocina-de-tazas-y-cucharadas-a-gramos-y-mililitros-por-ingrediente",
    "tabla-de-tiempos-y-temperatura-para-pechuga-de-pollo-entera-y-en-filetes-en-freidora-de-aire-190-c-14-18-min",
    # FEATURED_SLUGS in src/lib/data.ts
    "sustitutos-de-la-clavo-de-olor-para-recetas-saludables",
    "como-reemplazar-la-jengibre-si-no-la-tienes-en-casa",
    "receta-de-aguardiente-antioqueno",
    "receta-de-tembleque-de-coco",
    "receta-de-chupe-de-guatitas",
}

QUICK_WIN_SEO_TITLES = {
    "receta-de-aguardiente-antioqueno": "Cómo Hacer Aguardiente Antioqueño Casero (Receta y Grados)",
    "ingredientes-que-no-debes-mezclar-con-ajo": "7 Alimentos que No Debes Mezclar con Ajo en Cocina y Salud",
    "sustitutos-de-la-clavo-de-olor-para-recetas-saludables": "6 Sustitutos del Clavo de Olor (Equivalencias Exactas)",
    "como-reemplazar-la-jengibre-si-no-la-tienes-en-casa": "7 Sustitutos del Jengibre Fresco o en Polvo (Proporciones)",
    "como-reemplazar-la-nuez-moscada-si-no-la-tienes-en-casa": "6 Sustitutos de la Nuez Moscada en Salsas y Postres",
    "como-reemplazar-la-laurel-si-no-la-tienes-en-casa": "5 Sustitutos del Laurel en Guisos y Estofados (Proporción)",
    "sustitutos-de-la-romero-para-recetas-saludables": "6 Sustitutos del Romero Fresco o Seco en Tus Recetas",
    "ventajas-y-desventajas-de-usar-licuadora": "Ventajas y Desventajas de la Licuadora (Guía Práctica)",
    "descubre-la-mejor-sarten-antiadherente-sin-teflon-para-tu-cocina": "Mejores Sartenes Antiadherentes sin Teflón ni PFAS (2026)",
    "las-mejores-sartenes-para-la-salud-guia-de-compra-definitiva": "Las Sartenes Más Saludables para Cocinar sin Tóxicos",
    "teflon-vs-ceramica-que-sarten-es-mejor-para-cocinar": "Sartén de Cerámica vs. Teflón: ¿Cuál Es Mejor y Más Sana?",
}


def load_gsc_stats():
    gsc_by_path = {}
    gsc_by_slug = {}
    all_gsc_urls = []
    if not os.path.exists(GSC_16M_PATH):
        return gsc_by_path, gsc_by_slug, all_gsc_urls
    txt = open(GSC_16M_PATH, encoding="utf-8").read()
    rows = re.findall(
        r"\|\s*(https://chefexperto\.com/([^\s|]*))\s*\|\s*(\d+)\s*\|\s*([\d,]+)\s*\|",
        txt,
    )
    for full_url, rel_path, clicks_s, imps_s in rows:
        clicks = int(clicks_s)
        imps = int(imps_s.replace(",", ""))
        norm_path = "/" + rel_path.strip("/") + "/" if rel_path.strip("/") else "/"
        gsc_by_path[norm_path] = (clicks, imps)
        all_gsc_urls.append(norm_path)
        parts = [x for x in norm_path.split("/") if x]
        if len(parts) == 2:
            slug = parts[1]
            prev = gsc_by_slug.get(slug, (0, 0))
            gsc_by_slug[slug] = (prev[0] + clicks, prev[1] + imps)
    return gsc_by_path, gsc_by_slug, all_gsc_urls


def word_count(content_html: str) -> int:
    text = re.sub(r"<[^>]+>", " ", content_html or "")
    return len(text.split())


def generate_clean_excerpt(content_html: str, max_length: int = 155) -> str:
    if not content_html:
        return ""
    cleaned = re.sub(r"<noscript>.*?</noscript>", " ", content_html, flags=re.I | re.S)
    paragraphs = re.findall(r"<p[^>]*>(.*?)</p>", cleaned, flags=re.I | re.S)
    source = " ".join(paragraphs[:3]) if paragraphs else cleaned
    text = re.sub(r"<[^>]*>", " ", source)
    text = html.unescape(text)
    text = text.replace("Play on YouTube", " ")
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= max_length:
        return text
    truncated = text[:max_length]
    last_space = truncated.rfind(" ")
    if last_space > max_length * 0.6:
        truncated = truncated[:last_space]
    return truncated.rstrip(".,;: ") + "..."


def split_faq_from_html(content_html: str):
    """Splits trailing FAQ section from HTML and extracts (question, answer) pairs."""
    faqs = []
    # Find FAQ heading like <h2>Preguntas Frecuentes...</h2>
    m = re.search(r"<h2[^>]*>[^<]*preguntas\s+frecuentes[^<]*</h2>", content_html, re.I)
    if m:
        body = content_html[: m.start()].strip()
        faq_part = content_html[m.start() :]
    else:
        body = content_html.strip()
        faq_part = ""

    # Extract any h3 question + p answer pairs from faq_part (or body if present)
    pair_re = re.compile(r"<h3[^>]*>\s*(¿[^<]+\?)\s*</h3>\s*<p[^>]*>([\s\S]*?)</p>", re.I)
    for q, a in pair_re.findall(faq_part):
        q_clean = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", q)).strip()
        a_clean = re.sub(r"\s+", " ", a).strip()
        if len(q_clean) > 10 and len(a_clean) > 20:
            faqs.append((q_clean, a_clean))
    return body, faqs


def extract_sections(body_html: str):
    """Returns (intro_html, list of (h2_text_norm, section_html))."""
    matches = list(re.finditer(r"<h2[^>]*>([\s\S]*?)</h2>", body_html, re.I))
    if not matches:
        return body_html.strip(), []
    intro = body_html[: matches[0].start()].strip()
    sections = []
    for i, m in enumerate(matches):
        start = m.start()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(body_html)
        h2_plain = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", m.group(1))).strip()
        h2_norm = h2_plain.lower()
        sections.append((h2_norm, h2_plain, body_html[start:end].strip()))
    return intro, sections


def merge_posts_html(winner: dict, siblings: list) -> str:
    """Merges unique sections and FAQs from siblings into winner cleanly."""
    win_body, win_faqs = split_faq_from_html(winner.get("content", ""))
    _, win_sections = extract_sections(win_body)

    seen_h2s = {s[0] for s in win_sections}
    seen_tables = set()
    for t in re.findall(r"<table[\s\S]*?</table>", win_body, re.I):
        seen_tables.add(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t)).strip().lower()[:180])

    merged_parts = [win_body]
    all_faqs = list(win_faqs)
    seen_faq_q = {q.lower() for q, _ in all_faqs}

    for sib in siblings:
        sib_body, sib_faqs = split_faq_from_html(sib.get("content", ""))
        for q, a in sib_faqs:
            if q.lower() not in seen_faq_q and len(all_faqs) < 6:
                seen_faq_q.add(q.lower())
                all_faqs.append((q, a))

        sib_intro, sib_sections = extract_sections(sib_body)
        # Include sibling intro paragraphs under a clean H2 derived from sibling title if meaningful
        sib_title_clean = sib.get("title", "").split(":")[0].strip()
        if sib_intro and word_count(sib_intro) >= 40:
            intro_h2_norm = sib_title_clean.lower()
            if intro_h2_norm and intro_h2_norm not in seen_h2s and len(sib_title_clean) >= 12:
                seen_h2s.add(intro_h2_norm)
                merged_parts.append(f"<h2>{sib_title_clean}</h2>\n{sib_intro}")

        for h2_norm, h2_plain, sec_html in sib_sections:
            if h2_norm in seen_h2s:
                continue
            # Deduplicate identical tables inside sibling section
            sec_clean = sec_html
            for t in re.findall(r"<table[\s\S]*?</table>", sec_html, re.I):
                sig = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t)).strip().lower()[:180]
                if sig in seen_tables:
                    sec_clean = sec_clean.replace(t, "")
                else:
                    seen_tables.add(sig)
            if word_count(sec_clean) >= 35:
                seen_h2s.add(h2_norm)
                merged_parts.append(sec_clean.strip())

    if all_faqs:
        faq_blocks = ["<h2>Preguntas Frecuentes</h2>"]
        for q, a in all_faqs[:6]:
            faq_blocks.append(f"<h3>{q}</h3>\n<p>{a}</p>")
        merged_parts.append("\n".join(faq_blocks))

    return "\n\n".join(p for p in merged_parts if p.strip())


# Spanish Grammar Fixer
MASC_NOUNS = (
    r"ajo|jengibre|clavo de olor|clavo|romero|laurel|comino|tomillo|"
    r"or[eé]gano|aceite de oliva|aceite|chile|vinagre|lim[oó]n|perejil|"
    r"cilantro|azafr[aá]n|cardamomo|estrag[oó]n|eneldo|hinojo|an[ií]s|"
    r"piment[oó]n|curry|matcha|miso|tempeh|chocolate"
)
FEM_NOUNS = (
    r"olla a presi[oó]n|olla arrocera|olla de cocci[oó]n lenta|olla|"
    r"espumadera|batidora|licuadora|cacerola|freidora de aire|freidora|"
    r"mandolina|b[aá]scula|esp[aá]tula|sart[eé]n"
)


def preserve_case(orig: str, repl: str) -> str:
    if orig.isupper():
        return repl.upper()
    if orig[0].isupper():
        return repl[0].upper() + repl[1:]
    return repl


def fix_spanish_text(text: str, is_title: bool = False) -> str:
    if not text:
        return text
    t = text

    # 1. de la / a la + masculine noun -> del / al + masculine noun
    t = re.sub(
        rf"\b(de)\s+(la)\s+({MASC_NOUNS})\b",
        lambda m: f"{preserve_case(m.group(1), 'del')} {m.group(3)}",
        t,
        flags=re.I,
    )
    t = re.sub(
        rf"\b(a)\s+(la)\s+({MASC_NOUNS})\b",
        lambda m: f"{preserve_case(m.group(1), 'al')} {m.group(3)}",
        t,
        flags=re.I,
    )
    # 2. la / una + masculine noun -> el / un + masculine noun
    t = re.sub(
        rf"\b(la)\s+({MASC_NOUNS})\b",
        lambda m: f"{preserve_case(m.group(1), 'el')} {m.group(2)}",
        t,
        flags=re.I,
    )
    t = re.sub(
        rf"\b(una)\s+({MASC_NOUNS})\b",
        lambda m: f"{preserve_case(m.group(1), 'un')} {m.group(2)}",
        t,
        flags=re.I,
    )
    # Fix "si no la tienes en casa" after masculine noun (e.g. "el jengibre si no la tienes" -> "si no lo tienes")
    t = re.sub(
        rf"(\b(?:el|del)\s+(?:{MASC_NOUNS})\b[^.!?:]*?\bsi\s+no\s+)la(\s+tienes\b)",
        r"\1lo\2",
        t,
        flags=re.I,
    )

    # 3. del / al / el / un + feminine cookware noun -> de la / a la / la / una
    t = re.sub(
        rf"\b(del)\s+({FEM_NOUNS})\b",
        lambda m: f"{preserve_case(m.group(1), 'de la')} {m.group(2)}",
        t,
        flags=re.I,
    )
    t = re.sub(
        rf"\b(al)\s+({FEM_NOUNS})\b",
        lambda m: f"{preserve_case(m.group(1), 'a la')} {m.group(2)}",
        t,
        flags=re.I,
    )
    t = re.sub(
        rf"\b(el)\s+({FEM_NOUNS})\b",
        lambda m: f"{preserve_case(m.group(1), 'la')} {m.group(2)}",
        t,
        flags=re.I,
    )
    t = re.sub(
        rf"\b(un)\s+({FEM_NOUNS})\b",
        lambda m: f"{preserve_case(m.group(1), 'una')} {m.group(2)}",
        t,
        flags=re.I,
    )
    # 4. Specific plural/agreement errors in titles/headings
    t = re.sub(r"\b(el)\s+(mejor)\s+(olla|batidora|licuadora|espumadera|cacerola|sart[eé]n|freidora)\b",
               lambda m: f"{preserve_case(m.group(1), 'la')} {m.group(2)} {m.group(3)}", t, flags=re.I)
    t = re.sub(r"\b(los)\s+(mejores)\s+(cacerola|olla|batidora|licuadora|espumadera|freidora|sart[eé]n)\b",
               lambda m: f"{preserve_case(m.group(1), 'las')} {m.group(2)} {m.group(3)}s", t, flags=re.I)
    t = re.sub(r"\b(los)\s+(espumaderas|cacerolas|batidoras|licuadoras|ollas|freidoras)\b",
               lambda m: f"{preserve_case(m.group(1), 'las')} {m.group(2)}", t, flags=re.I)
    t = re.sub(r"\bel\s+aut[eé]ntico\s+(pizza|paella|tortilla|sopa|ensalada|pasta)\b",
               lambda m: f"la auténtica {m.group(1)}", t, flags=re.I)
    t = re.sub(r"\bel\s+hamburguesa\b", "la hamburguesa", t, flags=re.I)
    t = re.sub(r"\bdel\s+hamburguesa\b", "de la hamburguesa", t, flags=re.I)
    t = re.sub(r"\b(los)\s+(leyendas)\b", lambda m: f"{preserve_case(m.group(1), 'las')} {m.group(2)}", t, flags=re.I)

    # 5. Relative pronoun 'que' wrongly accented as 'Qué' mid-sentence & common typos
    t = re.sub(r"(?<=[\w\s])\bQué\s+(Puedes|Parecen|Hidratan|Ayudan|Nutren|Rinden|Debes|No\s+Requieren|Te\s+Ayudan|Sorprenden)\b",
               lambda m: f"que {m.group(1)}", t)
    t = re.sub(r"\bCumpleanos\b", "Cumpleaños", t)
    t = re.sub(r"\bcumpleanos\b", "cumpleaños", t)
    t = re.sub(r"\bPequenos\b", "Pequeños", t)
    t = re.sub(r"\bpequenos\b", "pequeños", t)
    t = re.sub(r"\bVida Util\b", "Vida Útil", t)
    t = re.sub(r"\bvida util\b", "vida útil", t)

    if is_title:
        # Fix truncated kid age titles ("De 2 Años para Sorprender a Tus Hijos...")
        t = re.sub(r"^De\s+(\d+)\s+Años\s+para\s+Sorprender\s+a\s+Tus\s+Hijos",
                   r"Recetas para Niños de \1 Años: Ideas Fáciles y Nutritivas", t, flags=re.I)
        # Fix "para Niños para Sorprender a Tus Hijos" repetition
        t = re.sub(r"\bpara\s+Niños\s+para\s+Sorprender\s+a\s+Tus\s+Hijos\b", "para Niños", t, flags=re.I)
        # Remove double pipes inside title
        if "|" in t:
            parts = [p.strip() for p in t.split("|") if p.strip()]
            if len(parts) >= 2:
                # Keep first part if already descriptive (>35 chars), else join with ': '
                t = parts[0] if len(parts[0]) >= 38 else f"{parts[0]}: {parts[1]}"
        # Strip trailing ": Guía Práctica y Consejos de Chef" if title is already long
        if len(t) > 65:
            t = re.sub(r":\s*Guía\s+Práctica\s+y\s+Consejos\s+de\s+Chef\s*$", "", t, flags=re.I)

    return re.sub(r"\s{2,}", " ", t).strip()


def fix_html_headings(content_html: str) -> str:
    if not content_html:
        return content_html
    def repl(m):
        return f"<{m.group(1)}{m.group(2)}>{fix_spanish_text(m.group(3), is_title=False)}</{m.group(1)}>"
    return re.sub(r"<(h[23])([^>]*)>([\s\S]*?)</\1>", repl, content_html, flags=re.I)


def main():
    gsc_by_path, gsc_by_slug, all_gsc_urls = load_gsc_stats()
    print(f"Loaded GSC 16m stats: {len(gsc_by_path)} unique paths")

    # Add all GSC click-winning slugs to protected set
    gsc_click_slugs = {sl for sl, (cl, _) in gsc_by_slug.items() if cl >= 1}
    protected = set(PROTECTED_SLUGS) | gsc_click_slugs
    print(f"Protected slugs (Home + Featured + GSC clicks>=1): {len(protected)}")

    base = json.load(open(BASE_PATH, encoding="utf-8"))
    extra = json.load(open(EXTRA_PATH, encoding="utf-8"))
    exp = json.load(open(EXP_PATH, encoding="utf-8"))
    categories = json.load(open(CATS_PATH, encoding="utf-8"))

    # Tag source so we can write back cleanly to each of the 3 JSON files
    for p in base:
        p["_src"] = "base"
    for p in extra:
        p["_src"] = "extra"
    for p in exp:
        p["_src"] = "exp"

    all_posts = exp + extra + base
    by_slug = {p["slug"]: p for p in all_posts}
    redirects = {}  # key: "/cat/slug/" OR "slug" -> "/target-cat/target-slug/"
    removed_slugs = set()

    def register_redirect(old_post_or_path, dest_url: str):
        if isinstance(old_post_or_path, dict):
            cat = old_post_or_path["category"]
            sl = old_post_or_path["slug"]
            redirects[f"/{cat}/{sl}/"] = dest_url
            redirects[sl] = dest_url
            removed_slugs.add(sl)
        else:
            norm = "/" + old_post_or_path.strip("/") + "/"
            redirects[norm] = dest_url
            parts = [x for x in norm.split("/") if x]
            if len(parts) == 2:
                redirects[parts[1]] = dest_url

    # 1. Assign the 2 newly generated WebP covers
    cover_fixes = {
        "cocina-sin-plastico-para-una-cocina-mas-responsable": "/images/cocina-sin-plastico-para-una-cocina-mas-responsable.webp",
        "receta-de-pavo-relleno": "/images/receta-de-pavo-relleno.webp",
    }
    for sl, img_url in cover_fixes.items():
        if sl in by_slug:
            by_slug[sl]["featuredImageUrl"] = img_url
            print(f"Assigned cover to {sl}: {img_url}")

    # 2. Consolidate 1,000 micro-articles in posts-extra.json via seeds_1000.py
    seeds = generate_1000_high_cpc_seeds(set())
    seed_order = {s["slug"]: idx for idx, s in enumerate(seeds)}
    seed_by_slug = {s["slug"]: s for s in seeds}

    topic_groups = defaultdict(list)
    for p in extra:
        if p["slug"] in seed_by_slug:
            topic_groups[seed_by_slug[p["slug"]]["topic"]].append(p)

    consolidated_groups = 0
    consolidated_absorbed = 0
    for topic, group in topic_groups.items():
        if len(group) <= 1:
            continue
        # Winner: PROTECTED_SLUGS first, then GSC (clicks, imps), then earliest seed index
        def score_extra(p):
            sl = p["slug"]
            in_home_or_feat = 1 if sl in PROTECTED_SLUGS else 0
            cl, im = gsc_by_slug.get(sl, (0, 0))
            return (in_home_or_feat, cl, im, -seed_order.get(sl, 99999))

        group_sorted = sorted(group, key=score_extra, reverse=True)
        winner = group_sorted[0]
        siblings = group_sorted[1:]

        winner["content"] = merge_posts_html(winner, siblings)
        winner["modified"] = "2026-12-11T08:00:00"
        winner["excerpt"] = generate_clean_excerpt(winner["content"])

        dest = f"/{winner['category']}/{winner['slug']}/"
        for sib in siblings:
            register_redirect(sib, dest)
            consolidated_absorbed += 1
        consolidated_groups += 1

    print(f"Consolidated extra seed groups: {consolidated_groups} pillars, absorbed {consolidated_absorbed} clones")

    # 3. Resolve critical GSC cannibalization clusters
    explicit_merges = [
        ("con-que-no-se-debe-mezclar-la-ajo", "ingredientes-que-no-debes-mezclar-con-ajo"),
        ("receta-de-aguardiente", "receta-de-aguardiente-antioqueno"),
        ("descubre-que-tipo-de-sartenes-son-las-mas-sanas-para-tu-cocina", "las-mejores-sartenes-para-la-salud-guia-de-compra-definitiva"),
        ("ceramica-vs-teflon-cual-es-mejor-para-tu-cocina", "teflon-vs-ceramica-que-sarten-es-mejor-para-cocinar"),
        ("que-sarten-es-mejor-de-ceramica-o-teflon-comparativa-para-tu-cocina", "teflon-vs-ceramica-que-sarten-es-mejor-para-cocinar"),
        ("descubre-la-mejor-sarten-de-ceramica-antiadherente-para-tu-cocina", "descubre-las-mejores-sartenes-de-ceramica-antiadherentes-para-tu-cocina"),
        ("la-mejor-sarten-de-ceramica-antiadherente-tu-guia-de-compra-definitiva", "descubre-las-mejores-sartenes-de-ceramica-antiadherentes-para-tu-cocina"),
        ("como-se-les-llama-a-los-sartenes-que-no-se-pegan-descubre-la-respuesta", "la-mejor-sarten-que-no-se-pega-descubre-la-eleccion-perfecta-para-tu-cocina"),
        ("cual-es-el-material-mas-seguro-para-cocinar-descubre-las-mejores-opciones-para-tu-cocina", "cual-es-el-mejor-material-para-ollas-y-sartenes-descubre-el-ideal-para-tu-cocina"),
    ]

    # Also detect duplicate incompatibility pairs in /ingredientes/ where one has 0 clicks
    incompat_a = {}
    incompat_b = {}
    for p in all_posts:
        if p["slug"] in removed_slugs or p["category"] != "ingredientes":
            continue
        m1 = re.match(r"^con-que-no-se-debe-mezclar-(?:la-|el-)?(.+)$", p["slug"])
        m2 = re.match(r"^ingredientes-que-no-debes-mezclar-con-(.+)$", p["slug"])
        if m1:
            incompat_a[m1.group(1)] = p["slug"]
        elif m2:
            incompat_b[m2.group(1)] = p["slug"]

    for ing in sorted(set(incompat_a.keys()) & set(incompat_b.keys())):
        s1, s2 = incompat_a[ing], incompat_b[ing]
        if ing == "ajo":
            continue  # handled in explicit_merges
        cl1, im1 = gsc_by_slug.get(s1, (0, 0))
        cl2, im2 = gsc_by_slug.get(s2, (0, 0))
        # Only merge if the weaker one has 0 clicks
        if (cl1, im1) >= (cl2, im2) and cl2 == 0 and s2 not in PROTECTED_SLUGS:
            explicit_merges.append((s2, s1))
        elif (cl2, im2) > (cl1, im1) and cl1 == 0 and s1 not in PROTECTED_SLUGS:
            explicit_merges.append((s1, s2))

    cannib_merged = 0
    for loser_slug, winner_slug in explicit_merges:
        if loser_slug in removed_slugs or winner_slug in removed_slugs:
            continue
        if loser_slug not in by_slug or winner_slug not in by_slug:
            continue
        loser = by_slug[loser_slug]
        winner = by_slug[winner_slug]
        # Never remove a post with GSC clicks >= 1
        if gsc_by_slug.get(loser_slug, (0, 0))[0] > 0 and loser_slug != "ceramica-vs-teflon-cual-es-mejor-para-tu-cocina":
            continue
        winner["content"] = merge_posts_html(winner, [loser])
        winner["modified"] = "2026-12-11T08:00:00"
        winner["excerpt"] = generate_clean_excerpt(winner["content"])
        register_redirect(loser, f"/{winner['category']}/{winner['slug']}/")
        cannib_merged += 1

    print(f"Merged cannibalizing pairs: {cannib_merged}")

    # 4. Remove ~40 nonsensical cross-country posts (0 clicks) with authentic dish redirects
    absurd_re = re.compile(
        r"(poutine|pad thai|pad-thai|sushi|curry|tacos|pizza|bibimbap|ramen|ceviche)"
        r".*(?:de|en)[\s-]+(india|francia|polonia|turqu[ií]a|turquia|peru|per[uú]|"
        r"m[eé]xico|mexico|espa[ñn]a|espana|l[ií]bano|libano|alemania|egipto|argentina|colombia)\b",
        re.I,
    )
    dish_targets = {
        "pad thai": "/internacional/receta-autentica-de-pad-thai-tailandes-tradicional-en-wok-tailandia-bangkok-tecnica-paso-a-paso/",
        "pad-thai": "/internacional/receta-autentica-de-pad-thai-tailandes-tradicional-en-wok-tailandia-bangkok-tecnica-paso-a-paso/",
        "ramen": "/internacional/receta-autentica-de-ramen-tonkotsu-de-caldo-cremoso-de-12-horas-japon-fukuoka-tecnica-paso-a-paso/",
        "curry": "/internacional/receta-autentica-de-curry-verde-tailandes-gaeng-keow-wan-casero-tailandia-tecnica-paso-a-paso/",
        "pizza": "/reposteria/masa-de-pizza-napolitana-de-48-horas-de-fermentacion-hidratacion-del-65-bolas-precisas-y-horneado-a-maxima-temperatura/",
        "tacos": "/mexico/",
        "ceviche": "/internacional/",
        "sushi": "/internacional/",
        "bibimbap": "/internacional/",
        "poutine": "/internacional/",
    }
    # Keep only valid authentic dishes (e.g. pizza napolitana, chicago deep dish pizza, tacos mexicanos, tacos guatemaltecos)
    absurd_removed = 0
    for p in all_posts:
        if p["slug"] in removed_slugs or p["slug"] in protected:
            continue
        sl_text = p["slug"].replace("-", " ")
        m = absurd_re.search(p["title"]) or absurd_re.search(sl_text)
        if not m:
            continue
        dish = m.group(1).lower()
        country = m.group(2).lower()
        # Safeguard authentic pairs
        if dish == "tacos" and country in ("mexico", "méxico"):
            continue
        if dish == "curry" and country == "india":
            continue
        if dish == "ceviche" and country in ("peru", "perú"):
            continue
        if gsc_by_slug.get(p["slug"], (0, 0))[0] > 0:
            continue
        dest = dish_targets.get(dish, "/internacional/")
        register_redirect(p, dest)
        absurd_removed += 1

    print(f"Removed absurd cross-country posts: {absurd_removed}")

    # 5. Fix Spanish grammar, diacritics & truncated titles BEFORE duplicate title dedup
    grammar_fixed = 0
    for p in all_posts:
        if p["slug"] in removed_slugs:
            continue
        old_t = p["title"]
        new_t = fix_spanish_text(old_t, is_title=True)
        if new_t != old_t:
            p["title"] = new_t
            grammar_fixed += 1
        p["content"] = fix_html_headings(p.get("content", ""))
        if p.get("excerpt"):
            p["excerpt"] = fix_spanish_text(p["excerpt"], is_title=False)

    print(f"Titles fixed for Spanish grammar/diacritics/pipes: {grammar_fixed}")

    # 6. Deduplicate exact duplicate normalized titles across active posts
    title_groups = defaultdict(list)
    for p in all_posts:
        if p["slug"] in removed_slugs:
            continue
        norm_t = re.sub(r"\s+", " ", p["title"].strip().lower())
        title_groups[norm_t].append(p)

    dup_title_removed = 0
    for norm_t, grp in title_groups.items():
        if len(grp) <= 1:
            continue
        def score_dup(p):
            sl = p["slug"]
            is_prot = 1 if sl in protected else 0
            cl, im = gsc_by_slug.get(sl, (0, 0))
            is_numbered = 1 if re.search(r"-(opcion|receta)-\d+(-|$)", sl) else 0
            return (is_prot, cl, im, -is_numbered, word_count(p.get("content", "")))

        grp_sorted = sorted(grp, key=score_dup, reverse=True)
        winner = grp_sorted[0]
        dest = f"/{winner['category']}/{winner['slug']}/"
        for loser in grp_sorted[1:]:
            if loser["slug"] in protected:
                # Differentiate title cleanly instead of removing a protected click-winner
                loser["title"] = f"{loser['title']} ({loser['categoryName']})"
                continue
            register_redirect(loser, dest)
            dup_title_removed += 1

    print(f"Removed exact duplicate-title clones: {dup_title_removed}")

    # 7. Apply noindex to remaining numbered doorway slugs (0 clicks, <15 imps) & low-value restaurant listicles (0 clicks, <20 imps)
    noindex_doorway = 0
    noindex_restaurants = 0
    for p in all_posts:
        if p["slug"] in removed_slugs:
            continue
        sl = p["slug"]
        cl, im = gsc_by_slug.get(sl, (0, 0))
        # Reset any old flag
        p.pop("noindex", None)
        p.pop("seoTitle", None)

        if sl in QUICK_WIN_SEO_TITLES:
            p["seoTitle"] = QUICK_WIN_SEO_TITLES[sl]

        if sl in protected:
            continue

        if re.search(r"-(opcion|receta)-\d+(-|$)", sl) and cl == 0 and im < 15:
            p["noindex"] = True
            noindex_doorway += 1
        elif p["category"] in ("restaurantes-de-america", "restaurantes-en-europa") and cl == 0 and im < 20:
            p["noindex"] = True
            noindex_restaurants += 1

    print(f"Marked noindex: {noindex_doorway} numbered doorway slugs, {noindex_restaurants} restaurant listicles")

    # 8. Build final active post lists
    final_base = [p for p in base if p["slug"] not in removed_slugs]
    final_extra = [p for p in extra if p["slug"] not in removed_slugs]
    final_exp = [p for p in exp if p["slug"] not in removed_slugs]
    final_all = final_exp + final_extra + final_base
    active_urls = {f"/{p['category']}/{p['slug']}/" for p in final_all}
    active_by_slug = {p["slug"]: f"/{p['category']}/{p['slug']}/" for p in final_all}
    active_cat_urls = {f"/{c['slug']}/" for c in categories}
    static_urls = {"/", "/aviso-legal/", "/privacy-policy/", "/politica-de-cookies/", "/hola-hablamos/"}
    all_valid_dests = active_urls | active_cat_urls | static_urls

    # 9. Cover 100% of historical GSC article URLs that would otherwise 404
    gsc_404_fixed = 0
    for g_path in all_gsc_urls:
        if g_path in all_valid_dests or g_path in redirects:
            continue
        if any(x in g_path for x in ("/author/", "/category/", "/page/", "/tag/", "/feed/", "/wp-json/", "/comments/")):
            continue
        parts = [x for x in g_path.split("/") if x]
        if len(parts) != 2:
            continue
        cat_slug, post_slug = parts[0], parts[1]
        if post_slug in active_by_slug:
            register_redirect(g_path, active_by_slug[post_slug])
            gsc_404_fixed += 1
            continue
        # Smart semantic destination for deleted /blog/, /internacional/, /ingredientes/, /restaurantes-*
        dest = "/"
        if cat_slug == "blog":
            if any(k in post_slug for k in ("cucharon", "cuchillo", "microondas", "espumadera", "wok", "batidora")):
                dest = "/utensilios/"
            elif any(k in post_slug for k in ("ahumar", "trocear", "hervir", "sellar", "emulsionar", "fermentar")):
                dest = "/tecnicas/"
            else:
                dest = "/internacional/"
        elif cat_slug == "internacional":
            matched_dish = None
            for d_key, d_url in dish_targets.items():
                if d_key.replace(" ", "-") in post_slug:
                    matched_dish = d_url
                    break
            dest = matched_dish or "/internacional/"
        elif cat_slug == "ingredientes" and "clavo-de-olor" in post_slug:
            dest = "/ingredientes/sustitutos-de-la-clavo-de-olor-para-recetas-saludables/"
        elif f"/{cat_slug}/" in active_cat_urls:
            dest = f"/{cat_slug}/"
        register_redirect(g_path, dest)
        gsc_404_fixed += 1

    print(f"Added redirects for historical GSC 404 URLs: {gsc_404_fixed}")

    # 10. Flatten redirect chains & verify every destination is valid
    def resolve_dest(url: str, depth: int = 0) -> str:
        if depth > 6:
            return "/"
        if url in all_valid_dests:
            return url
        if url in redirects:
            return resolve_dest(redirects[url], depth + 1)
        parts = [x for x in url.split("/") if x]
        if len(parts) == 2 and parts[1] in redirects:
            return resolve_dest(redirects[parts[1]], depth + 1)
        if len(parts) >= 1 and f"/{parts[0]}/" in active_cat_urls:
            return f"/{parts[0]}/"
        return "/"

    flat_redirects = {}
    for k, v in redirects.items():
        # Never redirect an active URL or active slug
        if k in active_urls or k in active_by_slug:
            continue
        resolved = resolve_dest(v)
        if resolved != k:
            flat_redirects[k] = resolved

    # 11. Rewrite internal links inside post.content pointing to redirected URLs
    internal_links_updated = 0
    href_re = re.compile(r'href=(["\'])(https://chefexperto\.com)?(/[a-z0-9-]+/[a-z0-9-]+/?)\1', re.I)

    def fix_href(m):
        nonlocal internal_links_updated
        quote = m.group(1)
        prefix = m.group(2) or ""
        path = m.group(3)
        norm = path if path.endswith("/") else path + "/"
        if norm in flat_redirects:
            internal_links_updated += 1
            return f'href={quote}{prefix}{flat_redirects[norm]}{quote}'
        return m.group(0)

    for p in final_all:
        if p.get("content"):
            p["content"] = href_re.sub(fix_href, p["content"])

    print(f"Internal links updated to avoid redirect chains: {internal_links_updated}")

    # 12. Strip internal _src tag and save all JSON files
    for p in final_all:
        p.pop("_src", None)

    # Recalculate category counts (active posts)
    cat_map = {c["slug"]: c for c in categories}
    for c in categories:
        c["count"] = 0
    for p in final_all:
        seen_c = set()
        if p.get("category") in cat_map:
            seen_c.add(p["category"])
        for pc in p.get("categories", []):
            if pc.get("slug") in cat_map:
                seen_c.add(pc["slug"])
        for cs in seen_c:
            cat_map[cs]["count"] += 1

    active_categories = [c for c in categories if c["count"] > 0]

    with open(BASE_PATH, "w", encoding="utf-8") as f:
        json.dump(final_base, f, ensure_ascii=False, indent=2)
    with open(EXTRA_PATH, "w", encoding="utf-8") as f:
        json.dump(final_extra, f, ensure_ascii=False, indent=2)
    with open(EXP_PATH, "w", encoding="utf-8") as f:
        json.dump(final_exp, f, ensure_ascii=False, indent=2)
    with open(CATS_PATH, "w", encoding="utf-8") as f:
        json.dump(active_categories, f, ensure_ascii=False, indent=2)
    with open(REDIRECTS_PATH, "w", encoding="utf-8") as f:
        json.dump(dict(sorted(flat_redirects.items())), f, ensure_ascii=False, indent=2)

    search_index = [
        {
            "t": p["title"],
            "s": p["slug"],
            "c": p["category"],
            "n": p.get("categoryName") or p["category"],
        }
        for p in final_all
        if not p.get("noindex")
    ]
    with open(SEARCH_INDEX_PATH, "w", encoding="utf-8") as f:
        json.dump(search_index, f, ensure_ascii=False)

    indexable_count = sum(1 for p in final_all if not p.get("noindex"))
    print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    print(f"Final posts.json:             {len(final_base)}")
    print(f"Final posts-extra.json:       {len(final_extra)}")
    print(f"Final posts-expansion-200:    {len(final_exp)}")
    print(f"Total active posts:           {len(final_all)}")
    print(f"Indexable posts (sitemap):    {indexable_count}")
    print(f"Noindex posts:                {len(final_all) - indexable_count}")
    print(f"Active categories:            {len(active_categories)}")
    print(f"Total redirect map entries:   {len(flat_redirects)}")
    print(f"Search index items:           {len(search_index)}")


if __name__ == "__main__":
    main()
