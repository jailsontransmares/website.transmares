# Design System Global do HUB Transmares

O padrão Vidro reúne os estilos da Home e dos três modelos operacionais aprovados. O [catálogo interativo](hub-design-system.html) usa a mesma folha de estilos distribuída no HUB e oferece exemplos nos temas claro e escuro.

## Fundamentos

A fonte de referência é [design-system.css](../src/hub/design-system.css). As variáveis `--hub-ds-*` centralizam cores, fontes, espaçamentos, raios, sombras e efeitos do Vidro. O tema existente do HUB aplica o modo escuro com `body.dark`.

| Fundação | Uso |
| --- | --- |
| Fundo e ondas | Fundo integral nas entradas. Nas telas operacionais, uma camada suave deixa o conteúdo em primeiro plano. |
| Superfície | Cards translúcidos na entrada. Painéis mais opacos em tabelas, formulários e áreas de leitura. |
| Tipografia | Fonte do sistema, título de página entre 30 e 44 px nas telas operacionais e texto de 15 px. |
| Cores de ação | Azul para ação principal, foco e seleção. Texto ou ícone acompanha estados transmitidos por cor. |
| Cores de status | Verde para sucesso ou ativo, âmbar para atenção, vermelho para erro e cinza para inativo ou arquivado. Usar os nomes e estados já definidos pelo módulo. |
| Tema e contraste | Usar o par de cores de texto e fundo de cada estado. Superfícies sólidas continuam disponíveis sem suporte ao desfoque. |

Quando o campo fica dentro de uma caixa com ícone, o foco aparece só na caixa. As caixas estão listadas junto da regra `.hub-ds :focus-visible` em [design-system.css](../src/hub/design-system.css); uma caixa nova precisa entrar nas duas listas.

## Modelos de página

| Modelo | Composição | Referência |
| --- | --- | --- |
| Entrada | Cabeçalho, caminho da página, menu em cápsula, título, busca local e cards com apenas os nomes. Três colunas em desktop e duas até 700 px. | [Modelo de entrada](https://p.superdesign.dev/draft/2883bfca-b6f2-47f4-acf7-28edea58ae53). Aplicado na Home do HUB. |
| Fluxo operacional | Título alinhado à esquerda, painéis com rótulos explícitos e estados de carregamento, erro e vazio. O fluxo vira uma coluna até 700 px. | [Gerar links](https://p.superdesign.dev/draft/cfde5c94-b31b-425c-86f8-2425d537442d) |
| Lista operacional | Busca, filtros e ação principal acima da tabela. A rolagem horizontal pertence à tabela. Status inclui texto e ações têm nomes acessíveis. | [Parceiros de indicação](https://p.superdesign.dev/draft/7b2f0a24-6108-4ae6-859f-ae1e849d025b) |
| Formulário aberto | Título, seções identificadas, campos com rótulos, mensagens junto aos campos e ações no rodapé. Usa uma coluna até 400 px. | [Adicionar parceiro](https://p.superdesign.dev/draft/dd91bac5-c049-46e8-98ad-29787d59b07c) |
| Diálogo | Janela curta para confirmação ou ação contextual, com título acessível e retorno de foco ao controle que abriu a janela. | [Diálogo no catálogo](hub-design-system.html#cadastro) |

## Aplicação no código

1. Use `.hub-ds` como escopo de uma tela que adote o novo layout. Dentro dela, use `.hub-ds-shell` para a largura operacional e `.hub-ds-panel` para agrupar conteúdo. A Home já usa as variáveis em `homeVidro.css`.
2. Reutilize o cabeçalho, marca, conta, notificações, mural e menu completo do layout compartilhado. A Home usa a mesma cápsula global dos módulos, com submenus em cascata conforme as permissões. A grade da Home usa os cards autorizados na ordem da sessão. Gerar links, Lista de produtos, Validações e Parceiros de indicação mantêm suas cápsulas próprias. O Painel AR não tem tela de entrada: a rota do módulo abre a primeira aba liberada ao perfil. Nessas telas, o botão de grade abre a navegação global. Na Home, a busca filtra somente os cards. Selecionar Início limpa o filtro.
3. Aplique as classes de apresentação aos controles existentes, mantendo atributos, rotas, eventos e permissões. Use `.hub-ds-field` e `.hub-ds-input` para campos. Use `.hub-ds-button` e a variação `--primary` para a ação principal.
4. Reutilize [tabela](../src/hub/hubDataTable.js), [paginação](../src/hub/hubPagination.js), [menu de ações](../src/hub/actionMenuPortal.js), [status](../src/hub/statusIndicators.js) e [mensagens](../src/hub/hubToast.js). Nas telas existentes, mantenha o [controle de foco dos modais](../src/hub/modalAccessibility.js). As classes do Design System cuidam da aparência.
5. Confira os temas claro e escuro, a largura de 360 px, o foco por teclado, o zoom e os estados de carregamento, vazio, busca sem resultado e erro. Valide os destinos com perfis de acesso distintos.

As telas e subtelas do CRM 2.0 no Painel AR (Oportunidades, Cadastro de pessoas físicas, jurídicas e vínculos, Pedidos, Comunicação e Automações) usam o mesmo layout operacional, com a cápsula do Painel AR. O arquivo [crm2Vidro.css](../src/hub/crm2Vidro.css) converte as variáveis legadas do módulo para os tokens `--hub-ds-*` e aplica painéis, botões, campos, abas em cápsula, tabelas, status e diálogos do Design System, inclusive nos modais movidos para fora da tela.

O catálogo contém dados de demonstração e pode ser aberto diretamente no navegador. As telas de Gerar links e Parceiros de indicação, incluindo Adicionar, Visualizar e Editar, usam a estrutura operacional e os estilos de [vidroOperational.css](../src/hub/vidroOperational.css). Os modelos do Superdesign continuam disponíveis como referência visual.

## Largura das páginas

Use a largura disponível com margens de 28 px por lado, ou 12 px em telas de até 700 px. Aplique a margem uma única vez no contêiner externo. Tabelas, painéis e formulários de página ocupam a largura interna. Modais, busca e login mantêm suas dimensões próprias.

O cabeçalho global tem altura de 85 px no desktop e 68 px até 700 px. Use o componente compartilhado renderCabecalhoVidro e a classe .hub-ds-nav para a cápsula de navegação.

No caminho da página, apenas HUB recebe destaque em caixa alta. Os links intermediários seguem o tamanho, peso e espaçamento da etapa atual e mantêm a capitalização do nome de cada módulo.

## Listas compactas

Use as Validações do Painel AR como referência. A classe .hub-ds-compact-table delimita a rolagem. Use .hub-ds-compact-head para o cabeçalho fixo e .hub-ds-compact-row para linhas de no mínimo 40 px. Configure --hub-ds-columns para alinhar o cabeçalho com as linhas. Mantenha valores monetários alinhados à direita e identifique os valores quando as colunas forem empilhadas.

Use .hub-ds-group para agrupar um details.hub-ds-group-items e suas ações em .hub-ds-group-actions. Inclua a quantidade de resultados em .hub-ds-count. Exiba .hub-ds-selection apenas com itens selecionados, respeitando as permissões de cada ação. A seleção geral afeta os resultados filtrados, inclusive grupos recolhidos.

## Escalas e tokens

Use os tokens abaixo em vez de valores soltos. Os nomes anteriores (`--hub-ds-control-radius`, `--hub-ds-panel-radius`, `--hub-ds-card-radius`, `--hub-ds-nav-radius` e `--hub-ds-panel-shadow`) continuam funcionando como apelidos destas escalas.

| Grupo | Tokens |
| --- | --- |
| Raio | `--hub-ds-radius-xs` 6, `-sm` 10, `-md` 14, `-lg` 20, `-xl` 28 e `-pill`. Controles usam `sm`, tabelas e listas usam `md`, painéis e menus usam `lg`, e cards de entrada usam `xl`. |
| Tipografia | `--hub-ds-text-caption` 12, `-label` 13, `-control` 14, `-body` 15, `-heading` 18, `-title-s` 24, `-title` 32 e `-display` 44. |
| Elevação | `--hub-ds-shadow-raised` para itens selecionados, `-overlay` para painéis e `-floating` para menus, diálogos e barras fixas. |
| Vidro | `--hub-ds-glass-subtle` e `--hub-ds-glass-strong`. Com a preferência de reduzir transparência, cards e cápsulas usam fundo sólido. |
| Movimento | `--hub-ds-duration-fast` 120 ms, `-base` 200 ms, `-slow` 320 ms, `--hub-ds-ease` e o atalho `--hub-ds-transition`. Com a preferência de reduzir movimento, as transições são desligadas. |
| Status | Sucesso, atenção, erro, informação (`--hub-ds-info-*`) e neutro. Todo `.hub-ds-status` exibe um ponto antes do texto. |
| Espaçamento | `--hub-ds-space-0` 2, `-1` 4, `-2` 8, `-3` 12, `-4` 16, `-20` 20, `-5` 24 e `-6` 32. Use em `padding`, `margin` e `gap`. Valores de 1 px e reservas de layout acima de 34 px podem ficar em px. A escala é uma escolha nossa: a HIG da Apple não define uma. |
| Peso | `--hub-ds-weight-regular` 400, `-medium` 500, `-semibold` 600, `-bold` 700 e `-heavy` 800. |
| Camadas | `--hub-ds-layer-modal` 1300, `-dropdown` 2200, `-tooltip` 3000, `-menu` 9999 e `-toast` 2147483001. Empilhamento local, dentro de um componente, usa números pequenos. |
| Nomes de classe | Botão novo usa `.hub-ds-button`. Em classe nova, manter o prefixo que o módulo já usa e terminar em `-button`, não em `-btn`. |

Os botões são definidos uma única vez no fim de `design-system.css`, para `.hub-ds-button`, `.save-btn`, `.secondary-btn`, `.add-small-btn` e `.icon-btn`: 36 px no computador e 44 px no toque ou até 700 px, raio 10 e uma fonte. O papel (principal, secundário, destrutivo, discreto) muda o estilo, nunca o tamanho (HIG, Buttons). Não redefina tamanho, raio ou fonte no CSS do módulo.

Os botões têm as variações `--primary`, `--danger`, `--ghost` e o modificador `--sm` (fonte menor, mesma altura). Use `aria-busy="true"` para exibir o indicador de carregamento.

Botões só com ícone somam `.hub-ds-icon-button` e precisam de `aria-label`. Campos com `disabled` ficam esmaecidos automaticamente.

Use a cor principal configurada pela empresa (`--cor-principal`) apenas onde o módulo já depende dela, como no RH. Nos demais casos, use `--hub-ds-accent`.

## Matriz de produtos

Consulta e edição da Lista de produtos do Painel AR: um cartão por grupo, com linhas por modelo e mídia e colunas por validade. O HTML vem de [arProdutosMatrizView.js](../src/hub/arProdutosMatrizView.js), o estilo de [arProdutosMatriz.css](../src/hub/arProdutosMatriz.css) e a barra da lista de [produtosVidro.css](../src/hub/produtosVidro.css).

### Componentes

| Componente | Classe | Variações | Estados | Acessibilidade |
| --- | --- | --- | --- | --- |
| Cartão de grupo | `.ar-matriz-card` | `-larga` com 4 validades ou mais; `-edicao` com borda de destaque | Botão Editar desabilitado enquanto outro grupo está em edição | Tabela nomeada pelo grupo, com `th scope` em colunas e linhas |
| Célula de produto | `.ar-matriz-opcao` | Com descrição, na lista "Sem classificação" | Normal, hover, marcada, foco, desabilitada | A célula é o `label` de uma caixa oculta. O rótulo lê a descrição e os dois preços. O SKU aparece só na edição. Espaço marca e desmarca |
| Célula vazia | `.ar-matriz-vazia` | Nenhuma | Não interativa | O traço é oculto e o leitor de tela lê "Sem produto" |
| Campo de edição | `.ar-matriz-campo` sobre `.hub-ds-input` | Texto e seletor de AC | Normal, foco, alterado (fundo de atenção e negrito), desabilitado durante a gravação | Todo campo tem rótulo visível ou `aria-label` |
| Adicionar produto | `.ar-matriz-adicionar` | Nenhuma | Normal, hover, foco, desabilitado | Botão com texto |
| Contador de alterações | `.ar-matriz-contador` | Singular e plural | Oculto sem alterações | `role="status"` |
| Erro da gravação | `.ar-matriz-erro` | Nenhuma | Aparece só com erro que não aponta um campo, como a falha do servidor | `role="alert"`. O foco volta para Salvar |
| Erro no campo | `.ar-matriz-erro-campo` | Nenhuma | Aparece abaixo do campo, com borda de erro, e some quando o campo é corrigido | `aria-invalid`, `aria-describedby` e `role="alert"`. Ao salvar, o campo recebe o foco |
| Menu de filtros | `.ar-products-filter-dropdown` | Status e AC, em `.hub-ds-field`. Os grupos ficam nos botões acima da matriz | Aberto, fechado; o botão do filtro muda de cor com filtro ativo | `role="dialog"` com rótulo. Abre com foco em Status, fecha com Esc, Concluir ou clique fora. Esc e Concluir devolvem o foco ao botão. Os filtros valem na hora |

### Como usar

| Faça | Evite |
| --- | --- |
| Deixe o tamanho dos botões com o Design System; botão só com ícone soma `.hub-ds-icon-button` e leva `aria-label` | Redefinir altura, raio ou fonte de botão no CSS do módulo |
| Passe todo texto por `escapeHtml` ou `escapeAttr`, como a função de HTML já faz | Montar o cartão fora de `renderCartaoGrupo` e `renderCartaoEdicao` |
| Destaque a alteração com `.ar-matriz-alterado` e texto no contador | Indicar estado só por cor |

### Nomes e medidas

- `ar-matriz-*` é o conteúdo da matriz. `ar-products-*` é o prefixo já usado na barra e nos modais da lista, e é mantido. `hub-vidro-produtos` é o escopo da tela, como nas demais telas Vidro.
- Larguras mínimas das colunas e alturas das células são medidas de layout acima de 34 px e ficam em px.
- A matriz passa a uma coluna quando a área tem menos de 1500 px. A barra quebra a busca em 1000 px e as ações em 900 px.
- Na edição, com área menor que 700 px, a tabela empilha um bloco por modelo, com o nome de cada validade sobre a célula.
- A edição não deixa o foco solto: remover linha ou coluna leva ao vizinho ou ao botão de incluir; salvar e cancelar voltam ao Editar do grupo.
- Em edição, o cabeçalho do cartão fica fixo abaixo do cabeçalho do HUB. Acima de 700 px a tabela rola dentro do cartão, com os nomes das colunas fixos.
- Campos e Remover seguem a altura dos botões (36 px, 44 px no toque). Os campos usam 15 px de fonte e 16 px no toque, para o iPhone não ampliar a tela.
- Confirmações usam `confirmarHub` ([hubConfirmDialog.js](../src/hub/hubConfirmDialog.js)) sobre `.hub-ds-dialog`, no lugar de `window.confirm`; o aviso ao fechar a aba continua sendo o do navegador. Salvar usa `aria-busy="true"` durante a gravação.

```js
renderCartaoGrupo(
  { nome: grupo.nome, produtos: grupo.produtos, selecionados, podeEditar, bloqueado },
  { escapeHtml, escapeAttr, moeda: formatarMoedaProdutoAr }
);
```
