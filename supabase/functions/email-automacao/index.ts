import { handleEmailAutomacao } from './handler.ts';

Deno.serve((req) => handleEmailAutomacao(req, { env: (k) => Deno.env.get(k), fetch: (i, o) => fetch(i, o), agora: () => new Date() }));
