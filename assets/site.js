// Primal Tag site: nav, reveal-on-scroll, tabs, lightbox and the live lobby list.
document.documentElement.classList.add("js");

// Solid nav after scrolling past the top
const nav = document.getElementById("nav");
const onScroll = () => nav.classList.toggle("solid", window.scrollY > 40);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

// Reveal sections as they come into view
const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}, { threshold: 0.12 }) : null;
document.querySelectorAll(".reveal").forEach((el) => io ? io.observe(el) : el.classList.add("in"));

// Install guide tabs (also opens the right tab from a link like #t-quest)
const tabs = [...document.querySelectorAll('[role="tab"]')];
function showTab(id) {
  for (const t of tabs) {
    const on = t.dataset.tab === id;
    t.setAttribute("aria-selected", on);
    document.getElementById(t.dataset.tab).hidden = !on;
  }
}
tabs.forEach((t) => t.addEventListener("click", () => showTab(t.dataset.tab)));
if (location.hash.startsWith("#t-") && document.getElementById(location.hash.slice(1))) {
  showTab(location.hash.slice(1));
  document.getElementById("install").scrollIntoView();
}
// Pick the tab that matches the visitor's device
else {
  const ua = navigator.userAgent;
  if (/OculusBrowser|Quest/i.test(ua)) showTab("t-quest");
  else if (/Windows/i.test(ua)) showTab("t-windows");
}

// Lightbox for every screenshot
const lb = document.getElementById("lightbox");
const lbImg = lb.querySelector("img");
const lbCap = lb.querySelector("p");
document.querySelectorAll("section img:not(.hero-icon)").forEach((img) => {
  img.addEventListener("click", () => { lbImg.src = img.src; lbImg.alt = img.alt; lbCap.textContent = img.alt; lb.hidden = false; });
});
const closeLb = () => { lb.hidden = true; lbImg.src = ""; };
lb.addEventListener("click", closeLb);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLb(); });

// Live lobby list from the game's lobby server (public list only: no codes or PINs are shown)
const LOBBY_URL = "https://primaltag-server.primal-ttags.workers.dev/lobbies";
const WORLDS = { canopy: "Canopy Grove", swamp: "Bayou Swamp", glacier: "Glacier Caves", lava: "Lava Isles", frost: "Frostline Station",
  cloud: "Cloud Kingdom", caves: "Crystal Caves", open: "Open World", openworld: "Open World", island: "Open World" };
const MODES = { ctb: "Capture the Banana Tree", classic: "Classic Tag", infection: "Infection", freeze: "Freeze Tag", banana: "Banana Grab",
  bomb: "Banana Bomb", crown: "Crown Keeper", lava: "Floor is Lava", roam: "Free Roam" };
const list = document.getElementById("lobbyList");
const foot = document.getElementById("lobbyFoot");
const pill = document.getElementById("livePill");
const pillText = document.getElementById("liveText");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function loadLobbies() {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(LOBBY_URL, { cache: "no-store", signal: ctl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const lobbies = Array.isArray(data) ? data : (data.lobbies || []);
    const online = typeof data.online === "number" ? data.online : lobbies.reduce((n, l) => n + (l.players || 0), 0);
    if (online > 0) { pill.hidden = false; pillText.textContent = `${online} ${online === 1 ? "ape" : "apes"} online now`; }
    if (!lobbies.length) {
      list.innerHTML = '<li class="muted">No public lobbies right now. Be the first: open the game, tap 🌍 ONLINE and create one!</li>';
      return;
    }
    list.innerHTML = lobbies.slice(0, 30).map((l) => {
      const full = l.players >= l.max;
      const playing = l.phase && l.phase !== "lobby";
      return `<li class="${full ? "full" : ""}"><div><div class="who">${l.locked ? "🔒 " : ""}${esc(l.name)}'s game</div>` +
        `<div class="meta">${esc(WORLDS[l.world] || l.world)} · ${esc(MODES[l.mode] || l.mode)}${playing ? " · in a match" : ""}</div></div>` +
        `<span class="count">${esc(l.players)}/${esc(l.max)}${full ? " full" : ""}</span></li>`;
    }).join("");
    foot.textContent = "Open the game and tap 🌍 ONLINE to join one. 🔒 means you need the host's PIN.";
  } catch (e) {
    list.innerHTML = '<li class="muted">Couldn\'t reach the lobby server just now. Open the game and tap 🌍 ONLINE to see lobbies.</li>';
  }
}
document.getElementById("refresh").addEventListener("click", loadLobbies);
loadLobbies();
setInterval(() => { if (!document.hidden) loadLobbies(); }, 30000);
