import { realDeps } from "../_shared/deps.ts";
import { handleAsaasWebhook } from "./handler.ts";

Deno.serve((req) => handleAsaasWebhook(req, realDeps()));
