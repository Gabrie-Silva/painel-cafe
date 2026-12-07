# Painel do café arábica

Site estático com os dados do mercado de café arábica (preços, balanço USDA, estoques ICE, fundos CFTC, exportações, clima, margens do produtor).

- `scripts/fetch.py` baixa cada fonte e atualiza `data/` (se uma fonte falhar, as outras seguem; o resultado fica em `data/status.json`).
- `scripts/build_data.py` junta tudo em `build/data.json`; `scripts/build.py` monta `docs/index.html`.
- `.github/workflows/atualizar.yml` roda tudo nos dias úteis às 07h (Brasília) e publica pelo GitHub Pages (pasta `docs/`).

Séries atualizadas automaticamente: Cepea, NY (KC), câmbio e preços FMI, CPI, USDA PSD, CFTC, Comex Stat, ICE, ureia/KCl (Banco Mundial), chuva e previsões (Open-Meteo).
Atualizadas à mão: levantamentos da Conab (safra, área, custos), IBGE PAM, comercialização Safras & Mercado e os destaques de relatórios.
