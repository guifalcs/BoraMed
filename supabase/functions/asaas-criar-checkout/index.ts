import { realDeps } from "../_shared/deps.ts";
import { handleCriarCheckoutAsaas } from "./handler.ts";

Deno.serve((req) => handleCriarCheckoutAsaas(req, realDeps()));
