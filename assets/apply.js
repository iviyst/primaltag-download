// Staff application form. Answers go only to the Primal Tag server (apply endpoints), never to this site.
(() => {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const API = (local && new URLSearchParams(location.search).get("api")) || "https://primaltag-server.primal-tags.workers.dev";
  const $ = (s, r = document) => r.querySelector(s);
  const form = $("#applyForm"), send = $("#sendBtn"), msg = $("#formMsg");
  const started = Date.now();
  let open = false;

  // open or closed comes from the server, so the owner can switch it on without touching the site
  const setOpen = (on) => {
    open = on;
    $("#applyStatus").dataset.state = on ? "open" : "closed";
    $("#applyStatusText").textContent = on ? "Applications are open. Apply below!" : "Applications open soon. You can read the whole form now.";
    send.disabled = !on;
    send.textContent = on ? "Send my application" : "Applications open soon";
  };
  setOpen(false);
  fetch(API + "/apply/status", { cache: "no-store" }).then((r) => r.json()).then((j) => setOpen(!!j.open)).catch(() => {});

  // under 16: hide the rest and wipe anything typed, nothing is ever sent
  const age = $("#age");
  const onAge = () => {
    const young = age.value === "under";
    $("#tooYoung").hidden = !young;
    $("#restOfForm").hidden = young;
    document.querySelectorAll(".needs-age").forEach((e) => (e.hidden = young));
    $("#guardianRow").hidden = age.value !== "16-17";
    if (young) form.querySelectorAll("input:not([type=radio]):not([type=checkbox]), textarea").forEach((e) => (e.value = ""));
  };
  age.addEventListener("change", onAge);

  form.addEventListener("change", (e) => {
    if (e.target.name === "exp_has") $("#expMore").hidden = e.target.value !== "yes";
  });

  const group = (g) => [...form.querySelectorAll(`[data-group="${g}"] input:checked`)].map((i) => i.value).join(", ");

  const LABEL = {
    roblox: "Check your Roblox username: 3 to 20 letters, numbers or _.", guardian: "Your parent or guardian has to say it's OK.",
    links: "Please take out any links. Names of games or groups are fine.", limit: "Too many applications from here today. Try again tomorrow.",
    closed: "Applications aren't open yet.", age: "Staff applications are for players aged 16 and over.",
    agree: "Please tick every agreement.",
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.textContent = "";
    if (!open || age.value === "under") return;
    const fd = new FormData(form);
    const body = {};
    for (const [k, v] of fd.entries()) body[k] = String(v);
    body.days = group("days");
    body.platforms = group("platforms");
    body.took = Math.round((Date.now() - started) / 1000);
    // what the browser can check by itself
    let bad = null;
    for (const el of form.querySelectorAll("[required]")) {
      if (el.closest("[hidden]")) continue;
      if (el.type === "radio" ? !form.querySelector(`[name="${el.name}"]:checked`) : el.type === "checkbox" ? !el.checked : !el.value.trim()) { bad = el; break; }
    }
    if (!bad && !body.days) bad = form.querySelector('[data-group="days"] input');
    if (!bad && !body.platforms) bad = form.querySelector('[data-group="platforms"] input');
    if (!bad && age.value === "16-17" && body.guardian !== "yes") bad = form.querySelector('[name="guardian"]');
    if (!bad && !/^[A-Za-z0-9_]{3,20}$/.test(body.roblox || "")) { msg.textContent = LABEL.roblox; form.roblox.focus(); return; }
    if (bad) {
      msg.textContent = "Please answer every question marked *.";
      const box = bad.closest("label, .q") || bad;
      box.classList.add("missing");
      box.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => box.classList.remove("missing"), 2500);
      return;
    }
    send.disabled = true; send.textContent = "Sending…";
    try {
      const r = await fetch(API + "/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        form.hidden = true;
        $("#refCode").textContent = j.ref;
        $("#doneBox").hidden = false;
        $("#doneBox").scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      msg.textContent = LABEL[j.error] || (j.error === "missing" ? "Please answer every question marked *." : "Something went wrong. Please try again in a minute.");
    } catch {
      msg.textContent = "Couldn't reach the Primal Tag server. Check your connection and try again.";
    }
    send.disabled = !open; send.textContent = "Send my application";
  });
})();
