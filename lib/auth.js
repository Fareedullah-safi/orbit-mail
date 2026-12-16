import { EncryptJWT, jwtDecrypt } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
export function config() {
  const {
    APP_URL: url,
    WORKSPACE_DOMAIN: domain,
    ADMIN_EMAILS: admins,
    CLIENT_ID: id,
    CLIENT_SECRET: secret,
    SESSION_KEY: key,
  } = process.env;
  if (
    !url ||
    !domain ||
    !admins ||
    !id ||
    !secret ||
    !/^[a-f0-9]{64}$/i.test(key || "") ||
    new URL(url).origin !== url ||
    (!url.startsWith("https://") &&
      !(
        process.env.NODE_ENV === "development" &&
        url === "http://localhost:3000"
      ))
  )
    return null;
  return {
    url,
    domain: domain.toLowerCase(),
    admins,
    id,
    secret,
    key: Buffer.from(key, "hex"),
    callback: url + "/api/callback",
  };
}
export const flags = {
  sameSite: "lax",
  httpOnly: true,
  path: "/",
  secure:
    process.env.NODE_ENV === "production" ||
    process.env.APP_URL?.startsWith("https://"),
};
export async function save(response, name, value, seconds, c) {
  const token = await new EncryptJWT(value)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setAudience(name)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + seconds)
    .encrypt(c.key);
  if (token.length > 3800) throw Error("Session too large");
  response.cookies.set(name, token, { ...flags, maxAge: seconds });
}
export async function read(name, c) {
  const token = (await cookies()).get(name)?.value;
  if (!token) return null;
  try {
    return (await jwtDecrypt(token, c.key, { audience: name })).payload;
  } catch {
    return null;
  }
}
export function go(url) {
  return NextResponse.redirect(url, {
    headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
export function reply(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
