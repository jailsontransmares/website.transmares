# HUB Transmares

Painel operacional da Transmares Corretora de Seguros.

## Estrutura

- `hub/index.html`: entrada da aplicação
- `src/hub/style.css`: estilos do Hub/Painel
- `src/hub/app.js`: aplicação principal do Hub/Painel

## Hub — Subdomínio próprio

O Painel Operacional TRS é publicado como aplicação estática:

- `https://hub.transmares.com.br`

Build exclusivo do Hub:

- `npm run build:hub`
- diretório de publicação: `dist-hub`

Configuração recomendada no Render:

- Tipo: Static Site
- Build Command: `npm ci && npm run build:hub`
- Publish Directory: `dist-hub`
- Rewrite SPA: `/*` para `/index.html`

O build do Hub usa `vite.hub.config.js`, publica os assets de `public/hub` na raiz do serviço e mantém o painel funcionando tanto em `/hub/` quanto na raiz do subdomínio.


## Fase 9 — Vite + Supabase

Projeto migrado para Vite Vanilla na raiz do repositório.

- `npm run dev`: ambiente local.
- `npm run build`: validação do build (CI).
- `npm run build:hub`: build exclusivo do Hub para `dist-hub`.
- `npm run preview`: prévia local do build.
- `src/hub/supabaseClient.js`: cliente Supabase via variáveis de ambiente.
- `src/hub/services/arService.js`: leitura de `produtos_ar`, `parceiros` e geração inicial de links AR.
- `src/hub/api.js`: camada de dados do Hub com Supabase e fallback temporário do Apps Script legado.
- `backup/fase-vite-supabase-original`: cópia dos arquivos antes desta fase.

Limpeza desta versão:

- Os arquivos duplicados antigos fora de `backup/` foram removidos.
- Assets públicos finais ficaram em `public/`.
- Código fonte editável ficou em `src/`.
- A pasta `backup/` foi preservada integralmente.

Configure as variáveis no serviço que publicar o Hub:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_LEGACY_APPS_SCRIPT_URL` temporariamente, enquanto os módulos antigos ainda não forem migrados.
