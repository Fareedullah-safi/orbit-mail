"use client";
import { useState, useEffect, useRef } from "react";
import {
  Orbit,
  ArrowUpRight,
  Search,
  RefreshCw,
  Mail,
  Users,
  ShieldCheck,
  CirclePause,
  ChevronRight,
  ChevronLeft,
  Copy,
  LogOut,
  X,
  UserPlus,
} from "lucide-react";
import Scene from "./scene";
const demo = [
  "Amira Safi",
  "Daniel Kim",
  "Farah Rahimi",
  "Idris Khan",
  "Leila Noor",
  "Mina Park",
  "Omar Ali",
  "Sam Lee",
  "Yara Shah",
].map((name, i) => ({
  name,
  email: name.split(" ")[0].toLowerCase() + "@studio.example",
  admin: i === 0,
  status: i === 3 ? "Suspended" : i === 8 ? "Archived" : "Active",
  mail: i !== 6 && i !== 8,
  last: i === 6 ? null : "2026-12-0" + (9 - i) + "T09:00:00Z",
}));
const admin = "https://admin.google.com/ac/users";
function Out({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <ArrowUpRight size={16} />
    </a>
  );
}
export default function Dashboard() {
  const [data, set] = useState({}),
    [busy, wait] = useState(true),
    [error, warn] = useState(""),
    [search, query] = useState(""),
    [filter, select] = useState("All"),
    [page, go] = useState(0),
    [user, show] = useState(null),
    [copied, mark] = useState(false);
  const dialog = useRef(null);
  async function load() {
    wait(true);
    warn("");
    show(null);
    go(0);
    try {
      const r = await fetch("/api/directory", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || "Unable to load users.");
      set(
        d.mode === "demo" ? { ...d, users: demo, domain: "studio.example" } : d,
      );
      if (location.search.includes("error=auth"))
        warn(
          "Sign-in failed or your account is not approved. Contact your Workspace administrator.",
        );
    } catch (e) {
      set({});
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    mark(false);
    if (user) dialog.current.showModal();
    else dialog.current.close();
  }, [user]);
  const rows = data.users || [],
    live = data.mode === "live",
    preview = data.mode === "demo";
  const results = rows.filter(
    (u) =>
      (filter === "All" ||
        filter === u.status ||
        (filter === "No mailbox" && !u.mail)) &&
      (u.name + " " + u.email)
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );
  const cards = [
    [Users, "All users", "All", rows.length],
    [Mail, "Mailboxes set up", "All", rows.filter((u) => u.mail).length],
    [ShieldCheck, "Super admins", "All", rows.filter((u) => u.admin).length],
    [
      CirclePause,
      "Suspended",
      "Suspended",
      rows.filter((u) => u.status === "Suspended").length,
    ],
  ];
  return (
    <>
      <header>
        <nav>
          <strong>
            <Orbit size={31} />
            Orbit Mail
          </strong>
          <div>
            {preview && <small>Demo workspace</small>}
            {live && (
              <button
                onClick={async () => {
                  const r = await fetch("/api/logout", { method: "POST" });
                  if (r.ok) location.replace("/");
                  else warn("Sign out failed.");
                }}
              >
                <LogOut size={16} />
                Sign out
              </button>
            )}
            <Out href="https://mail.google.com/">Gmail</Out>
          </div>
        </nav>
      </header>
      <main>
        <section>
          <div className="hero">
            <b>GOOGLE WORKSPACE</b>
            <h1>{data.users ? "Mail directory" : "Orbit Mail"}</h1>
            <p>
              {preview
                ? "Explore sample accounts. No live email is connected."
                : live
                  ? data.domain + " · " + data.email
                  : "Review users and mailbox setup for your organization."}
            </p>
            {live ? (
              <Out href={admin}>
                <UserPlus size={17} />
                Manage in Google Admin
              </Out>
            ) : preview ? (
              <button onClick={() => show({ setup: true })}>
                Connect Workspace <ChevronRight size={17} />
              </button>
            ) : data.mode === "login" ? (
              <a href="/api/login">Sign in with Google</a>
            ) : data.mode === "setup" ? (
              <button onClick={() => show({ setup: true })}>Setup guide</button>
            ) : null}
          </div>
          <Scene />
        </section>
        {error && (
          <p role="alert">
            {error} <a href="/api/login">Reconnect</a>
          </p>
        )}
        {busy && !data.users && <p>Loading directory…</p>}
        {data.users && (
          <>
            <div className="stats">
              {cards.map(([Icon, label, , n]) => (
                <article key={label}>
                  <i>
                    <Icon size={20} />
                  </i>
                  <div>
                    <span>{label}</span>
                    <strong>{n}</strong>
                  </div>
                </article>
              ))}
            </div>
            <div className="panel">
              <div className="toolbar">
                <h2>People</h2>
                <label>
                  <Search size={18} />
                  <input
                    aria-label="Search users"
                    placeholder="Search name or email"
                    value={search}
                    onChange={(e) => {
                      query(e.target.value);
                      go(0);
                    }}
                  />
                </label>
                <select
                  aria-label="Filter users"
                  value={filter}
                  onChange={(e) => {
                    select(e.target.value);
                    go(0);
                  }}
                >
                  {["All", "Active", "Suspended", "Archived", "No mailbox"].map(
                    (f) => (
                      <option key={f} value={f}>
                        {f === "All" ? "All statuses" : f}
                      </option>
                    ),
                  )}
                </select>
                <button aria-label="Refresh" onClick={load} disabled={busy}>
                  <RefreshCw size={16} />
                </button>
              </div>
              <div className="grid head">
                <span>User</span>
                <span>Status</span>
                <span>Mailbox</span>
                <span>Last sign-in</span>
              </div>
              {results.slice(page * 8, page * 8 + 8).map((u, i) => (
                <button
                  className="grid person"
                  key={u.email}
                  onClick={() => show(u)}
                >
                  <span className="who">
                    <i
                      style={{
                        background: [
                          "#eae3ff",
                          "#d5f1ec",
                          "#ffe5d5",
                          "#e1ebff",
                        ][i % 4],
                      }}
                    >
                      {u.name
                        .split(" ")
                        .map((v) => v[0])
                        .slice(0, 2)}
                    </i>
                    <span>
                      {u.name}
                      <em>{u.email}</em>
                    </span>
                  </span>
                  <small className={u.status}>{u.status}</small>
                  <span>{u.mail ? "Set up" : "Not set up"}</span>
                  <span>
                    {u.last
                      ? new Date(u.last).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "No sign-in"}
                  </span>
                  <ChevronRight size={16} />
                </button>
              ))}
              {!results.length && <p className="empty">No matching users</p>}
              <footer>
                {results.length} users
                <button
                  disabled={!page}
                  onClick={() => go(page - 1)}
                  aria-label="Previous"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  disabled={(page + 1) * 8 >= results.length}
                  onClick={() => go(page + 1)}
                  aria-label="Next"
                >
                  <ChevronRight size={16} />
                </button>
              </footer>
            </div>
          </>
        )}
        <dialog ref={dialog} onClose={() => show(null)}>
          <button
            className="close"
            aria-label="Close"
            onClick={() => show(null)}
          >
            <X size={18} />
          </button>
          {user?.setup ? (
            <>
              <h2>Connect Workspace</h2>
              <p>
                Your administrator needs a verified Google Workspace domain and
                permission to read the directory.
              </p>
              <p>
                Enable the Admin SDK API, configure an internal OAuth client and
                set the server variables listed in README.md. Restart the app to
                sign in.
              </p>
              <Out href="https://console.cloud.google.com/">
                Google Cloud console
              </Out>
            </>
          ) : (
            user && (
              <>
                <h2>{user.name}</h2>
                <p>{user.email}</p>
                <p>
                  {user.admin ? "Super admin" : "User"} · {user.status}
                  <br />
                  Mailbox {user.mail ? "set up" : "not set up"}
                  <br />
                  Last sign-in ·{" "}
                  {user.last
                    ? new Date(user.last).toLocaleString()
                    : "None recorded"}
                </p>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(user.email);
                      mark(true);
                    } catch {
                      mark("failed");
                    }
                  }}
                >
                  <Copy size={16} />
                  {copied === "failed"
                    ? "Select the email above"
                    : copied
                      ? "Copied"
                      : "Copy email"}
                </button>
                {live && <Out href={admin}>Open Admin console</Out>}
              </>
            )
          )}
        </dialog>
      </main>
    </>
  );
}
