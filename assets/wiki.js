// Primal Tag wiki: live search over sections, and the contents list follows where you are.
(() => {
  const body = document.getElementById("wikiBody");
  const input = document.getElementById("wikiSearch");
  const info = document.getElementById("searchInfo");
  const blocks = [...body.querySelectorAll(".wiki-sec > p, .wiki-sec li, .wiki-sec .wcard, .wiki-sec tr, .wiki-sec details, .mode")];
  const secs = [...body.querySelectorAll(".wiki-sec")];

  function clearMarks() {
    body.querySelectorAll("mark").forEach((m) => m.replaceWith(document.createTextNode(m.textContent)));
    body.normalize();
  }
  function markIn(el, q) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const hits = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (n.nodeValue.toLowerCase().includes(q)) hits.push(n);
    }
    for (const n of hits) {
      const i = n.nodeValue.toLowerCase().indexOf(q);
      const r = document.createRange();
      r.setStart(n, i); r.setEnd(n, i + q.length);
      const m = document.createElement("mark");
      r.surroundContents(m);
    }
  }
  function search() {
    const q = input.value.trim().toLowerCase();
    clearMarks();
    body.classList.toggle("searching", q.length > 1);
    if (q.length < 2) {
      secs.forEach((s) => (s.hidden = false));
      blocks.forEach((b) => b.classList.remove("hit"));
      info.hidden = true;
      return;
    }
    let count = 0;
    for (const s of secs) {
      const has = s.textContent.toLowerCase().includes(q);
      s.hidden = !has;
      if (has) { markIn(s, q); s.querySelectorAll("details").forEach((d) => { if (d.textContent.toLowerCase().includes(q)) d.open = true; }); }
    }
    count = body.querySelectorAll("mark").length;
    info.hidden = false;
    info.textContent = count ? `${count} match${count === 1 ? "" : "es"} for “${input.value.trim()}”` : `Nothing found for “${input.value.trim()}”. Try a shorter word.`;
  }
  let t;
  input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(search, 120); });

  // Highlight the section you're reading in the contents list
  const links = new Map([...document.querySelectorAll(".wiki-toc a")].map((a) => [a.getAttribute("href").slice(1), a]));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a) => a.classList.remove("on"));
        const a = links.get(e.target.id);
        if (a) a.classList.add("on");
      }
    }, { rootMargin: "-20% 0px -70% 0px" });
    body.querySelectorAll(".wiki-sec, .mode").forEach((el) => io.observe(el));
  }
})();
