## Accessibility Audit: Hub Transmares
**Standard:** WCAG 2.1 AA | **Date:** 2026-12-24

**Escopo:** árvore de trabalho atual da branch `hub` (com mudanças não commitadas), em `vite` local com sessão real. Nada foi salvo, enviado ou excluído, e nenhum código foi alterado.
**Método:** script no DOM, teclado e leitura de código. "Navegador" = observado na tela; "Código" = só lido no código.

### Situação das correções (2026-12-24, sem commit)
As tabelas abaixo descrevem o estado **antes** das correções.

| Item | Situação |
|---|---|
| 3, 9 (modais de Cartas) | Corrigido e testado: "Nova carta", "Novo modelo" e "Importar certificado" recebem o foco, fecham com Esc e devolvem o foco. Esc com lista aberta fecha só a lista. |
| 4 (filtros) | Corrigido e testado: abrir, Esc e manter o foco ao trocar ou limpar um filtro. |
| 5 (retorno do foco) | Corrigido e testado em quatro diálogos, inclusive "Cadastro de acesso". |
| 6 (título da aba) | Corrigido e testado. |
| 8 (ordenação) | Corrigido e testado com Enter e Espaço em Validações. Visual não conferido em todas as tabelas. |
| 11 (nomes dos filtros) | Corrigido; testado em Links Úteis. Consultoria 360 e Automações só no código. |
| 1 (borda dos campos) | Corrigido (`#6f8fb3`); conferido em Validações, Cartas, Cobrança e Cadastro de acesso. Outras telas não foram medidas. |
| 2 (texto secundário da Home) | Corrigido; conferido na tela. |
| 7 (contorno das buscas) | Corrigido, não testado na tela. |
| 10 (editor de texto) | Corrigido, não testado com leitor de tela. |
| Recomendações | "Cancelar" fecha com Esc em Cobrança, link "Pular para o conteúdo" e `h1` por `aria-level` adicionados. Os 44px (AAA) não foram alterados. |

Testes: 38 de 38 passaram; build do Hub concluído.

#### Segunda rodada (mesma data)
| Ponto | Resultado |
|---|---|
| Contorno das buscas do CRM | Passou em CRM 2.0, Pessoa física, Pessoa jurídica, Vínculos, Pedidos e Oportunidades. |
| Administração, Configurações, Perfil | Usuários, Perfis, Permissões, Parâmetros, Cadastros, Parceiros, Logs, Corretora, Perfil e formulários de inclusão. Corrigidos campos sem nome em Limites, Categorias e Grupos (4.1.2). |
| Zoom de 200% | Emulado com 640×512: sem rolagem horizontal nem conteúdo cortado em 23 telas; o botão final de quatro diálogos é alcançável. |
| Leitor de tela | **NVDA/VoiceOver não usados.** Só verificação automática da estrutura (imagens, ícones, referências ARIA, IDs, tabelas, botões de símbolo), sem ocorrências. |
| Borda dos campos | A segunda rodada achou caixas de seleção e buscas ainda claras; corrigidas. |

O item "Não testado" abaixo é da primeira rodada. Continuam sem teste: leitor de tela real, erros de envio dos formulários, gaveta de vidas do Simulador, modais aninhados e a maioria das regras `outline: 0/none` de `style.css`.

### Summary
**Issues found:** 11 | **Critical:** 2 | **Major:** 8 | **Minor:** 1

### Findings

#### Perceivable
| # | Issue | WCAG Criterion | Severity | Evidência | Recommendation |
|---|---|---|---|---|---|
| 1 | Borda dos campos no tema claro: 1,71:1 sobre branco (`--hub-ds-control-border: #afc9e3`, `src/hub/design-system.css:13`). No escuro passa (3,96:1). | 1.4.11 | 🟡 Major | Navegador (cálculo dos tokens) | Escurecer o token até 3:1, algo próximo de `#6f8fb3`, e conferir na tela. |
| 2 | Texto secundário `#485f78` direto no gradiente ou nos cartões translúcidos da Home: "Painel AR" (12px) entre 3,1:1 e 4,3:1; "Nenhum favorito cadastrado." (14px) chega a 3,6:1. | 1.4.3 | 🟡 Major | Navegador (pixels da captura, tema claro) | Usar `--hub-ds-text` nesses casos ou opacar o fundo dos cartões. |

#### Operable
| # | Issue | WCAG Criterion | Severity | Evidência | Recommendation |
|---|---|---|---|---|---|
| 3 | Modais de Cartas (`src/hub/cartasPage.js:66-71`) não recebem o foco, e o Tab segue para a página atrás. Também não fecham com Esc. Usam `.cartas-overlay`, que `modalAccessibility.js` não reconhece. | 2.4.3 | 🔴 Critical | Navegador: "Nova carta" e "Importar certificado" | Usar `.modal-backdrop` com um `role="dialog"` interno, ou incluir o seletor no helper. |
| 4 | Popover "Filtros dos acessos" (`src/hub/app.js:8021`) abre sem receber o foco e não fecha com Esc, mesmo com o foco dentro dele. | 2.4.3 | 🟡 Major | Navegador (tecla real) | Focar o primeiro campo; no Esc, fechar e devolver o foco. |
| 5 | Ao fechar "Cadastro de acesso" (Central de Senhas), o foco vai para o `body` em vez de voltar ao botão. Causa provável: `modalAccessibility.js` só restaura se o botão original ainda existir na página. | 2.4.3 | 🟡 Major | Navegador (Esc sintético) | Guardar um identificador do gatilho e ter um destino reserva. |
| 6 | O título da aba é "Hub Transmares" em todas as telas (`src/hub/branding.js:56`, `app.js:914`). | 2.4.2 | 🟡 Major | Navegador | `Tela · Hub Transmares`, atualizado na troca de rota. |
| 7 | Campos de busca removem o `outline` sem substituto no contêiner: `crm2Oportunidades.css:63`, `crm2Phase2.css:22` e `:55`. | 2.4.7 | 🟡 Major | Código | Adicionar `:focus-within` no contêiner, como em `menuLateral.css:62`. |
| 8 | Cabeçalhos ordenáveis (`hubTableSorting.js`) são `th` focáveis sem papel de botão, e o `aria-label="Ordenar por X"` substitui o nome da coluna. Vale para toda `table.hub-data-table`. | 4.1.2, 1.3.1 | 🟡 Major | Código | Colocar um `<button>` dentro do `th`, como `renderOppSortHeader` já faz. |

#### Understandable
Nada reprovado no que foi visto: o login tem rótulos, `autocomplete` e erro com `role="alert"`. Os erros dos formulários internos não foram testados, porque exigiriam enviar dados.

#### Robust
| # | Issue | WCAG Criterion | Severity | Evidência | Recommendation |
|---|---|---|---|---|---|
| 9 | Os modais de Cartas não têm `role="dialog"`, `aria-modal` nem nome. | 4.1.2 | 🔴 Critical | Navegador | Resolve junto com o item 3, com `aria-labelledby` no título. |
| 10 | Editor de texto rico (`cartas-model-editor`, `cartas-document-editor`) com `role="textbox"` sem nome. | 4.1.2 | 🟢 Minor | Navegador (modelo); Código (carta) | `aria-label` ou `aria-labelledby`. |
| 11 | Três filtros de Links Úteis são anunciados todos como "Campo de seleção" (`app.js:9011-9022`, fallback em `hubNativeSelects.js:28`). O código de `consultoria360.js:103` e `crm2Automacoes.js:53-59` tem o mesmo padrão. | 4.1.2 | 🟡 Major | Navegador (Links Úteis) | `aria-label` em cada `select`. |

### Color Contrast Check
| Element | Foreground | Background | Ratio | Required | Pass? |
|---|---|---|---|---|---|
| Texto (claro) | `--hub-ds-text` | superfície | 14,57:1 | 4.5:1 | ✅ |
| Texto secundário (claro) | `#485f78` | superfície | 6,2:1 | 4.5:1 | ✅ |
| Link/acento (claro) | `#085cc5` | superfície | 5,9:1 | 4.5:1 | ✅ |
| Botão primário (claro) | branco | `#085cc5` | 6,27:1 | 4.5:1 | ✅ |
| Anel de foco (claro / escuro) | `--hub-ds-focus` | superfície | 7,88 / 11,23:1 | 3:1 | ✅ |
| Status (5 tipos, 2 temas) | token `*-text` | token `*-bg` | ≥ 7,18:1 | 4.5:1 | ✅ |
| Borda de campo (claro) | `#afc9e3` | branco | 1,71:1 | 3:1 | ❌ |
| Texto secundário na Home | `#485f78` | cartão sobre gradiente | 3,06:1 (pior ponto) | 4.5:1 | ❌ |

A medição automática no DOM não enxerga gradientes; só a Home foi conferida por pixel.

### Keyboard Navigation
| Element | Tab Order | Enter/Space | Escape | Arrow Keys |
|---|---|---|---|---|
| Login | usuário → senha → Entrar, foco visível | não testado | n/a | n/a |
| Modais de Cartas | ❌ foco fica fora | não testado | ❌ | n/a |
| Nova cobrança | foco entra no 1º campo | não testado | ❌ | não testado |
| Cadastro de acesso | foco entra | não testado | ✅ fecha, mas o foco vai para `body` | n/a |
| Notificações | foco não entra (não modal) | não testado | ✅ devolve o foco | não testado |
| Cabeçalhos ordenáveis | focáveis (código) | tratado no código | n/a | n/a |
| Menu lateral | Enter num link troca a tela e o foco continua no link | ✅ | n/a | não testado |

### Screen Reader
Inferido do DOM. NVDA e VoiceOver **não** foram usados.

| Element | Announced As | Issue |
|---|---|---|
| Modal de Cartas | conteúdo solto, sem "diálogo" | itens 3 e 9 |
| Editor de Cartas | "caixa de edição" sem nome | item 10 |
| Filtros de Links | "Campo de seleção" três vezes | item 11 |

### O que passou
- Reflow em 320px sem rolagem horizontal no login e em 9 telas (em Cobrança, um campo passa da borda).
- Nenhum botão ou campo visível sem nome nas telas principais percorridas.
- Contraste de texto sobre fundos sólidos, nos dois temas, nas telas medidas.

### Não testado
Telas de Administração, Configurações e Perfil; formulários longos; modais aninhados; gaveta de vidas do Simulador; erros de envio; zoom de 200%; leitor de tela; placeholders; contraste por pixel no tema escuro e fora da Home; borda computada campo a campo (item 1 vem do token); a maioria das regras `outline: 0/none` de `style.css`.

### Recomendações (fora da contagem)
- "Nova cobrança" não fecha com Esc (`cobrancaPage.js:227`): marcar "Cancelar" com `data-modal-close`.
- Várias telas não têm `h1` (Senhas, CRM, Simulador, Cartas, Cobrança, Financeiro), e não há link "pular para o conteúdo".

Vários controles têm menos de 44px (links de 18px na Central de Senhas, botões de nome de 21px no Simulador). Isso é o critério 2.5.5, nível AAA: não reprova o AA.

### Priority Fixes
1. **Modais de Cartas (itens 3 e 9)**: hoje quem usa teclado ou leitor de tela não consegue operá-los com segurança.
2. **Contraste (itens 1 e 2)**: texto secundário da Home e borda dos campos no tema claro.
3. **Título da aba e nomes dos filtros (itens 6 e 11)**: correções pequenas e de alcance amplo.
