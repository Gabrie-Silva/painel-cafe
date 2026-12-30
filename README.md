# Painel do café arábica

Site estático com os dados do mercado de café arábica (preços, balanço USDA, estoques ICE, fundos CFTC, exportações, clima, margens do produtor).

- `scripts/fetch.py` baixa cada fonte e atualiza `data/` (se uma fonte falhar, as outras seguem; o resultado fica em `data/status.json`).
- `scripts/build_data.py` junta tudo em `build/data.json`; `scripts/build.py` monta `docs/index.html`.
- `.github/workflows/atualizar.yml` roda tudo nos dias úteis às 07h (Brasília) e publica pelo GitHub Pages (pasta `docs/`).

Séries atualizadas automaticamente: Cepea, NY (KC), câmbio e preços FMI, CPI, USDA PSD, CFTC, Comex Stat, ICE, ureia/KCl (Banco Mundial), chuva e previsões (Open-Meteo), probabilidades do El Niño (NOAA/CPC), preços por grupo da OIC (PDF mensal), séries históricas da Conab (planilhas oficiais) e manchetes da região (Google Notícias).
Vindas de relatórios e notícias (tarefa diária do Claude, ver `ROTINA.md`): vendas da safra, estimativas das casas, destaques de relatórios, política, logística, agenda, mapa da cadeia e preços da xícara. À mão: custos da Conab, IBGE PAM e relatos de produtores (data/fala.json).
