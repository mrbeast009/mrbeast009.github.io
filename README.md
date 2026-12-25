# Global Tape

A worldwide stock market terminal. It shows live quotes, charts, fundamentals, news and a price forecast.
The app has two parts: a web interface (Vite + React) and a small data server (Node).

## Requirements

- Node.js 18 or newer
- No API key. No database.

## Start the app in development

```bash
npm install
npm run dev
```

This command starts both parts together:

- the data server on `http://127.0.0.1:8787`
- the web interface on `http://127.0.0.1:5173`

Open `http://127.0.0.1:5173` in your browser. The page reloads when you change the code.

## Build and start the app for normal use

```bash
npm run build
npm start
```

`npm run build` makes the production files in `dist/`.
`npm start` starts the data server, and the same server also serves `dist/`.
Open `http://127.0.0.1:8787` in your browser.

Change the port with `PORT`, for example `PORT=9000 npm start`.

## What the data server does

The file `server/index.mjs` is the data server. It does these jobs:

- It gets market data from Yahoo Finance and gives it to the web app as JSON.
- It hides the outside calls from the browser. The browser talks only to this server.
- It keeps the answers in memory, so the app feels fast and does not hit Yahoo too often.
  - Quotes stay in the cache for 5 minutes. The app refreshes every 60 seconds, so a normal refresh is warm, not cold.
  - Intraday charts stay for 60 seconds. Daily and weekly charts stay for 5 minutes.
  - Fundamentals stay for 30 minutes. News stays for 10 minutes.
- It changes the app's symbols to the symbols that Yahoo Finance uses. For example `BTC/USD` becomes `BTC-USD`, and `RELIANCE.NSE` becomes `RELIANCE.NS`.
- It tries a batch call first, then single calls, so one slow symbol does not block the rest.

### Endpoints

| Endpoint | What it returns |
| --- | --- |
| `GET /api/health` | Server status |
| `GET /api/quotes?symbols=AAPL,MSFT` | Quotes for up to 140 symbols |
| `GET /api/series?symbol=AAPL&interval=1day&size=260` | Chart candles |
| `GET /api/fundamentals?symbol=AAPL` | Market cap, P/E, EPS, dividend yield |
| `GET /api/news?symbol=AAPL` | Recent news headlines |

## Where the data comes from

The data comes from Yahoo Finance. It needs no API key and no signup.
Yahoo Finance is not an official product for commercial use, and some exchanges send delayed prices.
For a paid product, use a licensed market data provider.

If the data server is not running, the app shows a warning banner and falls back to demo data.

## Small notes

- The data server does not reload when you change its code. Stop it and run `npm run dev` again.
- To check types only, run `npm run typecheck`.
