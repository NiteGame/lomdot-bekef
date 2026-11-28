// App shell: screens, routing (#/…), progress, speech.
const Store = {
  key: "ivrit-app-v1",
  d: { l: {}, days: [], xp: 0 },
  load() { try { const r = localStorage.getItem(this.key); if (r) this.d = Object.assign(this.d, JSON.parse(r)); } catch (e) {} },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) {} },
  stars(id) { return (this.d.l[id] || {}).s || 0; },
  finish(id, stars, score) {
    const r = this.d.l[id] || {}; r.s = Math.max(r.s || 0, stars); this.d.l[id] = r;
    this.d.xp += score;
    const today = new Date().toISOString().slice(0, 10);
    if (!this.d.days.includes(today)) this.d.days.push(today);
    this.save();
  },
  streak() {
    const set = new Set(this.d.days); let n = 0; const d = new Date();
    if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
    while (set.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  },
  totalStars() { return Object.values(this.d.l).reduce((a, r) => a + (r.s || 0), 0); },
};
Store.load();

const Speech = {
  voice: null,
  init() {
    if (!("speechSynthesis" in window)) return;
    const pickV = () => { this.voice = speechSynthesis.getVoices().find((v) => /^he|iw/i.test(v.lang)) || null; };
    pickV(); speechSynthesis.onvoiceschanged = pickV;
  },
  say(t) {
    if (!("speechSynthesis" in window)) return toast("אין במכשיר הזה הקראה קולית 🙈");
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "he-IL"; u.rate = 0.8; if (this.voice) u.voice = this.voice;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
    if (!this.voice) toast("אם לא שומעים – צריך להתקין קול עברי בהגדרות ההקראה 🔈");
  },
};
Speech.init();

// Android Chrome offers installation through this event; we show our own button for it on the home screen.
let installPrompt = null;
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(); installPrompt = e;
  const b = document.querySelector("#install"); if (b) b.hidden = false;
});
addEventListener("appinstalled", () => { installPrompt = null; toast("האפליקציה הותקנה! 🎉 מחפשים את האייקון במסך הבית"); });

function toast(msg) {
  let t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("on");
  clearTimeout(toast._h); toast._h = setTimeout(() => t.classList.remove("on"), 2600);
}

const App = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const view = () => $("#app");
  const PRAISE = ["כל הכבוד! 🎉", "מדהים! ✨", "אלופה! 🏆", "יופי! 💜", "בדיוק! 🌟", "וואו, איזה כישרון! 😍"];
  const OOPS = ["כמעט! 🙈", "לא נורא, ממשיכות 💪", "אוי, טעות קטנה 🤏"];
  const TOPICS = { nq: { name: "ניקוד", lessons: NQ_LESSONS, color: "pink" }, num: { name: "שם המספר", lessons: NUM_LESSONS, color: "purple" } };
  // random-practice modes: 10 shuffled questions drawn from every lesson of the chosen topic(s)
  const RANDOM = {
    rnd: { title: "הכול מעורבב", sub: "ניקוד + שם המספר", icon: "🎲", nq: 5, num: 5, color: "gold" },
    "rnd-nq": { title: "ניקוד אקראי", sub: "כל סימני הניקוד ומילים", icon: "אָ", nq: 10, num: 0, color: "pink" },
    "rnd-num": { title: "שם המספר אקראי", sub: "כל הכללים ביחד", icon: "🔢", nq: 0, num: 10, color: "purple" },
  };
  const ALL_NQ = { id: "all", ids: NIQQUD.map((n) => n.id), words: true };
  const lessonById = (id) => NQ_LESSONS.find((l) => l.id === id) || NUM_LESSONS.find((l) => l.id === id);
  const topicOf = (id) => (id.startsWith("v") ? "nq" : "num");
  const sceneFor = (id) => (id === "kubutz" ? "kibbutz" : id === "shva" ? "stop" : ["hpatach", "hsegol", "hkamatz"].includes(id) ? "hataf" : id);
  const starStr = (n) => "★".repeat(n) + "☆".repeat(3 - n);
  const nextLesson = (t) => TOPICS[t].lessons.find((l) => !Store.stars(l.id)) || null;
  const topicPct = (t) => Math.round((100 * TOPICS[t].lessons.reduce((a, l) => a + Store.stars(l.id), 0)) / (TOPICS[t].lessons.length * 3));

  function render(html) {
    Art.clearAll();
    view().innerHTML = html;
    view().scrollTop = 0; window.scrollTo(0, 0);
    // mount p5 scenes
    view().querySelectorAll(".art[data-scene]").forEach((el) => {
      const opts = el.dataset.opts ? JSON.parse(el.dataset.opts) : {};
      const ctl = el.parentElement.querySelector(".art-ctl");
      Art.mount(el, el.dataset.scene, Object.assign(opts, { controls: ctl }));
    });
    view().querySelectorAll("[data-say]").forEach((b) => (b.onclick = () => Speech.say(b.dataset.say)));
  }
  const topbar = (back, title, extra = "") => `<header class="topbar"><a class="back" href="${back}" aria-label="חזרה">→</a><h1>${title}</h1>${extra}</header>`;

  // ───────── home ─────────
  function home() {
    const tips = NIQQUD.slice(0, 9).map((n) => `<b class="nq">${n.name}</b> – ${n.tip}`).concat([
      "<b>שם המספר:</b> הבנים לקחו את הה׳ – שלושה ילדים, שלוש ילדות.",
      "<b>שם המספר:</b> לא בטוחה אם זכר או נקבה? תגידי \"אחד\" או \"אחת\" ותשמעי.",
    ]);
    render(`
      <section class="home">
        <header class="hero">
          <a class="love-btn" href="#/love">💌 לשירה אהובתי</a>
          <div class="hi">שלום, אלופה! 💜</div>
          <div class="sub">מה לומדות היום?</div>
          <div class="chips"><span class="chip">🔥 ${Store.streak()} ימים ברצף</span><span class="chip">⭐ ${Store.totalStars()} כוכבים</span></div>
        </header>
        <a class="topic pink" href="#/topic/nq">
          <div class="t-icon nq">אָ</div>
          <div class="t-body"><h2>ניקוד</h2><p>קָמָץ, פַּתָּח, סֶגּוֹל… עם טריקים לזכור</p><div class="bar"><span style="width:${topicPct("nq")}%"></span></div></div>
        </a>
        <a class="topic purple" href="#/topic/num">
          <div class="t-icon">3</div>
          <div class="t-body"><h2>שם המספר</h2><p>שלושה ילדים או שלוש ילדים?</p><div class="bar"><span style="width:${topicPct("num")}%"></span></div></div>
        </a>
        <a class="topic gold" href="#/random">
          <div class="t-icon">🎲</div>
          <div class="t-body"><h2>תרגול אקראי</h2><p>10 שאלות מכל השיעורים – בלי לדעת מה יגיע!</p></div>
        </a>
        <a class="topic mint" href="#/lab">
          <div class="t-icon">🧪</div>
          <div class="t-body"><h2>מעבדת הניקוד</h2><p>בונות הברות, רואות ושומעות</p></div>
        </a>
        <div class="tod"><b>💡 הטריק של היום</b><p>${tips[new Date().getDate() % tips.length]}</p></div>
        <button class="cta alt" id="install" ${installPrompt ? "" : "hidden"}>📲 התקיני כאפליקציה במסך הבית</button>
      </section>`);
    $("#install").onclick = async () => {
      if (!installPrompt) return;
      installPrompt.prompt();
      await installPrompt.userChoice.catch(() => {});
      installPrompt = null; $("#install").hidden = true;
    };
  }

  // ───────── topic path ─────────
  function topic(t) {
    const T = TOPICS[t], nx = nextLesson(t);
    render(`
      ${topbar("#/", T.name, `<span class="chip small">${topicPct(t)}%</span>`)}
      <section class="path ${T.color}">
        ${T.lessons.map((l, i) => {
          const s = Store.stars(l.id), cur = nx && nx.id === l.id;
          return `<a class="node z${i % 4} ${s ? "done" : ""} ${cur ? "cur" : ""}" href="#/learn/${l.id}">
            ${cur ? '<span class="here">את כאן 👇</span>' : ""}
            <span class="bubble ${t === "nq" ? "nq" : ""}">${l.icon}</span>
            <span class="st">${starStr(s)}</span>
            <span class="nm">${i + 1}. ${l.title}</span><small>${l.sub}</small>
          </a>`;
        }).join("")}
      </section>`);
  }

  // ───────── learn ─────────
  const tabs = (id, on) => `<nav class="tabs"><a class="${on === "l" ? "on" : ""}" href="#/learn/${id}">📖 לומדות</a><a class="${on === "p" ? "on" : ""}" href="#/practice/${id}">✏️ מתרגלות</a></nav>`;

  function nqCard(id) {
    const n = NQ[id];
    return `<article class="card">
      <div class="art" data-scene="${sceneFor(id)}" data-opts='{"id":"${id}"}'></div>
      <h3><span class="nq">${n.name}</span> <span class="sound">${SOUNDS[n.s]}</span></h3>
      <p class="tip">${n.tip}</p>
      <p class="twin">👯 ${n.twin}</p>
      <div class="ex">${n.ex.map((w) => `<button class="word nq" data-say="${w}">${w} <i>🔊</i></button>`).join("")}</div>
    </article>`;
  }
  function wordBreak(w) {
    return `<div class="wb">${parseWord(w).map((c) => `<span class="cell"><b class="nq">${c.t}</b><small>${c.v ? NQ[c.v].name : "—"}</small></span>`).join("")}<button class="say" data-say="${w}">🔊</button></div>`;
  }
  function cheatSheet() {
    const rows = [["a", ["kamatz", "patach", "hpatach"]], ["e", ["tsere", "segol", "hsegol"]], ["i", ["hiriq"]], ["o", ["holam", "hkamatz"]], ["u", ["shuruk", "kubutz"]], ["0", ["shva"]]];
    return `<article class="card"><h3>📋 דף סיכום – לפי צליל</h3><table class="cheat">${rows.map(([s, ids]) => `<tr><th>${SOUNDS[s]}</th><td>${ids.map((id) => `<span class="pill"><b class="nq">${syl(id.startsWith("h") && id !== "hiriq" && id !== "holam" ? "א" : "ב", id)}</b> ${NQ[id].name}</span>`).join("")}</td></tr>`).join("")}</table></article>`;
  }

  function learn(id) {
    const L = lessonById(id); if (!L) return home();
    const t = topicOf(id);
    let body = "";
    if (t === "nq") {
      if (L.ids.length && !L.words) body = L.ids.map(nqCard).join("");
      if (id === "v6") body = `<article class="card"><h3>📍 איפה הניקוד יושב?</h3>
          <p class="tip">רוב הניקוד יושב <b>מתחת</b> לאות. החוֹלָם יושב <b>למעלה</b> (בדרך כלל על ו׳: וֹ), והשׁוּרוּק <b>בתוך</b> הו׳ (וּ).</p>
          <p class="tip">קוראות אות + הניקוד שלה: בָּ = ב + אָ = \"בָּא\". ואז ממשיכות לאות הבאה.</p></article>
          <article class="card"><h3>🔍 מפרקות מילים</h3>${WORDS.slice(0, 8).map(wordBreak).join("")}</article>`;
      if (id === "v7") body = cheatSheet() + `<article class="card"><h3>🔍 עוד מילים לפירוק</h3>${WORDS.slice(8, 16).map(wordBreak).join("")}</article>`;
    } else {
      body = (NUM_CARDS[id] || [{ h: "מבחן אלופות 🏆", t: "כאן מתרגלות את כל הכללים ביחד: זכר/נקבה, 1–2, 3–10, 11–19, עשרות ומאות, ומספרים עם ה׳ הידיעה. בהצלחה!" }])
        .map((c) => `<article class="card">
          ${c.art ? `<div class="art" data-scene="${c.art}"></div><div class="art-ctl"></div>` : ""}
          <h3>${c.h}</h3><p class="tip">${c.t}</p>
          ${c.table ? numTable() : ""}
          ${c.ex ? `<ul class="exl">${c.ex.map((e) => `<li>${e}</li>`).join("")}</ul>` : ""}
        </article>`).join("");
    }
    render(`${topbar("#/topic/" + t, L.title)}${tabs(id, "l")}<section class="learn">${body}
      <a class="cta" href="#/practice/${id}">מוכנה? יאללה לתרגל ✏️</a></section>`);
  }
  function numTable() {
    const ns = [3, 4, 5, 6, 7, 8, 9, 10], hl = (w) => (w.endsWith("ה") && w !== "שמונה" ? `${w.slice(0, -1)}<b class="h">ה</b>` : w);
    return `<table class="ntab"><tr><th></th><th>👦 זכר</th><th>👧 נקבה</th></tr>
      ${ns.map((n) => `<tr><th>${n}</th><td>${hl(M_UNIT[n])}</td><td>${F_UNIT[n]}</td></tr>`).join("")}</table>`;
  }

  // ───────── love note ─────────
  function love() {
    Art.clearAll();
    view().innerHTML = `<section class="love">
        <div id="lovecv"></div>
        <div class="lovemsg">
          <p class="l1">לשירה אהובתי,</p>
          <p class="l2">אני מקווה שילך לך טוב במבחן,</p>
          <p class="l3">ממני כוכב. ⭐</p>
        </div>
        <p class="lovehint">געי בשמיים ✨</p>
        <a class="loveclose" href="#/">✕</a>
      </section>`;
    Art.mount($("#lovecv"), "love", { w: Math.min(innerWidth, 520), h: innerHeight });
  }

  // ───────── random practice chooser ─────────
  function randomMenu() {
    render(`${topbar("#/", "תרגול אקראי 🎲")}
      <section class="rmenu">
        <p class="tip">בוחרות נושא ומקבלות 10 שאלות מעורבבות מכל השיעורים. אפשר לחזור על זה שוב ושוב – כל פעם שאלות אחרות!</p>
        ${Object.entries(RANDOM).map(([k, r]) => `<a class="topic ${r.color}" href="#/practice/${k}">
          <div class="t-icon ${k === "rnd-nq" ? "nq" : ""}">${r.icon}</div>
          <div class="t-body"><h2>${r.title}</h2><p>${r.sub}</p>${Store.stars(k) ? `<p class="best">שיא: ${starStr(Store.stars(k))}</p>` : ""}</div></a>`).join("")}
      </section>`);
  }

  // ───────── practice ─────────
  function practice(id) {
    const R = RANDOM[id], L = R ? { id, title: R.title } : lessonById(id); if (!L) return home();
    const t = R ? "rnd" : topicOf(id);
    const qs = R
      ? Quiz.shuffle([...(R.nq ? Quiz.niqqud(ALL_NQ, R.nq) : []), ...(R.num ? Quiz.numbers(NUM_LESSONS.find((l) => l.id === "n7"), R.num) : [])])
      : t === "nq" ? Quiz.niqqud(L) : Quiz.numbers(L);
    const backHref = R ? "#/random" : `#/learn/${id}`;
    let i = 0, score = 0;
    render(`<header class="qbar"><a class="back" href="${backHref}">✕</a><div class="prog"><span id="pg"></span></div><span id="qn"></span></header>
      <section class="quiz">
        <div class="qcard"><p class="prompt" id="qp"></p><div class="big" id="qb"></div><button class="say" id="qs" hidden>🔊</button></div>
        <div class="opts" id="qo"></div>
        <div class="fb" id="fb" hidden><b id="fbt"></b><p id="fbw"></p><button class="cta" id="fbn">המשך ←</button></div>
      </section>`);
    const show = () => {
      const q = qs[i];
      $("#pg").style.width = (100 * i) / qs.length + "%"; $("#qn").textContent = `${i + 1}/${qs.length}`;
      $("#qp").innerHTML = q.prompt; $("#qb").innerHTML = q.big || ""; $("#qb").className = "big " + (q.bigCls || "");
      $("#qs").hidden = !q.say; $("#qs").onclick = () => Speech.say(q.say);
      $("#fb").hidden = true;
      $("#qo").className = "opts" + (q.nqOpts ? " nqo" : "") + (q.bigOpts ? " bigo" : "") + (q.opts.length === 2 ? " two" : "");
      $("#qo").innerHTML = q.opts.map((o, j) => `<button class="opt" data-j="${j}">${o}</button>`).join("");
      $("#qo").querySelectorAll(".opt").forEach((b) => (b.onclick = () => answer(+b.dataset.j)));
    };
    const answer = (j) => {
      const q = qs[i], ok = j === q.a;
      $("#qo").querySelectorAll(".opt").forEach((b, k) => { b.disabled = true; if (k === q.a) b.classList.add("right"); else if (k === j) b.classList.add("wrong"); });
      if (ok) score++; else if (navigator.vibrate) navigator.vibrate(60);
      $("#fb").hidden = false; $("#fb").className = "fb " + (ok ? "ok" : "no");
      $("#fbt").textContent = ok ? Quiz.pick(PRAISE) : Quiz.pick(OOPS);
      $("#fbw").innerHTML = q.why;
      $("#fbn").onclick = () => { i++; i < qs.length ? show() : results(); };
      $("#fbn").focus();
    };
    const results = () => {
      const stars = score >= qs.length ? 3 : score >= qs.length - 2 ? 2 : score >= qs.length / 2 ? 1 : 0;
      Store.finish(id, stars, score);
      const L2 = R ? [] : TOPICS[t].lessons, nx = R ? null : L2[L2.findIndex((l) => l.id === id) + 1];
      render(`<section class="result">
        <div class="bigstars">${[0, 1, 2].map((k) => `<span class="${k < stars ? "on" : ""}" style="animation-delay:${k * 0.25}s">★</span>`).join("")}</div>
        <h2>${stars === 3 ? "מושלם! 🏆" : stars === 2 ? "כל הכבוד! 🎉" : stars === 1 ? "יפה מאוד! 💪" : "ננסה שוב? 💜"}</h2>
        <p class="score">${score} מתוך ${qs.length} נכון</p>
        <div class="rbtns">
          <a class="cta" href="#/practice/${id}?r=${Date.now()}">שוב 🔁</a>
          ${nx ? `<a class="cta alt" href="#/learn/${nx.id}">לשיעור הבא ←</a>` : ""}
          <a class="cta ghost" href="${R ? "#/random" : "#/topic/" + t}">${R ? "לתרגול אקראי אחר" : "למסלול"}</a>
        </div></section>`);
      if (stars === 3) confetti();
    };
    show();
  }

  function confetti() {
    const em = ["💜", "⭐", "🎉", "✨", "💖"];
    for (let k = 0; k < 28; k++) {
      const s = document.createElement("span"); s.className = "conf"; s.textContent = Quiz.pick(em);
      s.style.left = Math.random() * 100 + "vw"; s.style.animationDelay = Math.random() * 0.6 + "s"; s.style.fontSize = 18 + Math.random() * 18 + "px";
      document.body.appendChild(s); setTimeout(() => s.remove(), 3200);
    }
  }

  // ───────── lab ─────────
  function lab(letter = "ב", id = "kamatz") {
    const LET = ["א", "ב", "ג", "ד", "ה", "ח", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "ר", "ת"];
    const gut = GUTTURALS.includes(letter) || letter === "ה";
    if (!gut && ["hpatach", "hsegol", "hkamatz"].includes(id)) id = "kamatz";
    const n = NQ[id], s = syl(letter, id);
    render(`${topbar("#/", "מעבדת הניקוד 🧪")}
      <section class="lab">
        <div class="card"><div class="art" data-scene="${sceneFor(id)}" data-opts='{"id":"${id}","letter":"${letter}"}'></div>
          <h3><span class="nq">${n.name}</span> <span class="sound">${SOUNDS[n.s]}</span> <button class="say" data-say="${s}">🔊</button></h3>
          <p class="tip">${n.tip}</p></div>
        <h4>בחרי אות</h4>
        <div class="grid let">${LET.map((l) => `<button class="${l === letter ? "on" : ""}" data-l="${l}">${l}</button>`).join("")}</div>
        <h4>בחרי ניקוד</h4>
        <div class="grid nqg">${NIQQUD.map((q) => {
          const dis = !gut && ["hpatach", "hsegol", "hkamatz"].includes(q.id);
          return `<button class="${q.id === id ? "on" : ""}" data-n="${q.id}" ${dis ? "disabled" : ""}><b class="nq">${syl(gut || dis ? letter : letter, q.id)}</b><small>${q.name}</small></button>`;
        }).join("")}</div>
      </section>`);
    view().querySelectorAll("[data-l]").forEach((b) => (b.onclick = () => lab(b.dataset.l, id)));
    view().querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => { lab(letter, b.dataset.n); Speech.voice && Speech.say(syl(letter, b.dataset.n)); }));
  }

  function route() {
    const h = location.hash.replace(/\?.*$/, "");
    let m;
    if ((m = h.match(/^#\/topic\/(nq|num)$/))) topic(m[1]);
    else if ((m = h.match(/^#\/learn\/(\w+)$/))) learn(m[1]);
    else if ((m = h.match(/^#\/practice\/([\w-]+)$/))) practice(m[1]);
    else if (h === "#/random") randomMenu();
    else if (h === "#/love") love();
    else if (h === "#/lab") lab();
    else home();
  }
  addEventListener("hashchange", route);
  return { route };
})();
addEventListener("load", App.route);
