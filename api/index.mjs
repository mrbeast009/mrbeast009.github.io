// Vercel function. Vercel calls this for every /api/* request.
// The work is in server/app.mjs, which the local server also uses.

import { handle } from '../server/app.mjs';

export default function handler(request, response) {
  return handle(request, response);
}
