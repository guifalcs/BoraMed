import { handleEmailRecusa } from './handler.ts';

Deno.serve((req) => handleEmailRecusa(req, { env: (k) => Deno.env.get(k), fetch: (i, o) => fetch(i, o) }));
