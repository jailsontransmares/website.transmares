# Ficha completa do colaborador: painel lateral (versão A)

## Objetivo
Deixar o PDF da ficha completa mais fácil de ler: identificar a pessoa e achar o contato num relance, com o histórico em tabelas.

## Escopo
- Muda só a disposição da **ficha completa** (`criarDocumentoFichaPdf` em `src/hub/rhDpPage.js`).
- Não muda: a ficha simplificada, os dados buscados (`rh-export`), as permissões, o banco e os botões da tela.
- Fora: cadastro ou upload de foto (o painel mostra as iniciais).

## Disposição (conforme o mockup aprovado)
- **Painel azul à esquerda:** logo, iniciais, nome, cargo, status; na primeira página, também contato (celular, e-mail, emergência) e vínculo (matrícula, setor, gestor, admissão, tempo de casa). Nas demais páginas, só logo, iniciais, nome, cargo e status.
- **Página 1:** dados pessoais (com endereço), documentos, contrato e jornada, dados bancários.
- **Depois:** dependentes, benefícios, férias, afastamentos e ocorrências em tabelas; movimentações em linha do tempo; desligamentos em tabela; assinaturas no fim.

## Regras
- Nenhum dado que a ficha completa imprime hoje pode sumir. Campo sem lugar no desenho entra na seção a que pertence; textos longos (observações, descrições) ocupam a largura toda.
- Campo vazio não aparece. Seção sem registro mostra "Nenhum registro informado".
- "Tempo de casa" é calculado da admissão até hoje, ou até o desligamento.
- Histórico longo continua em novas páginas, sem cortar linha ao meio.

## Abordagens
1. **HTML e impressão do navegador, como hoje (escolhida):** sem dependência nova; a paginação depende do navegador.
2. **Gerar o PDF com uma biblioteca (ex.: jsPDF):** controle exato de página, mas exige dependência nova e reescrever o desenho.
3. **Gerar o PDF no servidor:** resultado igual em qualquer máquina, mas é bem mais trabalho e exige publicar a função.

## A cargo de quem implementar
Como repetir o painel nas páginas seguintes, numeração de páginas e divisão do código.
