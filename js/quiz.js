// Question generators. A question: { prompt, big (html), bigCls, opts: [html], nqOpts (bool), a (index), why, say }
const Quiz = (() => {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uniq = (a) => [...new Set(a)];
  const MAIN = ["kamatz", "patach", "tsere", "segol", "hiriq", "holam", "shuruk", "kubutz", "shva"];
  const ALLNQ = NIQQUD.map((n) => n.id);

  // build options from correct + distractors, shuffled
  function mc(correct, wrongs, extra) {
    const opts = shuffle(uniq([correct, ...wrongs.filter((w) => w !== correct)]).slice(0, 4));
    if (!opts.includes(correct)) opts[0] = correct;
    const o = shuffle(opts);
    return Object.assign({ opts: o, a: o.indexOf(correct) }, extra);
  }
  const letterFor = (id) => (["hpatach", "hsegol", "hkamatz"].includes(id) ? pick(GUTTURALS) : pick(CONSONANTS));
  const nqSpan = (s) => `<span class="nq">${s}</span>`;

  // ───────── ניקוד ─────────
  function nqName(ids) {
    const id = pick(ids), L = letterFor(id), pool = shuffle(ALLNQ.filter((x) => x !== id && (ids.includes(x) || MAIN.includes(x))));
    return mc(NQ[id].name, pool.slice(0, 3).map((x) => NQ[x].name), {
      prompt: "איך קוראים לניקוד הזה?", big: nqSpan(syl(L, id)), bigCls: "big-nq",
      why: NQ[id].tip, say: syl(L, id), nqOpts: true,
    });
  }
  function nqFind(ids) {
    const id = pick(ids), L = letterFor(id);
    const others = shuffle(ALLNQ.filter((x) => x !== id && (L === "א" || L === "ח" || L === "ע" ? true : !["hpatach", "hsegol", "hkamatz"].includes(x)))).slice(0, 3);
    const q = mc(syl(L, id), others.map((x) => syl(L, x)), { prompt: `איפה ה${NQ[id].name}?`, why: NQ[id].tip, nqOpts: true, bigOpts: true });
    q.opts = q.opts.map(nqSpan); q.a = q.opts.indexOf(nqSpan(syl(L, id)));
    q.prompt = `איפה <span class="nq hl">${NQ[id].name}</span>?`;
    return q;
  }
  function nqSound(ids) {
    const id = pick(ids), L = letterFor(id), right = SOUNDS[NQ[id].s];
    const wrong = shuffle(Object.values(SOUNDS).filter((s) => s !== right)).slice(0, 3);
    return mc(right, wrong, { prompt: "איך זה נשמע?", big: nqSpan(syl(L, id)), bigCls: "big-nq", why: `${NQ[id].name} נשמע ${right}. ${NQ[id].twin}`, say: syl(L, id) });
  }
  function nqTwin(ids) {
    const cand = ids.filter((id) => NIQQUD.some((o) => o.id !== id && o.s === NQ[id].s && MAIN.includes(o.id) && NQ[id].s !== "0"));
    if (!cand.length) return nqName(ids);
    const id = pick(cand), twin = NIQQUD.find((o) => o.id !== id && o.s === NQ[id].s && MAIN.includes(o.id));
    const wrong = shuffle(MAIN.filter((x) => NQ[x].s !== NQ[id].s)).slice(0, 3).map((x) => NQ[x].name);
    return mc(twin.name, wrong, { prompt: `מי נשמע בדיוק כמו <span class="nq hl">${NQ[id].name}</span>?`, nqOpts: true, why: NQ[id].twin });
  }
  function nqWord() {
    const w = pick(WORDS), parts = parseWord(w);
    const idx = shuffle(parts.map((c, i) => (c.v ? i : -1)).filter((i) => i >= 0))[0];
    const c = parts[idx], id = c.v;
    const mark = new Set([idx]);
    if ((id === "shuruk" || id === "holam") && c.base === "ו" && idx > 0) mark.add(idx - 1);
    const html = `<span class="nq word">${parts.map((q, i) => `<span class="${mark.has(i) ? "mk" : ""}">${q.t}</span>`).join("")}</span>`;
    const wrong = shuffle(MAIN.filter((x) => x !== id)).slice(0, 3).map((x) => NQ[x].name);
    return mc(NQ[id].name, wrong, { prompt: "איזה ניקוד יש באות הוורודה?", big: html, bigCls: "big-word", nqOpts: true, why: `${NQ[id].name}: ${NQ[id].tip}`, say: w });
  }

  function niqqud(lesson, n = 8) {
    const qs = [];
    for (let i = 0; i < n; i++) {
      if (lesson.words && (!lesson.ids.length || i % 3 === 2)) { qs.push(nqWord()); continue; }
      qs.push(pick([nqName, nqName, nqFind, nqSound, nqTwin])(lesson.ids));
    }
    return qs;
  }

  // ───────── שם המספר ─────────
  const em = (noun, n) => (n <= 10 ? noun[3].repeat(n) : `${noun[3]} × ${n}`);
  const G = (noun) => (noun[2] === "m" ? "זכר" : "נקבה");
  const ask = (n, noun) => `<div class="emo">${em(noun, n)}</div><div class="cnt">${n} ${noun[n === 1 ? 0 : 1]}</div>`;

  function gender() {
    const noun = Math.random() < 0.5 ? pick(NOUNS.filter((x) => x[4])) : pick(NOUNS);
    const r = noun[2] === "m" ? "זכר 👦" : "נקבה 👧";
    return mc(r, [noun[2] === "m" ? "נקבה 👧" : "זכר 👦"], {
      prompt: "זכר או נקבה?", big: `<div class="emo">${noun[3]}</div><div class="cnt">${noun[0]} <small>(${noun[1]})</small></div>`,
      why: noun[4] || `אומרים "${noun[0]} ${noun[2] === "m" ? "אחד" : "אחת"}" – ולכן ${G(noun)}.`,
    });
  }
  function oneTwo() {
    if (Math.random() < 0.2) {
      const h = pick([1, 2, 3, 5, 7]);
      return mc(`השעה ${F_ABS[h]}`, [`השעה ${M_ABS[h]}`, h === 2 ? "השעה שתי" : `השעה ${M_UNIT[h]}`], { prompt: `השעה ${h}:00. איך אומרים?`, big: `<div class="emo">⏰</div><div class="cnt">${h}:00</div>`, why: "בשעות (ובספירה) משתמשים בנקבה – כי \"שעה\" היא נקבה." });
    }
    const n = pick([1, 2]), noun = pick(REGULAR), M = noun[2] === "m";
    const wr = n === 1 ? [`${noun[0]} ${M ? "אחת" : "אחד"}`, `${M ? "אחד" : "אחת"} ${noun[0]}`] : [`${M ? "שתי" : "שני"} ${noun[1]}`, `${M ? "שניים" : "שתיים"} ${noun[1]}`];
    return mc(phrase(n, noun), wr, { prompt: "בחרי את הצירוף הנכון:", big: ask(n, noun), why: n === 1 ? "אחד/אחת בא אחרי שם העצם." : "לפני שם עצם: שני (זכר) / שתי (נקבה) – הצורה המקוצרת." });
  }
  const rule310 = (n, noun) => (n === 8 ? "שמונה – אותו דבר בזכר ובנקבה." : noun[2] === "m" ? `${noun[0]} – זכר, ולכן יש ה׳: ${M_UNIT[n]}.` : `${noun[0]} – נקבה, ולכן בלי ה׳: ${F_UNIT[n]}.`);
  function threeTen() {
    if (Math.random() < 0.15) {
      const h = pick([3, 4, 5, 6, 7, 9, 10]);
      return mc(`השעה ${F_UNIT[h]}`, [`השעה ${M_UNIT[h]}`], { prompt: `השעה ${h}:00. איך אומרים?`, big: `<div class="emo">⏰</div><div class="cnt">${h}:00</div>`, why: "שעה – נקבה, ולכן בלי ה׳: השעה " + F_UNIT[h] + "." });
    }
    const n = 3 + Math.floor(Math.random() * 8), noun = Math.random() < 0.25 ? pick(NOUNS.filter((x) => x[4])) : pick(REGULAR), M = noun[2] === "m";
    const wr = [`${(M ? F_UNIT : M_UNIT)[n]} ${noun[1]}`, `${(M ? M_UNIT : F_UNIT)[n]} ${noun[0]}`]; // gender swap, or singular noun
    return mc(phrase(n, noun), wr, { prompt: "בחרי את הצירוף הנכון:", big: ask(n, noun), why: rule310(n, noun) + (noun[4] ? " " + noun[4] : "") });
  }
  function teens() {
    const n = 11 + Math.floor(Math.random() * 9), noun = pick(REGULAR), M = noun[2] === "m", u = n - 10;
    const uM = n === 11 ? "אחד" : n === 12 ? "שנים" : M_UNIT[u], uF = n === 11 ? "אחת" : n === 12 ? "שתים" : F_UNIT[u];
    const wr = [`${(M ? F_TEEN : M_TEEN)[n]} ${noun[1]}`, M ? `${uM} עשרה ${noun[1]}` : `${uF} עשר ${noun[1]}`];
    return mc(phrase(n, noun), wr, { prompt: "בחרי את הצירוף הנכון:", big: ask(n, noun), why: M ? `זכר: הה׳ אצל היחידות – ${M_TEEN[n]}.` : `נקבה: הה׳ קופצת ל"עשרה" – ${F_TEEN[n]}.` });
  }
  function bigNums() {
    const r = Math.random();
    if (r < 0.5) {
      const n = (2 + Math.floor(Math.random() * 8)) * 10 + pick([1, 2, 3, 4, 5, 6, 7, 9]), noun = pick(REGULAR), M = noun[2] === "m", u = n % 10, t = n - u;
      const wrongU = u === 2 ? (M ? "שני" : "שתי") : (M ? F_ABS : M_ABS)[u];
      const wr = [`${TENS[t]} ו${wrongU} ${noun[1]}`, `${TENS[t]} ו${(M ? F_ABS : M_ABS)[u]} ${noun[1]}`];
      return mc(phrase(n, noun), wr, { prompt: "בחרי את הצירוף הנכון:", big: ask(n, noun), why: `העשרות לא משתנות; היחידות לפי הכלל (${G(noun)})${u === 2 ? ", ו־2 אחרי ו׳ – המלא: ושניים / ושתיים" : ""}.` });
    }
    if (r < 0.75) {
      const k = 2 + Math.floor(Math.random() * 8), N = k * 100;
      const right = `${HUNDREDS[N]} שקלים`, wr = k === 2 ? ["שתי מאות שקלים", "שני מאות שקלים"] : [`${M_UNIT[k]} מאות שקלים`, `${M_CONSTR[k]} מאות שקלים`];
      return mc(right, wr, { prompt: "בחרי את הצירוף הנכון:", big: `<div class="emo">🪙</div><div class="cnt">${N} שקלים</div>`, why: k === 2 ? "200 = מאתיים." : "מאה היא נקבה ← בלי ה׳: " + HUNDREDS[N] + "." });
    }
    const k = 2 + Math.floor(Math.random() * 8), N = k * 1000;
    const right = `${THOUSANDS[N]} שקלים`, wr = k === 2 ? ["שתי אלפים שקלים", "שניים אלפים שקלים"] : [`${F_UNIT[k]} אלפים שקלים`, `${F_UNIT[k]} אלף שקלים`];
    return mc(right, wr, { prompt: "בחרי את הצירוף הנכון:", big: `<div class="emo">💰</div><div class="cnt">${N.toLocaleString()} שקלים</div>`, why: k === 2 ? "2000 = אלפיים." : "אלף הוא זכר, ובאלפים משתמשים בצורת ת׳: " + THOUSANDS[N] + "." });
  }
  function definite() {
    const n = pick([2, 3, 4, 5, 6, 7, 9, 10]), noun = pick(REGULAR), M = noun[2] === "m", d = "ה" + noun[1];
    const right = `${(M ? M_CONSTR : F_CONSTR)[n]} ${d}`;
    const wr = n === 2 ? [`${M ? "שניים" : "שתיים"} ${d}`, `${M ? "שתי" : "שני"} ${d}`] : M ? [`${M_UNIT[n]} ${d}`, `${F_UNIT[n]} ${d}`] : [`${M_CONSTR[n]} ${d}`, `${M_UNIT[n]} ${d}`];
    return mc(right, wr, {
      prompt: `השלימי: "___ ${d} הגיעו" (${n})`, big: `<div class="emo">${em(noun, n)}</div><div class="cnt">${n} ${d}</div>`,
      why: n === 2 ? "שני / שתי + ה׳ הידיעה." : M ? `זכר + ה׳ הידיעה: הה׳ נסגרת ל־ת׳ ← ${M_CONSTR[n]} ${d}.` : `נקבה + ה׳ הידיעה: לא משתנה ← ${F_CONSTR[n]} ${d}.`,
    });
  }

  const NUMGEN = { n1: [gender], n2: [oneTwo], n3: [threeTen], n4: [teens], n5: [bigNums], n6: [definite], n7: [gender, oneTwo, threeTen, teens, bigNums, definite] };
  function numbers(lesson, n = 8) { return [...Array(n)].map(() => pick(NUMGEN[lesson.id])()); }

  return { niqqud, numbers, shuffle, pick };
})();
