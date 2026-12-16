(() => {
const page = document.body.dataset.page, $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("idb_" + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem("idb_" + k, JSON.stringify(v)); } catch (e) {} } };
let users = store.get("users", {}), session = store.get("session", null);
if (!users[session]) session = null;
const user = () => session ? users[session] : null;
const favKey = () => user() ? "favs:" + session : "favs";
let cart = store.get("cart", []), favs = store.get(favKey(), []);
const byId = id => BEATS.find(b => b.id === id), money = n => STORE.currency + n.toLocaleString("en-ZA");
const fmt = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const MAX = STORE.previewSeconds, MAXT = fmt(MAX);
if (GENRES[page]) document.documentElement.style.setProperty("--accent", GENRES[page].color);

/* ---------- layout ---------- */
const links = [["index", "Home"], ...Object.entries(GENRES).map(([k, g]) => [k, g.name]), ["studio", "Beat maker"], ["battle", "Beat battle"], ["licensing", "Licences"], ["custom", "Custom beat"]];
const COL = ["#ff4fb8", "#9d5cff", "#3d8bff"];
$("#app").insertAdjacentHTML("beforebegin", `<header><div class="wrap"><a class="logo" href="index.html">idbiggboy <i>studio</i></a>
<div class="hbtns"><a class="pill" id="me" href="profile.html"></a><a class="pill" href="cart.html">Cart <span id="count"></span></a><button class="pill" id="menubtn" aria-expanded="false" aria-controls="menu">☰ Menu</button></div></div></header>
<div id="menu" hidden role="dialog" aria-label="Menu"><div class="in"><div class="top"><span class="logo">idbiggboy <i>studio</i></span><button class="pill" id="close">✕ Close</button></div>
<nav>${[...links, ["profile", "My profile"], ["cart", "Cart"]].map(([k, n], i) => `<a href="${k}.html" class="${k === page ? "on" : ""}" style="--c:${GENRES[k] ? GENRES[k].color : COL[i % 3]}">${n}</a>`).join("")}</nav></div></div>`);
const menu = open => { $("#menu").hidden = !open; $("#menubtn").setAttribute("aria-expanded", open); document.body.classList.toggle("locked", open); (open ? $("#close") : $("#menubtn")).focus(); };
$("#menubtn").onclick = () => menu(true); $("#close").onclick = () => menu(false);
addEventListener("keydown", e => { if (e.key === "Escape" && !$("#menu").hidden) menu(false); });
document.body.insertAdjacentHTML("beforeend", `<div id="player"><div class="wrap"><div class="ctl"><button id="prev" aria-label="Previous beat">⏮</button><button id="toggle" class="primary" aria-label="Play or pause">▶</button><button id="next" aria-label="Next beat">⏭</button></div>
<div style="min-width:0"><div id="pname">Pick a beat to preview</div><div class="meta" id="ptime">0:00 / ${MAXT} preview</div></div>
<div class="row"><canvas id="viz" width="300" height="68"></canvas><button id="addcur" aria-label="Add playing beat to cart">+ Cart</button></div>
<input id="seek" type="range" min="0" max="${MAX}" step="0.1" value="0" aria-label="Seek in preview"></div></div><div id="toast" hidden></div>`);
let toastT; function toast(m) { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }

/* ---------- preview player ---------- */
const P = { beat: null, on: false, pos: 0, timer: null, out: null, el: null, list: BEATS };
function halt() {
  clearInterval(P.timer); P.on = false;
  if (P.el) P.el.pause();
  if (P.out) { const o = P.out; o.gain.setTargetAtTime(0, Snd.ctx.currentTime, .02); setTimeout(() => o.disconnect(), 150); P.out = null; }
}
function start() {
  window.dispatchEvent(new Event("preview-start"));
  P.on = true;
  if (P.beat.file) {
    if (!P.el || P.el.dataset.id !== P.beat.id) { P.el = new Audio(P.beat.file); P.el.dataset.id = P.beat.id; }
    P.el.currentTime = P.pos; P.el.play().catch(() => { toast("That audio file could not play"); halt(); paint(); });
    P.timer = setInterval(() => { P.pos = P.el.currentTime; if (P.pos >= MAX || P.el.ended) ended(); else tick(); }, 100);
  } else {
    const ctx = Snd.init(), sd = 60 / P.beat.bpm / 4, song = Snd.compose(P.beat);
    const out = P.out = ctx.createGain(); out.connect(Snd.master);
    const t0 = ctx.currentTime + .06 - P.pos;
    let i = Math.ceil(P.pos / sd);
    out.gain.setValueAtTime(1, ctx.currentTime);
    out.gain.setValueAtTime(1, Math.max(ctx.currentTime, t0 + MAX - 3));
    out.gain.linearRampToValueAtTime(0, Math.max(ctx.currentTime + .01, t0 + MAX));
    const run = () => {
      const ahead = document.hidden ? 1.6 : .2;
      while (i * sd < MAX && t0 + i * sd < ctx.currentTime + ahead) { if (t0 + i * sd >= ctx.currentTime - .02) Snd.step(P.beat, song, i, t0 + i * sd, sd, out); i++; }
      P.pos = Math.max(0, ctx.currentTime - t0);
      if (P.pos >= MAX) ended(); else tick();
    };
    P.timer = setInterval(run, 40); run();
  }
  paint();
}
function ended() { halt(); P.pos = 0; paint(); tick(); toast("Preview finished. Add it to your cart to get the full beat."); }
function play(b) {
  if (P.beat === b && P.on) { halt(); paint(); return; }
  if (P.beat !== b) P.pos = 0;
  halt(); P.beat = b; start();
}
function tick() { $("#seek").value = P.pos; $("#ptime").textContent = `${fmt(P.pos)} / ${MAXT} preview`; }
function paint() {
  $("#toggle").textContent = P.on ? "❚❚" : "▶";
  if (P.beat) $("#pname").textContent = `${P.beat.title} · ${GENRES[P.beat.genre].name}`;
  $$(".card").forEach(c => { const me = P.beat && c.dataset.id === P.beat.id && P.on; c.classList.toggle("playing", !!me); $(".play", c).textContent = me ? "❚❚" : "▶"; });
}
function skip(d) { const l = P.list, i = l.indexOf(P.beat); play(l[(i < 0 ? 0 : i + d + l.length) % l.length]); }
$("#toggle").onclick = () => play(P.beat || P.list[0]);
$("#next").onclick = () => skip(1); $("#prev").onclick = () => skip(-1);
$("#addcur").onclick = () => P.beat ? add(P.beat.id, "lease") : toast("Play a beat first");
$("#seek").oninput = e => { if (!P.beat) return; const was = P.on; halt(); P.pos = Math.min(+e.target.value, MAX - .5); tick(); if (was) start(); };
const vz = $("#viz").getContext("2d"), vd = new Uint8Array(128);
(function draw() {
  requestAnimationFrame(draw); vz.clearRect(0, 0, 300, 68);
  if (Snd.analyser) Snd.analyser.getByteFrequencyData(vd);
  vz.fillStyle = P.beat ? GENRES[P.beat.genre].color : "#ff4fb8";
  for (let i = 0; i < 30; i++) { const h = 3 + vd[i * 2 + 1] / 255 * 64; vz.fillRect(i * 10, 68 - h, 6, h); }
})();

/* ---------- cart ---------- */
function count() { $("#count").textContent = cart.length; }
function add(id, lic) {
  const had = cart.find(c => c.id === id);
  if (had) had.lic = lic; else cart.push({ id, lic });
  store.set("cart", cart); count(); toast(`${byId(id).title} added (${LICENSES[lic].name})`);
}
function totals() {
  const prices = cart.map(c => LICENSES[c.lic].price).sort((a, b) => b - a);
  const sub = prices.reduce((a, b) => a + b, 0);
  const off = STORE.dealEvery3 ? prices.filter((_, i) => i % 3 === 2).reduce((a, b) => a + b, 0) : 0;
  return { sub, off, total: sub - off };
}

/* ---------- beat cards ---------- */
function card(b) {
  const g = GENRES[b.genre];
  return `<article class="card" data-id="${b.id}" style="--c:${g.color}"><div class="art">
<button class="fav ${favs.includes(b.id) ? "on" : ""}" aria-label="Favourite ${b.title}" aria-pressed="${favs.includes(b.id)}">♥</button>
<button class="play" aria-label="Preview ${b.title}">▶</button></div>
<div><h3>${b.title}</h3><div class="meta">${g.name} · ${b.bpm} BPM · ${b.key} · ${b.mood}</div></div>
<div class="buy"><select aria-label="Licence for ${b.title}" id="lic-${b.id}">${Object.entries(LICENSES).map(([k, l]) => `<option value="${k}">${l.name} ${money(l.price)}</option>`).join("")}</select>
<button class="primary add">Add</button></div></article>`;
}
function tilt(el) {
  if (!matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)").matches) return;
  el.onpointermove = e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; el.style.transform = `rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`; };
  el.onpointerleave = () => el.style.transform = "";
}
function mount(box, list) {
  box.innerHTML = list.length ? list.map(card).join("") : `<p class="mute">No beats match. Clear the search or pick another mood.</p>`;
  $$(".card", box).forEach(c => {
    const b = byId(c.dataset.id); tilt(c);
    $(".play", c).onclick = () => { P.list = list; play(b); };
    $(".add", c).onclick = () => add(b.id, $("select", c).value);
    $(".fav", c).onclick = e => {
      const i = favs.indexOf(b.id); i < 0 ? favs.push(b.id) : favs.splice(i, 1); store.set(favKey(), favs);
      e.target.classList.toggle("on", i < 0); e.target.setAttribute("aria-pressed", i < 0);
    };
  });
  paint();
}
function browser(el, base) {
  el.innerHTML = `<div class="filters"><input id="q" type="search" placeholder="Search beats by name, key or BPM" aria-label="Search beats">
<select id="mood" aria-label="Mood"><option value="">All moods</option><option>Chill</option><option>Dark</option><option>Hype</option><option>Soulful</option></select>
<select id="sort" aria-label="Sort"><option value="">Featured</option><option value="slow">Slowest first</option><option value="fast">Fastest first</option><option value="az">A to Z</option></select>
<button id="onlyfav" aria-pressed="false">♥ Favourites</button></div><div class="grid" id="list"></div>`;
  let fav = false;
  const run = () => {
    const q = $("#q").value.toLowerCase(), m = $("#mood").value, s = $("#sort").value;
    let l = base.filter(b => `${b.title} ${b.key} ${b.bpm}`.toLowerCase().includes(q) && (!m || b.mood === m) && (!fav || favs.includes(b.id)));
    if (s) l.sort((a, b) => s === "slow" ? a.bpm - b.bpm : s === "fast" ? b.bpm - a.bpm : a.title.localeCompare(b.title));
    P.list = l.length ? l : base; mount($("#list"), l);
  };
  $("#q").oninput = run; $("#mood").onchange = run; $("#sort").onchange = run;
  $("#onlyfav").onclick = e => { fav = !fav; e.target.classList.toggle("primary", fav); e.target.setAttribute("aria-pressed", fav); run(); };
  run();
}
const heroHTML = (title, btns) => `<div class="hero"><canvas id="scene" aria-hidden="true"></canvas><div class="wrap"><div class="copy"><h1>${title}</h1><div class="row">${btns}</div></div></div></div>`;
const ticker = t => `<div class="ticker" aria-hidden="true"><div>${(t + "  ★  ").repeat(8)}</div></div>`;
const deal = STORE.dealEvery3 ? "BUY 3 BEATS, THE CHEAPEST IS FREE" : "NEW BEATS IN FIVE GENRES";

/* ---------- sending orders ---------- */
function sendBox(el, text, what) {
  const wa = STORE.whatsapp ? `<a class="btn primary" target="_blank" rel="noopener" href="https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(text)}">Open WhatsApp</a>` : "";
  el.innerHTML = `<h3>Your ${what} is ready to send</h3><p class="mute">Nothing has been sent or paid yet. ${STORE.whatsapp || STORE.email ? "Send this message to the studio: " + [STORE.whatsapp && "WhatsApp +" + STORE.whatsapp, STORE.email].filter(Boolean).join(" or ") : "Copy it and send it to idbiggboy studio by DM. Direct ordering is opening soon."}</p><pre></pre><div class="row"><button id="copy">Copy message</button>${wa}</div>`;
  $("pre", el).textContent = text;
  $("#copy", el).onclick = () => navigator.clipboard.writeText(text).then(() => toast("Copied"), () => { getSelection().selectAllChildren($("pre", el)); toast("Selected. Press copy on your device."); });
  el.hidden = false; el.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

/* ---------- pages ---------- */
const app = $("#app");
const pages = {
  index() {
    app.innerHTML = heroHTML("Beats that move the whole hood", `<button class="primary" id="spin">Surprise me</button><a class="btn" href="#genres">Browse genres</a>`) + ticker(deal) +
      `<section class="wrap" id="genres"><div class="head"><h2>Pick your sound</h2></div><div class="genres">${Object.entries(GENRES).map(([k, g]) => `<a class="gcard" href="${k}.html" style="--c:${g.color}"><h3>${g.name}</h3><span class="mute">${g.line}</span></a>`).join("")}</div></section>
<section class="wrap"><div class="head"><h2>Fresh out the studio</h2><span class="mute">One from every genre</span></div><div class="grid" id="fresh"></div></section>
<section class="wrap"><div class="box"><h2>Not sure what you need?</h2><p class="mute">Answer two questions and get three beats.</p>
<div class="row" style="margin:14px 0"><label>Your energy <select id="qm"><option>Hype</option><option>Chill</option><option>Dark</option><option>Soulful</option></select></label>
<label>You want to <select id="qg"><option value="hiphop,drill,trap">rap</option><option value="amapiano,gqom">get people dancing</option><option value="hiphop,amapiano,trap">sing</option></select></label>
<button class="primary" id="match">Find my beats</button></div><div class="grid" id="matches"></div></div></section>`;
    const fresh = Object.keys(GENRES).map(k => BEATS.find(b => b.genre === k)).filter(Boolean);
    P.list = fresh; mount($("#fresh"), fresh);
    tilts();
    $("#spin").onclick = () => { const b = BEATS[Math.floor(Math.random() * BEATS.length)]; P.list = BEATS; if (P.on && P.beat === b) return; play(b); toast(`You got ${b.title} (${GENRES[b.genre].name})`); };
    $("#match").onclick = () => {
      const gs = $("#qg").value.split(","), m = $("#qm").value;
      const l = BEATS.filter(b => gs.includes(b.genre)).sort((a, b) => (b.mood === m) - (a.mood === m) || Math.random() - .5).slice(0, 3);
      mount($("#matches"), l);
    };
    hero3d($("#scene"), "home");
  },
  genre() {
    const g = GENRES[page], list = BEATS.filter(b => b.genre === page);
    app.innerHTML = heroHTML(`${g.name} beats`, `<button class="primary" id="playall">▶ Play the first beat</button><a class="btn" href="#beats">See all ${list.length}</a>`)
      + ticker(`${g.name.toUpperCase()} BY IDBIGGBOY STUDIO  ★  ${deal}`) + `<section class="wrap" id="beats"><div class="head"><h2>All ${g.name.toLowerCase()} beats</h2></div><div id="browse"></div></section>`;
    browser($("#browse"), list);
    $("#playall").onclick = () => play(P.list[0]);
    hero3d($("#scene"), page);
  },
  licensing() {
    const L = Object.values(LICENSES), row = (n, k) => `<tr><td>${n}</td>${L.map(l => `<td>${k === "price" ? money(l.price) : l[k]}</td>`).join("")}</tr>`;
    const faq = [["How long is the preview?", `Each preview plays for ${MAXT} and then stops.`], ["When do I get my files?", "After the studio confirms your payment, your files are sent to you."], ["Do I need to credit the producer?", "Yes. Write “Prod. by idbiggboy” in the song title or description."], ["Can I upgrade a lease later?", "Yes, if nobody has bought the beat exclusively. You pay the difference."], ["Can someone else use my leased beat?", "Yes. Leases are shared. Buy the exclusive licence if you want the beat alone."]];
    app.innerHTML = `<section class="wrap"><div class="head"><h2>Licences and prices</h2><span class="mute">${deal.toLowerCase()}</span></div><div class="tablewrap box"><table><tr><th></th>${L.map(l => `<th>${l.name}</th>`).join("")}</tr>${row("Price", "price")}${row("Files", "files")}${row("Streams", "streams")}${row("Videos", "videos")}${row("Ownership", "own")}</table></div></section>
<section class="wrap"><h2>Questions</h2>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>`;
  },
  custom() {
    app.innerHTML = `<section class="wrap"><div class="head"><h2>Order a custom beat</h2><span class="mute">Tell the producer what you hear in your head.</span></div><div class="two">
<form class="box" id="f"><label>Your name or artist name<input id="cn" required></label><label>Your contact (phone, email or social handle)<input id="cc" required></label>
<label>Genre<select id="cg">${Object.values(GENRES).map(g => `<option>${g.name}</option>`).join("")}</select></label>
<label>Reference song or vibe<input id="cr" placeholder="e.g. slow and dark with piano"></label>
<label>Budget<select id="cb"><option>R500 to R1 000</option><option>R1 000 to R2 500</option><option>R2 500 or more</option></select></label>
<label>Anything else<textarea id="ce" rows="4"></textarea></label><button class="primary">Create my request</button></form>
<div class="box" id="out" hidden></div></div></section>`;
    $("#f").onsubmit = e => { e.preventDefault(); sendBox($("#out"), `CUSTOM BEAT REQUEST - idbiggboy studio\nName: ${$("#cn").value}\nContact: ${$("#cc").value}\nGenre: ${$("#cg").value}\nVibe: ${$("#cr").value || "-"}\nBudget: ${$("#cb").value}\nNotes: ${$("#ce").value || "-"}`, "request"); };
  },
  cart() {
    app.innerHTML = `<section class="wrap"><div class="head"><h2>Your cart</h2></div><div class="two"><div class="box" id="items"></div><div class="box" id="out" hidden></div></div></section>`;
    const render = () => {
      cart = cart.filter(c => byId(c.id) && LICENSES[c.lic]);
      const t = totals();
      $("#items").innerHTML = cart.length ? cart.map((c, i) => `<div class="line"><div><b>${byId(c.id).title}</b><div class="meta">${GENRES[byId(c.id).genre].name}</div></div>
<div class="row"><select data-i="${i}" id="c-${c.id}" aria-label="Licence">${Object.entries(LICENSES).map(([k, l]) => `<option value="${k}" ${k === c.lic ? "selected" : ""}>${l.name} ${money(l.price)}</option>`).join("")}</select><button data-x="${i}" aria-label="Remove">✕</button></div></div>`).join("") +
        `<div class="line"><span>Subtotal</span><span>${money(t.sub)}</span></div>${t.off ? `<div class="line"><span>3 beat deal</span><span>- ${money(t.off)}</span></div>` : ""}<div class="line"><b>Total</b><b>${money(t.total)}</b></div>
<form id="f" class="row" style="margin-top:14px"><input id="on" placeholder="Your name" aria-label="Your name" required><input id="oc" placeholder="Phone or email" aria-label="Phone or email" required><button class="primary">Create my order</button></form>`
        : `<p>Your cart is empty.</p><p style="margin-top:12px"><a class="btn primary" href="index.html#genres">Find beats</a></p>`;
      if (user() && $("#f")) { $("#on").value = user().username; $("#oc").value = session; }
      $$("[data-x]").forEach(b => b.onclick = () => { cart.splice(+b.dataset.x, 1); store.set("cart", cart); count(); $("#out").hidden = true; render(); });
      $$("select[data-i]").forEach(s => s.onchange = () => { cart[+s.dataset.i].lic = s.value; store.set("cart", cart); $("#out").hidden = true; render(); });
      if ($("#f")) $("#f").onsubmit = e => { e.preventDefault(); if (user()) { user().orders.unshift({ date: new Date().toLocaleDateString("en-ZA"), items: cart.map(c => byId(c.id).title).join(", "), total: totals().total }); store.set("users", users); } sendBox($("#out"), `BEAT ORDER - idbiggboy studio${user()?.username ? "\nUsername: " + user().username : ""}\nName: ${$("#on").value}\nContact: ${$("#oc").value}\n\n${cart.map(c => `- ${byId(c.id).title} (${GENRES[byId(c.id).genre].name}), ${LICENSES[c.lic].name}: ${money(LICENSES[c.lic].price)}`).join("\n")}\n\nTotal: ${money(totals().total)}`, "order"); };
    };
    render();
  },
  profile() {
    const esc = v => String(v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
    const hash = async (pw, salt) => {
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
      return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 150000 }, key, 256));
    };
    const save = () => { store.set("users", users); store.set("session", session); };
    const enter = () => { favs = store.get(favKey(), []); save(); whoami(); render(); };
    let mode = Object.keys(users).length ? "login" : "signup";
    function auth() {
      const up = mode === "signup";
      app.innerHTML = `<section class="wrap"><div class="auth"><h2 style="margin-bottom:18px">My profile</h2>
<div class="tabs"><button data-m="signup" class="${up ? "primary" : ""}">Sign up</button><button data-m="login" class="${up ? "" : "primary"}">Log in</button></div>
<form class="box" id="f" novalidate><label>Email<input id="em" type="email" autocomplete="email"></label>
<label>Password<input id="pw" type="password" autocomplete="${up ? "new-password" : "current-password"}" placeholder="${up ? "At least 8 characters" : ""}"></label>
${up ? `<label>Repeat password<input id="pw2" type="password" autocomplete="new-password"></label>` : ""}
<p class="err" id="err" role="alert"></p><button class="primary">${up ? "Create account" : "Log in"}</button>
<p class="meta">Your profile is saved on this device and browser only.</p></form></div></section>`;
      $$("[data-m]").forEach(b => b.onclick = () => { mode = b.dataset.m; auth(); });
      $("#f").onsubmit = async e => {
        e.preventDefault();
        const em = $("#em").value.trim().toLowerCase(), pw = $("#pw").value, fail = m => $("#err").textContent = m;
        if (!/^\S+@\S+\.\S+$/.test(em)) return fail("Enter a valid email address.");
        if (!window.crypto?.subtle) return fail("Accounts need a secure (https) connection.");
        if (up) {
          if (pw.length < 8) return fail("Use at least 8 characters for your password.");
          if (pw !== $("#pw2").value) return fail("The two passwords do not match.");
          if (users[em]) return fail("That email already has a profile here. Log in instead.");
          const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
          users[em] = { salt, hash: await hash(pw, salt), username: "", orders: [] };
          store.set("favs:" + em, favs);
        } else if (!users[em] || await hash(pw, users[em].salt) !== users[em].hash) return fail("Wrong email or password.");
        session = em; enter();
      };
    }
    function pickName() {
      app.innerHTML = `<section class="wrap"><div class="auth"><h2>Create your bigg boy username</h2><form class="box" id="f" style="margin-top:18px" novalidate>
<label>Username<input id="un" maxlength="20" autocomplete="username" placeholder="e.g. BiggBoyThabo"></label><p class="err" id="err" role="alert"></p><button class="primary">Save username</button></form></div></section>`;
      $("#f").onsubmit = e => {
        e.preventDefault(); const n = $("#un").value.trim();
        if (!/^[A-Za-z0-9_.]{3,20}$/.test(n)) return $("#err").textContent = "Use 3 to 20 letters, numbers, dots or underscores.";
        if (Object.values(users).some(u => u.username.toLowerCase() === n.toLowerCase())) return $("#err").textContent = "That username is taken. Try another.";
        user().username = n; save(); whoami(); render(); toast("Welcome, " + n);
      };
    }
    function dash() {
      const u = user(), liked = favs.map(byId).filter(Boolean);
      app.innerHTML = `<section class="wrap"><div class="box row" style="gap:18px"><div class="avatar">${esc(u.username[0].toUpperCase())}</div><div style="min-width:0"><h2>${esc(u.username)}</h2><p class="mute" style="word-break:break-all">${esc(session)}</p></div></div>
<div class="row" style="margin-top:14px"><a class="btn primary" href="cart.html">My cart (${cart.length})</a><button id="rename">Change username</button><button id="out">Log out</button><button id="del">Delete profile</button></div></section>
<section class="wrap"><h2 style="margin-bottom:18px">My favourite beats</h2><div class="grid" id="liked"></div></section>
<section class="wrap"><h2>My orders</h2>${u.orders.length ? u.orders.map(o => `<div class="line"><div><b>${esc(o.items)}</b><div class="meta">Prepared ${esc(o.date)}</div></div><b>${money(o.total)}</b></div>`).join("") : `<p class="mute">Orders you create will show here.</p>`}</section>`;
      if (liked.length) { P.list = liked; mount($("#liked"), liked); } else $("#liked").innerHTML = `<p class="mute">Tap the ♥ on any beat to save it here.</p>`;
      $("#rename").onclick = () => { u.username = ""; save(); whoami(); render(); };
      $("#out").onclick = () => { session = null; enter(); };
      let sure = false;
      $("#del").onclick = e => { if (!sure) { sure = true; e.target.textContent = "Tap again to delete"; return; } try { localStorage.removeItem("idb_favs:" + session); } catch (x) {} delete users[session]; session = null; mode = "signup"; enter(); };
    }
    function render() { !user() ? auth() : !user().username ? pickName() : dash(); }
    render();
  },
  studio() {
    const T = [["Kick", t => Snd.V.kick(t, Snd.master)], ["Snare", t => Snd.V.snare(t, Snd.master)], ["Clap", t => Snd.V.clap(t, Snd.master)], ["Hat", t => Snd.V.hat(t, Snd.master)], ["Shaker", t => Snd.V.shaker(t, Snd.master)], ["808", t => Snd.V.bass808(t, Snd.master, 36, .4)], ["Log", t => Snd.V.log(t, Snd.master, 43)], ["Stab", t => Snd.V.stab(t, Snd.master, 48)]];
    const PRE = { hiphop: [90, [[0,7,10],[4,12],[],[0,2,4,6,8,10,12,14],[],[0,10],[],[]]], drill: [142, [[0,3,10],[6,12],[],[0,3,6,8,11,14],[],[0,10],[],[]]], trap: [140, [[0,7,10],[],[8],[0,2,4,6,8,10,12,13,14,15],[],[0,7],[],[]]], amapiano: [112, [[0,4,8,12],[],[12],[],[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],[],[3,6,11,14],[]]], gqom: [126, [[0,3,8,11,14],[],[4,12],[],[1,3,5,7,9,11,13,15],[],[],[0,6]]] };
    const blank = () => T.map(() => Array(16).fill(false));
    let grid = store.get("grid", null), bpm = store.get("bpm", 112), timer = null, n = 0, next = 0;
    app.innerHTML = `<section class="wrap"><div class="head"><h2>Beat maker</h2><span class="mute">Tap squares to build a loop, or jam on the pads.</span></div><div class="box">
<div class="row" style="margin-bottom:14px"><button class="primary" id="go">▶ Play loop</button><button id="rand">Random</button><button id="clr">Clear</button>
<label>Style <select id="pre"><option value="">Choose</option>${Object.entries(GENRES).map(([k, g]) => `<option value="${k}">${g.name}</option>`).join("")}</select></label>
<label>Speed <input type="range" id="bpm" min="70" max="160"> <span id="bv"></span> BPM</label></div><div class="seq" id="seq"></div></div></section>
<section class="wrap"><div class="head"><h2>Drum pads</h2><span class="mute">Keys 1 to 8 work too</span></div><div class="pads" id="pads" style="max-width:520px">${T.map((t, i) => `<button data-p="${i}">${t[0]}<br><span class="meta">${i + 1}</span></button>`).join("")}</div></section>`;
    const load = k => { bpm = PRE[k][0]; grid = PRE[k][1].map(s => Array.from({ length: 16 }, (_, i) => s.includes(i))); };
    if (!grid || grid.length !== T.length) load("amapiano");
    const save = () => { store.set("grid", grid); store.set("bpm", bpm); };
    const render = () => {
      $("#seq").innerHTML = T.map((t, r) => `<div class="track"><span>${t[0]}</span>${grid[r].map((v, i) => `<button data-r="${r}" data-s="${i}" class="${v ? "on" : ""}" aria-label="${t[0]} step ${i + 1}" aria-pressed="${v}"></button>`).join("")}</div>`).join("");
      $("#bpm").value = bpm; $("#bv").textContent = bpm;
    };
    $("#seq").onclick = e => { const d = e.target.dataset; if (d.s === undefined) return; const v = grid[d.r][d.s] = !grid[d.r][d.s]; e.target.classList.toggle("on", v); e.target.setAttribute("aria-pressed", v); save(); };
    const stop = () => { clearInterval(timer); timer = null; $("#go").textContent = "▶ Play loop"; };
    addEventListener("preview-start", stop);
    $("#go").onclick = () => {
      if (timer) return stop();
      halt(); paint(); const ctx = Snd.init(); n = 0; next = ctx.currentTime + .05; $("#go").textContent = "❚❚ Stop loop";
      timer = setInterval(() => {
        if (next < ctx.currentTime) next = ctx.currentTime + .02;
        while (next < ctx.currentTime + .12) {
          const s = n % 16; T.forEach((t, r) => grid[r][s] && t[1](next));
          setTimeout(() => $$(".track button").forEach(b => b.classList.toggle("now", +b.dataset.s === s && !!timer)), Math.max(0, (next - ctx.currentTime) * 1000));
          next += 60 / bpm / 4; n++;
        }
      }, 25);
    };
    $("#bpm").oninput = e => { bpm = +e.target.value; $("#bv").textContent = bpm; save(); };
    $("#pre").onchange = e => { if (e.target.value) { load(e.target.value); render(); save(); } };
    $("#clr").onclick = () => { grid = blank(); render(); save(); };
    $("#rand").onclick = () => { grid = blank().map((row, r) => row.map((_, i) => Math.random() < ([.2, .08, .06, .4, .2, .12, .14, .08][r]) || (r === 0 && i === 0))); render(); save(); };
    const hit = i => { const c = Snd.init(); T[i][1](c.currentTime + .005); const b = $(`[data-p="${i}"]`); b.classList.add("hit"); setTimeout(() => b.classList.remove("hit"), 100); };
    $$("[data-p]").forEach(b => { b.onpointerdown = () => hit(+b.dataset.p); b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(+b.dataset.p); } }; });
    addEventListener("keydown", e => { if (/^[1-8]$/.test(e.key) && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) hit(e.key - 1); });
    render();
  },
  battle() {
    app.innerHTML = `<section class="wrap"><div class="head"><h2>Beat battle</h2><span class="mute">Play both, keep the harder one. The winner stays on.</span></div>
<div class="row" style="margin-bottom:18px"><label>Genre <select id="bg"><option value="">All genres</option>${Object.entries(GENRES).map(([k, g]) => `<option value="${k}">${g.name}</option>`).join("")}</select></label><button id="again">Restart</button><b id="round"></b></div><div id="arena"></div></section>`;
    let pool, pair, round, total;
    const show = () => {
      if (pair.length === 1) { $("#round").textContent = "Champion"; $("#arena").innerHTML = `<div class="grid" id="vs"></div>`; mount($("#vs"), pair); toast(`🏆 ${pair[0].title} wins`); return; }
      $("#round").textContent = `Round ${round} of ${total}`;
      $("#arena").innerHTML = `<div class="grid" id="vs"></div><div class="row" style="margin-top:16px">${pair.map((b, i) => `<button class="primary" data-w="${i}">${b.title} wins</button>`).join("")}</div>`;
      P.list = pair; mount($("#vs"), pair);
      $$("[data-w]").forEach(btn => btn.onclick = () => { const w = pair[+btn.dataset.w]; halt(); paint(); round++; pair = pool.length ? [w, pool.pop()] : [w]; show(); });
    };
    const begin = () => {
      halt(); const g = $("#bg").value;
      pool = BEATS.filter(b => !g || b.genre === g).sort(() => Math.random() - .5).slice(0, 6);
      total = pool.length - 1; round = 1; pair = pool.length > 1 ? [pool.pop(), pool.pop()] : [pool.pop()]; show();
    };
    $("#bg").onchange = begin; $("#again").onclick = begin; begin();
  }
};
function tilts() { $$(".gcard").forEach(tilt); }
const whoami = () => $("#me").textContent = user()?.username ? user().username : "Log in";
whoami(); count();
(pages[page] || pages.genre)();
})();
