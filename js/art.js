// p5.js scenes: one mnemonic animation per vowel sign + number-learning scenes.
const Art = (() => {
  const live = new Set();
  const INK = "#3b2a5a", PINK = "#ff4f8b", PURPLE = "#8b5cf6", MINT = "#22b8a4", GOLD = "#ffb400";
  const NQFONT = "Noto Sans Hebrew", UIFONT = "Rubik";

  function mount(holder, key, opts = {}) {
    const w = opts.w || Math.min(460, holder.clientWidth || 340), h = opts.h || 210;
    const inst = new p5((p) => {
      const S = { w, h, t: 0, opts, ctl: opts.controls };
      const sc = SCENES[key] || SCENES.none;
      p.setup = () => {
        p.createCanvas(w, h);
        p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
        sc.init && sc.init(p, S);
      };
      p.draw = () => {
        S.t = p.millis() / 1000;
        p.clear();
        p.noStroke(); p.fill("#fff8fb"); p.rect(0, 0, w, h, 18);
        sc.draw(p, S);
      };
      p.mousePressed = () => { if (p.mouseX >= 0 && p.mouseX <= w && p.mouseY >= 0 && p.mouseY <= h && sc.tap) sc.tap(p, S); };
    }, holder);
    live.add(inst);
    return inst;
  }
  function clearAll() { live.forEach((i) => i.remove()); live.clear(); }

  // ── helpers ──
  const txt = (p, s, x, y, size, col, font = UIFONT, bold = true) => {
    p.push(); p.noStroke(); p.fill(col); p.textFont(font); p.textSize(size); p.textStyle(bold ? p.BOLD : p.NORMAL);
    p.textAlign(p.CENTER, p.CENTER); p.text(s, x, y); p.pop();
  };
  const emoji = (p, e, x, y, size) => { p.push(); p.textSize(size); p.textAlign(p.CENTER, p.CENTER); p.text(e, x, y); p.pop(); };
  // Draw a syllable with the vowel sign in pink: draw it all pink, then the bare letters on top in ink.
  function syllable(p, full, bare, x, y, size) {
    p.push(); p.textFont(NQFONT); p.textSize(size); p.textAlign(p.CENTER, p.CENTER); p.noStroke();
    p.fill(PINK); p.text(full, x, y);
    p.fill(INK); p.text(bare, x, y);
    p.pop();
  }
  const bubble = (p, s, x, y, size = 18) => {
    p.push(); p.textFont(UIFONT); p.textStyle(p.BOLD); p.textSize(size);
    const tw = p.textWidth(s) + 22;
    p.fill(255); p.stroke("#f2c2d6"); p.strokeWeight(2); p.rect(x - tw / 2, y - size, tw, size * 2, size);
    p.noStroke(); p.fill(PINK); p.textAlign(p.CENTER, p.CENTER); p.text(s, x, y + 1);
    p.pop();
  };

  // vowel scene wrapper: syllable on the right, mnemonic drawing on the left
  function nq(id, drawLeft, say) {
    return {
      draw(p, S) {
        const letter = S.opts.letter || (id.startsWith("h") && id !== "hiriq" && id !== "holam" ? "א" : "ב");
        const full = syl(letter, id), bare = id === "shuruk" || id === "holam" ? letter + "ו" : letter;
        syllable(p, full, bare, S.w * 0.77, S.h * 0.42, Math.min(110, S.h * 0.55));
        txt(p, NQ[id].name, S.w * 0.77, S.h * 0.86, 20, PURPLE, NQFONT);
        p.push(); p.translate(S.w * 0.32, S.h * 0.5); drawLeft(p, S.t, S); p.pop();
        if (say) bubble(p, say, S.w * 0.32, 26, 15);
      },
    };
  }

  const SCENES = {
    none: { draw() {} },

    // ─── vowel mnemonics ───
    kamatz: nq("kamatz", (p, t) => {
      p.noStroke(); p.fill(PINK); p.rect(-46, -6, 92, 12, 6); p.rect(-6, -6, 12, 52, 6);
      const squeeze = 1 + 0.12 * Math.sin(t * 5);
      p.push(); p.translate(0, 18); p.scale(squeeze); emoji(p, "✊", 0, 0, 46); p.pop();
    }, "קוֹמֵץ ✊ אָ!"),

    patach: nq("patach", (p, t) => {
      const a = -Math.PI / 2 * (0.5 + 0.5 * Math.cos(t * 1.6)); // door swings from standing to lying
      p.push(); p.translate(-50, 30); p.rotate(a);
      p.fill("#c98b5a"); p.stroke("#8a5a34"); p.strokeWeight(3); p.rect(0, -10, 100, 20, 4);
      p.noStroke(); p.fill(GOLD); p.circle(86, 0, 8);
      p.pop();
      txt(p, a > -0.2 ? "פָּתוּחַ!" : "", 0, 62, 15, MINT);
    }, "דלת פתוחה – אַ"),

    tsere: nq("tsere", (p, t) => {
      const blink = (t % 3) > 2.85 ? 0.1 : 1, look = Math.sin(t * 1.5) * 8;
      [-30, 30].forEach((x) => {
        p.fill(255); p.stroke(INK); p.strokeWeight(3); p.ellipse(x, 0, 50, 50 * blink);
        if (blink > 0.5) { p.noStroke(); p.fill(INK); p.circle(x + look, 4, 20); p.fill(255); p.circle(x + look + 4, 0, 6); }
      });
    }, "אֵה? 👀"),

    segol: nq("segol", (p, t) => {
      const b = Math.sin(t * 2) * 4;
      p.stroke("#5b8c2a"); p.strokeWeight(4); p.line(0, -52 + b, 6, -36 + b);
      p.noStroke(); p.fill("#7ac142"); p.ellipse(18, -48 + b, 22, 12);
      [[-20, -14], [20, -14], [0, 20]].forEach(([x, y], i) => {
        p.fill(PURPLE); p.circle(x, y + b * (i === 2 ? 1.4 : 1), 38);
        p.fill(255, 255, 255, 120); p.circle(x - 8, y - 8 + b, 10);
      });
    }, "ענבים סגולים 🍇"),

    hiriq: nq("hiriq", (p, t) => {
      p.fill("#ffd1e0"); p.stroke("#f08ab0"); p.strokeWeight(3);
      p.beginShape(); p.vertex(-20, -60); p.vertex(20, -60); p.vertex(20, 10); p.vertex(40, 28); p.vertex(30, 52); p.vertex(-30, 52); p.vertex(-30, 30); p.vertex(-20, 10); p.endShape(p.CLOSE);
      p.stroke("#f08ab0"); p.line(-20, -44, 20, -44);
      const r = 14 + 3 * Math.sin(t * 6);
      p.noStroke(); p.fill(INK); p.circle(0, 34, r);
    }, "חוֹר בגרב – אִי!"),

    holam: nq("holam", (p, t) => {
      p.noStroke(); p.fill("#e8f1ff");
      [[-30, -30, 50], [0, -42, 60], [32, -30, 48], [0, -22, 70]].forEach(([x, y, d]) => p.circle(x, y, d));
      const fy = 40 - ((t * 30) % 70);
      p.fill(PINK); p.circle(-6, fy, 16);
      txt(p, "Z z z", 46, -62 + Math.sin(t * 2) * 4, 14, PURPLE);
      emoji(p, "😴", 0, 48, 34);
    }, "ראש בעננים – אוֹ"),

    shuruk: nq("shuruk", (p, t) => {
      txt(p, "ו", 0, 0, 120, INK, NQFONT);
      p.noStroke(); p.fill(PINK); p.circle(-24, 4, 16);
      p.noFill(); p.stroke(PINK); p.strokeWeight(3);
      for (let i = 0; i < 3; i++) { const r = 20 + ((t * 40 + i * 20) % 60); p.stroke(255, 79, 139, 255 * (1 - r / 80)); p.arc(-24, 4, r * 2, r * 2, Math.PI * 0.7, Math.PI * 1.3); }
      emoji(p, "🎵", -70, -40 + Math.sin(t * 3) * 6, 24);
    }, "ו׳ שורקת – אוּ!"),

    kibbutz: nq("kubutz", (p, t) => {
      p.noStroke(); p.fill("#c9f0c4"); p.triangle(-80, 60, 80, 60, -80, -50);
      // three houses on a diagonal hill, slanting like the kubutz dots (top-left → bottom-right)
      [[-46, -34], [0, -2], [46, 30]].forEach(([x, y], i) => {
        const bob = Math.sin(t * 2 + i) * 2;
        p.fill(255); p.stroke(INK); p.strokeWeight(2); p.rect(x - 14, y - 10 + bob, 28, 22, 3);
        p.fill(PINK); p.triangle(x - 18, y - 10 + bob, x + 18, y - 10 + bob, x, y - 28 + bob);
        p.noStroke(); p.fill(GOLD); p.rect(x - 4, y + bob, 8, 12, 2);
      });
      emoji(p, "☀️", 62, -50, 26);
    }, "3 בתים בקיבוץ – אוּף!"),

    stop: nq("shva", (p, t) => {
      const pulse = 1 + 0.08 * Math.sin(t * 4);
      p.noStroke(); p.fill(PINK); p.circle(-34, -18, 26 * pulse); p.circle(-34, 26, 26 * pulse);
      emoji(p, "🛑", 30, 0, 54);
      txt(p, "שקט…", 30, 46, 16, PURPLE);
    }, "נקודתיים = עצירה"),

    hataf: {
      draw(p, S) {
        const id = S.opts.id || "hpatach", letter = S.opts.letter || "א";
        syllable(p, syl(letter, id), letter, S.w * 0.77, S.h * 0.42, Math.min(110, S.h * 0.55));
        txt(p, NQ[id].name, S.w * 0.77, S.h * 0.86, 18, PURPLE, NQFONT);
        const k = (Math.sin(S.t * 1.6) + 1) / 2, cx = S.w * 0.32, cy = S.h * 0.52;
        p.noStroke(); p.fill(PINK);
        // shva dots slide in and "grab" the other vowel
        p.circle(cx + 40 - 30 * k, cy - 14, 16); p.circle(cx + 40 - 30 * k, cy + 14, 16);
        p.fill(PURPLE);
        if (id === "hpatach") p.rect(cx - 40, cy - 5, 40, 10, 5);
        if (id === "hsegol") { p.circle(cx - 34, cy - 10, 14); p.circle(cx - 14, cy - 10, 14); p.circle(cx - 24, cy + 10, 14); }
        if (id === "hkamatz") { p.rect(cx - 44, cy - 12, 44, 10, 5); p.rect(cx - 27, cy - 12, 10, 28, 5); }
        bubble(p, "שווא חוֹטֵף!", cx, 26, 15);
      },
    },

    // ─── love note: night sky, shooting stars, the name "שירה" built from stars ───
    love: {
      init(p, S) {
        S.sky = [...Array(140)].map(() => ({ x: Math.random() * S.w, y: Math.random() * S.h, r: 0.6 + Math.random() * 2, ph: Math.random() * 6.3 }));
        S.shoot = []; S.burst = []; S.parts = []; S.t0 = null;
        const build = () => {
          // sample the name's pixels from an offscreen canvas → target points for star particles
          const g = p.createGraphics(S.w, Math.round(S.h * 0.34)); g.pixelDensity(1);
          g.background(0); g.fill(255); g.noStroke(); g.textFont(UIFONT); g.textStyle(p.BOLD);
          g.textSize(Math.min(S.w * 0.34, 170)); g.textAlign(p.CENTER, p.CENTER); g.text("שירה", S.w / 2, g.height / 2);
          g.loadPixels();
          const step = Math.max(5, Math.round(S.w / 75)), oy = S.h * 0.14;
          for (let y = 0; y < g.height; y += step) for (let x = 0; x < S.w; x += step) {
            if (g.pixels[(y * S.w + x) * 4] > 128) S.parts.push({ tx: x, ty: y + oy, x: Math.random() * S.w, y: S.h + Math.random() * 200, d: Math.random() * 1.2, s: 2 + Math.random() * 3, c: Math.random() < 0.55 ? "#ffd86b" : Math.random() < 0.5 ? "#ff9ec4" : "#ffffff" });
          }
          g.remove(); S.t0 = S.t;
        };
        (document.fonts ? document.fonts.load(`700 120px ${UIFONT}`) : Promise.resolve()).then(build, build);
      },
      draw(p, S) {
        const ctx = p.drawingContext, gr = ctx.createLinearGradient(0, 0, 0, S.h);
        gr.addColorStop(0, "#1b0f3b"); gr.addColorStop(0.6, "#4a1d6e"); gr.addColorStop(1, "#c2457e");
        ctx.fillStyle = gr; ctx.fillRect(0, 0, S.w, S.h);
        if (p._renderer) p._renderer._cachedFillStyle = null;
        p.noStroke();
        S.sky.forEach((s) => { p.fill(255, 255, 255, 120 + 120 * Math.sin(S.t * 2 + s.ph)); p.circle(s.x, s.y, s.r * 2); });
        // shooting stars
        if (Math.random() < 0.025) S.shoot.push({ x: Math.random() * S.w * 0.8 + S.w * 0.2, y: Math.random() * S.h * 0.4, l: 0 });
        S.shoot.forEach((s) => { s.l += 0.025; const x = s.x - s.l * 260, y = s.y + s.l * 130; p.stroke(255, 255, 255, 255 * (1 - s.l)); p.strokeWeight(2); p.line(x, y, x + 50, y - 25); p.noStroke(); p.fill(255); p.circle(x, y, 4); });
        S.shoot = S.shoot.filter((s) => s.l < 1);
        // name particles fly up from below and settle into "שירה", then twinkle
        if (S.t0 != null) {
          const el = S.t - S.t0;
          S.parts.forEach((q, i) => {
            const k = D2.ease(Math.min(1, Math.max(0, (el - q.d) / 1.8)));
            const x = q.x + (q.tx - q.x) * k, y = q.y + (q.ty - q.y) * k, tw = k >= 1 ? 0.6 + 0.4 * Math.sin(S.t * 3 + i) : 1;
            p.fill(q.c); p.drawingContext.globalAlpha = tw;
            star(p, x, y, q.s * 1.6, q.s * 0.7);
            p.drawingContext.globalAlpha = 1;
          });
        }
        // tap bursts
        S.burst.forEach((b) => { b.t += 0.02; b.list.forEach((q) => { p.fill(q.c); p.drawingContext.globalAlpha = Math.max(0, 1 - b.t); star(p, b.x + Math.cos(q.a) * q.v * b.t * 120, b.y + Math.sin(q.a) * q.v * b.t * 120 + b.t * b.t * 60, 7, 3); }); p.drawingContext.globalAlpha = 1; });
        S.burst = S.burst.filter((b) => b.t < 1);
      },
      tap(p, S) {
        S.burst.push({ x: p.mouseX, y: p.mouseY, t: 0, list: [...Array(18)].map((_, i) => ({ a: (i / 18) * Math.PI * 2, v: 0.6 + Math.random() * 0.6, c: ["#ffd86b", "#ff9ec4", "#fff"][i % 3] })) });
      },
    },

    // ─── numbers ───
    detective: {
      draw(p, S) {
        const cx = S.w / 2, k = (S.t % 4) / 4;
        txt(p, "כוס", cx, S.h * 0.38, 54, INK);
        const x = cx + 90 * Math.cos(S.t * 1.3), y = S.h * 0.38 + 16 * Math.sin(S.t * 2.6);
        emoji(p, "🔍", x, y, 46);
        txt(p, "כוס אחד ✖", cx + 70, S.h * 0.78, 18, k > 0.25 ? "#b0a4c4" : "rgba(0,0,0,0)");
        txt(p, "כוס אחת ✔", cx - 70, S.h * 0.78, 20, k > 0.55 ? MINT : "rgba(0,0,0,0)");
      },
    },
    masks: {
      draw(p, S) {
        const cx = S.w / 2, show = (S.t % 4) > 2;
        emoji(p, "🎭", cx, S.h * 0.25, 44);
        txt(p, show ? "ביצה אחת → נקבה 👧" : "ביצים… זכר?", cx, S.h * 0.62, 26, show ? PINK : "#9a8fb0");
        txt(p, "בודקים תמיד ביחיד!", cx, S.h * 0.86, 15, PURPLE, UIFONT, false);
      },
    },
    train: {
      draw(p, S) {
        const x0 = S.w - ((S.t * 50) % (S.w + 260)) + 140, y = S.h * 0.55;
        emoji(p, "🚂", x0, y - 6, 50);
        [["ילד", PINK], ["אחד", PURPLE]].forEach(([s, c], i) => {
          const x = x0 + 70 + i * 92;
          p.fill(c); p.noStroke(); p.rect(x - 40, y - 26, 80, 46, 10);
          p.fill(INK); p.circle(x - 24, y + 22, 16); p.circle(x + 24, y + 22, 16);
          txt(p, s, x, y - 3, 22, "#fff");
        });
        txt(p, "המספר 1 – הקרון האחרון", S.w / 2, 22, 16, PURPLE);
      },
    },
    shrink: {
      draw(p, S) {
        const k = (Math.sin(S.t * 1.4) + 1) / 2, cx = S.w / 2;
        txt(p, k < 0.5 ? "שתיים" : "שתי", cx + 60 - 30 * k, S.h * 0.45, 40 - 8 * k, k < 0.5 ? "#b0a4c4" : PINK);
        txt(p, "ילדות", cx - 70, S.h * 0.45, 32, INK);
        txt(p, k < 0.5 ? "שתיים ✖" : "שתי ילדות ✔", cx, S.h * 0.82, 18, k < 0.5 ? "#c06" : MINT);
      },
    },
    machine3: numberMachine(3, 10, 3),
    machine4: numberMachine(11, 19, 13),
    hundreds: {
      draw(p, S) {
        const a = (S.t % 6) < 3, cx = S.w / 2;
        txt(p, a ? "מֵאָה = נקבה 👧" : "אֶלֶף = זכר 👦", cx, S.h * 0.25, 22, a ? PINK : PURPLE);
        segText(p, a ? [{ s: "שלוש" }, { s: " מאות" }] : [{ s: "שלוש" }, { s: "ת", hl: true }, { s: " אלפים" }], cx, S.h * 0.6, 40);
        txt(p, a ? "בלי ה׳, כמו בנות" : "עם ת׳ – צורת סמיכות", cx, S.h * 0.86, 15, "#7a6c94", UIFONT, false);
      },
    },
    door: {
      draw(p, S) {
        const closed = (S.t % 4) > 2, cx = S.w / 2;
        segText(p, [{ s: "שלוש" }, { s: closed ? "ת" : "ה", hl: true }, { s: closed ? " הילדים" : " ילדים" }], cx, S.h * 0.42, 40);
        emoji(p, closed ? "🚪🔒" : "🚪", cx, S.h * 0.8, 32);
        txt(p, closed ? "קבוצה מוכרת" : "סתם ילדים", cx + 100, S.h * 0.8, 14, "#7a6c94", UIFONT, false);
      },
    },
  };

  const D2 = { ease: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2) };
  function star(p, x, y, r1, r2) {
    p.beginShape();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? r2 : r1; p.vertex(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    p.endShape(p.CLOSE);
  }

  // draw Hebrew text made of segments right-to-left, highlighting some segments in pink
  function segText(p, segs, cx, y, size) {
    p.push(); p.textFont(UIFONT); p.textStyle(p.BOLD); p.textSize(size);
    const ws = segs.map((s) => p.textWidth(s.s)), total = ws.reduce((a, b) => a + b, 0);
    let x = cx + total / 2;
    segs.forEach((s, i) => {
      x -= ws[i];
      p.textAlign(p.LEFT, p.CENTER); p.noStroke();
      if (s.hl) { p.fill(255, 79, 139, 40); p.rect(x - 3, y - size * 0.62, ws[i] + 6, size * 1.2, 8); p.fill(PINK); }
      else p.fill(INK);
      p.text(s.s, x, y);
    });
    p.pop();
  }

  // tokens of a number phrase, marking the ה that "moves" between genders
  function numSegs(n, noun) {
    const ph = phrase(n, noun), words = ph.split(" "), out = [];
    words.forEach((w, i) => {
      const isNum = !(w === noun[0] || w === noun[1]);
      const hlH = isNum && w.endsWith("ה") && w !== "שמונה" && (M_UNIT.includes(w) || w === "עשרה");
      if (hlH) { out.push({ s: w.slice(0, -1) }); out.push({ s: "ה", hl: true }); } else out.push({ s: w });
      if (i < words.length - 1) out.push({ s: " " });
    });
    return out;
  }

  // interactive: one slider, boys row vs girls row
  function numberMachine(min, max, start) {
    const boy = ["כדור", "כדורים", "m", "⚽"], girl = ["בובה", "בובות", "f", "🪆"];
    return {
      init(p, S) {
        S.n = start;
        if (S.ctl) {
          S.ctl.innerHTML = `<label class="slider"><span>כמה? <b id="mval">${start}</b></span><input type="range" min="${min}" max="${max}" value="${start}"></label>`;
          const inp = S.ctl.querySelector("input"), out = S.ctl.querySelector("#mval");
          inp.oninput = () => { S.n = +inp.value; out.textContent = inp.value; };
        }
      },
      draw(p, S) {
        const n = S.n;
        [[boy, 0.08, "👦 זכר"], [girl, 0.54, "👧 נקבה"]].forEach(([noun, y0, lab]) => {
          const y = S.h * y0;
          txt(p, lab, S.w - 40, y + 14, 13, noun[2] === "m" ? PURPLE : PINK);
          const per = Math.min(n, 10), sz = Math.min(24, (S.w - 90) / per);
          for (let i = 0; i < n; i++) emoji(p, noun[3], S.w - 84 - (i % 10) * sz, y + 14 + Math.floor(i / 10) * (sz * 0.9), sz * 0.85);
          segText(p, numSegs(n, noun), S.w / 2, y + S.h * 0.3, 28);
        });
      },
    };
  }

  return { mount, clearAll, segText };
})();
