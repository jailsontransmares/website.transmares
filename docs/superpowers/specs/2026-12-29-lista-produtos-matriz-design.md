# Lista de produtos em matriz (opção B): desenho

## Objetivo
Trocar a tabela da Lista de produtos (Painel AR) por cartões por grupo, em matriz modelo × validade, para comparar preços e montar a seleção do cliente. A edição do cartão permite editar e incluir modelos, e a tela permite incluir grupos.

Referências visuais aprovadas: `docs/mockups/lista-produtos/alternativa-B-precos-lado-a-lado.png` e `alternativa-B-edicao.png`.

## Abordagens consideradas
- **A, grupos na lateral e tabela:** próxima da atual, comporta SKU e AC, compara pior.
- **B, matriz por validade (escolhida):** compara melhor; SKU e AC saem da visão de consulta.

## Como os dados são hoje (consulta de 29/12/2026)
- Não há cadastro de grupos: o grupo é o campo `tipo_certificado` do produto.
- "Modelo" do esboço é a dupla `modelo` (A1, A3) + `midia` (Token, Cartão, Sem mídia, ...).
- Validades em uso: 1 ano, 18 meses, 2 anos, 30 meses.
- Cada grupo tem uma AC. Não há dois produtos ativos com a mesma combinação.
- O "Adicionar" atual não grava modelo, mídia, validade nem códigos de link.

## Comportamento
- **Linhas:** modelo + mídia. **Colunas:** as validades que o grupo tem, em ordem de duração.
- **Célula:** caixa de seleção, "Padrão" e "Com desconto" lado a lado, sem risco. Sem desconto: `--`. Descrição e SKU no título e no rótulo acessível.
- **Sem modelo ou validade:** o produto aparece numa lista "Sem classificação" no cartão e pode ser classificado na edição.
- **Edição:** o cartão ocupa a largura toda. Editam-se descrição, preços, SKU, modelo e mídia da linha. Dá para incluir produto em célula vazia, linha de modelo e coluna de validade. Um único Salvar grava tudo ou nada.
- **Novo grupo:** botão "Novo grupo" abre um cartão vazio em edição, com nome, AC e códigos de grupo do link (opcionais).
- **Mantido:** busca, filtros, ordem A–Z, seleção, visualizar para cliente, inativar e reativar, permissão `painel_ar.produtos`. Inativos são só leitura.
- **Sai:** redimensionar colunas e "Expandir todos".

## Decisões tomadas por mim (confirme)
1. Grupo e modelo existem só quando têm ao menos um produto. Não há tabela nova.
2. Renomear grupo e excluir grupo ou modelo ficam fora do escopo.
3. Produto novo em grupo existente herda os códigos de link e a URL quando o grupo tem um único valor.
4. Não se permite duas vezes a mesma combinação grupo + modelo + mídia + validade + AC entre ativos.

## Fora do escopo, mas observado
CTe, e-PJ e OAB não têm `grupo_com_desconto`, e o link com desconto deles sai sem o parâmetro `grupo`. Isso já acontece hoje; vale conferir com quem cuida dos links.
