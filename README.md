# UV Shield

Monitor de índice UV e proteção solar construído com **Vue 3.5.48** (`<script setup lang="ts">`, Composition API + composables) e **TypeScript**, consumindo as APIs **Open-Meteo Forecast** e **Open-Meteo Geocoding** (públicas e sem chave de API).

![Captura de tela do UV Shield](docs/screenshot.png)

## Funcionalidades

- **Índice UV atual** em um medidor semicircular, com a classificação da escala da OMS (baixo, moderado, alto, muito alto, extremo).
- **Previsão de 7 dias** com o UV máximo de cada dia em cartões coloridos pela escala.
- **Curva horária SVG** do índice UV ao longo do dia, com faixas da escala OMS, pontos interativos e marcador "agora".
- **Recomendações de proteção**: FPS indicado, cuidados por nível, janela de horas em que a proteção é necessária, horário de pico e estimativa didática de tempo até queimar.
- **Nascer e pôr do sol**, duração da luz do dia, chuva prevista e temperatura atual.
- **Busca de cidades** brasileiras e mundiais pela API de geocodificação, com atalhos rápidos (São Paulo, Rio de Janeiro, Recife, Salvador, Fortaleza, Lisboa, Miami, Sydney).
- **Cidades favoritas** e última cidade consultada salvas no `localStorage`.
- **Estados de carregamento, erro com nova tentativa e resultado vazio**.
- Layout responsivo e interface em português (pt-BR).

## APIs utilizadas

- `GET https://api.open-meteo.com/v1/forecast?latitude=...&longitude=...&current=uv_index,is_day,temperature_2m&daily=uv_index_max,sunrise,sunset,precipitation_sum&hourly=uv_index&timezone=auto&forecast_days=7`
- `GET https://geocoding-api.open-meteo.com/v1/search?name=...&count=6&language=pt&format=json`

## Stack

- **Vue 3.5.48** (Composition API + `<script setup lang="ts">` + composables)
- **TypeScript 6** (modo estrito + `vue-tsc`)
- **Vite 8** + `@vitejs/plugin-vue`
- **Vitest 5** + `@vue/test-utils` + jsdom (testes com `fetch` mockado, sem rede)
- **ESLint 10** + `eslint-plugin-vue` + `typescript-eslint`
- **GitHub Actions** (CI em Node 22: lint, testes e build)

## Estrutura de pastas

```text
src/
├── components/ (UvGauge, UvChart, StatePanel)
├── composables/ (useLocalStorage)
├── services/ (uvApi)
├── types/ (uv)
├── utils/ (uv: escala OMS, janela de proteção, geometria do gráfico)
├── test/ (fixtures)
├── App.vue
├── main.ts
└── style.css
```

## Como rodar

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm run lint     # ESLint
npm test         # testes unitários e de componente
npm run build    # checagem de tipos + build de produção
npm run preview  # pré-visualiza o build
```

Nenhuma chave de API é necessária.
