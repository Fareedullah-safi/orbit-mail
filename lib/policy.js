export function permitted(profile, domain, admins) {
  return (
    profile.email_verified === true &&
    profile.hd === domain &&
    typeof profile.email === "string" &&
    profile.email.toLowerCase().endsWith("@" + domain) &&
    admins
      .split(",")
      .map((v) => v.toLowerCase().trim())
      .includes(profile.email.toLowerCase())
  );
}
export async function directory(domain, request) {
  let page = "",
    rows = [];
  const seen = new Set();
  do {
    if (seen.has(page) || seen.size >= 100) throw Error("Pagination limit");
    seen.add(page);
    const query = new URLSearchParams({
      domain,
      maxResults: "500",
      orderBy: "email",
      fields:
        "nextPageToken,users(primaryEmail,name/fullName,isAdmin,suspended,archived,lastLoginTime,isMailboxSetup)",
    });
    if (page) query.set("pageToken", page);
    const result = await request(
      "https://admin.googleapis.com/admin/directory/v1/users?" + query,
    );
    for (const u of result.users || []) {
      if (!u.primaryEmail?.toLowerCase().endsWith("@" + domain)) continue;
      rows.push({
        email: u.primaryEmail,
        name: u.name?.fullName || u.primaryEmail.split("@")[0],
        admin: !!u.isAdmin,
        status: u.archived ? "Archived" : u.suspended ? "Suspended" : "Active",
        mail: u.isMailboxSetup === true,
        last: u.lastLoginTime?.startsWith("1970")
          ? null
          : u.lastLoginTime || null,
      });
    }
    page = result.nextPageToken;
  } while (page);
  return rows;
}
