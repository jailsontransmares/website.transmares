# Auditoria de consistência dos componentes do HUB (24/12/2026)

Referência: [hub-design-system.md](hub-design-system.md). Nenhum código foi alterado.

## Cobertura

- **Telas reais:** Painel AR (gerar links, produtos, validações, 200, 201, 206), Usuários, Parceiros de indicação, Central de senhas, Financeiro (dashboard), RH (colaboradores), Cobrança, Cartas, Simulador Saúde (início e catálogo).
- **Modais abertos em tela:** filtro de Oportunidades, Cartas, Central de senhas e Nova cobrança. Os demais foram vistos no código ou em marcação sintética com o CSS real.
- Não conferidos: Consultoria 360°, tema escuro e largura móvel.

## Corrigido depois da auditoria (24/12/2026)

Modais estreitos (Nova cobrança e link de senhas), borda dupla da busca, botão de três pontos (ícone duplicado e sem arredondamento) e botão voltar de 64 px. Os botões de texto e de ícone também foram padronizados (36 px, 44 no toque, raio 10); abas, filtros em cápsula e botões de linha de tabela ficaram como estavam. As medidas abaixo são as de antes da correção.

## Resumo

Os tokens existem e são usados, mas cada módulo redefine os componentes por cima. Há mais de 200 linhas de seletores que mexem em `.secondary-btn` ou `.save-btn`, 73 delas em `crm2Phase2.css`.

## Botões

| Onde | Altura | Raio | Fonte |
| --- | --- | --- | --- |
| Parceiros, principal | 48 | 10 | 15 |
| Usuários, principal | 44 | 10 | 14 |
| Usuários, `.hub-ds-button` comum | 39 | 6 | 14 |
| CRM, principal | 36–37 | 10 | 13 |
| CRM Oportunidades, secundário | 40 | 9 | 13 |
| Cobrança, Cartas, Central de senhas (principal) | 37–38 | pílula | 13 |
| RH, Simulador, catálogo (principal) | 36 | 10 | 13 |
| Lista de produtos, secundário | 42 | 10 | 14 |

- Convivem `save-btn`, `secondary-btn`, `primary-btn`, `text-btn`, `filter-btn`, `icon-action-btn`, `add-small-btn` e `hub-ds-button`. No código JS, `secondary-btn` e `save-btn` são centenas de usos; `hub-ds-button` só aparece em `app.js` e `profilePage.js`.
- Botão só com ícone: 38×34 na base, 48×48 no filtro e 64×64 no "Voltar" de Pessoas físicas.
- Pessoas físicas: o botão de três pontos é um quadrado azul sem arredondamento, ao lado de botões arredondados.
- O Simulador Saúde desenha o secundário com borda e fundo branco; os demais, sem borda e com fundo azulado (marcação sintética).

## Bordas e raios

- 25 valores literais distintos de `border-radius` (sem contar `0` e `50%`), como 7, 8, 9, 10, 11, 12, 13, 14, 16 e 18 px.
- Contêiner de tabela: 14 na maioria, mas 0 em Parceiros, 16 em Pessoas e 20 em Comunicação. O guia manda 14.
- Campos: raio 10 no CRM e em Usuários, 14 em Parceiros, Senhas, Financeiro, RH, Cobrança e Simulador; o catálogo tem um campo com raio 0. Alturas de 30 a 44.
- Pessoas físicas: a busca tem borda dupla, mesmo sem foco (campo com borda dentro de caixa com borda).
- 73 sombras literais distintas.

## Tabelas

- Classes base paralelas: `admin-table`, `hub-data-table`, `ar-crm-phase1-table`, `hub-ds-table`, `fin-data-table`, `crm2-cadastro-table`, `cartas-table`, `password-manager-table` e várias do Simulador.
- Cabeçalho em maiúsculas em Oportunidades, Comunicação, RH, Cobrança, Cartas e Simulador; normal em Pessoas, Parceiros e Validações.
- Cabeçalho com 12 ou 13 px, altura de 35 a 46 px, peso 600, 700 ou 900 (Financeiro, pelo código).
- Altura de linha de 44 a 73 px, em parte por causa do conteúdo.
- Texto da célula com 13, 14 ou 15 px.

## Modais

| Modal | Origem | Largura | Raio | Fundo | Camada | Botão principal | Fechar |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Nova cobrança | real | 247 | 28 | branco 42% | 1300 | pílula | |
| Senhas (link) | real | 214 | 28 | branco 42% | 1300 | pílula | "×" 38×34 |
| Cartas (modelo) | real | 900 | 18 | cinza 56% | 10000 | pílula | texto "Fechar" |
| Filtro de Oportunidades | real | 920 | 20 | azul 40% | 1300 | raio 10 | ícone 40×40 |
| `fin-modal`, RH | sintético | | 28 | azul 40% | 1300 | | |
| `hub-ds-dialog` | sintético | | 20 | azul 40% | 1300 | | |
| CNPJ | código | 640 | 12 | | 1200 | | |
| Proposta rápida (Saúde) | sintético | | 20 | azul 40% | 9990 | | |

- **Defeito:** "Nova cobrança" e o link da Central de senhas encolhem até a largura do conteúdo, com os campos espremidos, em janela de cerca de 1140 px.
- O fundo muda entre telas (branco, cinza, azul).

- [modalAccessibility.js](../src/hub/modalAccessibility.js) cobre só `.modal-backdrop`, `.fin-modal-backdrop` e `.cartas-overlay`. Ficam fora o filtro do CRM, CNPJ, Saúde e notificações. Saúde e notificações tratam o Tab por conta própria; no filtro do CRM e no CNPJ não encontrei retenção de foco.
- Confirmações e entradas usam `window.confirm` e `window.prompt` (cerca de 70 chamadas somadas; `prompt` em comentário, nome de seguradora, motivos no RH e em Vínculos), apesar de o guia definir o componente Diálogo.

## Camadas e títulos

- `z-index`: valores literais como 1200, 1400, 9990, 10000, 28000 e 2147483000 fora dos tokens. Há risco de menus (2200) abrirem atrás de modais da Saúde e de Cartas; não testado.
- Título de página com 22,5, 24 (a maioria), 30,7, 39 ou 41 px; o guia pede 30 a 44.

## Ordem sugerida

1. Botões: definir altura, raio e variantes uma vez, fazer `save-btn` e `secondary-btn` herdarem de `hub-ds-button` e apagar as redefinições por módulo.
2. Defeitos visíveis: corrigidos (ver acima).
3. Tabelas: um estilo de cabeçalho, célula e contêiner para as classes existentes.
4. Modais: uma estrutura única, `modalAccessibility` em todos e um diálogo de confirmação no lugar de `confirm` e `prompt`.
5. Raios, sombras e `z-index` literais trocados por tokens.
