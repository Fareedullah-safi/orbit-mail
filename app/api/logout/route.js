import { config, reply } from "../../../lib/auth.js";
import { cookies } from "next/headers";
export async function POST(req) {
  if (req.headers.get("origin") !== config()?.url) return reply({}, 403);
  const jar = await cookies();
  jar.delete("orbit_session");
  jar.delete("orbit_flow");
  return reply({ ok: true });
}
