/**
 * The demo's overlay: title cards, a cursor, captions and a gentle camera, drawn on top of the
 * real app. installStage runs inside the page (Playwright serialises it), so it must not use
 * anything from outside its own body. The layer sits outside <body>, so zooming the app with a
 * CSS transform on <body> leaves the overlay sharp and in place.
 *
 * Colours are the app's own tokens (src/app/globals.css): warm white, ink, brand violet, a cyan
 * highlight and the lavender, mint and peach tints.
 */

export interface Mark {
  text: string;
  label: string;
  tint: "lavender" | "mint" | "peach";
}

export interface Stage {
  hook(): Promise<void>;
  brand(): Promise<void>;
  clear(ms?: number): Promise<void>;
  caption(step: string, before: string, strong: string, after?: string): Promise<void>;
  captionOff(): Promise<void>;
  cursorShow(x: number, y: number): void;
  cursorTo(x: number, y: number, ms?: number): Promise<void>;
  press(): Promise<void>;
  zoom(x: number, y: number, scale: number, ms?: number): Promise<void>;
  scrollTo(y: number, ms?: number): Promise<void>;
  reads(question: string, marks: Mark[], notes: string[]): Promise<void>;
  count(lead: string, strong: string, cents: number, note: string): Promise<void>;
  outro(): Promise<void>;
}

declare global {
  interface Window {
    __stage: Stage;
  }
}

export function installStage() {
  if (window.__stage) return;
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const bodyStyle = getComputedStyle(document.body);
  const display = bodyStyle.getPropertyValue("--font-display-sans").trim() || "sans-serif";
  const sans = bodyStyle.getPropertyValue("--font-geist-sans").trim() || "sans-serif";
  const mono = bodyStyle.getPropertyValue("--font-geist-mono").trim() || "monospace";

  const root = document.createElement("div");
  root.id = "demo-stage";
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = `
<style>
#demo-stage { --ink:#211e2b; --muted:#625d6e; --brand:#574bb0; --cyan:#3fbfe3; --bg:#faf8f4;
  --lav:#e7e3fa; --mint:#dcefd4; --peach:#fbe3c4; position:fixed; inset:0; z-index:2147483000;
  pointer-events:none; font-family:${sans}; color:var(--ink); }
#demo-stage * { box-sizing:border-box; }
.st-scene { position:absolute; inset:0; background:var(--bg); overflow:hidden; opacity:0;
  transition:opacity .5s ease, filter .6s ease, transform .7s cubic-bezier(.22,.8,.24,1); }
.st-scene.on { opacity:1; }
.st-scene.out { opacity:0; filter:blur(18px); transform:scale(1.06); }
.st-scene.frost { background:rgba(250,248,244,.55); backdrop-filter:blur(14px) saturate(1.1); }
.st-blob { position:absolute; border-radius:50%; filter:blur(70px); opacity:.55;
  animation:st-drift 9s ease-in-out infinite alternate; }
@keyframes st-drift { to { transform:translate(40px,-30px) scale(1.12); } }
.st-center { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center;
  justify-content:center; text-align:center; }
.st-h { font-family:${display}; font-weight:800; letter-spacing:-.035em; line-height:1.02; }
.st-mono { font-family:${mono}; color:var(--muted); letter-spacing:.02em; }
.st-word { display:inline-block; opacity:0; filter:blur(10px); transform:translateY(18px);
  transition:opacity .45s ease, filter .5s ease, transform .55s cubic-bezier(.22,.8,.24,1); }
.st-word.in { opacity:1; filter:blur(0); transform:none; }
.st-fade { opacity:0; filter:blur(8px); transform:translateY(10px);
  transition:opacity .45s ease, filter .5s ease, transform .5s cubic-bezier(.22,.8,.24,1); }
.st-fade.in { opacity:1; filter:none; transform:none; }
.st-bubble { position:absolute; display:flex; align-items:center; gap:10px; white-space:nowrap;
  padding:12px 20px; border-radius:22px; font-size:22px; font-weight:500;
  box-shadow:0 10px 30px -12px rgba(33,30,43,.25), 0 1px 0 rgba(33,30,43,.04);
  opacity:0; transform:scale(.6) translateY(16px);
  transition:opacity .35s ease, transform .5s cubic-bezier(.34,1.56,.64,1), filter .6s ease; }
.st-bubble.white { background:#fff; color:var(--ink); }
.st-bubble.violet { background:var(--brand); color:#fff; }
.st-bubble.in { opacity:1; transform:none; }
.st-bubble i { display:inline-grid; place-items:center; width:30px; height:30px; border-radius:9px;
  font-style:normal; font-weight:700; font-size:16px; }
.st-glass { background:rgba(255,255,255,.74); backdrop-filter:blur(20px);
  border:1px solid rgba(255,255,255,.9); border-radius:32px;
  box-shadow:0 30px 80px -30px rgba(87,75,176,.45), 0 2px 0 rgba(33,30,43,.03); }
.st-cap { position:absolute; left:50%; bottom:34px; display:flex; align-items:center; gap:14px;
  padding:12px 22px 12px 14px; border-radius:999px; background:rgba(255,255,255,.9);
  backdrop-filter:blur(12px); box-shadow:0 14px 40px -16px rgba(33,30,43,.35);
  font-size:20px; font-weight:600; opacity:0; transform:translate(-50%,14px); filter:blur(6px);
  transition:opacity .35s ease, transform .45s cubic-bezier(.22,.8,.24,1), filter .4s ease; }
.st-cap.in { opacity:1; transform:translate(-50%,0); filter:none; }
.st-cap b { color:var(--brand); font-weight:700; }
.st-cap .n { font-family:${mono}; font-size:14px; font-weight:500; color:var(--brand);
  background:#f1effb; border-radius:999px; padding:5px 10px; }
.st-cursor { position:absolute; left:0; top:0; width:30px; height:30px; opacity:0;
  transition-property:translate, opacity, scale; transition-timing-function:cubic-bezier(.25,.9,.3,1);
  transition-duration:600ms, .25s, .12s; filter:drop-shadow(0 4px 8px rgba(33,30,43,.3)); }
.st-ring { position:absolute; width:16px; height:16px; margin:-8px 0 0 -8px; border-radius:50%;
  border:2.5px solid var(--brand); background:rgba(87,75,176,.12);
  animation:st-ring .6s cubic-bezier(.22,.8,.24,1) forwards; }
@keyframes st-ring { from { transform:scale(.4); opacity:1; } to { transform:scale(3.4); opacity:0; } }
.st-hl { position:relative; display:inline-block; padding:0 .12em; line-height:1.25; border-radius:.18em;
  background-repeat:no-repeat; background-size:0% 100%; transition:background-size .55s cubic-bezier(.65,0,.35,1); }
.st-hl.in { background-size:100% 100%; }
.st-hl em { position:absolute; left:.15em; top:-1.55em; font:500 15px ${mono}; font-style:normal;
  letter-spacing:.02em; white-space:nowrap; opacity:0; transform:translateY(6px);
  transition:opacity .35s ease .25s, transform .35s ease .25s; }
.st-hl.in em { opacity:1; transform:none; }
.st-float { position:absolute; font:500 17px ${mono}; color:#8b8697; opacity:0;
  transition:opacity .6s ease, transform 2.4s ease-out; }
.st-float.in { opacity:1; }
.st-num { font-family:${display}; font-weight:800; letter-spacing:-.045em; color:var(--brand);
  font-variant-numeric:tabular-nums; }
.st-cta { display:inline-flex; align-items:center; gap:12px; padding:18px 30px; border-radius:999px;
  background:var(--brand); color:#fff; font-weight:700; font-size:24px;
  box-shadow:0 18px 40px -14px rgba(87,75,176,.7); }
</style>
<svg class="st-cursor" viewBox="0 0 30 30"><path d="M5 3.5 L5 24.5 L10.6 19.4 L14.4 27.2 L18 25.6 L14.3 17.9 L22 17.6 Z"
  fill="#211e2b" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  document.documentElement.appendChild(root);
  const cursor = root.querySelector<SVGSVGElement>(".st-cursor")!;
  let pos = { x: 0, y: 0 };
  let scene: HTMLDivElement | null = null;
  let cap: HTMLDivElement | null = null;

  const blobs = () =>
    [
      ["#b6acf0", "46vw", "-8vw", "-10vh"],
      ["#9fe0f2", "34vw", "64vw", "52vh"],
      ["#f7cf9c", "30vw", "8vw", "62vh"],
    ]
      .map(
        ([c, s, x, y], i) =>
          `<div class="st-blob" style="background:${c};width:${s};height:${s};left:${x};top:${y};animation-delay:-${i * 3}s"></div>`,
      )
      .join("");

  const newScene = (inner: string, frost = false) => {
    const el = document.createElement("div");
    el.className = `st-scene${frost ? " frost" : ""}`;
    el.innerHTML = (frost ? "" : blobs()) + inner;
    root.insertBefore(el, cursor);
    void el.offsetWidth;
    el.classList.add("on");
    return el;
  };

  const words = (text: string) =>
    text
      .split(/(\s+|<br>)/)
      .map((w) =>
        w === "<br>" ? "<br>" : /^\s+$/.test(w) ? " " : `<span class="st-word">${w}</span>`,
      )
      .join("");

  const reveal = async (el: Element, selector: string, gap: number) => {
    for (const w of el.querySelectorAll(selector)) {
      w.classList.add("in");
      await wait(gap);
    }
  };

  const money = (cents: number) =>
    (cents < 0 ? "−$" : "$") + Math.round(Math.abs(cents) / 100).toLocaleString("en-CA");

  const stage: Stage = {
    async hook() {
      const asks: [string, string, string, string, number, number][] = [
        ["white", "Can I afford rent in Toronto?", "⌂", "#fbe3c4", 6, 12],
        ["violet", "When does OSAP land?", "", "", 62, 9],
        ["white", "How much tax comes off my pay?", "%", "#e7e3fa", 58, 24],
        ["violet", "Will I run out by April?", "", "", 9, 33],
        ["white", "Residence or off campus?", "⌂", "#dcefd4", 4, 64],
        ["white", "Do I get a tax refund?", "$", "#dcefd4", 66, 70],
        ["violet", "Is $28 an hour enough?", "", "", 52, 84],
        ["white", "What do I owe after school?", "$", "#fbe3c4", 14, 82],
        ["violet", "Can I save on co-op?", "", "", 74, 46],
        ["white", "Tuition is due when?", "!", "#e7e3fa", 34, 4],
      ];
      scene = newScene(
        asks
          .map(
            ([kind, text, icon, tint, x, y]) =>
              `<div class="st-bubble ${kind}" style="left:${x}vw;top:${y}vh">${
                icon ? `<i style="background:${tint}">${icon}</i>` : ""
              }${text}</div>`,
          )
          .join("") +
          `<div class="st-center"><div class="st-glass st-fade" style="padding:46px 64px">
            <div class="st-h" style="font-size:86px">${words("Will your money<br>last the term?")}</div>
          </div></div>`,
      );
      await wait(250);
      await reveal(scene, ".st-bubble", 95);
      await wait(150);
      scene.querySelector(".st-glass")!.classList.add("in");
      await reveal(scene, ".st-word", 60);
      await wait(600);
    },

    async brand() {
      const old = scene!;
      old.querySelectorAll<HTMLElement>(".st-bubble").forEach((b) => {
        const r = b.getBoundingClientRect();
        const dx = r.left + r.width / 2 - innerWidth / 2;
        const dy = r.top + r.height / 2 - innerHeight / 2;
        b.style.transition =
          "transform .8s cubic-bezier(.6,0,.4,1), opacity .6s ease, filter .6s ease";
        b.style.transform = `translate(${dx * 0.6}px, ${dy * 0.6}px) scale(.9)`;
        b.style.opacity = "0";
        b.style.filter = "blur(8px)";
      });
      const glass = old.querySelector<HTMLElement>(".st-glass")!;
      glass.classList.remove("in");
      await wait(450);
      scene = newScene(`<div class="st-center" style="gap:26px">
        <svg width="118" height="118" viewBox="0 0 32 32" class="st-fade">
          <rect width="32" height="32" rx="8" fill="#574bb0"/>
          <path class="st-line" d="M6 22c4 0 5-9 10-9s5 6 10 6" fill="none" stroke="#fff" stroke-width="3"
            stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"
            style="transition:stroke-dashoffset .9s cubic-bezier(.65,0,.35,1) .2s"/>
        </svg>
        <div style="position:relative">
          <div class="st-h" style="font-size:128px">${words("Runway")}</div>
          <svg width="330" height="26" viewBox="0 0 330 26" style="position:absolute;left:50%;margin-left:-165px;bottom:-22px">
            <path class="st-line" d="M6 18 C 90 4, 220 4, 324 14" fill="none" stroke="#3fbfe3" stroke-width="7"
              stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"
              style="transition:stroke-dashoffset .7s cubic-bezier(.65,0,.35,1) .5s"/>
          </svg>
        </div>
        <p class="st-mono st-fade" style="font-size:22px;margin-top:22px">what comes in · what goes out · how long it lasts</p>
      </div>`);
      old.remove();
      await wait(60);
      scene.querySelector(".st-fade")!.classList.add("in");
      scene
        .querySelectorAll<SVGPathElement>(".st-line")
        .forEach((p) => (p.style.strokeDashoffset = "0"));
      await reveal(scene, ".st-word", 60);
      await wait(350);
      scene.querySelectorAll(".st-fade")[1]!.classList.add("in");
      await wait(700);
    },

    async clear(ms = 700) {
      const s = scene;
      scene = null;
      if (!s) return;
      s.classList.add("out");
      await wait(ms);
      s.remove();
    },

    async caption(step, before, strong, after = "") {
      const old = cap;
      if (old) {
        old.classList.remove("in");
        setTimeout(() => old.remove(), 400);
      }
      cap = document.createElement("div");
      cap.className = "st-cap";
      cap.innerHTML = `<span class="n">${step}</span><span>${before} <b>${strong}</b>${after}</span>`;
      root.insertBefore(cap, cursor);
      void cap.offsetWidth;
      cap.classList.add("in");
      await wait(250);
    },

    async captionOff() {
      const old = cap;
      cap = null;
      if (!old) return;
      old.classList.remove("in");
      await wait(350);
      old.remove();
    },

    cursorShow(x, y) {
      pos = { x, y };
      cursor.style.transitionDuration = "0ms, .25s, .12s";
      cursor.style.translate = `${x - 5}px ${y - 3}px`;
      cursor.style.opacity = "1";
    },

    async cursorTo(x, y, ms) {
      const dist = Math.hypot(x - pos.x, y - pos.y);
      const time = ms ?? Math.round(Math.min(800, 320 + dist * 0.55));
      pos = { x, y };
      cursor.style.transitionDuration = `${time}ms, .25s, .12s`;
      cursor.style.translate = `${x - 5}px ${y - 3}px`;
      cursor.style.opacity = "1";
      await wait(time);
    },

    async press() {
      cursor.style.scale = "0.86";
      const ring = document.createElement("div");
      ring.className = "st-ring";
      ring.style.left = `${pos.x}px`;
      ring.style.top = `${pos.y}px`;
      root.insertBefore(ring, cursor);
      setTimeout(() => ring.remove(), 700);
      await wait(110);
      cursor.style.scale = "1";
    },

    async zoom(x, y, scale, ms = 900) {
      const b = document.body;
      b.style.transition = `transform ${ms}ms cubic-bezier(.65,0,.35,1)`;
      if (scale !== 1) b.style.transformOrigin = `${scrollX + x}px ${scrollY + y}px`;
      b.style.transform = scale === 1 ? "" : `scale(${scale})`;
      await wait(ms);
    },

    async scrollTo(y, ms = 900) {
      const from = scrollY;
      const to = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight));
      const start = performance.now();
      await new Promise<void>((done) => {
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / ms);
          const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          scrollTo(0, from + (to - from) * e);
          if (t < 1) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });
    },

    async reads(question, marks, notes) {
      cursor.style.opacity = "0";
      let html = question;
      for (const m of marks) {
        const bg = { lavender: "#e7e3fa", mint: "#dcefd4", peach: "#fbe3c4" }[m.tint];
        const ink = { lavender: "#574bb0", mint: "#2b7a4b", peach: "#94570a" }[m.tint];
        html = html.replace(
          m.text,
          () =>
            `<span class="st-hl" style="background-image:linear-gradient(${bg},${bg})"><em style="color:${ink}">${m.label}</em>${m.text}</span>`,
        );
      }
      const spots = [
        [9, 18],
        [72, 14],
        [6, 78],
        [70, 82],
        [80, 50],
        [3, 48],
      ];
      scene = newScene(
        notes
          .map(
            (n, i) =>
              `<div class="st-float" style="left:${spots[i]![0]}vw;top:${spots[i]![1]}vh">${n}</div>`,
          )
          .join("") +
          `<div class="st-center" style="gap:30px">
            <p class="st-fade" style="font-size:24px;font-weight:600">Runway reads what you <span style="color:var(--brand)">mean</span>,</p>
            <div class="st-glass st-fade" style="padding:58px 64px 46px;max-width:1040px">
              <div class="st-h" style="font-size:50px;font-weight:700;line-height:1.95;letter-spacing:-.02em">${html}</div>
            </div>
            <p class="st-fade" style="font-size:24px;font-weight:600">and the engine does <span style="color:var(--brand)">every sum</span>.</p>
          </div>`,
        true,
      );
      const fades = scene.querySelectorAll(".st-fade");
      fades[0]!.classList.add("in");
      await wait(160);
      fades[1]!.classList.add("in");
      await wait(300);
      for (const h of scene.querySelectorAll(".st-hl")) {
        h.classList.add("in");
        await wait(300);
      }
      scene.querySelectorAll<HTMLElement>(".st-float").forEach((f, i) => {
        f.classList.add("in");
        f.style.transform = `translate(${i % 2 ? -14 : 14}px, ${i % 3 ? 10 : -10}px)`;
      });
      await wait(200);
      fades[2]!.classList.add("in");
      await wait(900);
    },

    async count(lead, strong, cents, note) {
      cursor.style.opacity = "0";
      scene = newScene(
        `<div class="st-center" style="gap:6px">
          <p class="st-fade" style="font-size:30px;font-weight:600">${lead} <span style="color:var(--brand)">${strong}</span></p>
          <div class="st-num st-fade" style="font-size:190px;line-height:1.05">$0</div>
          <p class="st-mono st-fade" style="font-size:21px">${note}</p>
        </div>`,
        true,
      );
      const [a, num, c] = scene.querySelectorAll<HTMLElement>(".st-fade");
      a!.classList.add("in");
      await wait(120);
      num!.classList.add("in");
      const start = performance.now();
      const ms = 1100;
      await new Promise<void>((done) => {
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / ms);
          num!.textContent = money(cents * (1 - Math.pow(1 - t, 4)));
          if (t < 1) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });
      c!.classList.add("in");
      await wait(900);
    },

    async outro() {
      cursor.style.opacity = "0";
      scene = newScene(`<div class="st-center" style="gap:34px">
        <div style="display:flex;align-items:center;gap:18px" class="st-fade">
          <svg width="56" height="56" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#574bb0"/>
          <path d="M6 22c4 0 5-9 10-9s5 6 10 6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>
          <span class="st-h" style="font-size:44px">Runway</span>
        </div>
        <div class="st-h" style="font-size:92px">${words("Plan your co-op money<br>in a minute.")}</div>
        <div class="st-cta st-fade">Build my plan <span style="font-size:26px">→</span></div>
        <p class="st-mono st-fade" style="font-size:20px">free · stays in your browser · for co-op students across Canada</p>
      </div>`);
      const fades = scene.querySelectorAll(".st-fade");
      fades[0]!.classList.add("in");
      await wait(150);
      await reveal(scene, ".st-word", 65);
      await wait(200);
      fades[1]!.classList.add("in");
      await wait(250);
      fades[2]!.classList.add("in");
      const cta = fades[1]!.getBoundingClientRect();
      stage.cursorShow(innerWidth * 0.72, innerHeight * 0.95);
      await stage.cursorTo(cta.left + cta.width * 0.62, cta.top + cta.height * 0.6, 700);
      await stage.press();
      await wait(1000);
    },
  };
  window.__stage = stage;
}
