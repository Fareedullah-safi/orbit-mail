import { config, read, reply } from "../../../lib/auth.js";
import { directory, permitted } from "../../../lib/policy.js";
export async function GET() {
  const c = config();
  if (!c)
    return reply({
      mode:
        process.env.NODE_ENV === "development" || process.env.DEMO === "true"
          ? "demo"
          : "setup",
    });
  const s = await read("orbit_session", c);
  if (
    !s ||
    !permitted(
      { email: s.email, email_verified: true, hd: s.domain },
      c.domain,
      c.admins,
    )
  )
    return reply({ mode: "login" });
  try {
    const users = await directory(c.domain, async (url) => {
      const r = await fetch(url, {
        headers: { Authorization: "Bearer " + s.token },
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
        redirect: "error",
      });
      if (!r.ok) throw Error("Directory unavailable");
      return r.json();
    });
    return reply({ mode: "live", users, domain: c.domain, email: s.email });
  } catch {
    return reply(
      {
        error:
          "Directory unavailable. Check your Workspace admin privileges and API configuration, then reconnect.",
      },
      502,
    );
  }
}
