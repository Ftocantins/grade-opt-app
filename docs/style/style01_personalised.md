# GradeLeve — Style 01 personalizado

**Projeto:** Dev Scheduling · GradeLeve  
**Responsável pelo produto:** Fernando Tocantins  
**Data:** 18/12/2026 · Versão 0.1 (direção criativa para protótipo)  
**Destinatário:** agente de frontend (Next.js + TypeScript)  
**Escopo:** landing page v1 e linguagem visual reutilizável nas páginas pré-login.  
**Idioma do produto:** português brasileiro (`pt-BR`), inclusive demonstrações, estados, mensagens e metadados.

> **Objetivo:** construir uma primeira landing page de alta qualidade, inspirada nos princípios de composição de `style01.md`, mas com uma identidade original do GradeLeve e comunicação fiel aos requisitos de `GradeLeve_Consolidacao_Jornada_Usuario.md` (doravante **Jornada**). Este arquivo é autossuficiente para orientar a primeira implementação; não altera as regras de negócio da Jornada.
>
> **Legenda:** **[D]** decisão/requisito registrado na Jornada; **[P]** proposta de design ou conteúdo para o protótipo; **[A]** decisão pendente do responsável. A composição de referência é um ponto de partida, não uma comprovação de conversão nem uma autorização para reproduzir outra marca ou interface proprietária.

## Sumário

1. [Visão e princípios](#1-visão-e-princípios)
2. [Produto e posicionamento](#2-produto-e-posicionamento)
3. [Sistema de cores](#3-sistema-de-cores)
4. [Tipografia](#4-tipografia)
5. [Layout, espaçamento e superfícies](#5-layout-espaçamento-e-superfícies)
6. [Componentes](#6-componentes)
7. [Imagens e linguagem gráfica](#7-imagens-e-linguagem-gráfica)
8. [Landing page — roteiro e conteúdo](#8-landing-page--roteiro-e-conteúdo)
9. [Calculadora de economia](#9-calculadora-de-economia)
10. [Páginas pré-login](#10-páginas-pré-login)
11. [Interação, responsividade e acessibilidade](#11-interação-responsividade-e-acessibilidade)
12. [Implementação e SEO](#12-implementação-e-seo)
13. [Critérios de aceite e decisões em aberto](#13-critérios-de-aceite-e-decisões-em-aberto)
14. [Prompt de execução para o agente](#14-prompt-de-execução-para-o-agente)

---

## 1. Visão e princípios

### Visão criativa: uma grade complexa que se torna leve

O GradeLeve deve transmitir serenidade, competência e confiança. A página mostra que o planejamento clínico multidisciplinar pode ser organizado de maneira inteligível, sem apresentar a automação como uma caixa-preta. A estética deve combinar a precisão de uma ferramenta de trabalho com o calor de uma equipe dedicada ao cuidado.

- **[D] Identidade:** verde-esmeralda/menta, fundos claros, design leve, limpo, responsivo e tecnológico; neurociência percebida de maneira discreta, não como decoração clínica literal.
- **[P] Dois registros tipográficos:** uma sans contemporânea para a promessa, navegação e operação; uma serif editorial pontual para capítulos explicativos e resultados.
- **[P] Primeira tela centrada no valor:** promessa centralizada, texto de suporte curto, dois próximos passos com hierarquia clara e uma grande demonstração visual da agenda entrando na primeira dobra. Não começar com oito cartões pequenos nem com fotografia sem produto.
- **[P] Ritmo editorial:** áreas amplas de creme e pedra, seções com cantos generosos, capítulos de texto e demonstrações alternadas. A cor intensa aparece atrás do produto, não na página inteira.
- **[P] Assinatura visual própria:** pequenos blocos de agenda, linhas de grade suavizadas e conexões entre horários, especialidades e pessoas. Em lugar de copiar a geometria característica de qualquer ferramenta de reuniões, criar uma sequência original de blocos arredondados unidos por traços/nós discretos, remetendo à grade semanal e às redes neurais.
- **[P] Encerramento substancial:** benefício humano, CTA e navegação útil dentro de uma grande superfície verde escura (ou azul-marinho na variante de paleta).
- **[D] Confiança por mecanismo:** demonstrar como o sistema considera disponibilidades, cargas e continuidade terapêutica e como o responsável decide diante de mudanças relevantes.

### Transferência da referência visual

| Princípio de style01 | Adaptação própria para GradeLeve |
|---|---|
| Promessa em destaque antes de um modelo luminoso do produto | H1 para gestores de clínicas; calendário semanal original, com disponibilidade, sessões e sugestão de encaixe. |
| Tons creme, pedra, azul, menta e lavanda | Creme e pedra preservados; verde lidera marca, ações e produto; azul/lavanda complementam a atmosfera. |
| Capítulos alternados com serif editorial | Agenda, admissão, migração assistida e governança, com ilustrações de tarefas concretas. |
| Conexão física entre etapas | Fila visual própria de quatro etapas, usando grades, pequenos nós e linhas temporais. |
| Provas com fotos, citações e números | Demonstração sintética transparente no v1. Fotos de contexto sem atribuição a clientes; depoimentos e métricas somente quando verificáveis. |
| Logotipos de integrações | Substituir por explicação de modalidades de cadastro e formatos de arquivo **quando pertinentes**; não simular integrações comerciais inexistentes. |
| Faixa de conversão com um resultado humano | Cena de planejamento de uma equipe clínica e mensagem sobre tempo para cuidar; nenhuma promessa de ganho garantido. |
| Footer escuro de grande presença | Assinatura GradeLeve, links públicos ativos e informações institucionais reais. |

**Não reproduzir** a marca, logotipo, imagens, textos, ícones exclusivos, tipografias proprietárias sem licença, composição pixel a pixel ou mockups de uma empresa de referência. Os componentes e as artes devem ser desenhados para o domínio próprio de terapias multidisciplinares.

## 2. Produto e posicionamento

### Público e proposta de valor

**[D]** B2B para gestores e equipes de coordenação de clínicas brasileiras de terapias multidisciplinares, com foco inicial nas clínicas que atendem pessoas com transtorno do espectro autista (TEA).

O núcleo não é agendamento de reuniões, reserva pública de horários, CRM médico, prontuário ou diagnóstico: é a organização da grade clínica, incluindo demanda por especialidade, disponibilidade, capacidade, admissão de pacientes e preservação de vínculos terapêuticos.

| Elemento | Definição |
|---|---|
| Nome [D] | **GradeLeve** (não GradLight, Grade Leve ou Calendly). |
| Descritor [P] | Otimização inteligente de agendas clínicas. |
| Slogan [P] | Menos trabalho. Mais tempo para cuidar. |
| H1 recomendado [P] | Organize a grade de horários da sua clínica de terapias. |
| Alternativa de texto [P] | Uma agenda mais leve para sua clínica de terapias. |
| Promessa de valor | Ajudar a reduzir o esforço administrativo, aproveitar horários disponíveis, identificar conflitos e preservar a continuidade do cuidado. |
| Tom | Claro, acolhedor, profissional, seguro e concreto. Evitar sensacionalismo, exageros e infantilização. |
| CTA v1 [P/A] | **Calcule sua economia**, enquanto o modelo comercial estiver em discussão. CTA secundário: **Conheça a plataforma**, âncora do funcionamento. **Entrar** é ação utilitária no cabeçalho; criação de conta quando disponível. |

### Atributos que a página precisa representar corretamente

A tabela é a ponte entre a Jornada e os textos/ilustrações públicos. Os identificadores D01–D20 referem-se à seção 2.2 do documento **Jornada**, não a decisões novas deste guia.

| Atributo | Mensagem ao visitante | Referência e limite |
|---|---|---|
| Agenda semanal interativa | Visualize a agenda da clínica, do profissional ou do paciente e ajuste horários em uma mesma experiência. | D11; §8 — arraste, seleção e troca de visão; validação pelo backend. Não prometer biblioteca de calendário específica. |
| Otimização de admissão | Avalie encaixes para um novo paciente considerando horários, terapias necessárias, disponibilidade e vínculos existentes. | D12–D14; §9–10 — o motor é matemático (OR-Tools CP-SAT); IA de linguagem não substitui solver. |
| Continuidade do cuidado | Preserve vínculos obrigatórios e respeite a disponibilidade de pacientes e profissionais. | §1, §9–10 — não prometer eliminar toda alteração ou garantir vaga. |
| Decisão diante de capacidade insuficiente | Entenda limitações por especialidade e compare alternativas antes de decidir. | D14–D15; §10 — ampliar carga, contratar, remanejar, avaliar início posterior ou oferta parcial; nenhuma ação externa automática. |
| Dashboard | Acompanhe horas vagas, profissionais, cargas e pendências. | D10; §7 — ocupação planejada, disponibilidade e realização são conceitos distintos. |
| Entrada simplificada | Configure os dados da clínica e seus horários de funcionamento; organize os cadastros depois. | D05; §5 — não exigir pacientes/profissionais no onboarding. |
| Importação assistida | Aproveite arquivos existentes, revise dados extraídos e resolva pendências antes de consolidar a grade. | D06–D07; §5 — CSV, XLSX, PDF e DOCX; até aproximadamente 5–6 arquivos por lote, limite exato pendente; OCR se necessário. Não prometer extração perfeita. |
| Cadastro de novo paciente | Cadastre por formulário ou a partir de texto, com revisão dos campos. | D12–D13; §9 — modo de entrada ≠ modo de alocação; alocação manual valida sem solver. |
| Controle e acesso | O gestor mantém decisões, permissões e controle sobre as mudanças. | D08, D15; §6 — Gestor e Gerente configurável (até três gerentes); critérios de impacto e autoefetivação ainda pendentes; não vender portal profissional. |
| Assistente de IA | Consulte informações autorizadas e receba orientação contextual. | D17; §12 — apenas na área autenticada, canto inferior direito; backend autorizado delimita as respostas. Não oferece diagnóstico, SQL direto ou acesso irrestrito. |
| Comunicação | Não apresentar WhatsApp Business/e-mail como integrações já disponíveis. | D19; §11, §15 — expansão posterior. |
| Economia | Simule economia administrativa potencial com premissas explícitas. | D03–D04; §3 — nenhuma taxa de economia ou receita garantida. |

**Estado das funcionalidades:** a Jornada descreve decisões e planejamento, não atesta que essas funções estejam implementadas. Na v1 usar exemplos sintéticos com a indicação textual **“Demonstração ilustrativa do produto”**. Se não houver funcionalidade real, usar formulação de objetivo/planejamento (“desenvolvido para”, “proposta de funcionamento”, “planejado”) em vez de prometer disponibilidade imediata. Em produção, conferir cada afirmação contra o que foi efetivamente lançado.

## 3. Sistema de cores

### 3.1. Direção principal proposta: Verde mineral (variante B)

**[P] Recomendação para a primeira prévia:** conservar a luminosidade do style01 (creme, pedra, menta, azul suave e lavanda), mas substituir a dominância azul-marinho por verde-floresta/verde-esmeralda profundo. O verde será percebido nos elementos essenciais, sem deixar a página monocromática. Implementar os tokens de forma reversível; **a escolha definitiva de paleta permanece [A]**.

| Papel | Token semântico | Hex B | Aplicação |
|---|---|---|---|
| Fundo principal — magnólia | `--color-canvas` | `#FCFBF8` | Canvas, área de leitura e texto sobre CTA escuro. |
| Pedra quente | `--color-stone` | `#F5F3EE` | Enclosure do hero e faixas neutras. |
| Branco | `--color-white` | `#FFFFFF` | Cards de agenda, navegação e formulários. |
| Tinta verde profunda | `--color-ink` | `#10382F` | Títulos, marca e footer. |
| Verde ação | `--color-primary` | `#155D49` | CTA principal e estados ativos. |
| Verde ação hover | `--color-primary-hover` | `#0F493A` | Hover de ação primária. |
| Verde ação active | `--color-primary-active` | `#0A392E` | Pressionado. |
| Verde de foco | `--color-focus` | `#2C7C66` | Anel de foco em superfícies claras. |
| Texto secundário | `--color-secondary` | `#50635D` | Descrições e metadados. |
| Linha suave | `--color-rule` | `#D8DCE0` | Divisórias decorativas. |
| Borda de controle | `--color-control-border` | `#6D8379` | Contorno identificável de campos e controles. |
| Fundo de estágio | `--color-stage-base` | `#E4F4ED` | Base das demonstrações; não substituir a própria arte. |
| Menta luminosa | `--color-mint` | `#BAF0EC` | Atmósfera, conexões e marcações. |
| Azul pálido | `--color-soft-blue` | `#C3DFFE` | Campo secundário das demonstrações, cards de agenda. |
| Azul centáurea | `--color-blue` | `#6BB1FF` | Detalhes gráficos e distinção ilustrativa. |
| Verde claro | `--color-honeydew` | `#F2F8DE` | Luz quente-esverdeada, blocos ilustrativos. |
| Lavanda | `--color-lavender` | `#D4C2FF` | Campo complementar; uma pequena parcela das artes. |
| Êxito | `--color-success` | `#1F6C57` | Texto/ícone de estado em fundo claro. |
| Atenção | `--color-warning` | `#805411` | Texto/ícone de pendência em fundo claro. |
| Erro | `--color-error` | `#A34134` | Texto/ícone de erro em fundo claro. |

Os tokens de cor de especialidades no mockup não são status: por exemplo, Psicologia em verde claro, Fonoaudiologia em azul pálido e Terapia Ocupacional em lavanda, **sempre com rótulo**. Os tons pastel não devem ser usados como texto miúdo ou como único indicador de foco/erro. Não usar acentos de especialidades como sinais de aprovação.

### 3.2. Paletas candidatas — comparação

| | A — Referência próxima | **B — Verde mineral (recomendada para v1)** | C — Verde predominante |
|---|---|---|---|
| Tinta / footer | `#071A31` | `#10382F` | `#123D33` |
| CTA principal | `#071A31` | `#155D49` | `#17634D` |
| Hover / active | `#0E396A` / `#1E5EA7` | `#0F493A` / `#0A392E` | `#11513E` / `#0B3C30` |
| Foco claro | `#2C7C66` | `#2C7C66` | `#2C7C66` |
| Texto secundário | `#5F6D77` | `#50635D` | `#50635D` |
| Base / pedra | `#FCFBF8` / `#F5F3EE` | igual à A | `#FCFBF8` / `#F2F4EE` |
| Underlay | `#E4E6E9` | `#E4F4ED` | `#DCEFE5` |
| Atmósfera | `#C3DFFE` · `#BAF0EC` · `#D4C2FF` | mesmos acentos, menta predominante | `#BAF0EC` · `#A5DFC5` · `#F2F8DE`, lavanda discreta |
| Sensação | SaaS sofisticado, contraste frio; verde precisa aparecer no logotipo e nas artes. | Equilíbrio entre tecnologia, cuidado e identidade própria. | Mais orgânica e botânica; risco de parecer marca de bem-estar sem caráter tecnológico. |

A preserva as cores de marca/neutros/acentos principais do style01, com um foco mais escuro proposto para contraste. B não descaracteriza sua atmosfera cromática; C é alternativa de maior identificação verde. Não construir três sites nem um seletor de tema público: os mesmos componentes devem aceitar uma troca dos tokens. Se o responsável quiser comparar, gerar capturas do mesmo hero sob A/B/C, mantendo todo o restante idêntico.

**Contraste preliminar de B:** tinta sobre canvas ≈ 12,46:1; canvas sobre verde ação ≈ 7,53:1; texto secundário sobre canvas ≈ 6,18:1; foco verde sobre canvas ≈ 4,85:1. São cálculos simples de luminância relativa para essas combinações específicas, não certificação de acessibilidade do site. Testar todas as combinações reais, inclusive gradientes, estados desabilitados, links e controls. Em fundos escuros usar anel de foco claro (ex.: `#BAF0EC` + espaço de respiro). Bordas suaves são divisórias, não contornos únicos de inputs.

### 3.3. Material visual e tema de implementação

- Canvas e pedra dominam o espaço de leitura. Superfícies coloridas ficam concentradas nos modelos de produto e no capítulo de cálculo.
- Ação principal sólida em verde escuro, sem gradiente de botão; ação secundária outline; links textuais sublinhados/legíveis.
- Usar CSS custom properties numa única fonte de verdade. Mapear tema Tailwind aos tokens do projeto, não repetir hex arbitrário nos componentes.
- Usar zonas de atmosfera com profundidade: menta ⇒ azul suave ⇒ toque de lavanda, radial, baixa frequência espacial. Um exemplo provisório:

```css
.product-atmosphere {
  background:
    radial-gradient(ellipse at 18% 74%, rgba(186,240,236,.95), transparent 58%),
    radial-gradient(ellipse at 86% 22%, rgba(195,223,254,.78), transparent 62%),
    radial-gradient(ellipse at 92% 87%, rgba(212,194,255,.62), transparent 52%),
    var(--color-stage-base);
}
```

Ajustar proporções para que o campo fique mais verde que azul. Reservar brilho atrás dos objetos, com texto essencial em branco sólido ou fundo claro de contraste estável. Não usar gradiente como fundo padrão de todo o site.

## 4. Tipografia

**[P]** Manter as duas vozes da referência, porém com fontes disponíveis licenciadas e adequadas ao português. Para uma implementação enxuta, usar **Geist Sans** em toda a sans (títulos, corpo, controles) e **Libre Caslon Display** como contraponto editorial, se disponível; alternativas: Inter (sans) e Georgia (serif). Não importar fontes proprietárias do produto de referência. Verificar licença, cobertura de caracteres acentuados (ã, õ, ç, ê, Á, R$), métricas e peso efetivo. Usar até duas famílias, via infraestrutura de fontes do projeto; não bloquear renderização.

| Receita | Família | Peso | Desktop | Entrelinha | Tracking | Uso |
|---|---|---:|---:|---:|---:|---|
| Display | Geist | 500 | 68–72px | 1,08–1,12 | -2px | H1 da landing; centralizado. |
| Heading-lg | Geist | 500 | 56–60px | 1,12 | -2px | Principais capítulos/CTA. |
| Heading-editorial | Libre Caslon Display | 400 (peso real) | 46–48px | 1,12 | -1px | Explicações, FAQ, frase de impacto. |
| Heading-small | Geist | 500 | 32–36px | 1,15 | -1px | Resultado, cards grandes, plano. |
| Item-heading | Geist | 500–600 | 20–22px | 1,35 | normal | Funcionalidades, perguntas. |
| Lead | Geist | 400 | 18–20px | 1,5 | normal | Hero e seções. |
| Body | Geist | 400 | 16px | 1,55 | normal | Texto. |
| Action | Geist | 500–600 | 16px | 1,4 | normal | CTA/formulário. |
| Navigation | Geist | 500 | 14–15px | 1,4 | normal | Header e atalhos. |
| Small | Geist | 400 | 14px | 1,45 | normal | Legendas, rodapé. |
| Eyebrow | Geist | 600 | 12px | 1,3 | 0,06em | Usar só quando categoriza informação útil. |
| Result number | Libre Caslon Display | 400 | 64–80px | 1,0–1,1 | -0,02em | Somente valor calculado/medido com unidade. |

- Permitir 2–3 linhas no H1 desktop; ajustar largura antes de comprimir fonte. Português tende a ser mais longo. Títulos não devem ser truncados ou forçados com quebras fixas que falhem no mobile.
- Escala fluida: H1 `clamp(36px, 5.2vw, 72px)`, H2 grande `clamp(32px, 4vw, 60px)`, editorial `clamp(30px, 3.5vw, 48px)`. Usar medidas equivalentes em rem quando possível para respeitar zoom.
- Números e horários do calendário com `font-variant-numeric: tabular-nums`; moeda `Intl.NumberFormat('pt-BR', {style:'currency',currency:'BRL'})`.
- Não usar caixa alta nos títulos principais, nem peso 700 em toda a página. O contraste editorial vem da escala, das linhas e do espaçamento.

## 5. Layout, espaçamento e superfícies

### 5.1. Grid e geometria

Inspirar-se na referência de 1440px, mas dimensionar livremente o layout para textos em português, objetos reais e responsividade. Priorizar composição distintiva e fluxo de leitura.

| Elemento | Desktop ≥1200px | Tablet 768–1199px | Mobile <768px |
|---|---|---|---|
| Container | max-width 1280px; padding 40px (1200px úteis) | padding 24–32px | padding 16–20px |
| Ilha de seção | max-width 1920px; inset externo 24px; raio 56–64px | inset 16px; raio 40–48px | inset 12px; raio 28–32px |
| H1 / lead | H1 max 720px; lead max 600px | max 640px | largura disponível; texto central no hero |
| Stage principal | até 1200px; arte 16:9 aprox.; preview visível na primeira dobra | largura fluida | mockup simplificado, não miniatura ilegível |
| Split de capacidade | grid 1:1, gap 64–88px; stage até 550px e texto ~530px | gap 32–40px, empilhar se necessário | 1 coluna; texto antes de arte |
| Cards | 3 colunas, gap 24px | 2 colunas | 1 coluna |
| Processo | 4 etapas conectadas, com flex/grid de largura adaptativa | 2×2 com conexão legível | coluna vertical |
| FAQ | max 770px | max 700px | largura disponível |
| Footer | benefício à esquerda + grupos de links à direita | 2 colunas | benefício e links em seções verticais |

O conteúdo nunca deve exceder a largura por somar colunas fixas e gap. Aplicar `minmax(0, 1fr)`, largura máxima, quebra de palavras e teste de zoom.

### 5.2. Escala de espaçamento

| px | Uso |
|---:|---|
| 8 | Ícone/label, grupos pequenos, links. |
| 12 | Ações no header, intervalo entre controles. |
| 16 | Título + suporte, gap de ações. |
| 24 | Padding de cards, gap padrão de grid, inset de ilha desktop. |
| 32 | Texto → CTA; subdivisões de conteúdo. |
| 48 | Interior de demonstração, respiro de formulário. |
| 56–64 | Cabeçalho → conteúdo de seção, ritmo de listas. |
| 96–120 | Espaçamento de capítulos principais em desktop. |

No mobile, reduzir capítulos para 56–72px e gaps interiores para 16–24px. Não usar altura de seção rígida. Evitar sequência monótona de cartões do mesmo tamanho; alternar leitura, demonstração aberta e blocos agrupados.

### 5.3. Raios e elevação

| Elemento | Raio recomendado |
|---|---:|
| Ilhas neutras / footer | 56–64px (desktop); 28–32px (mobile) |
| Cards de marketing | 32–40px; até 48px em grandes superfícies |
| Stage de capítulo | 48–56px; menor em mobile |
| Botão de ação | 18–20px |
| Header e ações compactas | 16px |
| Blocos de agenda | 8–12px |
| Inputs | 12–16px |
| Tiles de ícones | 12px |

- **Nível 0:** canvas `#FCFBF8`; ilhas em pedra, sem contorno pesado.
- **Nível 1:** cards neutros ou brancos, borda leve quando necessário; stages atmosféricos com recorte.
- **Nível 2:** navegação suspensa, painel de proposta e pequenos cards flutuantes. Usar uma sombra suave de transparências sobrepostas (ex. `0 4px 6px rgba(16,56,47,.04), 0 16px 40px rgba(16,56,47,.08)`).
- **Encerramento:** fundo `--color-ink`, texto creme, links com contraste suficiente. Evitar rodapé excessivamente alto sem conteúdo.
- Sombras não são substitutos de bordas de campos acessíveis. Hierarquia vem de agrupamento e profundidade seletiva.

## 6. Componentes

Um componente deve responder a uma necessidade; evitar decoração sem função (badges vazios, números ornamentais, setas sem destino).

| Componente | Receita | Interação / estados |
|---|---|---|
| Botão primário | min-height 50px, padding 12px 20px, raio 20px, verde ação + texto claro, 16px/500–600. | Hover/active nos tokens, foco visível, disabled e pending distinguíveis; ícone de seta só se ajuda. |
| Secundário outline | min-height 50px, borda 1.5px tinta, fundo transparente, raio 20px. | Hover sutil; foco independente do hover; links usam `<a>`. |
| Header action | 44–48px, raio 16px, fonte 14px. | Entrar com outline ou link; CTA preenchido. |
| Header | Inicial leve (68–76px); sticky quando útil, superfície branca com leve elevação e inset. Marca à esquerda, links ao centro, ações à direita. | Menu mobile com botão, aria-expanded, foco, Escape; âncoras com scroll-margin; sem ocultar conteúdo ao focar. |
| Card de funcionalidade | 24–32px de padding, raio 32–40px; ícone outline 24px, título 20–22px, descrição curta. | Card só clicável se houver destino real. |
| Stage de produto | Recorte luminoso, grade legível, fragmentos brancos com sombra suave. | Tabs opcionais de visão, com teclado e estado selecionado; sem simular gravação. |
| Linha de capacidade | Pequenino ícone + título + 1–2 frases; separador suave, padding 24–32px. | Preferir lista estática ou tabs explícitas a mecanismos de scroll-pinning complexos no v1. |
| Etapas de processo | Quatro blocos conectados com linhas e nós; ilustração original de cada ação. | Ordem semântica coerente, adaptada verticalmente; não precisa de clique. |
| Resultados | Número legível, significado e unidade, fonte das premissas. | Não preencher com métricas de marketing inventadas. |
| FAQ | Lista até 770px, separadores finos; pergunta 20px; botão com ícone +/−. | `details/summary` ou accordion acessível; área clicável ampla; sem truncar pergunta. |
| Campo | Rótulo persistente, hint útil, input com borda e foco; erro associado ao campo. | Preservar dados em erro; evitar placeholder como único rótulo. |
| Footer | Painel escuro, marca, mensagem, grupos de links com títulos úteis e faixa legal. | Links ativos, foco claro, sem redes/lojas/badges fictícios. |

**Auth:** botões de login por provedor podem ter ícone em pequena área clara; usar somente Google se a autenticação realmente estiver configurada. E-mail/senha é a alternativa registrada. Não inventar Microsoft, LinkedIn, login via WhatsApp nem exibir sucesso falso. Na landing o CTA não precisa ser um login social.

**Logo [P]:** wordmark original “GradeLeve” em caixa mista, marca geométrica pequena sugerindo uma grade de blocos com um encaixe/conexão verde. Aprovado é o nome e direção visual, não um logotipo definitivo. Usar wordmark textual provisório se o logo não existir; não importar logotipos de referência.

## 7. Imagens e linguagem gráfica

### 7.1. A gramática visual de GradeLeve

- **Atmósfera:** soft gradients atrás de um objeto útil. Superfícies claras, textura mínima, nada de brilho neon ou gráficos futuristas de cérebro.
- **Grade:** uma matriz semanal com dias e horários, slots de terapias, espaços disponíveis e blocos de proposta. A repetição ordenada da matriz permite sugerir otimização, não apenas decoração.
- **Neurociência:** referências discretas por linhas e nós que conectam etapas; não desenhar cérebros realistas, DNA, exames, eletrodos ou peças de quebra-cabeça como emblemas da marca. Evitar clichês e estigmatização do TEA.
- **Pessoas:** imagens realistas e calorosas, equipe adulta em clínica contemporânea, colaborando em planejamento, em ambiente brasileiro plausível. Não usar crianças ou pacientes identificáveis, mesmo como ilustração de história de sucesso, nem imagens de terceiros como se fossem clientes/fontes de prova.
- **Ícones:** família consistente de outline, 16–24px, traço ~1,75–2px. Usar a biblioteca já instalada; Lucide é opção se nenhuma existe. Ícones puramente decorativos marcados como tais.

### 7.2. Demonstrações do produto — arte a construir

A primeira versão pode utilizar HTML/CSS/React estático com conteúdo sintético original. Mostrar recortes funcionais e não reconstruir uma interface alheia. Não é necessário implementar um calendário de produção ou solver na landing.

| Arte | Conteúdo e composição |
|---|---|
| Hero — grade em ação | Painel largo sobre menta/azul/lavanda. Topo: “Agenda da clínica”, semana demonstrativa, tabs “Clínica · Profissional · Paciente”. Grade Seg–Sex, horários 08h–12h/13h–17h, sessões “Psicologia”, “Fonoaudiologia”, “Terapia Ocupacional”. Pequeno card de “Novo paciente” indicando demanda e encaixe em horários livres. Estados “Horário disponível” e “Proposta de encaixe”; não mostrar publicação automática. Legenda de demonstração sintética. |
| Agenda — ver e organizar | Grade parcial; um slot selecionado e painel com especialidade, horário, disponibilidade e vínculo. Mostrar as três perspectivas como estados distintos. |
| Admissão — alternativas | Card “Demanda de terapia” e painel “Alternativas para análise”: por exemplo, ampliar carga de Fonoaudiologia ou avaliar início posterior. Sem indicar decisão como já efetivada. |
| Importação — revisão | Ícones de XLSX/CSV/PDF/DOCX e card “1 informação para revisar” com campo de disponibilidade não informado, ação “Revisar” como representação. Não usar arquivos reais. |
| Dashboard — operação | Card “Horas vagas na semana”, “Profissionais ativos” e “Pendências”; se usar valores, marcar “Exemplo fictício”. Período e unidades explícitos; dados harmonizados com a grade sintética ou sem valores. |
| Governança / IA — futuro | Exemplo de “Alteração em análise” com aprovação necessária; eventual mockup de pergunta autorizada, sem nomes reais. Indicar que integra o planejamento quando não lançado. |
| Encerramento — equipe | Fotografia original/licenciada, natural e horizontal de dois gestores/profissionais adultos olhando um planejamento em um notebook; pequenos elementos de grade e nós, sem sobrepor informação essencial ao rosto. |

**Fixture sugerida do hero (P):** “Clínica Exemplo”, “Equipe A”, “Paciente A/B/C”, sem nomes completos. Exemplos de janelas sem sobreposição individual: seg 09h–10h Psicologia (Paciente A), seg 10h–11h Fonoaudiologia (Paciente B), ter 09h–10h Terapia Ocupacional (Paciente C), qua 14h–15h “Disponível”, qui 10h–11h “Proposta” para Paciente A. Se representar capacidade por profissional, explicitar a visão; numa visão clínica agregada, simultaneidade pode ser válida quando profissionais/pacientes são distintos. Não afirmar que um resultado ilustrativo foi calculado. Exibir horários e rótulos reais do domínio, evitando card genérico de reunião.

Construir a maior arte com proporção ~16:9 e recortes de capítulos ~1:1 no desktop, fundo amplo e conteúdo em escala legível. Em telefone, reduzir o recorte a um dia/uma janela em vez de esconder a informação numa grade de texto minúsculo. Mockup de produto deve vir acompanhado de descrição textual equivalente. Não usar screenshot externo nem capturar a planilha real de testes.

**Brief fotográfico [P], para image generation ou banco licenciado:** “Fotografia documental contemporânea em clínica brasileira de terapias multidisciplinares, dois profissionais adultos planejando a semana em um notebook, luz natural difusa, ambiente acolhedor e organizado, tecidos neutros e pequenos detalhes verde-menta, enquadramento editorial horizontal, realista, sem texto, sem logos, sem pacientes, sem informação legível na tela.” Não criar imagens nesta etapa; agente pode incorporar um ativo original aprovado/licenciado e otimizado.

## 8. Landing page — roteiro e conteúdo

### 8.1. Fluxo da conversão

**[D]** A experiência deve manter a atenção do decisor desde o início até um próximo passo concreto, sem exigir cadastro para compreender o valor. **[P]** Ordem da primeira composição:

```mermaid
flowchart TD
    H["Header + promessa + demonstração semanal"] --> P["O desafio da grade multidisciplinar"]
    P --> W["Como funciona: quatro passos"]
    W --> A["Agenda + admissão otimizada"]
    A --> M["Dados, importação, dashboard e controle"]
    M --> C["Calculadora inferior: estimativa e gráfico"]
    C --> Q["Quem somos (breve) + confiança"]
    Q --> F["FAQ"]
    F --> Z["CTA final e footer"]
    H --> K["Calcule sua economia (#economia)"]
    K --> C
    C --> D["Página /calculator"]
    H --> L["Entrar (/login)"]
    L --> J["Jornada autenticada"]
```

### 8.2. Esqueleto de layout desktop

```text
┌──────────────────────────────────────────────────────────┐
│ GradeLeve    Produto  Como funciona  Preços  FAQ    Entrar │
│                                      [Calcule sua economia]│
├──────────────────────────────────────────────────────────┤
│          ilha clara de hero, com respiro e sombra mínima    │
│          Organize a grade de horários da sua               │
│                     clínica de terapias.                 │
│                explicação de 2–3 linhas                    │
│           [Calcule sua economia] [Conheça a plataforma]    │
│              ┌──────────────────────────────┐              │
│              │ Agenda semanal da clínica     │              │
│              │ grade + pequeno painel proposta│              │
│              └──────────────────────────────┘              │
├──────────────────────────────────────────────────────────┤
│          Problema real: restrições da grade               │
│          • horários  • especialidades  • vínculos         │
├──────────────────────────────────────────────────────────┤
│                  Como funciona                            │
│        [Configurar]─[Revisar]─[Otimizar]─[Decidir]          │
├──────────────────────────────────────────────────────────┤
│ texto editorial + capacidade   | agenda ilustrativa       │
│ admissão/proposta ilustrativa  | texto editorial           │
│        dados e operação: importação · dashboard · controle │
├──────────────────────────────────────────────────────────┤
│         CALCULADORA — inputs  |  resultado + gráfico      │
├──────────────────────────────────────────────────────────┤
│ breve propósito + prova por mecanismo / privacidade        │
│                         FAQ                                │
├──────────────────────────────────────────────────────────┤
│  Menos trabalho. Mais tempo para cuidar. [CTA]            │
│              foto/contexto ou resultado de grade          │
│          FOOTER verde profundo — links agrupados           │
└──────────────────────────────────────────────────────────┘
```

O diagrama representa hierarquia e agrupamento, não uma captura nem reprodução de referência. Verificar a distribuição acima da dobra a 1440×900 e 390×844: desktop deve mostrar promessa, ações e parte significativa da grade; mobile deve priorizar promessa, CTA e começo legível da arte sem forçar altura fixa.

### 8.3. Especificação de cada seção (copy-base em pt-BR)

O texto abaixo é proposta de conteúdo final do protótipo; o agente pode ajustar microcopy para legibilidade, mas não transformar proposta de funcionalidade em alegação de produto lançado.

#### S1 — Header + hero (obrigatório)

- Marca **GradeLeve**.
- Navegação: **Produto** (`/#produto`), **Como funciona** (`/#como-funciona`), **Preços** (`/pricing` se implementada), **Dúvidas** (`/faq` ou `/#faq`), **Entrar** (`/login`), CTA **Calcule sua economia** (`/#economia`). Em Header compacto, limitar links visíveis e agrupar os demais no menu.
- H1: **Organize a grade de horários da sua clínica de terapias.**
- Lead: “O GradeLeve foi pensado para clínicas multidisciplinares que precisam conciliar disponibilidade, especialidades e continuidade do cuidado, com menos esforço no planejamento da agenda.”
- Primário: **Calcule sua economia**. Secundário: **Conheça a plataforma** ⇒ `#como-funciona`.
- Grande stage de agenda central, com agenda da clínica e card de proposta. Legenda “Demonstração ilustrativa do produto”.
- Composição: H1 centrado ~640–720px, lead ~560–600px; 24px de intervalo e ações 24–32px depois; stage a seguir, em ilha pedra/magnólia. A arte deve começar na primeira tela desktop. Nada de faixa promocional sem conteúdo.

#### S2 — O problema (obrigatório, âncora `#produto`)

- H2: **Montar uma grade clínica não é só preencher horários.**
- Lead: “Cada atendimento precisa combinar a terapia correta, os horários disponíveis e os profissionais vinculados. Quando entra um novo paciente, esses detalhes fazem toda a diferença.”
- Três pequenos blocos visuais, não necessariamente cards:
  - **Especialidades e cargas:** “Concilie a demanda semanal de terapias com a capacidade da equipe.”
  - **Disponibilidade:** “Considere as janelas de pacientes, profissionais e funcionamento da clínica.”
  - **Continuidade terapêutica:** “Preserve vínculos definidos ao planejar encaixes e alterações.”
- Arte: fragmentos de grade convergindo para uma semana legível. A seção explica a dor, sem presumir que toda clínica tenha ociosidade ou conflitos.

#### S3 — Como funciona (obrigatório, `#como-funciona`)

- H2: **Da rotina da clínica à grade organizada.**
- Lead: “Comece com sua estrutura de atendimento, revise as informações e avalie a organização da agenda.”
- Quatro etapas conectadas e numeradas apenas porque explicam ordem:
  1. **Configure a clínica.** “Informe os dados institucionais e os dias e horários de funcionamento.” (Onboarding mínimo.)
  2. **Organize os dados.** “Cadastre profissionais, pacientes, terapias e disponibilidades; a importação assistida é uma opção prevista.”
  3. **Avalie os encaixes.** “O motor de otimização considera a demanda, a agenda vigente e as restrições de atendimento.” (Alocação manual é alternativa.)
  4. **Revise e decida.** “Analise a proposta, as pendências e as alternativas; alterações seguem validação e autorizações.”
- Usar etapas conectadas por linhas/nós de agenda, com microilustração útil em cada estágio. Não introduzir cadastro completo obrigatório na etapa 1.

#### S4 — Capítulo central: agenda (obrigatório)

- Título editorial: **Uma agenda que acompanha a clínica.**
- Lead: “A proposta do GradeLeve é reunir a semana da clínica em uma visualização clara e permitir mudar de perspectiva sem perder o contexto.”
- Linhas de capacidade: **Agenda da clínica** — visão semanal consolidada; **Por profissional** — carga e horários; **Por paciente** — terapias e vínculos.
- Arte: recorte grande da agenda com visão alternável. Tabs do mockup podem trocar dados sintéticos visuais e texto descritivo; devem ser reais, não adornos. Se não houver tabs funcionais, apresentar apenas uma visão e explicar as outras. Não implementar CRUD ou arrastar de verdade nesta demonstração.

#### S5 — Capítulo central: admissão e otimização (obrigatório)

- Título editorial: **Um novo paciente, mais clareza para decidir.**
- Lead: “Avalie horários para uma nova admissão sem ignorar atendimentos existentes. Quando a demanda não cabe, compare alternativas em vez de começar a grade do zero.”
- Linhas de capacidade: **Encaixes compatíveis** — demanda por especialidade, disponibilidade e vínculos; **Alternativas orientadas pela capacidade** — horas adicionais, remanejamento ou início posterior conforme condições; **Controle da equipe** — revisão e autorização de mudanças, com alocação manual disponível.
- Arte em lado oposto ao capítulo anterior: solicitação → sugestão → revisão. Não exibir “ótimo garantido”, “0 conflitos para sempre”, “Contratação realizada” ou resultado clínico.

#### S6 — Dados e operação (obrigatório; compactar para o v1)

- H2: **Menos trabalho na organização dos dados.**
- Apresentar três cards de capacidades planejadas, com microilustrações:
  - **Importação assistida:** “Aproveite arquivos CSV, XLSX, PDF e DOCX, revise os dados extraídos e resolva informações pendentes antes de consolidar a agenda.”
  - **Cadastro flexível:** “Use um formulário ou texto para estruturar os dados do paciente; confira as informações antes de salvar.”
  - **Visão da operação:** “Acompanhe horas vagas, cargas dos profissionais e pendências em um painel organizado.”
- Rótulo compartilhado “Recursos planejados” quando não estiverem implementados (não repetir um badge em cada card).
- IA contextual é parte da visão do produto, pode constar no FAQ/roadmap em vez de mais uma seção no v1. Não instalar um chat público falso no canto inferior direito: o assistente aprovado é da área autenticada.

#### S7 — Calculadora de economia (obrigatório, `#economia`)

Local inferior da landing, depois de explicar o produto. Cabeçalho: **Quanto tempo de gestão sua clínica pode recuperar?**

Suporte: “Explore um cenário de redução do esforço administrativo, com premissas que você pode ajustar. A estimativa não representa uma economia observada nem garantida.” Layout com entradas à esquerda e resultado/gráfico à direita em palco menta claro. Ver seção 9 para comportamento e limites. CTA secundário **Abrir calculadora completa** ⇒ `/calculator` quando disponível. Se a rota ainda não estiver pronta, manter a versão incorporada operante sem link quebrado.

#### S8 — Quem somos + confiança (obrigatório como seção breve, `#quem-somos`)

- H2: **Tecnologia para uma rotina de cuidado mais organizada.**
- Texto proposto: “O GradeLeve nasce do propósito de aplicar otimização matemática à organização de agendas em clínicas multidisciplinares. A ideia é tornar decisões de planejamento mais claras, preservando o controle da equipe e a continuidade do cuidado.”
- Fotografia contextual original/licenciada ou demonstração de processo; sem títulos acadêmicos, logotipos de instituições, parceiros ou endossos sem aprovação e autorização.
- Pequena seção de princípios: **Restrições de atendimento**, **Decisões sob controle da clínica**, **Respeito à privacidade**; descrever como princípios e direção técnica, não como certificações.
- A página independente Quem somos (`/about`) está em avaliação. Nesta etapa utilizar a seção.
- **Prova social:** não inserir depoimentos, estrelas, clientes fictícios, cifras de economia ou marcas de certificação. Uma demonstração claramente identificada, um diagrama verificável e mecanismo explicável substituem a prova até existir evidência real.

#### S9 — FAQ (obrigatório, `#faq`)

Usar as respostas curtas abaixo, ajustando o tempo verbal ao status de lançamento. Escolher as mais relevantes para a landing; a página dedicada pode ampliar.

| Pergunta | Resposta proposta |
|---|---|
| Para quais clínicas o GradeLeve foi pensado? | Para clínicas de terapias multidisciplinares, com foco inicial em quem atende pessoas com TEA e precisa coordenar múltiplas especialidades e horários. |
| O sistema substitui a decisão do gestor? | Não. A proposta é auxiliar o planejamento. Mudanças dependem de validação e das regras de autorização estabelecidas pela clínica. |
| Como o GradeLeve considera os horários terapêuticos? | O planejamento considera a disponibilidade das pessoas, funcionamento, carga por especialidade e vínculos obrigatórios, conforme os dados fornecidos. |
| Posso continuar organizando a agenda manualmente? | O produto prevê alocação manual, com validação de conflitos, além da admissão otimizada. |
| Preciso abandonar minhas planilhas? | A importação assistida de dados existentes é uma funcionalidade planejada; informações extraídas deverão ser revisadas antes de consolidar a grade. |
| Como a inteligência artificial é utilizada? | A proposta envolve interpretar texto e consultar informações autorizadas. O backend controla acesso, validação e operações; a IA não tem acesso direto ao banco. |
| A calculadora garante economia para minha clínica? | Não. Ela mostra um cenário hipotético, que depende das entradas e de dados reais da operação. |
| Quanto custa o GradeLeve? | Preços, modalidades de acesso e condições de contratação ainda serão definidos. |

Usar **Ver todas as dúvidas** somente se `/faq` existir. Não colocar falsa página de suporte ou termos vagos para preencher o layout.

#### S10 — Conversão final + encerramento (obrigatório)

- H2: **Menos trabalho. Mais tempo para cuidar.**
- Lead: “Conheça o potencial de uma grade mais organizada para sua clínica.”
- CTA **Calcule sua economia** ⇒ `#economia`. Se cadastro e condições estiverem aprovados/ativos, testar alternativa **Criar conta** ou **Cadastre-se e teste** (não prometer teste/gratuidade antes da decisão).
- Arte de equipe adulta ou agenda ilustrativa, com overlay original compacto “Grade em revisão” → “Encaixe proposto” ou “Tempo para cuidar”; não apresentar resultado como fato medido.
- Footer em tinta escura: assinatura, mensagem curta, colunas **Produto** (Como funciona, Calculadora), **Informações** (Preços, Dúvidas, Quem somos), **Acesso** (Entrar, Criar conta se ativo). Legal/contato apenas com destinos reais e textos aprovados. Links ainda indisponíveis podem ser omitidos, não usar `href="#"` como destino fictício.

## 9. Calculadora de economia

**[D]** A calculadora aparece na parte inferior da landing e terá uma página própria, com estimativa financeira e gráfico. **[A]** Entradas, critério empírico, custo do plano, modalidade de acesso e fórmula comercial não foram aprovados.

**[P] Hipótese transparente para protótipo**, ancorada na Jornada §3.2: simulação de redução hipotética de horas administrativas por mês. Não usar percentual fixo de ganho nem derivar economia diretamente das horas vagas clínicas.

| Entrada | Rótulo | Regras |
|---|---|---|
| `currentHours` | Horas mensais dedicadas à gestão de agendas | Número ≥ 0, unidade h/mês. |
| `scenarioHours` | Horas mensais em um cenário alternativo | Número entre 0 e horas atuais; estimativa inserida pelo visitante, não predita pelo app. |
| `hourCost` | Custo administrativo por hora (R$) | Número ≥ 0; não confundir com remuneração do terapeuta ou preço da sessão. |
| Custos adicionais (apenas página completa, opcional) | Custos mensais de uso considerados (R$) | Somente se informados pelo visitante; nunca presumir preço do plano. |

```text
horasLiberadas = max(0, currentHours - scenarioHours)
economiaBrutaEstimativa = horasLiberadas * hourCost
resultadoLiquidoEstimado = economiaBrutaEstimativa - custosMensaisInformados
```

Sem custos informados, exibir **estimativa bruta**, não líquida. Se o resultado líquido for negativo, exibir o valor negativo e explicar. Horas administrativas liberadas não equivalem a vagas de terapia nem a receita de sessões.

**Apresentação:** form curto, inputs numéricos com labels e exemplos, validação de valores finitos e limites plausíveis explicitados, ação “Calcular” ou atualização recalcada a cada entrada válida. Resultado “Horas administrativas potencialmente liberadas por mês” e “Estimativa bruta mensal”, gráfico de barras **Horário atual × Cenário informado** (horas/mês) com valores anotados, zero como base. Exibir texto equivalente e moeda pt-BR. Não confundir porcentagem com ponto percentual. Não pré-preencher hipóteses como médias oficiais da clínica.

**Exemplo sintético para testar**, não um padrão de economia: 40h/mês atuais, cenário informado 30h/mês, custo R$ 50/h ⇒ 10h/mês e R$ 500,00/mês brutos. Com R$ 600,00 de custos informados ⇒ -R$ 100,00 líquidos. Inicialmente mostrar estado “Informe os dados para simular”; erro se cenário exceder atual ou custos inválidos; preservar entrada para correção.

**Sem identificação:** proposta de simulação local sem login e sem envio de dados clínicos. Não pedir nomes de pacientes, arquivos de agenda, telefone ou e-mail para calcular. Somente depois de um resultado oferecer próximo passo real. Não prometer retorno financeiro nem comparar com concorrentes. Estimativa, metodologia e acesso comercial precisam de aprovação antes de publicação definitiva.

## 10. Páginas pré-login

A primeira entrega é a landing page. As páginas relacionadas mantêm os mesmos tokens e componentes; não desenvolver o workspace autenticado nesta tarefa. Usar as rotas propostas da Jornada §3.3 (mesmo com slugs em inglês, todo texto visível é pt-BR); se o repositório já tiver rotas equivalentes, preservar e mapear.

| Rota proposta | Receita visual e conteúdo | Escopo |
|---|---|---|
| `/` | Hero centrado, demonstrações, calculadora inferior, confiança, FAQ e CTA final. | **V1 principal.** |
| `/calculator` | H1 “Calcule o potencial de economia da sua clínica”, formulário + resultado/gráfico, metodologia, exemplos e CTA; reusar o mesmo cálculo/validação da landing. | [D] página dedicada; fórmula [P]. Priorizar navegação real na prévia. |
| `/pricing` | H1 “Planos e preços”, breve introdução; cartões aninhados com nome, preço, itens e ação quando aprovados; comparação plana e FAQ. | [D] página dedicada; plano, número de colunas, preço, periodicidade e teste [A]. Na prévia sem oferta, mensagem honesta sobre definição comercial + links para calculadora/FAQ. |
| `/faq` | H1 editorial, perguntas agrupadas em Produto, Implantação, Agenda, Dados e Contratação; acordeão acessível e retorno à landing. | [D]; expandir a lista do §8.3. |
| `/about` | Propósito, contexto do problema, abordagem e equipe com informações verificadas e consentidas. | [A] seção ou página; não duplicar no v1. |
| `/contact` | Canal real, assunto, mensagem curta e consentimentos quando necessários. | [P] v.002; só quando canal e política estiverem aprovados. Não simular envio. |
| `/login` | Formulário compacto, marca, “Entrar na sua conta”, e-mail, senha, ação, esqueci minha senha; Google se ativo. Layout claro com painel atmosférico opcional, sem navegação distraindo. | [D] acesso; Supabase Auth quando configurado. Prototipar sem falsa autenticação. |
| `/sign-up` | “Crie sua conta”, opções Google/e-mail, mensagem sobre próxima etapa: clínica e funcionamento, sem cadastros clínicos obrigatórios. | [D/P] rota de criação distinta, condições comerciais [A]. |
| `/forgot-password`, `/reset-password`, `/verify-email`, `/auth/callback` | Estados previsíveis de identidade: instruções, feedback, retorno e erros. | [P] v.002, implementar com auth efetiva quando aplicável. |
| `/invite/[token]` | Aceitar convite autorizado após autenticação, mensagem de convite inválido/expirado, retorno seguro. | [D/P], fluxo do app, não marketing. |
| `/privacy`, `/terms` | Leitura semântica, versão/data e contatos legítimos, largura de prosa 760px. | [P] textos a validar antes do piloto/produção; não publicar texto jurídico inventado como definitivo. |
| `/blog`, `/blog/[slug]` | Conteúdo editorial educativo, quando existir conteúdo e estratégia SEO. | [P] posterior. |

**Pricing com oferta aprovada (variante de style01):** até o número real de planos, não assumir quatro; grid flexível, fundo pedra e cartões brancos, plano recomendado destacado apenas com justificativa verdadeira. Preços em reais, periodicidade e impostos/condições claras, comparação acessível por tabela, não uma parede de cards. Toggle mensal/anual somente se houver cobrança correspondente.
**Auth:** manter foco na tarefa, utilizar superfícies compartilhadas sem o rodapé marketing gigante. Estados loading, erro, validação, reset, retorno e sessão existente. Após autenticação: membership ativa → clínica autorizada; novo gestor → criação da clínica → dados e funcionamento → dashboard; convite → associação autorizada. Não duplicar onboarding nem fazer roteamento de segurança no cliente.

**Status e navegação da v1:** todos os links exibidos precisam levar a uma rota ou âncora existente. Se área de preços/auth/FAQ ainda não existir, preferir uma pequena página informativa coerente (sem simulacro de serviço ativo), ou âncora/omissão temporária justificada. Não criar formulário de credenciais que envie ou armazene dados sem autenticação real. Não colocar “Comece grátis” nem afirmar teste gratuito antes da decisão. O menu público não mostra sidebar, clínica, pacientes, profissionais ou IA autenticada.

## 11. Interação, responsividade e acessibilidade

### Motion

- Estados de botão e foco: transições de cor/borda 150–200ms, sem atrasar interação.
- Hero pode entrar com fade breve e deslocamento pequeno; não depender de animação para exibir conteúdo. Demonstrações podem alternar estados explicitamente pelo usuário.
- Evitar scroll-jacking, autoplay de carrossel, loop infinito de logotipos, parallax pesado, blur em texto e animações de agenda que pareçam cálculo real.
- Respeitar `prefers-reduced-motion`; usar estado estático equivalente.
- Nenhuma animação pesada no hero deve atrasar conteúdo acima da dobra.

### Responsividade e estados

- Larguras de revisão: 1440×900, 1024×768, 768×1024, 390×844 (e 320px de largura). Ajustar no ponto em que o conteúdo exige; não depender apenas dos breakpoints do framework.
- Desktop: grid amplo, hero centrado, capítulos alternados, formulário/resultado lado a lado. Tablet: reduzir gaps e empilhar quando comprometer leitura. Mobile: header compacto, menu acessível, CTA principal prioritário; capítulos empilhados; agenda recortada com labels legíveis; formulário e resultado em ordem de leitura.
- Agenda ilustrativa sem horizontal overflow de página; se precisar mostrar toda a semana, usar região explicitamente rolável com título e ação/indicação útil.
- Links de âncora devem posicionar título sem escondê-lo atrás do header fixo. Bottom padding suficiente se houver controles sticky.
- Formulários: vazios, inválidos, válidos, resultado, erro/retry quando houver rede. Não mostrar spinners ou passos de processamento falsos.
- Foco de teclado visível, ordem de tabulação, sem armadilhas; targets ≥44px quando possível, labels reais, controles com nome acessível, alt meaningful em fotos informativas, alt vazio para decoração.
- **Meta WCAG 2.2 AA** (não declarar certificação). Verificar contraste, inclusive sobre gradiente; 200% zoom, teclado, leitor de tela quando disponível; aria-live educado para erro/resultado, sem anunciar cada tecla; gráfico com valores em texto.
- Garantir H1 único, headings em ordem, landmarks `header/nav/main/footer`, skip link. Evitar só cor para representar status e não usar estilos de botão em conteúdo que não é interativo.

## 12. Implementação e SEO

### 12.1. Arquitetura e escopo

**[D]** Conforme Jornada §14 (mais recente que planos anteriores): Next.js + TypeScript no Vercel; backend FastAPI no Railway; PostgreSQL e Auth no Supabase; OR-Tools CP-SAT para o motor. A landing pode ser estática, sem backend, sem DB, sem IA e sem solver. **Não alterar a arquitetura** só por causa de uma orientação antiga de skill que mencione AWS/RDS: a Jornada posterior é a fonte de verdade.

- Ler AGENTS.md e convenções do repo antes de implementar. App Router, TS estrito, reaproveitar Tailwind/design primitives se já adotados. Não instalar bibliotecas grandes para grafo, calendário, carrossel ou animação de demonstração.
- Public pages podem usar Server Components, com Client Components pontuais para menu, tabs/acordeão e calculadora. Cálculo puro e tipado compartilhado entre as duas apresentações. Não incluir token/secrets ou informação privada no browser.
- Reaproveitar componentes, sem criar um design system gigantesco antes da validação visual. Estrutura sugerida (adaptar a existente):

```text
frontend/
  app/
    layout.tsx
    (marketing)/
      layout.tsx
      page.tsx                 # Landing
      calculator/page.tsx      # Quando implementado
      faq/page.tsx
      pricing/page.tsx
    (auth)/
      login/page.tsx           # Quando auth estiver pronta
      sign-up/page.tsx
  components/
    marketing/
      marketing-header.tsx
      product-preview.tsx
      process-overview.tsx
      capability-section.tsx
      savings-calculator.tsx
      faq-list.tsx
      marketing-footer.tsx
  lib/
    savings.ts                # função pura, proposta de simulação
  public/
    brand/
    images/
  tests/                      # aproveitar framework existente
```

- Tokens em CSS/global/theme; extrair componentes somente quando a duplicação justificar. Conteúdo/FAQ e fixture sintética local tipada e centralizada. Não usar a planilha de pacientes ou qualquer dado real da clínica em publicidade, fixtures, logs ou analytics.
- Otimizar imagens originais/licenciadas, proporções reservadas, `next/image` e `next/font` quando compatíveis; preparar assets leves, SVG somente se fizer sentido para ícones já adotados, grades e diagrama original construídos preferencialmente com HTML/CSS. Sem fontes externas desnecessárias. Hero com prioridade apropriada, imagens abaixo da dobra lazy.
- Performance alvo de campo: LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1 (p75; desktop/mobile). Medições locais são diagnósticas, não garantia. Evitar vídeos pesados, dependências e JS de marketing desnecessários.
- Não enviar inputs à IA, FastAPI ou terceiros nesta calculadora local. Analytics fica desativado na prévia salvo configuração autorizada. Se for adicionado, eventos sem PII (ex. `cta_click` com posição/variante; `calculator_completed` sem valores ou dados da clínica). Não inferir que clínicas possuem permissões/consentimentos.
- Não anunciar conformidade LGPD, criptografia certificada, cobertura integral ou segurança garantida. Conteúdo público deve distinguir princípios de arquitetura de capacidades verificadas; políticas aprovadas antes de coletar dados.

### 12.2. SEO e conteúdo público [P]

| Elemento | Proposta |
|---|---|
| `html lang` | `pt-BR` |
| Title | GradeLeve — Otimização de agendas para clínicas de terapias |
| Meta description | Conheça o GradeLeve, uma proposta de organização e otimização de agendas para clínicas multidisciplinares, com foco em TEA, disponibilidade e continuidade do cuidado. Explore uma simulação de economia administrativa. |
| H1 | Organize a grade de horários da sua clínica de terapias. |
| Primárias | otimização de agendas clínicas; agenda para clínicas de terapias; organização da grade de horários; agenda para clínicas de TEA. |
| Secundárias | planejamento terapêutico multidisciplinar; disponibilidades de profissionais; admissão de novos pacientes; gestão de horários; continuidade terapêutica. |
| Open Graph | Arte original da grade + wordmark; título e descrição coerentes; dimensões reservadas. |
| URL / canonical | Somente domínio real validado/configurado; `gradeleve.com.br` é ilustrativo e não teve disponibilidade verificada. |
| Indexação | Marketing público quando aprovado; prévias, auth e área autenticada devem ficar fora de indexação conforme configuração. |
| Links e metadados | Texto descritivo, títulos únicos por rota, sitemap das rotas públicas efetivas e sem informações de pacientes. |

Não usar keyword stuffing, páginas vazias para SEO, schema de avaliações falsas, comparação não demonstrada ou dados estruturados de preço inexistente. Nenhuma afirmação de resultados clínicos ou conversão comprovada decorre de usar esta referência de estilo.

## 13. Critérios de aceite e decisões em aberto

### 13.1. Prioridade do trabalho

**P0 — Landing v1:** header responsivo com destinos ativos; hero com grande mockup original; problema, quatro etapas, capítulos agenda/admissão, seção dados e operação, calculadora local (hipótese explícita), breve Quem somos, FAQ e encerramento. Conteúdo integralmente pt-BR; paleta B tokenizada; prova por demonstração sintética; nenhuma dependência da aplicação operacional.

**P1 — Extensão pré-login:** reutilizar tokens e componentes em calculadora dedicada, FAQ e preços (sem inventar oferta), e autenticação real quando disponível. O responsável define acesso, oferta, CTA definitivo, canais e formato institucional.

**Fora do escopo atual:** implementar otimização, CRUD, drag-and-drop real, importação/OCR, assistente IA, permissões, backend, billing ou aplicação logada. O roadmap operacional continua priorizando dashboard e agenda conforme Jornada §15. O objetivo aqui é uma superfície pública revisável, não antecipar todo o MVP.

### 13.2. Matriz de verificação para o agente

| Cenário | Critério observável |
|---|---|
| Identidade e composição | GradeLeve em verde, marca original, creme/pedra e atmosfera restrita às demonstrações; não há cópia visual pixel a pixel; tipografia e raios consistentes. |
| Primeira dobra | Na captura desktop 1440×900, H1, lead, CTA e parte significativa da agenda são visíveis; em 390×844 promessa/CTA e início legível da arte, sem texto espremido. |
| Atributos | Sem confundir motor matemático com IA, ônus administrativo com vagas clínicas, onboarding com cadastros, proposta com publicação; Jornada §3–12 respeitada. |
| Conteúdo | Todos os textos e estados em pt-BR; nenhuma promessa de economia, teste grátis, clientes, integrações, preço ou certificação sem evidência; exemplos marcados como ilustrativos. |
| CTA/navegação | CTA central chega à calculadora; secundário ao processo; menu mobile abre/fecha; FAQ expande/recolhe; somente destinos existentes; âncoras preservam foco/visibilidade. |
| Calculadora | Entradas válidas e inválidas testadas; 40→30h a R$50/h = R$500 brutos; zero/negativos e custos tratados; gráfico e descrição correspondem; não coleta PII. |
| Layout | Revisar desktop, tablet e mobile (inclusive 320px), zoom, quebras e ausência de overflow/recorte. |
| Acessibilidade | Teclado, foco, target, contraste, labels e erro associados, movimento reduzido, sem status por cor apenas. |
| Qualidade | Executar lint, typecheck, testes focados e build de produção conforme repo; renderizar e inspecionar screenshots reais, corrigir falhas e repetir verificações dependentes. |
| Performance/SEO | Metadados pt-BR, conteúdo acima da dobra renderiza cedo, imagens dimensionadas, rota pública correta e ausência de indexação de prévia/área privada. |
| Segurança/escopo | Não adicionar serviços desnecessários nem dados reais, nem simular login/solução/publicação de agenda; garantir que a alteração é apenas pública. |
| Handoff | Entregar arquivos alterados, preview/capturas realmente inspecionadas, testes efetivamente executados e limitações/decisões abertas. Não declarar verificado o que não foi testado. |

### 13.3. Decisões reversíveis que o agente pode tomar sem interromper

- Paleta B para a primeira implementação, com tokens preparados para experimentar A/C.
- Geist + Libre Caslon Display (fallbacks definidos), proporção e recorte de arte que melhor acomodem o conteúdo original e pt-BR.
- CTA provisório “Calcule sua economia” com destino à seção e “Conheça a plataforma”.
- Quem somos como seção curta e mockups de agenda HTML/CSS com fixtures sintéticas.
- Implementar a simulação de economia hipotética conforme §9, **não como método validado**.

### 13.4. Decisões que exigem validação de Fernando / produto antes da versão comercial

| Questão | Situação de v1 |
|---|---|
| Qual paleta final (A, B ou C) e acabamento do logo? | B e wordmark provisório para avaliar visualmente. |
| Qual H1, slogan e CTA primário converterão melhor? | Propostas para validação, teste com gestores reais posteriormente. |
| Modelo de preço, condições de teste, contato e exigência de cadastro? | Não inventar. Simulação local sem cadastro proposta, autenticação somente real. |
| Método de economia, métricas e dados empíricos? | Cenário hipotético explícito; sem percentual fixo ou estimativa de receita. |
| Quais funções estão efetivamente prontas ou entrarão no primeiro lançamento? | Revisar linguagem de cada alegação; demonstrar planejamento com legenda. |
| O Quem somos merece uma página independente? Há conteúdo para blog/contato? | Seção breve, rotas adicionais posteriores quando justificadas. |
| Textos legais, domínios e evidências de segurança? | Validação antes do piloto/publicação comercial; nenhuma alegação certificadora. |
| Provas sociais, parceiros e métricas observadas? | Aguardar dados e autorizações verificáveis. |
| Importação, IA e integrações: estágio de implementação real? | Não insinuar disponibilidade imediata; usar somente descrições planejadas. |

## 14. Prompt de execução para o agente

> Leia `style01_personalised.md`, `GradeLeve_Consolidacao_Jornada_Usuario.md`, o AGENTS.md aplicável e os arquivos relevantes do frontend. Construa uma primeira versão **original, responsiva e integralmente em português brasileiro** da landing page GradeLeve. Priorize o layout centrado, com demonstração ampla e legível da agenda semanal na primeira dobra, e ritmo editorial com capítulos sobre agenda, admissão otimizada, importação e dashboard. Use os tokens B (Verde mineral) e a tipografia definida, preservando a clareza e o caráter acolhedor do estilo. Não reproduza outra marca, seus ativos ou interface.
>
> A Jornada é a autoridade de produto e arquitetura: foco em clínicas multidisciplinares/TEA, continuidade terapêutica, otimização matemática, revisão de alternativas, onboarding mínimo e backend como autoridade. Use mockups sintéticos e honestos, sem dados clínicos reais. Não apresente funcionalidades planejadas como lançadas; não invente depoimentos, preços, ganhos ou certificações.
>
> Implemente CTA provisório “Calcule sua economia” e simulador local baseado nas entradas informadas, com gráfico e premissas explícitas; utilize componentes reutilizáveis para a futura página de calculadora. Mantenha links reais e FAQ interativo; não finja autenticação ou serviços. Limite alterações ao marketing/pré-login, preserve as decisões atuais de Next.js/TypeScript/Vercel, FastAPI/Railway/Supabase e não adicione dependências sem motivo.
>
> Antes de concluir, renderize a landing e inspecione as larguras desktop/tablet/mobile, teste navegação principal, teclado, estados do cálculo e falhas previsíveis, execute os checks do repositório e corrija os problemas observados. Entregue uma prévia revisável, informe o que foi efetivamente implementado e verificado, e destaque quais decisões (paleta, CTA, copy, método de economia, preços e ativos) ainda precisam de aprovação. A primeira entrega serve para validar o design, não para publicar comercialmente sem revisão.

---

**Proveniência:** `style01.md` (referência visual: medição de layout, tipografia, superfícies, componentes, narrativa e responsividade) e `GradeLeve_Consolidacao_Jornada_Usuario.md` (18/12/2026, especialmente §§1–5, 6–10, 12–16; decisões D01–D20). As escolhas de fonte, tokens, estrutura final da landing, textos, logotipo provisório, gráfico, simulação e CTA deste guia são propostas, não uma alteração das decisões registradas na Jornada. O guia foi elaborado como especificação e não como site implementado, testado por usuários ou validado quanto à conversão.
