import { test } from "node:test";
import assert from "node:assert/strict";
import { permitted, directory } from "./policy.js";
test("require verified domain and explicit approval", () => {
  const p = {
    email: "a@studio.example",
    email_verified: true,
    hd: "studio.example",
  };
  const check = (u) => permitted(u, p.hd, p.email);
  assert.ok(check(p));
  for (const patch of [
    { hd: "other.example" },
    { email_verified: false },
    { email: "b@studio.example" },
  ])
    assert.ok(!check({ ...p, ...patch }));
});
test("directory pages, statuses and domain boundary", async () => {
  const rows = await directory("a.example", async (url) =>
    url.includes("pageToken")
      ? { users: [{ primaryEmail: "b@a.example", archived: true }] }
      : {
          nextPageToken: "next",
          users: [
            { primaryEmail: "a@a.example", suspended: true },
            { primaryEmail: "a@b.example" },
          ],
        },
  );
  assert.deepEqual(
    rows.map((u) => u.status),
    ["Suspended", "Archived"],
  );
});
test("stop on repeated token", () =>
  assert.rejects(
    directory("a.example", async () => ({ nextPageToken: "loop" })),
  ));
