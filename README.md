# Hub Nacional

Painel para acompanhar feeds nacionais em uma interface moderna, com abas por fonte, busca, status de saude e links diretos para as materias.

## Feeds monitorados

- Estadao: `https://www.estadao.com.br/arc/outboundfeeds/rss/?outputType=xml`
- Estadao noticias recentes: `https://www.estadao.com.br/sitemaps/auto/mes-atual/sitemap-news.xml`
- Folha de S.Paulo: `https://feeds.folha.uol.com.br/emcimadahora/rss091.xml`
- Metropoles: `https://www.metropoles.com/ultimas-noticias/feed`
- Reinaldo Azevedo: `https://www.metropoles.com/colunas/reinaldo-azevedo/feed`
- Fabia Oliveira: `https://www.metropoles.com/colunas/fabia-oliveira/feed`
- UOL Noticias: `https://rss.uol.com.br/feed/noticias.xml`
- O Globo: `https://oglobo.globo.com/ultimas-noticias/`
- Lauro Jardim: `https://oglobo.globo.com/blogs/lauro-jardim/`
- Guga Chacra: `https://oglobo.globo.com/blogs/guga-chacra/`
- Malu Gaspar: `https://oglobo.globo.com/blogs/malu-gaspar/`

## Atualizacao robusta

O botao de atualizar chama a API com `force`, sem cache do navegador. A API usa `no-store`, timeout, retries por fonte e URLs alternativas quando disponiveis. Se uma leitura falhar no navegador, a ultima resposta boa fica salva localmente para o painel continuar utilizavel.

O estado de leitura tambem fica no navegador: ao marcar tudo como lido, somente links novos que aparecerem nos proximos refreshes voltam como novos.

## Rodar localmente

```bash
npm install
npm run local
```

Depois abra `http://localhost:3000`.
