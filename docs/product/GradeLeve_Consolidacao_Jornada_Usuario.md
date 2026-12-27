# GradeLeve — Consolidação das discussões de jornada do usuário

**Projeto:** Dev Scheduling  
**Responsável:** Fernando Tocantins  
**Data de consolidação:** 18 de dezembro de 2026  
**Documento:** Especificação funcional, jornada, UI/UX e planejamento técnico — revisão posterior ao App Agendamento v.002  
**Escopo:** Discussões de jornada do usuário 1, 2 e 3, com integração das decisões técnicas anteriores relevantes.

> **Como ler:** **[D]** decisão ou requisito explicitamente registrado; **[P]** proposta de implementação ou detalhamento presente em um plano anterior (ou explicitamente apresentado nesta consolidação), ainda sujeito à validação; **[A]** assunto em aberto. Quando houver divergência, a decisão mais recente prevalece, exceto quando não for possível determinar se houve aprovação de uma mudança. Este documento não é uma transcrição literal: consolida os trechos e resumos recuperáveis das três conversas, cruzados com a documentação do projeto. Não se presume que todos os trechos de áudio tenham sido recuperados integralmente.

## Sumário

1. [Resumo executivo](#1-resumo-executivo)
2. [Histórico e registro de decisões](#2-histórico-e-registro-de-decisões)
3. [Posicionamento, marca e área pública](#3-posicionamento-marca-e-área-pública)
4. [Jornada global e entrada no aplicativo](#4-jornada-global-e-entrada-no-aplicativo)
5. [Onboarding simplificado e importação](#5-onboarding-simplificado-e-importação)
6. [Papéis, permissões e níveis de impacto](#6-papéis-permissões-e-níveis-de-impacto)
7. [Dashboard e indicadores](#7-dashboard-e-indicadores)
8. [Agenda e experiência de operação](#8-agenda-e-experiência-de-operação)
9. [Pacientes, profissionais e cadastros](#9-pacientes-profissionais-e-cadastros)
10. [Admissão e motor de otimização](#10-admissão-e-motor-de-otimização)
11. [Histórico, recuperação e comunicação](#11-histórico-recuperação-e-comunicação)
12. [Assistente de inteligência artificial](#12-assistente-de-inteligência-artificial)
13. [Mapa de páginas e UI/UX](#13-mapa-de-páginas-e-uiux)
14. [Arquitetura, ferramentas e dados](#14-arquitetura-ferramentas-e-dados)
15. [Plano de desenvolvimento e prioridades](#15-plano-de-desenvolvimento-e-prioridades)
16. [Critérios de aceite e decisões em aberto](#16-critérios-de-aceite-e-decisões-em-aberto)
17. [Fontes e escopo da recuperação](#17-fontes-e-escopo-da-recuperação)

---

## 1. Resumo executivo

O **GradeLeve** é um webapp B2B para clínicas brasileiras de terapias multidisciplinares, com foco inicial em clínicas que atendem pessoas com transtorno do espectro autista (TEA). Seu núcleo é a agenda, alimentada por um motor de otimização matemática capaz de alocar sessões de múltiplas especialidades em função da disponibilidade, demanda semanal, habilitações, vínculos obrigatórios e capacidade.

O produto busca reduzir trabalho administrativo e horários ociosos, aumentar a capacidade de atendimento e preservar a continuidade terapêutica. Não promete aumentar a receita ou garantir economia sem observar os dados reais da clínica. A gestão é assistida pela IA, mas a autoridade sobre os dados e regras permanece no backend e nos usuários autorizados.

| Pilar | Entrega concreta |
|---|---|
| Otimização | Gerar uma grade válida; inserir pacientes preservando atendimentos existentes; diagnosticar inviabilidade; propor alternativas. |
| Operação | Agenda interativa, cadastros, disponibilidade, dashboard e acompanhamento de pendências. |
| Automação | Importar arquivos heterogêneos e interpretar texto livre; estruturar dados para revisão, sem exigir formato padronizado. |
| Continuidade do cuidado | Manter paciente e terapeuta vinculados quando exigido, respeitar horários e cargas e não substituir profissionais inadvertidamente. |
| Governança | Controle de acesso por clínica, permissões por usuário, autorização de mudanças, histórico e recuperação. |

**Princípio funcional:** otimização não é sinônimo de publicação; proposta, aprovação, validação e efetivação são estados distintos. Uma agenda que não pode ser executada sem conflitos não deverá substituir a versão válida existente. Na admissão integral e de baixo impacto, a discussão prevê efetivação automática quando a inserção puder ocorrer sem fricção, sob política de autorização e validação. A regra exata de autorização automática ainda deve ser formalizada.

**Princípio de desenvolvimento:** monólito modular, uma base Python para API e worker, um frontend Next.js, PostgreSQL/Auth no Supabase, deploy Vercel/Railway. Desenvolver em fatias verificáveis; adiar integrações e abstrações desnecessárias.

## 2. Histórico e registro de decisões

### 2.1. Linha de evolução das discussões

| Conversa | Conteúdo recuperado | Resultado |
|---|---|---|
| Discussão de jornada do usuário 1 | Área pré-login, landing expressiva, seções atrativas, Quem somos, preços, FAQ, calculadora, CTA e conversão. | Landing e calculadora independentes e interligadas; CTA principal e método da calculadora ainda em avaliação. |
| Discussão de jornada do usuário 2 | Nome GradeLeve, identidade visual, onboarding, dados institucionais, funcionamento, profissionais, pacientes e cadastro a partir de texto livre. | Marca definida; cadastro rápido, grade de disponibilidade e duas formas de entrada de dados. |
| Discussão de jornada do usuário 3 | Revisão do onboarding, importação de arquivos, permissões, dashboard, agenda, admissão, alternativas do motor, aprovação e IA transversal. | Onboarding restrito a clínica/funcionamento; dashboard e agenda prioritários; admissão otimizada ou manual; decisões condicionadas ao usuário autorizado. |

O plano final recuperado foi apresentado às 14:30 UTC de 18/12/2026. Atribuição temática acima segue os trechos identificáveis; alguns temas foram retomados entre conversas, portanto não representa uma delimitação cronológica exaustiva.

### 2.2. Registro de decisões e alterações em relação ao v.002

| ID | Decisão / requisito | Status |
|---|---|---|
| D01 | Nome oficial GradeLeve, em português, junto, substituindo GradLight. | [D] |
| D02 | Identidade verde, clara, tecnológica, minimalista; neurociência de maneira sutil. | [D] |
| D03 | Landing orientada à conversão; preços, FAQ e calculadora dedicadas; cálculo também na landing. | [D] |
| D04 | CTA principal, exigência de cadastro e metodologia da calculadora. | [A] |
| D05 | Onboarding inicialmente discutido em cinco etapas passa a incluir apenas clínica e funcionamento; profissionais/pacientes ficam dentro do app. | [D], revisão do v.002 e do plano intermediário |
| D06 | Importação de até aproximadamente 5–6 arquivos CSV, XLSX, PDF e DOCX, em estruturas variadas. OCR se necessário; normalização JSON. | [D], limite exato a configurar |
| D07 | Concluir a extração com flags; resolver ambiguidades antes de consolidar a grade; ajuda guiada ou manual e assistência humana como último recurso. | [D] |
| D08 | Criador = Gestor; convidar por e-mail; inicialmente Gestor e Gerente, máximo de três gerentes por clínica, permissões configuráveis. | [D] |
| D09 | Plano final descreve Gestor, Coordenação e Profissional como três experiências/perfis. | [P/A] compatibilizar com D08; não presumir terceiro papel de login aprovado |
| D10 | Desenvolvimento de UX módulo a módulo, começando pelo dashboard e navegação, depois agenda. | [D] |
| D11 | Agenda central, fluida, drag-and-drop, seleção por clique/arraste, múltiplas visões e preferência persistente. | [D]; biblioteca [A] |
| D12 | Entrada de novo paciente por texto IA ou formulário manual, ambos revisáveis; escolha de alocação otimizada ou manual. | [D] |
| D13 | Alocação manual fixa horários/profissionais e roda validações, não o solver nem reorganização automática. | [D] |
| D14 | Fluxo principal aciona o engine na admissão, apresenta alternativas se necessário, cliente autorizado decide. Inserção integral sem fricção pode ser automática. | [D]; limite exato de autoefetivação [A] |
| D15 | Impacto baixo/médio/alto, confirmação e autorizações; delegação específica de alto impacto permanece até revogação. | [D]; limiares quantitativos [A] |
| D16 | Histórico auditável e recuperação de itens excluídos por 30 dias, com revalidação. | [P] registrado no plano final; política detalhada de retenção [A] |
| D17 | IA no canto inferior direito, interpreta linguagem; backend detém autorização, consulta, execução e retorno mínimo; sem acesso direto da IA ao banco. | [D] |
| D18 | Vercel, FastAPI/Railway, Supabase PostgreSQL/Auth, OR-Tools CP-SAT; repositório enxuto. | [D] decisões anteriores mantidas |
| D19 | WhatsApp Business e e-mail como integrações posteriores; não dependência do núcleo de agenda. | [D/P] futuro |
| D20 | Preços, modalidade de teste, escopo de perfil profissional, contratos do motor, dados sensíveis e métricas de economia. | [A] |

### 2.3. Mudanças que não podem ser perdidas na implementação

- Configuração inicial **não** é o cadastro completo da clínica operacional. Depois de criar a clínica, as pendências guiam o preenchimento de profissionais, pacientes, especialidades e disponibilidades.
- O dashboard torna-se a porta de entrada para o Gestor; a agenda permanece o centro das operações. No v.002, a agenda era a página inicial operacional indistintamente.
- Há duas dimensões diferentes na admissão: (a) como os **dados** são preenchidos (IA ou formulário); (b) como a **alocação** é resolvida (engine ou manual). O formulário manual não implica necessariamente alocação manual. Se o usuário optar por fixar slots diretamente, a alocação não usa o solver.
- A autorização por impacto complementa as permissões por papel. Uma delegação não é permissão irrestrita para qualquer ação.
- O assistente transversal não recebe acesso direto a tabelas ou comandos SQL livres.

## 3. Posicionamento, marca e área pública

### 3.1. Marca

- **[D] Nome:** GradeLeve.
- **[D] Direção visual:** verde-esmeralda/menta, fundos claros, design leve, limpo, responsivo e tecnológico; referências discretas a redes neuronais, sem comprometer a legibilidade clínica.
- **[P] Referências de UX recuperadas:** Linear (fluidez e estrutura), Google Calendar (agenda), Notion (clareza e flexibilidade). Servem como referência de princípios, não como cópia de interfaces.
- **[P] Descritor:** Otimização inteligente de agendas clínicas.
- **[P] Slogan:** Menos trabalho. Mais tempo para cuidar.
- **[P] H1 SEO:** Organize automaticamente a grade de horários da sua clínica de terapias.
- **[P] Domínio ilustrativo:** gradeleve.com.br (disponibilidade e marca não verificadas).
- **[P] Posicionamento:** benefício de economia, eficiência, alívio do esforço administrativo, menos conflitos e aproveitamento da capacidade. TEA e termos de terapias devem constar na comunicação segmentada e SEO, não precisam estar no nome da marca.

### 3.2. Landing page e funil

[D] Criar uma experiência visual que atraia os gestores de clínicas desde a primeira tela e mantenha atenção durante toda a rolagem, conduzindo a uma ação concreta. Evitar páginas genéricas; demonstrar funcionamento, potencial de valor e credibilidade sem prometer ganhos não medidos.

[P] Sequência recomendada para organizar o conteúdo (proposta editorial desta consolidação):

| Seção | Conteúdo e objetivo |
|---|---|
| Header | Logotipo, links para produto, preços, FAQ, calculadora; Entrar; CTA principal. |
| Hero | Mensagem direta ao gestor, imagem contemporânea de uso profissional ou representação autêntica do calendário, CTA de conversão. |
| Problema | Complexidade de grades multidisciplinares, trabalho manual, lacunas de horários e continuidade. |
| Como funciona | Inserir dados, conferir disponibilidade, otimizar e aprovar; imagens reais do produto quando disponíveis. |
| Benefícios | Capacidade, tempo administrativo, previsibilidade e vínculos terapêuticos. |
| Calculadora | Estimar economia potencial com premissas transparentes, gráfico e CTA para conhecer/testar. |
| Quem somos | Breve apresentação, motivação e credibilidade; avaliar se uma página independente acrescenta valor. |
| FAQ resumida | Principais dúvidas e link para página dedicada. |
| CTA final | Próximo passo claro: calcular, testar ou entrar. |
| Footer | Contato, páginas institucionais, termos e privacidade. |

**[D] Calculadora:** terá presença em uma seção inferior da landing e uma página própria, com estimativa financeira e gráfico.  
**[A] Questões:** definição do CTA predominante (Calcule sua economia / Cadastre-se e teste / Entrar); se o teste exige cadastro; critérios de estimativa; formato final do Quem somos; preço, planos, cobrança e período de teste.

**[P] Hipótese de cálculo a validar:** separar tempo administrativo poupado de capacidade potencial liberada. Com H_atual e H_estimado (horas administrativas/mês), C_h (custo/hora), custo do plano e custos adicionais: economia administrativa bruta = max(0, H_atual − H_estimado) × C_h; resultado líquido estimado = economia bruta − custos de uso. Se estimar receita de sessões adicionais, apresentar separadamente e considerar demanda, capacidade, custo marginal e realização efetiva, sem dupla contagem. Não definir percentuais de economia até medir casos reais. A fórmula é uma proposta, não uma decisão já tomada.

```mermaid
flowchart TD
    A["Visitante: gestor de clínica"] --> L["Landing: valor, demonstração e benefícios"]
    L --> C["Calculadora na landing ou página dedicada"]
    L --> P["Preços / FAQ / Quem somos"]
    L --> E["Entrar ou criar conta"]
    P --> E
    C --> R["Estimativa + gráfico + premissas"]
    R --> E
    E --> K["Autenticação"]
    K --> J["Jornada autenticada"]
```

### 3.3. Páginas públicas

| Rota proposta | Função | Escopo |
|---|---|---|
| / | Landing | [D] |
| /pricing | Planos e preços | [D]; conteúdo comercial [A] |
| /faq | Uso, implantação, suporte, segurança e assinatura | [D] |
| /calculator | Calculadora interativa | [D]; rota e fórmula [P] |
| /about | Quem somos | [A] página separada ou seção |
| /contact | Dúvidas e contato comercial | [P] v.002 |
| /blog e /blog/[slug] | Conteúdo educativo e SEO | [P] v.002; adiar se não essencial à conversão |
| /login e /sign-up | Autenticação e criação de conta distintas | [D/P] |
| /forgot-password, /reset-password, /verify-email, /auth/callback | Fluxos técnicos de identidade | [P] v.002 |
| /invite/[token] | Entrada por convite de clínica | [D/P] |
| /privacy e /terms | Informações de privacidade e termos | [P] textos a validar antes de piloto |

## 4. Jornada global e entrada no aplicativo

```mermaid
flowchart TD
    V["Visitante"] --> L["Landing, preços, FAQ, calculadora"]
    L --> A["Criar conta / Entrar"]
    I["Convite por e-mail"] --> A
    A --> S["Supabase Auth"]
    S --> M{"Membership ativa?"}
    M -->|"Convite válido"| C["Aceitar convite e abrir clínica autorizada"]
    M -->|"Sim"| C
    M -->|"Não: novo gestor"| O["Criar clínica"]
    O --> F["Dados da clínica + horas de funcionamento"]
    F --> D["Dashboard: indicadores e pendências"]
    C --> D
    D --> Q["Importar dados ou realizar cadastros"]
    Q --> G["Agenda da clínica"]
    D --> G
    G --> N["Novo paciente / edição / otimização"]
    N --> R["Validar, aprovar quando necessário e efetivar"]
    R --> G
    G --> H["Histórico e acompanhamento"]
```

[D] Login e criação de conta são fluxos distintos; acesso por Google ou e-mail/senha conforme v.002. O contexto da clínica é resolvido após autenticação. Um convidado não cria obrigatoriamente outra clínica nem ganha acesso a uma clínica apenas por ter conta autenticada. O usuário recorrente abre sua clínica, sem repetir o onboarding.

[P] Manter um seletor de clínica para contas com mais de um vínculo; o acesso é sempre resolvido no servidor. A rota de entrada pode encaminhar o Gestor ao dashboard e uma experiência de coordenação à agenda, conforme permissões.

## 5. Onboarding simplificado e importação

### 5.1. Configuração inicial mínima

A versão discutida inicialmente tinha cinco etapas (clínica, funcionamento, especialidades, profissionais e pacientes), com salvamento automático, progresso e possibilidade de continuar depois. A discussão posterior **removeu as três últimas etapas obrigatórias** do onboarding, não do produto. [D] Cadastro de profissional/paciente e preenchimento de especialidades serão realizados no app, pelo dashboard/agenda.

| Campo | Detalhamento |
|---|---|
| Nome da clínica | Identidade institucional. |
| Endereço | Dados básicos de localização. |
| E-mail de contato | Comunicação com a clínica. |
| E-mail institucional | Pode coincidir com o e-mail de cadastro/login. |
| Porte | Faixas discutidas: até 10, 20, 30, 50 ou 100 pacientes. Tratamento acima de 100 e limites comerciais a definir. |
| Funcionamento | Dias e horários gerais; permitir turnos e intervalos. |
| Fuso horário | [P] Definir conforme unidade, imprescindível para datas coerentes. |

[P] Wizard curto, barra de progresso discreta, salvamento retomável, validação de campos, confirmação de conclusão e ação clara de continuar. A criação do tenant e a associação inicial do Gestor devem ser atômicas.

### 5.2. Importação assistida por IA

[D] A clínica pode iniciar usando arquivos que já mantém. Não exigir uma planilha padrão ou uma estrutura rígida de documento.

- Envio de múltiplos arquivos (cerca de cinco ou seis por lote).
- Formatos: CSV, XLSX, PDF e DOCX.
- Parsers modulares por tipo de arquivo; usar OCR quando necessário em documentos digitalizados.
- Extrair dados de profissionais, especialidades, pacientes, disponibilidade, cargas, vínculos e horários existentes quando presentes.
- Transformar os dados extraídos em um JSON comum a ser validado pelo backend.
- Aceitar que parte da extração seja ambígua: não interromper todo o processamento por uma dúvida; registrar flags, apontar o campo/registro de origem e devolver uma lista de pendências.
- **Resolver as flags relevantes antes de consolidar a agenda**, para não efetivar dados ambíguos. Permitir resolução orientada por perguntas e respostas, bem como correção manual.
- Botão **Preciso de assistência humana**, para último caso, encaminhando uma solicitação por e-mail à equipe. Não enviar automaticamente os documentos nem detalhes sensíveis; encaminhamento mínimo é uma proposta de segurança.

[P] Fluxo de implementação: armazenamento privado temporário, validação de tipo/tamanho, extração em serviço assíncrono, staging com versões, prévia, deduplicação, identificação de origem e auditoria. Dados já confirmados poderão ser aproveitados sem inventar os faltantes; somente consolidar o conjunto de dados necessário após sanar flags bloqueantes. A integração de IA deve ser tratada como entrada não confiável.

```mermaid
flowchart TD
    U["Dashboard: importar arquivos"] --> F["CSV / XLSX / PDF / DOCX"]
    F --> S["Validação e armazenamento privado"]
    S --> T{"Tipo de conteúdo"}
    T -->|"Tabular"| P["Parser CSV/XLSX"]
    T -->|"Documento textual"| D["Parser PDF/DOCX"]
    T -->|"Digitalizado"| O["OCR"]
    P --> N["Extração e normalização para JSON"]
    D --> N
    O --> N
    N --> B["Backend: schema, duplicidades e validação"]
    B --> V["Prévia + registros extraídos + flags"]
    V --> R{"Pendências relevantes?"}
    R -->|"Sim"| Q["Perguntas guiadas ou edição manual"]
    Q --> B
    Q -->|"Ainda não resolveu"| H["Assistência humana por e-mail"]
    H --> Q
    R -->|"Não"| C["Confirmação do responsável"]
    C --> Z["Persistir cadastros e consolidar grade válida"]
    Z --> A["Agenda + dashboard"]
```

| Estado sugerido | UX e controle |
|---|---|
| Enviado / processamento | Mostrar arquivo, estado real, erros por arquivo, possibilidade de voltar. |
| Extraído | Quantidade de registros e origem; sem confundir extração com confirmação. |
| Com flags | Checklist priorizada, pergunta objetiva, valor atual e alternativa manual. |
| Pronto para revisão | Mostrar o que será criado/atualizado, potenciais duplicidades e conflitos. |
| Consolidado | Registrar versão e origem; verificar idempotência e atualizar agenda. |
| Falha parcial | Preservar registros válidos em staging, oferecer nova tentativa ou correção, sem publicar incompleto. |

[A] Definir tamanho máximo, limite exato de arquivos, tratamento de vários documentos contraditórios, níveis de confiança, regras de correspondência de nomes, representação de células mescladas, layouts escaneados, prazo de retenção dos originais e fornecedor de OCR/LLM. Não exigir IA para entrada manual.

## 6. Papéis, permissões e níveis de impacto

### 6.1. Modelo de acesso

[D] O criador da clínica se torna **Gestor**. O Gestor convida usuários por e-mail. A definição explícita inicial é de dois níveis: **Gestor** e **Gerente**, com até três gerentes por clínica. O Gestor configura direitos individuais (por exemplo, criar/editar clínica, gerenciar cadastros e aprovar alterações), não apenas um conjunto uniforme de direitos.

O plano de encerramento descreveu três experiências: Gestor (dashboard), Coordenação (agenda geral) e Profissional (perfil/agenda próprios). A regra dos dois níveis iniciais e o terceiro perfil de navegação precisam ser compatibilizados. **Não inserir automaticamente um terceiro papel de acesso no MVP.** [P] Tratar coordenação como experiência operacional de um Gerente e manter fichas de profissionais sem exigir conta. Se futuramente houver login profissional, criar papel restrito depois de aprovação. [A] Confirmar se a conversa final efetivamente pretendia ampliar os papéis ou só as interfaces.

| Perfil de experiência | Página inicial | Acesso |
|---|---|---|
| Gestor | Dashboard | Administra clínica, usuários, permissões, aprovações, configurações e dados autorizados. |
| Coordenação / Gerente | Agenda geral | Executa ações atribuídas pelo Gestor; regras por impacto. |
| Profissional (perfil futuro/em avaliação) | Próprio perfil e agenda | Acesso restrito ao próprio contexto; solicita alterações, não aprova automaticamente. Profissional cadastrado e conta de usuário são entidades distintas. |

[P] Matriz de permissões exibida no perfil/gestão de usuários. Separar membership, papel e permissões efetivas; verificar no backend, inclusive para chamadas via IA.

### 6.2. Níveis de impacto

As regras recuperadas em 18/12 às 14:17 e 14:21 distinguem:

| Impacto | Comportamento acordado | Exemplos **propostos** (limiares ainda abertos) |
|---|---|---|
| Baixo | Coordenação autorizada executa; sistema valida e registra. | Inserção integral em horários livres, sem afetar vínculos ou agenda de outros pacientes. |
| Médio | Prévia, confirmação e notificação ao Gestor. | Mudança limitada de agenda, desde que preserve regras e esteja dentro de escopo delegado. |
| Alto | Autorização prévia do Gestor, exceto quando exista delegação específica. Profissional apenas solicita. | Alteração ampla, expansão relevante da carga contratada, contratação, troca que afete vários pacientes. |

[D] Delegação específica de alto impacto é **permanente até revogação**, sem prazo automático. Registrar quem delegou, ação/escopo concedido, clínica e eventos de revogação. Permanência não significa direito de delegar a terceiros ou de superar restrições rígidas.

[A] Quantificar baixo/médio/alto impacto: número de pacientes, sessões e profissionais afetados, custo adicional, alterações de vínculo/turno, distribuição das mudanças e política de notificação. Determinar quais ações nunca são delegáveis; não definir arbitrariamente limiares neste documento.

```mermaid
flowchart TD
    A["Ação solicitada"] --> B["Backend: identidade, clínica, permissão e regras"]
    B --> C{"Autorizada?"}
    C -->|"Não"| X["Negar ou encaminhar para autorização"]
    C -->|"Sim"| I{"Classificação de impacto"}
    I -->|"Baixo"| V["Validação"]
    I -->|"Médio"| P["Prévia + confirmação"]
    P --> V
    V --> C2{"Válida e atual?"}
    I -->|"Alto"| D{"Delegação específica ativa?"}
    D -->|"Sim"| P
    D -->|"Não"| G["Aprovação prévia do Gestor"]
    G -->|"Aprovado"| V
    G -->|"Rejeitado"| X
    C2 -->|"Sim"| K["Efetivar + auditoria"]
    C2 -->|"Não"| R["Preservar agenda; revisar"]
    K --> N["Notificar quando aplicável"]
```

## 7. Dashboard e indicadores

[D] O dashboard é o primeiro módulo de UX a detalhar, seguido pela agenda. Deve priorizar operação imediata, sem impor uma hierarquia rígida entre números/estatísticas e avaliação de pendências.

| Região | Conteúdo |
|---|---|
| Visão operacional | Horas vagas, número de profissionais/contratados, horas por profissional; pacientes ativos, atendimentos semanais e ocupação como complementos do plano. |
| Gráficos | Desempenho, capacidade por especialidade, distribuição das horas livres, cargas. |
| Pendências | Dados incompletos, flags de importação, conflitos, demanda não atendida, otimizações que aguardam decisão e solicitações de autorização. |
| Ações rápidas | Novo paciente, cadastrar profissional, importar, revisar pendências, abrir agenda e otimizar. |
| Estado da clínica | Dashboard adaptativo: orientar a clínica vazia e acompanhar clínica em operação. |
| Autorizações | Ações aguardando Gestor, mudanças confirmadas e avisos. |

[D] Pendências serão resolvidas manualmente ou com assistência de IA em perguntas guiadas. [P] Cada item deve mostrar ação concreta para correção, status, origem e prioridade; acesso respeita papel. O dashboard não substitui a agenda.

### 7.1. Métricas e bases de cálculo (v.002, p. 22)

| Indicador | Definição técnica |
|---|---|
| Profissionais ativos / contratados | Contagem de registros respectivos no período, sem confundir ativos com contas de acesso. |
| Horas contratadas por profissional | Soma da carga contratual vigente no período; separar de horas disponíveis. |
| Horas disponíveis | Duração de janelas utilizáveis para atendimento, descontando bloqueios/exceções, com base temporal explícita. |
| Horas vagas planejadas | Capacidade de atendimento disponível menos ocupação planejada compatível com o mesmo escopo. |
| Ocupação planejada | Minutos agendados ÷ minutos disponíveis. |
| Vacância planejada | Minutos disponíveis não ocupados ÷ minutos disponíveis. |
| Utilização efetiva | Minutos realizados ÷ minutos disponíveis, após implementar presença. |
| Taxa de realização | Atendimentos realizados ÷ atendimentos elegíveis; definir cancelamentos e faltas. |
| Demanda não atendida | Minutos de terapia solicitados ainda não alocados por especialidade. |
| Carga agendada / realizada | Totais de minutos de sessões planejadas / efetivamente realizadas; não misturar. |
| Pacientes ativos | Contagem por status e período de vigência. |
| Custo previsto / realizado | Separar compromissos e registros remuneráveis, quando módulo financeiro existir. |

[P] Período, fuso, última atualização, critérios de inclusão e denominador devem ser explícitos. Sem denominador, não apresentar zero como se fosse uma taxa observada. Capacidade de profissional e capacidade simultânea de grupos requerem tratamento próprio para evitar dupla contagem.

## 8. Agenda e experiência de operação

[D] A agenda é o núcleo do GradeLeve e deve ocupar a maior parte da tela. A interação deve ser rápida e fluida, com seleção por clique/arraste, drag-and-drop e edição contextual. Permitir adicionar e editar pacientes, atendimentos e profissionais sem interromper o fluxo.

### 8.1. Visualizações

| Visão | Finalidade | Status |
|---|---|---|
| Semana da clínica | Grade consolidada; padrão inicial | [D] |
| Por profissional | Horários do terapeuta, pacientes e capacidade | [D] |
| Por paciente | Terapias, profissionais e horários da pessoa | [D] |
| Por especialidade/equipe | Capacidade e demanda de determinada categoria | [P] recuperada |
| Dia / lista | Experiência móvel e menor densidade | [P] v.002 |
| Mês | Visão de planejamento mais ampla | [P] v.002; opcional |

[D] Trocar visualização na mesma aba/calendário, preservando a preferência do usuário. [P] Filtros de período, especialidade, profissional, paciente, status, equipe; avançar/voltar semana e voltar para hoje. Destacar conflitos e estados por texto/ícone, não somente cor.

### 8.2. Interações e ciclo de publicação

- Clique em atendimento: painel de detalhes, paciente, profissional, especialidade, dia, hora, estado, vínculos e ação de editar ou abrir ficha.
- Arrastar atendimento ou selecionar bloco de horários: mostrar prévia e checar conflitos em tempo real/na confirmação; servidor é autoridade final.
- Manter método alternativo por clique e formulário/teclado.
- Desfazer mudanças locais; se já efetivadas, gerar ação compensatória autorizada e revalidada, não apagar eventos de auditoria.
- Mostrar versão vigente e proposta claramente; comparar alterações, novos/alterados/removidos e demanda não atendida.
- Preservar a versão publicada enquanto o motor calcula ou enquanto a proposta não estiver apta/confirmada.
- Sem recarregar página inteira após interação; invalidar dados corretos no cache.
- Preferências de visualização não são permissões.
- Não usar a interface como única barreira de segurança.

```mermaid
flowchart LR
    A["Agenda vigente"] --> B["Selecionar / arrastar / editar"]
    B --> P["Prévia e conflito imediato"]
    P --> V["Validação no backend"]
    V -->|"Conflito / versão mudou"| R["Rejeitar e explicar"]
    R --> A
    V -->|"Válida"| I["Impacto e autorização"]
    I -->|"Aprovada ou baixo impacto autorizado"| C["Efetivar em transação"]
    I -->|"Aguardando decisão"| Q["Pendências"]
    C --> H["Histórico + agenda atualizada"]
```

### 8.3. Tecnologia do calendário — escolha pendente

| Alternativa discutida | Avaliar |
|---|---|
| FullCalendar | Drag-and-drop, recursos/timeline, licenças de recursos avançados, integração React e desempenho. |
| React Big Calendar | Compatibilidade com Next.js/React, customização de grade e acessibilidade, escala de dados. |
| Schedule-X | Flexibilidade temporal, APIs para extensão, maturidade, requisitos de interação. |
| Implementação própria | Controle sobre matriz e UX específicas; custo de acessibilidade, testes e manutenção. |

[P] Fazer um protótipo com dados sintéticos e critérios de aceite: matriz de semana cheia, filtros, arraste, edição, teclado, celular, duas visões e estado de conflito. Escolher biblioteca somente após verificar adequação, custo/licença e manutenção; não adotar biblioteca por aparência isolada.

## 9. Pacientes, profissionais e cadastros

### 9.1. Paciente — uma ficha central

[D/P] Dados de cadastro enxutos, com possibilidade de edição posterior. Não exigir informações clínicas sem finalidade definida.

| Grupo | Campos e informações |
|---|---|
| Identificação | ID interno, nome, nome preferido; idade/data de nascimento somente se necessária; responsável e contatos autorizados. |
| Terapias | Especialidades requeridas, frequência semanal, duração e carga horária por especialidade. |
| Disponibilidade | Dias, horários, janelas, turno, períodos de restrição; exceções/ausências. |
| Vínculos | Terapeutas já designados, vínculos obrigatórios e preferências explícitas; continuidade. |
| Gestão | Status ativo/inativo, demanda, horas solicitadas/agendadas/realizadas, agenda semanal/diária. |
| Histórico | Alterações, cancelamentos, presenças e reposições quando implementados, sem misturar cadastro com status de sessões. |

### 9.2. Profissional — uma ficha central

| Grupo | Campos e informações |
|---|---|
| Identificação | ID, nome, função, status. |
| Especialidade | Especialidade/habilitações; extensão para múltiplas especialidades discutida anteriormente. |
| Disponibilidade | Dias, horários, intervalos, jornada integral, bloqueios e exceções. |
| Carga | Contratada, disponível, agendada, realizada e capacidade remanescente. |
| Vínculos | Pacientes designados, equipes e agenda. |
| Financeiro | Valor/hora com vigência, valores previstos/realizados, acesso restrito; módulo posterior. |

Exemplos do documento de contexto: Psicologia, Fonoaudiologia, Terapia Ocupacional, Psicomotricidade, Psicopedagogia, ABA, Musicoterapia, liderança de atendimento. Catálogo da clínica configurável — não assumir que todas serão oferecidas.

### 9.3. Editor de disponibilidade

[D] Grade de dias e horários clicável, com seleção múltipla por arraste e desmarcação. Botão/alternância **Tempo integral** replica dias e horários gerais da clínica; considerar configuração de segunda a sexta ou segunda a domingo. Não sobrescrever horários individuais sem mostrar efeito. Disponibilidade do paciente, profissional e horário de funcionamento são restrições distintas.

[P] Permitir limpar/refazer a semana, turnos divididos, datas de vigência, pausas, intervalos e alternativa por formulário. Não presumir que toda janela disponível represente tempo contratado.

### 9.4. Cadastro via IA versus formulário

[D] Ao clicar em **+ Novo paciente**, apresentar duas opções de entrada:

1. **IA — texto:** colar e-mail, mensagem ou texto com informações sobre o paciente, terapias necessárias, carga e disponibilidade. A IA interpreta, devolve JSON estruturado, backend valida e a interface mostra os campos para revisão.
2. **Formulário manual:** inserir nome, nome preferido, disponibilidade, terapias, carga e terapeutas quando já vinculados, usando a grade de horários.

Ambos convergem a uma mesma ficha/contrato validado; ausência e ambiguidade exigem revisão. A escolha de preenchimento manual não é automaticamente uma escolha de alocação manual.

```mermaid
flowchart TD
    N["+ Novo paciente"] --> C{"Entrada dos dados"}
    C -->|"IA — texto"| A["Colar e-mail/mensagem"]
    A --> J["IA: extrair JSON"]
    J --> F["Revisar ficha e disponibilidade"]
    C -->|"Formulário manual"| M["Preencher ficha e matriz de horários"]
    M --> F
    F --> V["Backend: schema, demanda, vínculos e disponibilidade"]
    V --> Q{"Dados completos?"}
    Q -->|"Não"| F
    Q -->|"Sim"| H{"Modo de alocação"}
    H -->|"Otimizada — principal"| E["Executar motor"]
    H -->|"Manual"| S["Escolher slots e profissionais diretamente"]
    S --> T["Validar conflitos sem solver"]
    E --> R["Solução ou alternativas"]
    T --> D["Decisão / autorização / efetivação"]
    R --> D
    D --> G["Agenda, ficha e histórico"]
```

## 10. Admissão e motor de otimização

### 10.1. Fluxo principal

[D] O fluxo ordinário de admissão aciona a otimização após a revisão dos dados. Com o paciente identificado, requisitos por especialidade, carga, disponibilidade e vínculos, o backend consulta a agenda vigente e fornece uma entrada versionada ao motor.

- Se for possível atender integralmente sem fricção, sem deslocar atendimentos existentes nem violar restrições e dentro de política autorizada, a admissão pode ser efetivada automaticamente após validação.
- Se alcançar a carga inteira exigir ação da clínica ou gerar impacto relevante, apresentar alternativas em modal/pop-up.
- O responsável escolhe a proposta, confirma quando necessário e o backend revalida antes de efetivar.
- Se não for possível atender a demanda, indicar causa/shortfall, oferta parcial ou próximos passos; não inventar vaga, não publicar grade inconsistente.
- O modo manual, quando o gestor fixa diretamente horários, profissionais e especialidades, **não dispara o engine**, apenas validações. Não altera outras agendas por conta própria.

### 10.2. Alternativas apresentadas quando há insuficiência de capacidade

| Alternativa | Informação que a interface deve apresentar |
|---|---|
| Aumentar a carga de um especialista | Especialidade, horas adicionais e possíveis janelas; exige decisão autorizada. |
| Contratar profissional | Especialidade faltante, carga estimada e efeito sobre viabilidade; não executar contratação automaticamente. |
| Remanejar dias/horários | Prévia das mudanças em pacientes/profissionais, continuidade e turnos preservados. |
| Adiar o início por uma ou duas semanas | Primeira janela viável conforme previsão, não promessa de vaga; avaliar altas/ausências. |
| Contraproposta parcial | Horas possíveis, horas não atendidas por especialidade, próximos passos; requer decisão explícita. |
| Revisar disponibilidade / regras | Indicar onde faltam janelas ou há informação insuficiente; sem violar restrições rígidas. |

[D] Cliente autorizado decide entre opções condicionadas, com revalidação. [A] Quanto pode ser remanejado, quando admitir parcialmente, horizonte de previsão padrão, desempates e tempo de espera.

```mermaid
flowchart TD
    N["Admissão revisada"] --> M{"Alocação manual?"}
    M -->|"Sim"| F["Slots e terapeuta fixados pelo usuário"]
    F --> V["Validador independente"]
    M -->|"Não"| E["CP-SAT: tentativa estrita"]
    E --> K{"Resultado"}
    K -->|"Integral sem fricção"| V
    K -->|"Capacidade / janelas insuficientes"| D["Diagnóstico e alternativas"]
    D --> C["Exibir carga faltante, mudanças e impactos"]
    C --> A{"Decisão do responsável"}
    A -->|"Selecionar e autorizar"| E2["Recalcular ou validar plano escolhido"]
    A -->|"Adiar / rejeitar"| P["Registrar pendência sem alterar agenda"]
    E2 --> V
    K -->|"Inconclusivo / erro"| R["Explicar estado e permitir nova tentativa"]
    V --> S{"Válido, atualizado e autorizado?"}
    S -->|"Sim"| W["Efetivar transação e auditoria"]
    S -->|"Não"| R2["Manter agenda anterior; revisar"]
    W --> G["Agenda vigente + indicadores"]
```

### 10.3. Restrições preservadas e modelagem (contexto técnico já definido)

A escolha de OR-Tools CP-SAT precede as discussões de jornada e permanece válida. Resolver viabilidade antes de aperfeiçoar preferências.

**Restrições rígidas do fluxo de admissão atual:**

- Exclusividade do paciente (nenhuma sobreposição de sessões incompatíveis).
- Exclusividade/capacidade do especialista conforme o modelo de atendimento; no caso individual, não pode atender dois pacientes simultaneamente.
- Compatibilidade entre especialidade solicitada e habilitação do profissional.
- Funcionamento da clínica, janelas e restrições do paciente e do profissional; turnos e dias devem ser respeitados.
- Continuidade do cuidado: preservar vínculos terapêuticos obrigatórios quando estabelecidos; não substituir terapeuta em remarcação sem exceção autorizada.
- Duração e carga por especialidade; no modo estrito, satisfazer integralmente a demanda.
- Respeitar sessões fixadas, agenda válida, limites de carga, recursos/salas quando modelados. Sessões coletivas ou co-atendimentos exigem modelo próprio, não equiparar a sobreposições individuais.

**Preferências / objetivos discutidos nos planos de otimização:**

- Estabilidade da grade existente, mínima perturbação e preservação de vínculos.
- Redução de janelas vazias, melhor uso da capacidade e distribuição de carga.
- Ordenação lexicográfica e desempates a formalizar; não aceitar violação rígida em troca de melhor pontuação.

**Níveis do motor de admissão (baseline anterior, não nova decisão das reuniões):**

| Tier | Missão |
|---|---|
| 0 — Strict | Inserção integral dentro das condições existentes, preservando continuidade e exclusividades. |
| 1 — Partial / Counter-offer | Oferta parcial e déficit explícito, para decisão do responsável. |
| 2 — Manager action | Quantificar necessidade adicional por especialidade; sugerir expansão/contratação ou ajuste autorizado. |
| 3 — Earliest start / Waitlist | Prever primeira semana possível com altas/ausências e capacidade futura. |

Status de domínio previamente utilizados: `full_admission`, `counter_offer`, `manager_action`, `insufficient_patient_time`, `no_permitted_repair`, `undetermined`. Contratos exatos ainda precisam ser compatibilizados à versão atual do solver.

No CP-SAT: OPTIMAL e FEASIBLE significam que há candidato a verificar; INFEASIBLE demonstra inviabilidade no modelo; UNKNOWN é inconclusivo; MODEL_INVALID requer correção. Separar estado do job (fila, em execução, concluído, falhou, cancelado), status matemático e estado da agenda (rascunho, proposta, aprovada, publicada, substituída).

[P] Validador independente deve recalcular as restrições de entrada/saída sem reutilizar cegamente as rotinas de construção do modelo; nunca publicar um resultado de relaxamento diagnóstico sem transformar a decisão em entrada válida e verificar novamente.

### 10.4. Referências de teste e evolução do motor

- Baseline anterior de experimentos: grade semanal discreta de 5×8 = 40 slots, variação de capacidade e horizonte multi-semanal para espera. O app de produção deve parametrizar funcionamento e duração, não assumir sempre 40 slots.
- Testes de referência históricos relatados: inserção estrita em torno de 48 ms e Tier 3 em torno de 8 s. Não são SLA ou medições novas desta consolidação.
- V.002, p. 23 registra a base de referência com 61 pacientes, 48 profissionais, 8 especialidades, 284 demandas, 663 sessões semanais de 60 minutos e 205 pendências (28 sobreposições sinalizadas). A grade original exige revisão; números são os do PDF, não uma nova auditoria da planilha.
- Evolução v2 discutida anteriormente: profissional com múltiplas especialidades, banco de horas e máscaras de turno personalizadas. Não os tornar dependência obrigatória do primeiro MVP se os casos básicos forem suficientes; manter contrato extensível.
- Ausências temporárias, cancelamentos, altas, reposições, previsão multi-semanal e presença: inserir quando a operação básica estiver validada. Manter terapeuta em remarcações e registrar exceções autorizadas.

### 10.5. Contrato sugerido do engine [P]

**Entrada:** ID opaco da clínica/contexto, revisão da agenda, semana/horizonte, horários da clínica, disponibilidade, profissionais e qualificações, pacientes e demandas, vínculos, sessões fixas, limites, modo/objetivo e parâmetros.

**Saída:** estado, diagnóstico, plano candidato, sessões inseridas/alteradas, faltas por especialidade, impacto, alternativas, revisão de origem, métricas e evidência de validade. Sem dados pessoais desnecessários no solver. A API decide quem pode publicar; o motor não possui credenciais ou acesso ao banco.

## 11. Histórico, recuperação e comunicação

### 11.1. Histórico

[P] O plano final registra histórico auditável de alterações, decisões, propostas/execuções do solver e exclusões, com recuperação de itens excluídos por **30 dias**. Tratar os 30 dias como janela de recuperação de exclusões (não como retenção universal de logs, prontuários ou backups).

- Registrar autor, clínica, data/hora, ação, entidade, revisão, estado anterior/posterior quando necessário, justificativa, aprovação e origem (manual/IA/engine).
- Itens excluídos devem ser recuperáveis até o prazo configurado, sujeitos a autorização e revalidação de vínculos/agenda. Restaurar não pode recriar conflito; apresentar alternativas quando houver dependências ausentes.
- Manter trilha de auditoria separada de desfazer edição e de recentes da navegação.
- Reversão de publicação/restauração cria nova revisão, não apaga o histórico.
- [A] Política de retenção, exclusão definitiva, minimização de dados pessoais em auditoria, backups, exportações e responsáveis pelo tratamento de incidentes.

### 11.2. Comunicação e suporte

[D/P] Módulo de mensagens futuras: integração com WhatsApp Business e e-mail, comunicação de mudanças com profissionais, histórico por conversa e status de entrega. Não confundir notificação interna com confirmação de entrega externa.

- Primeiro MVP: pendências e avisos internos, aprovação e suporte humano por e-mail quando a importação não puder ser resolvida.
- Futuro: caixa de mensagens por clínica, filtros por profissional/canal/data, threads, histórico e mensagens guiadas por IA.
- [P] Publicar agenda de maneira independente da entrega de notificações; registrar evento de notificação na transação, tratar tentativas e falhas separadamente, sem publicar a agenda novamente.
- [A] Ferramenta/provedor, consentimentos/base de contato, modelos de mensagens, regras de envio e escopo da integração. Não pressupor Telegram (aparecia como opção antiga) como requisito atual.

## 12. Assistente de inteligência artificial

[D] Assistente contextual disponível no **canto inferior direito** da área autenticada, ao longo das páginas. Ajuda a encontrar respostas sobre pacientes, especialistas, agenda, pendências e, futuramente, ações guiadas.

Exemplo recuperado: “O paciente Pedro tem atendimento com algum fonoaudiólogo às terças-feiras?”. Outros casos ilustrativos: “Qual profissional tem horas livres de terapia ocupacional?”; “Que pendências impedem a importação?”; “Quais propostas aguardam aprovação?”.

**Limite de autoridade aprovado:** backend controla tudo. A IA interpreta a linguagem natural, produz intenção estruturada/JSON, recebe a resposta mínima autorizada da API e explica em linguagem natural. Não tem conexão direta ao banco, SQL livre, credenciais, controle de permissões, acesso integral às informações nem autonomia para efetivar alterações.

```mermaid
sequenceDiagram
    actor U as Usuário
    participant UI as GradeLeve
    participant L as IA
    participant A as FastAPI
    participant DB as PostgreSQL
    U->>UI: Pergunta em linguagem natural
    UI->>L: Texto e intenções permitidas
    L-->>UI: Intenção estruturada em JSON
    UI->>A: Intenção + identidade/contexto
    A->>A: Validar schema, papel, clínica e autorização
    alt Permitido
        A->>DB: Consulta parametrizada e restrita
        DB-->>A: Dados necessários
        A-->>UI: Resposta mínima autorizada
        UI->>L: Resultado autorizado minimizado
        L-->>UI: Explicação textual
        UI-->>U: Resposta
    else Não autorizado
        A-->>UI: Negação sem revelar dados
        UI-->>U: Explicação e próximo passo permitido
    end
```

[P] A localização da chamada ao provedor poderá ser inteiramente no backend (preferível para manter chaves e filtros no servidor); o diagrama representa fluxos lógicos, não acesso direto do navegador ao LLM com segredos.

| Capacidade | Implementação |
|---|---|
| Consultar | Intenções permitidas, por exemplo buscar paciente, listar agenda autorizada, horas livres e pendências. |
| Orientar | Explicar resposta retornada pela API; instruir o usuário a resolver pendência. |
| Cadastrar/importar | Produzir JSON de entrada; revisar ambiguidades; validação no servidor. |
| Otimizar | Preparar solicitação, explicar alternativas e encaminhar à rotina CP-SAT; não alocar por texto livre. |
| Alterar dados | Somente por operação explícita disponível no backend, com validação, autoridade por impacto e confirmação quando necessária. |
| Erro ou pergunta ambígua | Pedir esclarecimento, informar indisponibilidade, evitar inventar informação. |

[P] Contratos de intenção (nomes ilustrativos): `search_patient`, `list_patient_appointments`, `list_available_professionals`, `list_pending_issues`, `draft_intake`. Esquema estrito, allowlist de funções, validação de parâmetros, escopo por clínica, limitação de uso e auditoria sem dados excessivos. Documentos e mensagens do usuário são dados não confiáveis e não podem substituir regras do sistema.

[A] Fornecedor/modelo de IA, processamento de OCR, região/retensão do fornecedor, custo, política de dados sensíveis, campos enviados e contratos definitivos. Implementar a consulta de leitura primeiro depois da segurança e das APIs; ações de escrita avançadas são posteriores.

## 13. Mapa de páginas e UI/UX

### 13.1. Navegação autenticada

[P] Substituir a antiga sidebar fixa de 20% por uma sidebar retrátil que libera espaço para a agenda. Direção visual definida: verde suave, leveza, clareza, densidade adequada para uso profissional.

```mermaid
flowchart TD
    X["App shell: clínica ativa, busca global, menu"] --> D["Dashboard"]
    X --> S["Agenda"]
    X --> N["+ Novo paciente"]
    X --> P["Pacientes"]
    X --> T["Profissionais"]
    X --> O["Otimização e propostas"]
    X --> G["Gestão / configurações"]
    X --> H["Ajuda e IA"]
    D --> V["Pendências / importação / aprovações"]
    P --> PF["Ficha / disponibilidade / agenda"]
    T --> TF["Ficha / carga / agenda"]
    S --> A["Atendimento e detalhes"]
    G --> U["Usuários e permissões"]
    G --> C["Clínica / especialidades / funcionamento"]
    G --> R["Histórico / integrações / assinatura"]
    X --> M["Mensagens / indicadores / custos (futuro)"]
```

| Região | Componentes | Regras |
|---|---|---|
| Cabeçalho | Marca, seletor de clínica, busca global | Busca por pacientes, profissionais e páginas autorizadas. |
| Sidebar | Dashboard, agenda, pacientes, profissionais, otimização, configurações | Retrátil, rótulos e ícones acessíveis; menu adaptado à permissão. |
| Ação principal | + Novo paciente | Destaque consistente; tooltip na versão compacta. |
| Conteúdo | Dashboard, grade, listas, fichas, propostas | Agenda com maior largura possível e contexto preservado. |
| Rodapé/menu de conta | Perfil, ajuda, notificações, gestão autorizada | Separar notificações pessoais de conversas operacionais. |
| Canto inferior direito | IA contextual | Colapsável; não encobrir ações críticas; respeito ao contexto da clínica. |

### 13.2. Catálogo de rotas proposto (base v.002 atualizada)

C = `/app/[clinicId]` (identificador de contexto, não credencial).

| Rota | Página | Prioridade |
|---|---|---|
| /app, /app/clinics | Entrada e seletor de clínica | Fundação |
| /app/clinics/new, C/onboarding | Criar clínica e funcionamento | Fundação |
| C/dashboard | Dashboard e pendências | UX prioritária |
| C/import, C/import/[batchId] | Importar e resolver flags | Após cadastros e permissões |
| C/schedule | Agenda interativa | UX prioritária |
| C/appointments/new, C/appointments/[id] | Criar/editar/consultar atendimento | Núcleo |
| C/patients, C/patients/new, C/patients/[id], C/patients/[id]/edit | Lista, ficha e admissão | Núcleo |
| C/professionals, C/professionals/new, C/professionals/[id], C/professionals/[id]/edit | Gestão dos profissionais | Núcleo |
| C/availability, C/settings/services | Disponibilidade e especialidades | Núcleo |
| C/optimization, C/optimization/[runId], C/optimization/history | Execuções e propostas | Núcleo |
| C/settings, C/settings/users | Clínica e usuários/permissões | Fundação |
| C/settings/audit, C/settings/trash | Auditoria e recuperação | Antes do piloto |
| C/teams, C/teams/[id], C/settings/resources | Equipes e recursos | Conforme necessidade |
| C/analytics, C/finance | Indicadores detalhados e custos | Após dados suficientes |
| C/messages, C/messages/[threadId], C/settings/integrations | Comunicação e integração | Futuro |
| C/settings/billing | Assinatura/faturamento | Comercial, antes de expansão |
| /app/account, /app/notifications, /app/help | Conta, alertas, ajuda | Progressivo |

### 13.3. Diretrizes de UI/UX e implementação

- **Marca:** base clara, esmeralda/menta como acento, tipografia clara, espaçamento, contraste e hierarquia consistentes; neurociência como detalhe visual sutil, sem símbolos decorativos redundantes.
- **Layout:** sidebar de referência 240–280 px expandida e 64–80 px recolhida (v.002, valores de protótipo); drawer em celular.
- **Agenda:** desktop semanal, dia/lista no mobile, navegação rápida, legendas de status e indicadores de versão. Manter posição de rolagem e filtros quando voltar de ficha.
- **Busca global:** command dialog, sugestões durante digitação, debounce, cancelamento de requisição anterior, teclado, somente dados autorizados e sem carregar a clínica inteira no browser.
- **Listas:** tabelas para comparar dados, cartões opcionais, busca e filtros por status, especialidade e disponibilidade.
- **Diálogos:** foco inicial e restaurado, fechamento por teclado, descrição clara, estados de loading/erro. Desfoque ao fundo não substitui controle de foco.
- **Formulários:** preservar dados em falha; erros junto ao campo; ações de cancelar/continuar; alerta de alterações não salvas.
- **Estados:** tela vazia com próxima ação permitida, carregamento, nenhum resultado, erro/retry, sem acesso, sessão expirada, item desatualizado, conflito.
- **Responsividade e acessibilidade:** objetivo WCAG 2.2 AA, teste de foco, teclado, contraste, zoom, movimento reduzido e alternativas ao arraste. Cor não será único marcador.
- **Privacidade:** não incluir nomes de pacientes/consultas pessoais em URLs, cache público, analytics ou logs; limpar cache ao sair/trocar clínica.
- **Desempenho:** carregar somente intervalo e campos necessários, dividir componentes interativos, usar cache por clínica/usuário, evitar recarregar toda a página; medir antes de adicionar virtualização.
- **Frontend:** Server Components onde apropriado e Client Components nas interfaces interativas; backend sempre valida conflitos, autorização e publicação; não aplicar publicação de agenda de forma otimista.
- **Landing:** HTML semântico, metadados SEO, imagens autênticas dimensionadas, navegação clara, CTA consistente e mensuração de conversão sem coletar dados clínicos.

## 14. Arquitetura, ferramentas e dados

### 14.1. Arquitetura definida

[D] Manter a opção enxuta definida no v.002, substituindo a proposta anterior de AWS EC2/RDS por Railway/Supabase; Vercel hospeda o frontend. API pública e worker privado utilizam o mesmo código Python, com comandos/processos distintos. [P] Fila no PostgreSQL/Supabase Queues (PGMQ) para primeiro piloto, sem outro serviço de filas até necessidade comprovada.

```mermaid
flowchart TB
    U["Navegador"] --> V["Vercel / Next.js + TypeScript"]
    V --> AUTH["Supabase Auth"]
    AUTH --> V
    V -->|"HTTPS + token"| API["Railway: API FastAPI"]
    API --> DB[("Supabase PostgreSQL")]
    API --> Q["Fila PGMQ: IDs de tarefas"]
    Q --> W["Railway: worker privado"]
    W --> SOL["OR-Tools CP-SAT + verificador"]
    SOL --> W
    W --> DB
    API --> ST["Armazenamento privado — importações"]
    API --> OCR["Parsers / OCR / normalização"]
    API --> AI["Provedor de IA: intenção e texto"]
    AI --> API
    DB --> API
    API --> V
```

A integração com IA usa contratos controlados; não há ligação IA → banco. O worker mantém o solver puro e persiste resultados por meio da camada de serviços.

### 14.2. Pipeline de processamento e publicação (v.002, p. 7)

```mermaid
sequenceDiagram
    actor U as Usuário
    participant F as Frontend
    participant A as FastAPI
    participant Q as PostgreSQL / fila
    participant W as Worker
    U->>F: Solicitar otimização
    F->>A: POST job com revisão e idempotência
    A->>Q: Criar snapshot e enfileirar ID
    A-->>F: 202 + jobId
    W->>Q: Obter tarefa
    W->>W: CP-SAT + verificador independente
    W->>Q: Gravar resultado único por tentativa válida
    F->>A: Consultar estado/resultado
    A-->>F: Proposta ou diagnóstico
    F-->>U: Revisar e aprovar quando exigido
    U->>F: Confirmar
    F->>A: Solicitar efetivação
    A->>Q: Revalidar permissão, revisão e restrições em transação
    alt Revisão atual e válida
        Q-->>A: Ativar versão + auditoria
        A-->>F: Agenda publicada
    else Conflito ou desatualização
        A-->>F: Manter agenda; revisar
    end
```

[P] API retorna ID de job, status consultável, cancelamento e erros diferenciados. Fila carrega ID, não conteúdo clínico. Criar job+fila na mesma transação; reentrega idempotente, tentativas limitadas, lease/visibilidade, confirmação após commit; impedir gravação tardia de tentativa antiga/cancelada. Duas aprovações concorrentes não podem publicar sobre a mesma versão sem controle: primeira transação válida vence, segunda revisa.

### 14.3. Ferramentas

As escolhas centrais são aprovadas; as bibliotecas complementares representam o plano v.002 ou opções de implementação, não dependências obrigatórias. Links a seguir são referências de navegação/documentação, não uma verificação de versões ou licenças nesta consolidação.

| Ferramenta | Papel no GradeLeve | Referência | Status |
|---|---|---|---|
| Next.js | Área pública, app autenticado e calendário interativo | https://nextjs.org/docs | Base |
| TypeScript | Tipos no frontend, contratos da API | https://www.typescriptlang.org/docs/ | Base |
| Vercel | Deploy frontend e previews | https://vercel.com/docs | Definido |
| Tailwind CSS | Tokens, espaçamento, responsividade | https://tailwindcss.com/docs | Base proposta v.002 |
| shadcn/ui | Componentes reutilizáveis, diálogo e formulário | https://ui.shadcn.com/docs | Proposto |
| TanStack Query | Estado remoto, invalidação de cache e polling | https://tanstack.com/query/latest/docs/framework/react/overview | Proposto |
| React Hook Form / Zod | Formulários complexos e validação de formatos | https://react-hook-form.com/ ; https://zod.dev/ | Opcionais |
| FullCalendar / React Big Calendar / Schedule-X | Candidatos para grade e interações | https://fullcalendar.io/docs ; https://github.com/jquense/react-big-calendar ; https://schedule-x.dev/ | Em avaliação |
| Python | Backend, solver e processamento/importação | https://docs.python.org/3/ | Definido |
| FastAPI / Uvicorn | API, OpenAPI e servidor ASGI | https://fastapi.tiangolo.com/ ; https://www.uvicorn.org/ | Definido |
| Pydantic | Schemas de entrada e saída, JSON comum | https://docs.pydantic.dev/ | Proposto |
| SQLAlchemy / Psycopg 3 | Persistência transacional e conexão PostgreSQL | https://docs.sqlalchemy.org/ ; https://www.psycopg.org/psycopg3/docs/ | Propostos |
| PostgreSQL / Supabase Database | Relações, revisões, integridade e persistência | https://www.postgresql.org/docs/ ; https://supabase.com/docs | Definido |
| Supabase Auth | Sessões, Google/e-mail, identidade e convites | https://supabase.com/docs/guides/auth | Definido |
| Supabase Queues / PGMQ | Jobs recuperáveis e IDs de tarefas | https://supabase.com/docs/guides/queues | Proposta v.002 |
| Supabase Storage | Importações privadas e exportações autorizadas | https://supabase.com/docs/guides/storage | Opcional / avaliar |
| Railway | Dois processos de deploy: API e worker | https://docs.railway.com/ | Definido |
| OR-Tools CP-SAT | Otimização combinatória e diagnóstico | https://developers.google.com/optimization/cp/cp_solver | Definido |
| OCR / parsers / LLM | Extrair e normalizar arquivos e texto; IA transversal | Selecionar após teste controlado | Em aberto |
| WhatsApp Business / e-mail | Comunicação futura | Selecionar integração/provedor | Futuro |
| Docker / Compose | Reproduzir ambiente de API e worker | https://docs.docker.com/ | Proposto |
| Supabase CLI | Ambiente local e migrations | https://supabase.com/docs/reference/cli | Proposto |
| pnpm / uv | Dependências travadas | https://pnpm.io/ ; https://docs.astral.sh/uv/ | Proposto |
| Ruff / pytest / Hypothesis | Lint, testes e propriedades do solver | https://docs.astral.sh/ruff/ ; https://docs.pytest.org/ ; https://hypothesis.readthedocs.io/ | Base de testes / Hypothesis opcional |
| Vitest / Playwright | Testes de UI e jornada crítica | https://vitest.dev/ ; https://playwright.dev/ | Proposto |
| GitHub Actions | CI de testes, lint, tipos e build | https://docs.github.com/actions | Proposto |
| VS Code / Codex / Gemini CLI | Desenvolvimento individual e revisão orientada por regras | https://code.visualstudio.com/ ; https://developers.openai.com/codex/ ; https://github.com/google-gemini/gemini-cli | Ferramentas de desenvolvimento v.002 |
| Sentry | Monitoramento de erros, sem dados clínicos/tokens | https://docs.sentry.io/ | Opcional, piloto |
| WCAG 2.2 | Meta de acessibilidade | https://www.w3.org/TR/WCAG22/ | Referência |

### 14.4. Modelo conceitual de dados

[P] Separar identidade Supabase, associação à clínica e profissional clínico. Modelar unidades e entidades com IDs opacos, `clinic_id` e regras de autorização. A estrutura abaixo é conceitual, não uma migração final.

```mermaid
erDiagram
    CLINIC ||--o{ MEMBERSHIP : tem
    USER_PROFILE ||--o{ MEMBERSHIP : participa
    MEMBERSHIP ||--o{ PERMISSION_GRANT : possui
    CLINIC ||--o{ PROFESSIONAL : cadastra
    CLINIC ||--o{ PATIENT : cadastra
    CLINIC ||--o{ SPECIALTY : oferece
    PROFESSIONAL ||--o{ QUALIFICATION : possui
    SPECIALTY ||--o{ QUALIFICATION : exige
    PATIENT ||--o{ THERAPY_REQUIREMENT : requer
    SPECIALTY ||--o{ THERAPY_REQUIREMENT : define
    PATIENT ||--o{ CARE_LINK : mantem
    PROFESSIONAL ||--o{ CARE_LINK : atende
    PATIENT ||--o{ PATIENT_AVAILABILITY : declara
    PROFESSIONAL ||--o{ PROFESSIONAL_AVAILABILITY : declara
    CLINIC ||--o{ SCHEDULE_VERSION : publica
    SCHEDULE_VERSION ||--o{ APPOINTMENT : contem
    PATIENT ||--o{ APPOINTMENT : recebe
    PROFESSIONAL ||--o{ APPOINTMENT : executa
    SPECIALTY ||--o{ APPOINTMENT : classifica
    CLINIC ||--o{ OPTIMIZATION_JOB : solicita
    CLINIC ||--o{ IMPORT_BATCH : importa
    IMPORT_BATCH ||--o{ IMPORT_FLAG : sinaliza
    CLINIC ||--o{ AUDIT_EVENT : registra
```

Para sessões coletivas ou co-atendimentos, substituir cardinalidades simplificadas de APPOINTMENT por tabelas de participantes e profissionais. Adicionar presença, ausências e remuneração com vigência somente quando implementado.

### 14.5. Segurança e infraestrutura

[D/P] Backend autorizado é a única autoridade sobre dados e operações. Verificar token/sessão, issuer/audience/assinatura/validade, membership ativa e permissão na clínica em toda operação. Política RLS e papéis limitados no banco complementam validação da API; testar explicitamente os mesmos IDs em duas clínicas e conexão reutilizada.

- Dados de pacientes são sensíveis; adotar minimização, finalidade, armazenamento privado, separação de ambientes, políticas de acesso e auditoria. Validar obrigações, contratos e privacidade com responsáveis antes do piloto identificável; este documento não é parecer jurídico.
- Nenhum dado clínico em logs, mensagens de fila, analytics público, prompts desnecessários ou exemplos de teste.
- Secrets apenas no ambiente apropriado; nunca no frontend ou agentes. Configurar CORS, callbacks de Auth e respostas de erro sem revelar registros de outra clínica.
- Testes de autorização negativos, revogação, recuperação, processamento duplicado, stale version e publicação concorrente.
- Definir região, recursos de CPU/memória, limites de conexão, orçamento, backup/restauração, retenção, incidentes e contratos com fornecedores antes de produção. Nenhuma escolha de provedor comprova automaticamente conformidade.
- Medir latência, idade da fila, duração de solver, falhas de processo, pico de memória e custo por cálculo; não prometer SLA sem dados.

### 14.6. Repositório enxuto (base v.002)

```text
gradeleve/
├── frontend/
│   ├── app/                    # (marketing), (auth), (workspace)
│   ├── components/             # UI compartilhada e features quando necessário
│   ├── lib/api/                # Cliente tipado da API
│   ├── lib/supabase/           # Identidade/sessão
│   ├── public/
│   └── tests/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   ├── schemas/
│   │   ├── services/           # Regras de negócio, importação/IA quando entrarem
│   │   ├── auth/
│   │   ├── db/
│   │   ├── core/
│   │   ├── solver/             # CP-SAT puro, modelos, constraints, validation
│   │   └── workers/            # Jobs assíncronos
│   ├── tests/                  # solver, integration, security
│   ├── Dockerfile
│   ├── pyproject.toml
│   └── uv.lock
├── supabase/
│   ├── migrations/
│   ├── config.toml
│   └── seed.sql
├── data/synthetic/
├── experiments/benchmarks/
├── docs/                       # requirements, architecture, optimization, database, decisions
├── scripts/
├── .github/workflows/ci.yml
├── AGENTS.md
├── README.md
└── .gitignore
```

Criar arquivos apenas quando houver necessidade. Um projeto, um histórico de migrations e um solver independente; evitar microsserviços adicionais e abstrações prematuras.

## 15. Plano de desenvolvimento e prioridades

### 15.1. Ordem funcional de UX aprovada

[D] Evolução módulo a módulo, começando por **Dashboard/navegação** e **Agenda**. Depois, cadastros de pacientes e profissionais, admissão, relatórios/configurações e integrações. Pode-se prototipar a experiência pública em paralelo à especificação, mas o núcleo operacional não deve depender da definição de preços ou CTA.

```mermaid
flowchart LR
    D["Dashboard + navegação"] --> A["Agenda interativa"]
    A --> C["Pacientes + profissionais"]
    C --> N["Admissão + propostas do engine"]
    N --> I["Importação e IA assistiva"]
    N --> R["Relatórios e administração"]
    I --> X["Comunicação e expansão"]
    R --> X
```

A ordem de telas não significa implementar permissões ou solver apenas depois das telas. A execução técnica precisa respeitar dependências: identidade, dados, validador e contratos fundamentam as interfaces.

### 15.2. Roadmap técnico integrado com o v.002 (proposto)

| Fase | Entrega | Teste de aceite |
|---|---|---|
| 0 — Requisitos | Formalizar semana, vínculos, duração, fuso, impactos e dois casos sintéticos; prototipar dashboard/agenda. | 2 profissionais, 3 pacientes, sessão fixa, turno dividido; caso viável e outro com uma janela removida. |
| 1 — Fundação | Next.js/TypeScript, FastAPI/Python, CI, ambiente local, app shell com identidade visual. | Clone limpo executa testes e /health sem segredos de produção. |
| 2 — Motor | Validador independente e CP-SAT de viabilidade, benchmarks e testes extremos. | Detectar conflitos inseridos; distinguir inviável de inconclusivo. |
| 3 — Identidade e acesso | Supabase Auth, clínica/memberships, Gestor/Gerente, matriz, onboarding mínimo. | Duas clínicas isoladas; convidado não ganha acesso indevido; limite gerentes. |
| 4 — Entradas e agenda | CRUD de pacientes/profissionais/especialidades/janelas; agenda manual e dashboard com dados reais. | Reproduzir caso sintético pela UI; arraste e formulário, validação no backend. |
| 5 — Execução assíncrona | Jobs, snapshots, fila, worker, polling e recuperação. | Interromper worker antes/depois de commit; reentrega não duplica proposta; timeout não é inviabilidade. |
| 6 — Admissão e publicação | Fluxos de admissão, modo manual, propostas, impactos, revisão e histórico. | Inserir paciente integral, diagnóstico condicionado, confirmação, concorrência e agenda preservada. **MVP operacional.** |
| 7 — Homologação | Deploy Vercel/Railway/Supabase separado, monitoramento e testes browser. | Resolver caso sintético no ambiente; medir desempenho e validar logs sem dados clínicos. |
| 8 — Importação assistida | Parsers, OCR, staging/JSON, flags Q&A, revisão e suporte. | Importar CSV/XLSX/PDF/DOCX heterogêneos; erros parciais e flags antes da consolidação. |
| 9 — IA de leitura e cadastro | Consulta controlada no canto inferior direito e entrada IA texto. | Perguntas autorizadas respondidas; negação entre clínicas; JSON ambíguo exige revisão. |
| 10 — Execução clínica / piloto | Presença, cancelamentos/reposições, recuperação e avaliação de uso; segurança e privacidade previamente validadas. | Registro de execução coerente, restauração em ambiente isolado, teste de usuário sem ajuda. |
| Posterior | Relatórios avançados/custos, cobrança, mensagens, WhatsApp Business, previsão mais rica. | Priorizar por evidência do piloto e necessidade comercial. |

A separação das fases 8–10 e a inclusão da importação/IA depois da operação manual são uma proposta de sequência lean: as funcionalidades fazem parte da visão aprovada; somente sua inclusão no primeiro corte comercial do MVP exige deliberação. O v.002 original marcava fases 0–6 para primeiro MVP e previa IA depois de permissões/auditoria.

**P0 (indispensável ao núcleo):** auth/isolamento, onboarding essencial, cadastros manuais, dashboard/pendências, agenda interativa, validador e motor, proposta/publicação, histórico básico, segurança.  
**P1 (diferenciação e migração de clínica):** importação multimodal com flags, cadastro IA texto, assistência em leitura e autorização por impacto completa, recuperação de exclusões.  
**P2 (expansão):** WhatsApp Business, automação de mensagens e análises financeiras, cobrança, previsão robusta, portal de profissional se aprovado, integrações extras.  
**Marketing em paralelo:** landing, FAQ, preços, calculadora e decisão de CTA; dados e texto comercial sem promessas não verificadas.

### 15.3. Desenvolvimento individual orientado por agentes (contexto v.002)

O usuário desenvolve de forma enxuta; uma alteração observável por vez. Manter AGENTS.md no repositório, instruções locais do solver, contratos e testes. Não criar dez agentes persistentes de imediato; usar perfis reutilizáveis quando a tarefa recorrente justificar.

| Perfil | Quando usar | Entrega verificável |
|---|---|---|
| product-architect | Requisitos, alterações de escopo | Regra, hipótese, contraexemplo e teste de aceite. |
| solver-engineer | Motor e regressões | Modelo/validador, casos extremos, baseline de desempenho. |
| data-researcher | Casos sintéticos/benchmarks | Gerador, semente, versão e resultado esperado. |
| database-engineer | Migrations e integridade | Banco reconstruído, constraints e versão. |
| security-engineer | Auth, permissões, IA, importação | Matriz e testes negativos entre clínicas. |
| backend-engineer | API e serviços de domínio | Contrato OpenAPI, sucesso, negação e rollback. |
| frontend-engineer | Dashboard, agenda, formulários | Demonstração teclado/tela estreita, estados e contratos. |
| worker-engineer | Fila, processamento e retries | Teste de interrupção/reentrega sem duplicação. |
| deployment-engineer | Homologação e piloto | Build, monitoramento, restauração, custo medido. |
| quality-reviewer | Revisão independente de mudanças | Defeito, reprodução, impacto e teste de regressão. |

**Prompt inicial para execução em Codex (proposta):**

> Leia este documento, App Agendamento v.002 e AGENTS.md. Trabalhe como product-architect. Reconcilie decisões aprovadas e pontos em aberto, sem alterar regras clínicas por conta própria. Proponha a menor fatia vertical que produza dashboard e agenda demonstráveis com dados sintéticos, especificando dependências de auth, contrato de disponibilidade, motor e verificador. Identifique arquivos, interfaces, teste viável e contraexemplo. Separe implementação funcional, UX e segurança. Não adicione novas ferramentas sem justificativa; não use dados clínicos reais. Faça até três perguntas que realmente mudem o plano antes de implementar.

## 16. Critérios de aceite e decisões em aberto

### 16.1. Testes essenciais

| ID | Cenário | Esperado |
|---|---|---|
| T01 | Criar clínica e concluir onboarding | Apenas dados institucionais e funcionamento; criador Gestor; seguir ao dashboard. |
| T02 | Convidar Gerentes | Até três por clínica; não conceder permissões fora da autoridade; revogação bloqueia ações. |
| T03 | Isolamento multi-clínica | Trocar identificador, reutilizar conexão, revogar sessão: acesso indevido negado. |
| T04 | Agenda semanal cheia | Filtros e troca de visão fluida, edição por arraste e alternativa por formulário; layout mobile legível. |
| T05 | Cadastrar paciente por texto IA e formulário | Mesmo contrato válido; campos não encontrados sinalizados e revisáveis. |
| T06 | Admissão integral | Novo paciente inserido sem conflitos/perturbação; continuidade e carga preservadas; efetivação conforme autorização. |
| T07 | Alocação manual | Ninguém chama solver; slots e terapeutas fixados; validador rejeita sobreposição. |
| T08 | Capacidade insuficiente | Diagnóstico por especialidade e propostas; sem alteração até autorização e validação. |
| T09 | Impacto médio/alto | Prévia/confirmar/notificar; alto depende de Gestor ou delegação específica ativa. |
| T10 | Publicação concorrente ou desatualizada | Agenda anterior preservada; uma única versão ativa, segunda ação recebe conflito. |
| T11 | Job interrompido ou reentregue | Sem duplicação; resultado e estado corretos; cancelamento tardio não publica. |
| T12 | Importação heterogênea | Extração parcial, flags rastreáveis, resolução orientada/manual; não consolidar ambiguidades. |
| T13 | IA consulta dados | Somente intenção permitida, API filtra clínica e campos mínimos, não consulta DB diretamente. |
| T14 | Excluir/restaurar | Recuperação autorizada na janela proposta de 30 dias; revalidação e trilha de auditoria. |
| T15 | Indicadores | Carga solicitada/agendada/realizada separadas, período e denominador corretos. |
| T16 | Usabilidade | Navegação por teclado, foco adequado, telas estreitas, estados de falha/sem acesso e prevenção de edição perdida. |
| T17 | Segurança de dados | Sem segredos ou informações clínicas em logs, filas, analytics ou fixtures; importação e IA minimizam dados. |

### 16.2. Questões para as próximas decisões de produto

| Prioridade | Pergunta | Por que importa |
|---|---|---|
| Alta | Gestor/Gerente serão os únicos papéis de login do MVP? Coordenação é experiência do Gerente? Quando profissional terá acesso? | Schema de membership, rotas iniciais e testes de segurança. |
| Alta | Como mensurar baixo, médio e alto impacto? Quais ações não são delegáveis? | Aprovação, notificações e política de efetivação automática. |
| Alta | Inserção integral pode publicar automaticamente sob que política? Como se relaciona com a revisão explícita do v.002? | Evitar publicar alterações inesperadas. |
| Alta | Qual contrato de entrada/saída definitivo do motor? Tempos máximos, vínculo obrigatório versus preferência, regras de déficit e reparo? | Integração robusta entre solver, API e UI. |
| Alta | Qual unidade temporal e duração variável no plano? Grupos, salas, co-atendimento, exceções? | Modelo matemático, capacidade e grade. |
| Alta | Quais dados são indispensáveis, quais serão enviados a IA/OCR, qual retenção, região e fornecedor? | Segurança, privacidade e custos de processamento. |
| Alta | Biblioteca de calendário ou própria? | UX característica do produto; protótipo comparável antes da escolha. |
| Média | Limite de 5 ou 6 arquivos, tamanho, formatos digitalizados, deduplicação e flags bloqueantes? | Confiabilidade da migração. |
| Média | Importação e cadastro por IA fazem parte da primeira entrega comercial ou da segunda iteração? | Cronograma de piloto e dependências. |
| Média | Cálculo de economia: quais entradas, premissas e bases empíricas; acesso sem cadastro? | Credibilidade e conversão. |
| Média | CTA principal, páginas Quem somos, blog e contato, política de teste, planos e cobrança? | Landing e posicionamento comercial. |
| Média | Confirmação de recuperação por 30 dias, retenção de auditoria/backups e exclusões definitivas? | Modelo de dados e operação. |
| Média | Indicadores prioritários, capacidade de grupos, presença e remuneração? | Dashboard e definições consistentes. |
| Posterior | WhatsApp/e-mail e portal profissional: qual canal, provedor e regras de comunicação? | Integrações após núcleo estável. |

### 16.3. Próxima sequência recomendada

1. Resolver os itens de alta prioridade de autorização, impacto e contratos do motor por meio de ADRs curtos.
2. Prototipar dashboard e agenda em dados sintéticos, incluindo clínica vazia, clínica ativa, conflito e novo paciente.
3. Conferir um caso mínimo do engine e seu validador; estabelecer entradas e saídas.
4. Implementar uma fatia vertical: criar clínica → cadastrar profissional → cadastrar paciente → validar/admitir → mostrar agenda.
5. Adicionar importação e IA via contratos, sem conceder acesso direto ao banco.
6. Homologar, observar o uso e só então ampliar integrações.

## 17. Fontes e escopo da recuperação

- Conversas **Discussão de jornada do usuário 1, 2 e 3**, 18/12/2026. Foram consultados registros recuperados por título e por tópicos/horários (landing, onboarding, importação, dashboard, agenda, admissão, impacto, permissões e IA), além dos trechos preservados no contexto do projeto. A recuperação fornece resumos e excertos, não transcrições completas de todos os áudios. Conversas não relacionadas foram excluídas.
- Discussão de marca de 12/12/2026: GradeLeve recomendado, descritor/slogan e posicionamento; nome adotado em 18/12. Slogan, domínio e H1 permanecem propostas.
- **App_Agendamento_v002.pdf**, 12/12/2026, 40 páginas, Fernando Tocantins. Especialmente pp. 2–7 (produto, arquitetura e publicação), 8–17 (catálogo de páginas), 18–22 (UX, variáveis e métricas), 23–24 (solver/repositório), 25–27 (ferramentas), 28–40 (roadmap e perfis). O plano mais recente altera onboarding, página inicial por perfil e regras de admissão/acesso; essas alterações foram demarcadas.
- **Schedule Optimization - agendamento de terapias para pessoas com TEA.md**: contexto clínico, objetivos, regras de continuidade, variáveis e proposta de navegação original.
- **Base_Testes_Agendamento.xlsx**: referência de desenvolvimento disponível no projeto. Os números apresentados na seção 10.4 são os registrados na documentação v.002; não foi feita nova inspeção de dados pessoais ou verificação de cada célula para esta tarefa.
- Discussões técnicas anteriores (12–14/12/2026) sobre CP-SAT, benchmarks e engine v2: incluídas apenas como contexto técnico histórico, não como novas decisões da jornada.

**Decisões editoriais desta consolidação:** rotas, fórmula hipotética da calculadora, exemplos de impacto, desenho lógico de dados, ordem das fases posteriores, critérios de aceite e prioridade P0/P1/P2 são propostas que organizam a execução e não aprovações adicionais. Divergências entre dois papéis de acesso e três perfis, bem como autoefetivação versus aprovação explícita, foram mantidas como questões a formalizar. Nenhuma arquitetura, ferramenta, cálculo ou integração foi implementada/testada nesta tarefa.

