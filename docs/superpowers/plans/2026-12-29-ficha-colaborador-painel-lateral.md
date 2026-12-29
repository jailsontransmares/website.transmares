# Ficha completa com painel lateral: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o PDF da ficha completa sai no desenho da versão A (painel azul à esquerda, seções e tabelas à direita).

**Architecture:** o HTML da ficha completa passa para um módulo puro, testável sem navegador. `rhDpPage.js` continua abrindo a janela e imprimindo; a ficha simplificada não muda.

**Tech Stack:** JavaScript (ES modules), HTML/CSS de impressão, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-29-ficha-colaborador-painel-lateral-design.md`

## Global Constraints

- Só a ficha completa muda. Não mexer em `supabase/functions/rh-export`, permissões, banco, botões nem na simplificada.
- Sem dependência nova. Sem foto: o painel mostra as iniciais (primeiro e último nome).
- Nenhum dado impresso hoje pode sumir. Ocultas continuam só: `id, colaborador_id, codigo, created_by, updated_by, created_at, updated_at, criado_em` (`codigo` aparece no painel como matrícula).
- Campo vazio não aparece. Seção sem registro mostra `Nenhum registro informado.`
- `checklist` e `arquivos` não são impressos (como hoje).
- Não fazer commit sem pedido do usuário.

## Review Focus

- Histórico que passa de uma página: o conteúdo não encosta na borda nem fica sob o painel; nenhuma linha é cortada ao meio.
- Cadastro quase vazio (sem vínculo, sem documentos): gera a ficha, sem `undefined` ou `null` no texto.
- Nome ou e-mail muito longo: quebra dentro do painel.
- Texto livre com `<script>` ou `&`: sai como texto.
- Coluna nova no banco, ou campo sem lugar no desenho: continua aparecendo.

---

### Task 1: Módulo da ficha completa

**Files:**
- Create: `src/hub/rhFichaColaborador.js`
- Create: `src/hub/rhFichaColaborador.test.js`
- Modify: `package.json` (script `"test:ficha": "node --test src/hub/rhFichaColaborador.test.js"`)

**Interfaces (Produces):**
- `ROTULOS_FICHA_PDF`, `valorFichaPdf(valor): string`, `rotuloFichaPdf(chave): string`: movidos sem alteração de `rhDpPage.js`.
- `calcularTempoDeCasa(admissao, desligamento, hoje: Date): string`: datas `AAAA-MM-DD`; retorno como `4 anos e 7 meses`, `1 ano`, `3 meses`, `menos de 1 mês`; `''` sem admissão.
- `renderFichaCompletaHtml(ficha, { logoUrl, hoje, escapeHtml }): string`: documento HTML inteiro, com o mesmo `<script>` de impressão da ficha atual.

- [ ] **Step 1: Escrever os testes que falham**

Usar um `escapeHtml` local no teste, `hoje = new Date(2026, 11, 29)` e uma ficha de exemplo com um registro em cada lista.

```js
test('tempo de casa', () => {
  assert.equal(calcularTempoDeCasa('2022-05-02', null, hoje), '4 anos e 7 meses');
  assert.equal(calcularTempoDeCasa('2022-05-02', '2023-05-02', hoje), '1 ano');
  assert.equal(calcularTempoDeCasa('2026-12-10', '', hoje), 'menos de 1 mês');
  assert.equal(calcularTempoDeCasa('', null, hoje), '');
});

test('nenhum valor impresso hoje se perde', () => {
  // cada string de exemplo, em colaborador, documentos, vinculo, bancarios e em cada lista,
  // incluindo campo_novo: 'VALOR-NOVO', observacoes e um item de rh_checklist_desligamento
  for (const valor of valoresEsperados) assert.ok(html.includes(valor), valor);
  assert.ok(!html.includes('ID-TECNICO'));
  assert.ok(!html.includes('[object Object]'));
});

test('ficha vazia', () => {
  const html = renderFichaCompletaHtml({ colaborador: { nome_completo: 'Ana' } }, opcoes);
  assert.ok(html.includes('Nenhum registro informado.'));
  assert.doesNotMatch(html, />\s*(undefined|null|NaN)\s*</);
});

test('escapa texto livre', () => {
  // observacoes: '<script>x</script> & y'
  assert.ok(html.includes('&lt;script&gt;x&lt;/script&gt; &amp; y'));
});

test('formata valores', () => {
  // remuneracao_valor: 4200, cpf: '00000000000', tipo do benefício: 'vale_refeicao'
  assert.match(html, /R\$\s4\.200,00/);
  assert.ok(html.includes('000.000.000-00'));
  assert.ok(html.includes('Vale refeicao'));
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:ficha`
Expected: FAIL (módulo não encontrado).

- [ ] **Step 3: Implementar o módulo**

Painel (nesta ordem): logo, iniciais, nome, `vinculo.cargo`, status.
Bloco só da primeira página, dentro da coluna do painel:
- Contato: `telefone_celular`, `email_contato`, `contato_emergencia_nome` + `contato_emergencia_telefone`.
- Vínculo: `codigo`, `vinculo.departamento`, `vinculo.gestor_responsavel`, `vinculo.data_admissao`, tempo de casa.

Seções em grade de 3 colunas: Dados pessoais (colaborador; `endereco_*` juntos em um campo "Endereço"), Documentos (`documentos`), Contrato e jornada (`vinculo`), Dados bancários (`bancarios`). Cada seção mostra todas as chaves que o painel não usou; texto com mais de 60 caracteres, `observacoes` e `descricao` ocupam a linha inteira.

| Seção | Colunas |
|---|---|
| Dependentes | nome_completo, parentesco, data_nascimento, cpf |
| Benefícios | nome, tipo, operadora_fornecedor, valor_empresa, valor_colaborador, inicio_em |
| Movimentações (linha do tempo) | data_efetivacao, tipo, titulo, descricao |
| Férias | período aquisitivo (início–fim), gozo (inicio_gozo–fim_gozo), dias_gozo, abono_pecuniario, retorno_em, status |
| Afastamentos | tipo, motivo, inicio_em, previsao_retorno_em, retorno_em, status |
| Ocorrências | data_ocorrencia, categoria, titulo, status |
| Desligamentos | tipo, comunicado_em, ultimo_dia_trabalho, competencia, status |

As chaves restantes de cada registro saem numa linha de detalhe abaixo dele (`Rótulo: valor · …`). `rh_checklist_desligamento` sai nessa linha como `item: status`, não como JSON.

Formatação: `valor_empresa`, `valor_colaborador`, `remuneracao_valor` em BRL; `cpf` e `titular_cpf` com máscara; `tipo`, `categoria`, `status`, `parentesco` sem `_` e com a primeira letra maiúscula. Fim do documento: linhas "Responsável pelo cadastro" e "Assinatura do colaborador", e "Emitida em" no topo.

CSS de impressão (cores do mockup: painel `#1F3676`, linhas `#294895`; `print-color-adjust:exact`):
- `@page{size:A4;margin:0}`
- Painel `position:fixed; top:0; left:0; bottom:0; width:56mm`: o Chrome o repete em toda página.
- Bloco de contato/vínculo `position:absolute` (só aparece na primeira).
- Conteúdo dentro de uma `<table>` com `thead` e `tfoot` vazios de 10mm: repetem em cada página e fazem a margem de cima e de baixo.
- `break-inside:avoid` em linhas de tabela, itens da linha do tempo e assinaturas; `break-after:avoid` nos títulos.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:ficha`
Expected: PASS, 5 testes.

### Task 2: Ligar na tela e conferir o PDF

**Files:**
- Modify: `src/hub/rhDpPage.js` (`criarDocumentoFichaPdf`, `renderGrupoFichaPdf`)

**Interfaces (Consumes):** tudo o que a Task 1 produz.

- [ ] **Step 1: Usar o módulo**

Para `versao === 'completa'`, devolver `renderFichaCompletaHtml(ficha, { logoUrl, hoje: new Date(), escapeHtml })`. `logoUrl` é absoluto: `new URL(base + '/assets/logo-transmares.png', window.location.origin).href`, com `base` = `'/hub'` quando o caminho começa com `/hub`, senão `''` (como em `branding.js`). Importar rótulos e formatadores do módulo e remover as cópias, o ramo `completa` e o CSS `.section-ferias-pdf`, que ficam sem uso.

- [ ] **Step 2: Testes e build**

Run: `npm run test:ficha` e `npm run build`
Expected: testes PASS; build sem erro.

- [ ] **Step 3: Conferir o PDF de verdade**

Gerar o HTML com uma ficha fictícia longa (40 férias, 20 movimentações, nome e e-mail longos) numa pasta temporária e imprimir com `chrome --headless --print-to-pdf`. Abrir o PDF.
Expected: painel em todas as páginas, contato só na primeira, nada sob o painel ou cortado, logo visível.

- [ ] **Step 4: Conferir que a simplificada não mudou**

Run: `git diff src/hub/rhDpPage.js`
Expected: nenhuma mudança no resultado do ramo `simplificada`.

## Fora deste plano

Numeração "Página X de Y" (aparece no mockup): com o painel indo até a borda, o Chrome não tem onde desenhá-la sem biblioteca.
