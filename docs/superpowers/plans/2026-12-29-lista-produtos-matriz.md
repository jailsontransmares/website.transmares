# Lista de produtos em matriz: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Exibir a Lista de produtos em matriz por grupo, com edição e inclusão de produtos, modelos, validades e grupos.

**Architecture:** A lógica sai do `app.js` para um módulo puro (matriz, rascunho, validação) e um módulo de HTML. O banco ganha uma única função, que grava o grupo numa transação reaproveitando as funções atuais.

**Tech Stack:** JavaScript ES modules, Vite, Supabase (Postgres), `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-29-lista-produtos-matriz-design.md`

## Global Constraints
- Textos em português. Preços lado a lado, rótulos "Padrão" e "Com desconto", nunca riscados.
- Permissão `painel_ar.produtos` / `update` para editar, incluir e criar grupo, na tela e no banco.
- Limites: descrição 300, SKU 100 caracteres, até 200 produtos por gravação.
- Todo texto de produto passa por `escapeHtml` / `escapeAttr`.
- Cores e medidas vêm das variáveis `--hub-ds-*` (tema claro e escuro). Classes novas com prefixo `ar-matriz-`.
- Há alterações de outro trabalho no branch `hub` (`package.json`, `rhDpPage.js`, ficha do colaborador). Faça `git add` só dos arquivos da tarefa e não altere `package.json`.
- **O único projeto Supabase é o de produção (`website.production`).** Nada é executado nele, nem com rollback, sem o "sim" do usuário.

## Review Focus
1. Produto ativo sem modelo ou validade (os criados pelo "Adicionar" atual): aparece em "Sem classificação", nunca some. Tarefa 1.
2. Busca ou filtro ativos ao clicar em Editar: o rascunho traz o grupo inteiro. Tarefa 4.
3. Alterações não salvas ao cancelar, editar outro grupo ou criar grupo: pede confirmação. Tarefa 4.
4. Duas linhas renomeadas para o mesmo modelo + mídia: erro claro, nada é gravado. Tarefa 1.
5. Grupo com 4 ou mais validades: o cartão ocupa a linha toda, sem cortar preços. Tarefa 3.

---

### Task 1: Regras da matriz

**Files:**
- Create: `src/hub/arProdutosMatriz.js`
- Test: `src/hub/arProdutosMatriz.test.js`

**Interfaces (Produces):**
- `parseValor(texto): number|null|NaN` (mover o corpo de `parseValorEdicaoProdutoGrupoAr`, `app.js:12781`)
- `mesesDaValidade(texto): number|null`
- `montarMatriz(produtos): { validades: string[], linhas: Linha[], semClassificacao: Produto[] }`, com `Linha = { chave, modelo, midia, celulas: { [validade]: Produto[] } }`
- `criarRascunho({ nome, produtos, novo }): Rascunho`, com `Rascunho = { nome, novo, ac, grupoComDesconto, grupoSemDesconto, validades, linhas, semClassificacao }`. Cada item de célula é `{ id: string|null, descricao_comercial, product_id, preco_com_desconto, preco_sem_desconto }` (preços em texto `1.234,56`). Itens sem classificação têm também `modelo`, `midia`, `validade`.
- `contarAlteracoes(original: Rascunho, atual: Rascunho): number`
- `montarPayload(original, atual, { produtos, grupos }): { erro: string, grupo, novo, atualizar: object[], criar: object[] }`

- [ ] **Step 1: Escrever os testes**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { mesesDaValidade, montarMatriz, criarRascunho, contarAlteracoes, montarPayload } from './arProdutosMatriz.js';

const p = (id, midia, validade, extra = {}) => ({
  id, modelo: 'A3', midia, validade, ac: 'AC X', tipo_certificado: 'e-CPF',
  descricao_comercial: `Produto ${id}`, product_id: `SKU-${id}`,
  preco_com_desconto: 100, preco_sem_desconto: 120, ...extra
});
const ctx = produtos => ({ produtos, grupos: ['e-CPF'] });

test('ordena validades por duração', () => {
  assert.deepEqual(['30 meses', '1 ano', '2 anos', '18 meses'].map(mesesDaValidade), [30, 12, 24, 18]);
  const m = montarMatriz([p('1', 'Token', '30 meses'), p('2', 'Token', '1 ano'), p('3', 'Token', '18 meses')]);
  assert.deepEqual(m.validades, ['1 ano', '18 meses', '30 meses']);
  assert.equal(m.linhas.length, 1);
});

test('separa produtos sem modelo ou validade', () => {
  const m = montarMatriz([p('1', 'Token', '1 ano'), p('2', '', '', { modelo: null })]);
  assert.deepEqual(m.semClassificacao.map(x => x.id), ['2']);
});

test('dois produtos na mesma posição ficam empilhados', () => {
  const m = montarMatriz([p('1', 'Token', '1 ano'), p('2', 'Token', '1 ano')]);
  assert.equal(m.linhas[0].celulas['1 ano'].length, 2);
});

test('renomear a mídia da linha atualiza todos os produtos dela', () => {
  const produtos = [p('1', 'Token', '1 ano'), p('2', 'Token', '2 anos')];
  const original = criarRascunho({ nome: 'e-CPF', produtos });
  const atual = structuredClone(original);
  atual.linhas[0].midia = 'Token USB';
  const r = montarPayload(original, atual, ctx(produtos));
  assert.equal(r.erro, '');
  assert.deepEqual(r.atualizar.map(x => x.midia), ['Token USB', 'Token USB']);
  assert.equal(contarAlteracoes(original, atual), 1);
});

test('recusa combinação repetida', () => {
  const produtos = [p('1', 'Token', '1 ano'), p('2', 'Cartão', '1 ano')];
  const original = criarRascunho({ nome: 'e-CPF', produtos });
  const atual = structuredClone(original);
  atual.linhas.find(l => l.midia === 'Cartão').midia = 'Token';
  assert.match(montarPayload(original, atual, ctx(produtos)).erro, /mesm[oa]/i);
});

test('recusa grupo novo com nome existente ou sem produto', () => {
  const vazio = criarRascunho({ nome: 'E-CPF', produtos: [], novo: true });
  assert.match(montarPayload(vazio, vazio, ctx([])).erro, /já existe/i);
  const outro = { ...vazio, nome: 'MEI', ac: 'AC X' };
  assert.match(montarPayload(outro, outro, ctx([])).erro, /ao menos um produto/i);
});
```

Acrescentar testes de: desconto maior que o padrão, SKU repetido (no grupo e em outro grupo), descrição ou SKU vazios, produto novo em célula vazia indo para `criar` com `modelo`, `midia`, `validade`, `ac`, `grupo_com_desconto`, `grupo_sem_desconto`.

- [ ] **Step 2:** `node --test src/hub/arProdutosMatriz.test.js` deve falhar (módulo inexistente).
- [ ] **Step 3:** Implementar. Chave de linha e comparações ignoram caixa e acentos. Célula nova sem nenhum campo preenchido é ignorada. Linha ou validade sem produto não é gravada. Mensagens de preço, SKU e descrição copiadas de `validarEdicaoGrupoProdutosAr` (`app.js:12825`).
- [ ] **Step 4:** Rodar de novo: todos passam.
- [ ] **Step 5:** Commit `Adiciona as regras da matriz de produtos`.

---

### Task 2: Gravação atômica do grupo

**Files:**
- Create: `supabase/migrations/20261229191537_ar_salvar_grupo_produtos.sql`
- Create: `supabase/tests/ar_salvar_grupo_produtos.sql`
- Modify: `src/hub/services/arService.js`, `src/hub/api.js` (perto da linha 231)

**Interfaces (Produces):**
- SQL `ar_salvar_grupo_produtos(p_grupo text, p_novo boolean, p_atualizar jsonb default '[]', p_criar jsonb default '[]') returns jsonb` → `{ grupo, total, produtos }`
- `salvarGrupoProdutosAR({ grupo, novo, atualizar, criar })` e ação de API `saveArProductGroup`

- [ ] **Step 1:** Escrever o teste SQL: `begin;` … `rollback;`, com blocos `do $$` e `assert` para: (a) criar grupo `TESTE-PLANO` com 2 produtos grava modelo, mídia e validade; (b) SKU repetido no segundo item não grava nem o primeiro; (c) `p_novo = true` com nome existente falha; (d) combinação repetida falha; (e) usuário sem permissão falha.
- [ ] **Step 2:** Escrever a função, `security invoker`, `set search_path = public`, com os mesmos `revoke`/`grant` das funções atuais. Ordem:
  1. Checar `app_tem_permissao('painel_ar.produtos','update')`.
  2. Se `p_novo`, recusar nome existente (`lower(btrim(...))`) e `p_criar` vazio.
  3. Se `p_atualizar` não for vazio, chamar `ar_atualizar_produtos_grupo` e depois atualizar `modelo`, `midia`, `validade` pelas chaves presentes no item.
  4. Para cada item de `p_criar`, chamar `ar_criar_produto` e depois atualizar `modelo`, `midia`, `validade`, `grupo_com_desconto`, `grupo_sem_desconto`, `url_base`. Valor nulo herda o do grupo quando há um único valor distinto.
  5. Recusar combinação grupo + modelo + mídia + validade + AC repetida entre ativos.
- [ ] **Step 3:** **Pedir autorização ao usuário** e rodar no banco a migração seguida do teste, tudo dentro de `begin; … rollback;`. Esperado: nenhum `assert` falha. Conferir depois que `TESTE-PLANO` não existe.
- [ ] **Step 4:** **Pedir autorização** e aplicar a migração. Rodar os avisos de segurança do Supabase: nenhum novo.
- [ ] **Step 5:** Acrescentar o serviço e a ação de API, no padrão de `atualizarProdutosGrupoAR`.
- [ ] **Step 6:** Commit `Adiciona a gravação atômica de grupo de produtos`.

---

### Task 3: Consulta em matriz

**Files:**
- Create: `src/hub/arProdutosMatrizView.js`, `src/hub/arProdutosMatriz.css`
- Test: `src/hub/arProdutosMatrizView.test.js`
- Modify: `src/hub/app.js` (`renderListaProdutosAr` 12284, `renderTabelaProdutosAr` 12383, `atualizarListaProdutosDomAr` 13757, import junto ao de `produtosVidro.css`)

**Interfaces:**
- Consumes: `montarMatriz`
- Produces: `renderCartaoGrupo({ nome, produtos, selecionados: Set<string>, podeEditar, bloqueado }, { escapeHtml, escapeAttr, moeda }): string`

- [ ] **Step 1:** Testes do HTML: contém "Padrão" e "Com desconto" e nenhum `<s>`; preço nulo vira `--`; checkbox mantém `data-produto-id`; `title` traz descrição e SKU; `<img>` na descrição sai escapado; 4 validades recebem a classe `ar-matriz-card-larga`; `podeEditar: false` não traz o botão Editar.
- [ ] **Step 2:** Rodar `node --test src/hub/arProdutosMatrizView.test.js`: falha.
- [ ] **Step 3:** Implementar e ligar no `app.js`. Chips de grupo acima dos cartões alimentam `state.ar.listaGrupos` (o mesmo estado do menu de filtros). Grade de 2 colunas, 1 abaixo de 1280 px. Seleção continua usando `alternarProdutoListaSelecionadoAr` e a barra `hub-ds-selection`.
- [ ] **Step 4:** Testes passam e `npm run build` conclui.
- [ ] **Step 5:** Commit `Exibe a lista de produtos em matriz`.

---

### Task 4: Edição, novos modelos e novos grupos

**Files:**
- Modify: `src/hub/arProdutosMatrizView.js`, `src/hub/arProdutosMatriz.css`, `src/hub/app.js`
- Test: `src/hub/arProdutosMatrizView.test.js`

**Interfaces:**
- Consumes: `criarRascunho`, `contarAlteracoes`, `montarPayload`, ação `saveArProductGroup`
- Produces: `renderCartaoEdicao(rascunho, { alteracoes, salvando, opcoes: { modelos, midias, validades, acs } }, helpers): string`; estado `state.ar.edicaoMatriz = { original, rascunho, salvando }`

- [ ] **Step 1:** Testes: rótulo de linha é editável (modelo e mídia com `datalist`); célula vazia tem "Adicionar produto"; há "Adicionar modelo" e "Adicionar validade"; grupo novo mostra nome, AC e os dois códigos de link; Salvar desabilitado sem alterações; produto sem classificação mostra modelo, mídia e validade.
- [ ] **Step 2:** Rodar: falha.
- [ ] **Step 3:** Implementar. Rascunho criado de `state.ar.produtos` (grupo inteiro, não o filtrado). Outros cartões bloqueados. Digitar atualiza o estado e o contador sem redesenhar o cartão (não perder o foco). "Novo grupo" fica na barra, só com permissão e status "Ativos". Manter as confirmações de descarte e de troca de SKU (`app.js:12704` e `salvarEdicaoGrupoProdutosAr`). Após salvar, mesclar `produtos` devolvidos em `state.ar.produtos`. Em erro, manter o rascunho e mostrar a mensagem.
- [ ] **Step 4:** Testes passam e `npm run build` conclui.
- [ ] **Step 5:** Commit `Permite editar e incluir modelos e grupos na matriz`.

---

### Task 5: Limpeza e conferência na tela

**Files:**
- Modify: `src/hub/app.js`, `src/hub/style.css`, `src/hub/produtosVidro.css`

- [ ] **Step 1:** Remover o que ficou sem uso: redimensionamento de colunas, "Expandir todos", linha de novo produto, edição antiga e o CSS `.ar-products-*` correspondente. Conferir cada nome com busca antes de apagar; a barra, os filtros e o modal continuam.
- [ ] **Step 2:** `node --test src/hub/arProdutosMatriz.test.js src/hub/arProdutosMatrizView.test.js` passa; `npm run build` conclui.
- [ ] **Step 3:** `npm run dev`, o usuário entra na conta, e conferir em `/painel-ar#produtos`: busca, filtros, ativos e inativos, seleção, visualização para cliente, tema escuro, 1440 px e 1024 px. Abrir a edição e cancelar. **Não salvar nada sem o usuário pedir: os dados são de produção.**
- [ ] **Step 4:** Commit `Remove a tabela antiga de produtos`.
