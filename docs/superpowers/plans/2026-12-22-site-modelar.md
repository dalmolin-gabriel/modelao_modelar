# Site Modelação Modelar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Site estático de uma página da Modelação Modelar, igual ao esboço aprovado, pronto para o Cloudflare Pages.

**Architecture:** `site/` com `index.html`, `css/style.css`, `js/main.js` e `img/`. Sem build. Testes de fumaça com Playwright em `tests/site.spec.js` servindo `site/` por um servidor estático local.

**Tech Stack:** HTML, CSS, JS puro; Lato (Google Fonts); Playwright (pré-instalado) + `node:test`-free runner simples em Node.

**Spec:** `docs/superpowers/specs/2026-12-22-site-modelar-design.md`

## Global Constraints
- WhatsApp: `https://wa.me/5548996039758`, exibido como `(48) 99603-9758`.
- Cores: `#151515`, `#0C0C0C`, `#F3BA6B`, `#F5F5F3`, `#FFFFFF`; botão flutuante `#25D366`.
- Nunca citar "scanner 3D"; nenhum texto copiado da Manchester.
- Pendências escritas como `[A DEFINIR]`.
- Idioma `pt-BR`.

## Review Focus
1. Celular (390px): nada vaza na horizontal; menu/listas quebram em uma coluna.
2. Imagens que não carregam (caminho errado) — toda `<img>` precisa carregar.
3. Link do WhatsApp com mensagem acentuada precisa estar codificado (`encodeURIComponent`).
4. JSON-LD inválido quebra o SEO sem aviso — precisa fazer `JSON.parse`.
5. Carrossel no fim/início: seta não pode quebrar nem sumir com foto.

---

### Task 1: Imagens otimizadas
**Files:** Create `site/img/logo-modelar.png`, `site/img/peca-{1..4}.webp`, `site/img/oficina.webp`, `site/img/caixa-moldagem.webp`, `site/img/favicon.png`, `site/img/og.jpg`
- [ ] Gerar WebP (máx. 1600px, q≈82) a partir das fotos aprovadas; favicon 64px da engrenagem; og.jpg 1200×630.
- [ ] Verificar: `ls -la site/img` mostra os 9 arquivos, cada WebP < 250 KB.

### Task 2: Página (HTML + CSS)
**Files:** Create `site/index.html`, `site/css/style.css`, `site/robots.txt`, `site/sitemap.xml`; Test `tests/site.spec.js`
- [ ] Teste: carrega sem erro de console; todas as `img` com `naturalWidth > 0`; `document.title` contém "Modelos para fundição"; `script[type="application/ld+json"]` faz `JSON.parse` e tem `@type: "LocalBusiness"`; nenhum texto contém "scanner"; em 390px `scrollWidth <= innerWidth`.
- [ ] Rodar e ver falhar; implementar seções do esboço; rodar e ver passar; commit.

### Task 3: Interações (js/main.js)
**Files:** Create `site/js/main.js`; Modify `tests/site.spec.js`
- [ ] Teste: todos os links `a[href*="wa.me"]` começam com `https://wa.me/5548996039758`; links com `?text=` decodificam para texto com "orçamento"; clicar na seta direita aumenta `scrollLeft` do carrossel; clicar numa foto abre `dialog[open]` e Esc fecha.
- [ ] Rodar e ver falhar; implementar `initCarousel()`, `initLightbox()` e o preenchimento `data-wa-text` → `href`; rodar e ver passar; commit.

### Task 4: Publicar prévia
- [ ] Deploy em Cloudflare Pages (projeto `modelacao-modelar`), conferir a URL `*.pages.dev` com o teste apontado para ela; push da branch.
