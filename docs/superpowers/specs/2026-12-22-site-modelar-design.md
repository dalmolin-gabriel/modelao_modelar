# Site Modelação Modelar — design

## Intenção
Site institucional da Modelação Modelar (modelos para fundição, Criciúma/SC) para competir com a Modelação Manchester (mmanchester.com.br) nas buscas locais e converter visitantes em pedidos de orçamento pelo WhatsApp.

## Objetivos
- Aparecer no Google para "modelos para fundição" / "modelação" + Criciúma/SC (SEO local).
- Levar o visitante ao WhatsApp (48) 99603-9758 com o mínimo de atrito.
- Passar credibilidade de indústria: fotos reais, materiais, máquinas, segmentos.

## Não-objetivos
- Loja, área de cliente, blog, CMS.
- Páginas por segmento (fica para depois).

## Anti-objetivos
- Copiar textos, fotos ou marca da Manchester (layout na mesma linha é ok; texto é próprio).
- Citar scanner 3D (a Modelar não tem).
- Visual "de IA" (gradientes genéricos, cartões arredondados em série).

## Visual aprovado
Esboço: https://claude.ai/artifact/NAzjEo2mconhBRRyixMZGh (3ª versão, aprovada em 2026-12-22).
Linha corporativa clássica parecida com a da Manchester, nas cores da Modelar:
preto/grafite `#151515`/`#0C0C0C`, dourado `#F3BA6B` (logo), branco e cinza claro `#F5F5F3`; fonte Lato.
Seções: topo com foto escurecida + lista de diferenciais; "O que fazemos/Como trabalhamos"; carrossel "Nossos trabalhos" + explicação; faixa preta com materiais, estrutura e áreas de atuação; faixa dourada "Fale conosco"; rodapé; botão flutuante do WhatsApp.

## Conteúdo (do cliente)
- Materiais: compensado comum, compensado naval, super compensado (contraplacado de alta resistência), MDF; resina líquida, resina em bloco; itaúba, garapeira, cedro-rosa, marupá, eucalipto vermelho, pinus.
- Máquinas: router CNC, desengrossadeira, plaina, meia-esquadria, serra circular, serra fita, lixadeira de disco duplo, tupia, prensa hidráulica, furadeira, ferramentas elétricas e a bateria.
- Áreas: fundição, ferroviário, naval, metalúrgica, automobilístico, aeroespacial, autopeças, agronegócio, indústria, outras.
- Diferenciais: prazos à risca, sob medida na qualidade exigida, peças pequenas a grandes simples ou complexas, equipe qualificada e em capacitação, busca de novas tecnologias.

## Abordagens consideradas
1. **HTML/CSS/JS estático no Cloudflare Pages** (escolhida): rápido, grátis, ótimo para SEO, nada para manter.
2. WordPress (como a Manchester): editável pelo cliente, mas exige hospedagem paga, plugins e manutenção.
3. Construtor tipo Framer/Wix: bonito rápido, mas pago e preso à plataforma.

## Decisões de construção (minhas)
- Sem formulário (o esboço aprovado não tem): todo botão de orçamento abre `https://wa.me/5548996039758?text=...` com mensagem pronta.
- Carrossel de trabalhos rola com setas; clicar numa foto abre ampliada.
- SEO: title/description com "modelos para fundição em Criciúma/SC", Open Graph, JSON-LD `LocalBusiness`, sitemap.xml, robots.txt.
- Imagens em WebP com largura máxima 1600px e `loading="lazy"` fora do topo.
- Endereço, horário e domínio ainda não informados: ficam como `[A DEFINIR]` em um só lugar fácil de trocar.

## Em aberto (cliente)
Endereço, horário, domínio, foto da fachada/fábrica, vídeo, desfoque dos códigos escritos nas peças.
