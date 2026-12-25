// Normal server for local use and for hosts that run a long-lived process,
// such as Render. Vercel uses api/index.mjs instead.

import http from 'node:http';
import { handle } from './app.mjs';

const PORT = Number(process.env.PORT) || 8787;
// On a host the server must listen on all addresses. Local use stays on 127.0.0.1.
const HOST = process.env.HOST || '127.0.0.1';

http.createServer(handle).listen(PORT, HOST, () => {
  console.log(`Data server ready on http://${HOST}:${PORT}`);
});
