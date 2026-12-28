// Owner page for reading staff applications. Needs the APPLY_KEY secret; it is kept in sessionStorage only.
(() => {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const API = (local && new URLSearchParams(location.search).get("api")) || "https://primaltag-server.primal-tags.workers.dev";
  const $ = (s) => document.querySelector(s);
  const ROLE = { moderator: "Moderator", subadmin: "Secondary admin", admin: "Full admin" };
  const Q = [
    ["age", "Age"], ["guardian", "Parent or guardian OK"], ["roblox", "Roblox username"], ["discord", "Discord"], ["role", "Role"],
    ["timezone", "Time zone"], ["hours", "Hours a week"], ["days", "Days free"], ["languages", "Languages"], ["platforms", "Plays on"],
    ["played", "Played Primal Tag"], ["playtime", "Roblox hours"], ["exp_has", "Staff before"], ["exp_where", "Where"], ["exp_role", "Role there"],
    ["exp_size", "Size"], ["exp_length", "How long"], ["exp_tools", "What they did, tools"], ["exp_left", "Still there / why left"],
    ["why", "Why they want it"], ["good_mod", "What makes a good moderator"], ["strengths", "Strengths"],
    ["s_swear", "Swearing at a younger player"], ["s_personal", "Asking for personal info"], ["s_exploit", "Speed hacker"],
    ["s_friend", "Friend breaking rules"], ["s_report", "Reports with no proof"], ["s_staff", "Moderator abusing tools"], ["s_raid", "Group raid"],
    ["rules_seen", "Community Standards"], ["ideas", "Ideas"], ["anything", "Anything else"],
  ];
  let key = sessionStorage.getItem("ptApplyKey") || "", apps = [];
  const call = (path, body) => fetch(API + path, {
    method: body ? "POST" : "GET", cache: "no-store",
    headers: { Authorization: "Bearer " + key, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).then(async (r) => { if (r.status === 403) throw new Error("key"); if (!r.ok) throw new Error("http " + r.status); return r.json(); });

  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function draw() {
    const f = $("#filter").value, rf = $("#roleFilter").value;
    const shown = apps.filter((a) => (!f || a.status === f) && (!rf || a.role === rf));
    $("#count").textContent = `${shown.length} of ${apps.length}`;
    $("#list").innerHTML = shown.map((a) => `
      <details class="app-card" data-id="${a.id}">
        <summary>${esc(a.roblox)} <span class="tag">${esc(ROLE[a.role] || a.role)}</span> <span class="tag">${esc(a.age)}</span>
          <span class="tag ${esc(a.status)}">${esc(a.status)}</span> <span class="muted small">${new Date(a.at).toLocaleString()} · ref ${esc(a.ref)}</span></summary>
        <dl>${Q.filter(([k]) => a[k]).map(([k, l]) => `<dt>${esc(l)}</dt><dd>${esc(k === "role" ? ROLE[a[k]] : a[k])}</dd>`).join("")}</dl>
        <div class="acts">
          ${["reviewing", "accepted", "declined", "new"].map((s) => `<button class="btn small ghost" data-mark="${s}">Mark ${s}</button>`).join("")}
          <button class="btn small ghost" data-del>Delete</button>
        </div>
      </details>`).join("") || `<p class="muted">No applications${apps.length ? " match" : " yet"}.</p>`;
  }
  async function load() {
    try {
      apps = [];
      for (let before = 0, page; ; before = apps[apps.length - 1].id) {        // every page, newest first
        page = await call("/apply/list" + (before ? "?before=" + before : ""));
        apps.push(...page.apps);
        if (!page.more || !page.apps.length) break;
      }
      draw();
    }
    catch (e) { $("#list").innerHTML = `<p class="muted">${e.message === "key" ? "That key didn't work." : "Couldn't reach the server."}</p>`; }
  }
  $("#keyForm").addEventListener("submit", (e) => {
    e.preventDefault(); key = $("#key").value.trim(); sessionStorage.setItem("ptApplyKey", key); load();
  });
  $("#filter").addEventListener("change", draw);
  $("#roleFilter").addEventListener("change", draw);
  $("#list").addEventListener("click", async (e) => {
    const card = e.target.closest(".app-card"); if (!card) return;
    const id = Number(card.dataset.id);
    if (e.target.dataset.mark) { await call("/apply/mark", { id, status: e.target.dataset.mark }); apps.find((a) => a.id === id).status = e.target.dataset.mark; draw(); }
    if (e.target.hasAttribute("data-del")) { await call("/apply/delete", { id }); apps = apps.filter((a) => a.id !== id); draw(); }
  });
  if (key) load();
})();
