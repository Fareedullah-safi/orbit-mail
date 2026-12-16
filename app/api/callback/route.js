import { config, read, go, save, reply } from "../../../lib/auth.js";
import { permitted } from "../../../lib/policy.js";
import { createRemoteJWKSet, jwtVerify } from "jose";
const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
export async function GET(req) {
  const c = config();
  if (!c) return reply({}, 503);
  const flow = await read("orbit_flow", c);
  const params = new URL(req.url).searchParams;
  const fail = () => go(c.url + "/?error=auth");
  if (!flow || params.get("state") !== flow.state || !params.get("code"))
    return fail();
  try {
    const r = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      body: new URLSearchParams({
        client_id: c.id,
        client_secret: c.secret,
        grant_type: "authorization_code",
        code: params.get("code"),
        redirect_uri: c.callback,
        code_verifier: flow.verifier,
      }),
    });
    if (!r.ok) return fail();
    const token = await r.json();
    const { payload: p } = await jwtVerify(token.id_token, keys, {
      audience: c.id,
      issuer: ["accounts.google.com", "https://accounts.google.com"],
      algorithms: ["RS256"],
    });
    if (
      !token.access_token ||
      p.nonce !== flow.nonce ||
      !permitted(p, c.domain, c.admins)
    )
      return fail();
    const res = go(c.url);
    res.cookies.delete("orbit_flow");
    await save(
      res,
      "orbit_session",
      { token: token.access_token, email: p.email, domain: p.hd },
      Math.min(3000, token.expires_in - 30),
      c,
    );
    return res;
  } catch {
    return fail();
  }
}
