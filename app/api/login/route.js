import { config, go, save, reply } from "../../../lib/auth.js";
import { randomBytes, createHash } from "node:crypto";
export async function GET() {
  const c = config();
  if (!c) return reply({ error: "Workspace setup required" }, 503);
  const random = () => randomBytes(32).toString("base64url");
  const flow = { state: random(), nonce: random(), verifier: random() };
  const params = new URLSearchParams({
    client_id: c.id,
    redirect_uri: c.callback,
    response_type: "code",
    scope: "openid email https://www.googleapis.com/auth/admin.directory.user.readonly",
    hd: c.domain,
    state: flow.state,
    nonce: flow.nonce,
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(flow.verifier).digest("base64url"),
    prompt: "select_account",
  });
  const res = go("https://accounts.google.com/o/oauth2/v2/auth?" + params);
  await save(res, "orbit_flow", flow, 600, c);
  return res;
}
