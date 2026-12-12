# Landing pages, marketing sites, conversion and SEO (Mode G)

**Activate:** Mode G, or archetypes ai-saas-landing, marketing-simple, creative-portfolio, editorial-storytelling, ecommerce (marketing surfaces).

## 1. Decide the page's job first

One audience, one action. Write: **claim** (what you do, for whom, in ≤12 words), **proof** (the one thing that makes it believable), **action** (primary CTA), **objection** (what stops them). The rest of the page serves these four.

## 2. Structure (adapt, don't paste)

| Section | Purpose | Notes |
|---|---|---|
| Hero | claim + action + product/subject visual | headline ≤2 lines at all widths; real product UI beats abstraction; CTA visible without scrolling at 375px |
| Proof strip | trust fast | real logos only with permission; otherwise omit; never invent |
| Problem → solution | show the change | concrete before/after |
| How it works | 3-4 steps or product tour | real screens |
| Features/benefits | value, not features list | vary layout; avoid 3-icon-card default |
| Social proof | testimonials/case studies | real, attributed; else omit section |
| Pricing | clarity | plans, what's included, FAQ; no hidden fees |
| FAQ | objections | accordion with real answers |
| Final CTA | repeat action | one sentence + button |
| Footer | nav, legal, contact | |

Simple pages (marketing-simple): hero, 2-3 content sections, CTA, footer. Resist adding sections to feel substantial.

## 3. Copy

Specific nouns and numbers from the business; verbs; one idea per sentence; no filler ("revolutionize", "seamless", "unlock", "supercharge", "next-generation"); no placeholder or lorem in shipped output; if facts are missing, mark `[CLIENT TO CONFIRM: …]` rather than invent. Write the headline, CTA label and one proof line before designing.

## 4. Visual and motion by archetype

- **ai-saas-landing:** product-led hero (real or faithful UI, not abstract blobs), one signature interaction at most, restrained gradients allowed only if brand-driven, moderate motion ceiling.
- **marketing-simple:** typography and spacing do the work; no parallax, no pinned sections, no custom cursor; subtle fade/slide at most.
- **creative-portfolio:** the work is the hero; cinematic tier allowed (GSAP/Lenis, 3D) provided there is a no-JS/reduced-motion path and mobile re-authoring.
- **editorial-storytelling:** reading comfort first; motion between chapters, not during paragraphs.
- **ecommerce:** image quality, fast PDP, sticky add-to-cart, no scroll hijack, clear shipping/returns.

## 5. Conversion rules

One primary CTA style per page; CTA label states outcome ("Book a demo"); friction minimised (fewer fields; defer optional ones); trust cues near the CTA (privacy line, guarantee that actually exists); mobile sticky CTA only if it doesn't cover content; forms: see `ux-architecture.md`. Do not use dark patterns (fake scarcity, countdowns, pre-checked consent, confirm-shaming).

## 6. SEO and metadata (technical, build into the page)

- `<title>` (50-60 chars) and meta description (≤160), canonical, `lang`, viewport, OG/Twitter tags with a real image (1200×630), favicon set, `theme-color`.
- One `<h1>`; logical heading order; descriptive link text; alt text for informative images; semantic landmarks.
- Structured data (JSON-LD `Organization`, `Product`, `FAQPage`, `Article`) only when the content on the page matches.
- `robots.txt`, `sitemap.xml` for multi-page; internal links; clean URLs.
- Performance is SEO: see `performance.md`.
- For a deeper SEO/GEO audit or keyword work, use `claude-seo` / `marketingskills` if installed (`seo-audit`, `copywriting`, `page-cro`); otherwise the list above is the baseline. Respect each tool's licence and claims.

## 7. Accessibility and performance for marketing pages

Contrast on image/gradient backgrounds measured at the worst point; text over images has a scrim; hero media is not the only carrier of the message; videos have captions and no autoplay with sound; LCP image preloaded, `fetchpriority="high"`, sized; fonts `font-display: swap` + preload; below-fold images lazy; JS for effects is deferred.

## 8. Checklist before done

Claim/proof/action visible in first viewport at 375 and 1440 · no invented facts · CTA contrast and size · mobile layout re-authored (not shrunk) · reduced-motion path · metadata present · Lighthouse-style signals (CLS, LCP element) checked with `qa-render.mjs` · genericness test passed.
