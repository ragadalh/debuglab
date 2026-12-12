(function () {
  const { useState, useEffect, useRef } = React;
  const html = htm.bind(React.createElement);
  const D = window.DEBUGLAB;
  const STORE = "debuglab-v1";

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE)) || null;

      if (s && s.phase === "results" && SCENARIO_IDS.some((id) => !(s.results || {})[id])) s.phase = "intro";
      return s;
    } catch (e) { return null; }
  }
  function save(s) { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {} }
  const fresh = () => ({ phase: "intro", results: {}, progress: {}, events: [], started: Date.now() });

  const ATTEMPT_CREDIT = [1, 0.5, 0.25, 0];
  const RUN_CREDIT = [1, 0.75, 0.5, 0.25];
  const EVIDENCE_CREDIT = [1, 0.7, 0.4];
  const SKIP_CREDIT = 0.25;
  const WEIGHTS = { cause: 25, evidence: 30, fix: 30, explain: 15 };

  const SCENARIO_IDS = D.scenarios.map((s) => s.id);
  const SEQ = ["intro", "diag", ...SCENARIO_IDS, "results"];
  const LABEL = { intro: "Start", diag: "Pre-test", results: "Results" };
  D.scenarios.forEach((s) => (LABEL[s.id] = s.title.split(":")[0]));

  const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const orderOf = (opts) => shuffle(opts.map((o) => o.id));
  const inOrder = (opts, order) => order.map((id) => opts.find((o) => o.id === id));

  function App() {
    const [st, setSt] = useState(() => load() || fresh());
    useEffect(() => save(st), [st]);
    const log = (type, data) => setSt((s) => ({ ...s, events: [...s.events, { t: Date.now(), type, ...data }] }));
    const go = (phase) => { window.scrollTo(0, 0); setSt((s) => ({ ...s, phase })); };
    const setResult = (key, val) => setSt((s) => ({ ...s, results: { ...s.results, [key]: val } }));
    const saveProgress = (key, val) => setSt((s) => ({ ...s, progress: { ...(s.progress || {}), [key]: val } }));
    const idx = SEQ.indexOf(st.phase);
    const resume = () => (!st.results.diag ? "diag" : SCENARIO_IDS.find((id) => !st.results[id]) || "results");
    const reached = Math.max(idx, SEQ.indexOf(resume()));

    let body;
    if (st.phase === "intro") body = html`<${Intro} st=${st} next=${resume()} onGo=${(p) => { log("start", { to: p }); go(p); }} />`;
    else if (st.phase === "diag") body = html`<${Diagnostic} saved=${(st.progress || {}).diag} onSave=${(v) => saveProgress("diag", v)} log=${log} onDone=${(r) => { setResult("diag", r); go("s1"); }} />`;
    else if (st.phase === "results") body = html`<${Results} st=${st} onReset=${() => setSt(fresh())} />`;
    else {
      const sc = D.scenarios.find((s) => s.id === st.phase);
      body = html`<${Scenario} key=${sc.id} sc=${sc} log=${log}
        saved=${(st.progress || {})[sc.id]} onSave=${(v) => saveProgress(sc.id, v)}
        onDone=${(r) => { setResult(sc.id, r); go(SEQ[idx + 1]); }} />`;
    }
    return html`<div>
      <header class="top">
        <h1><span class="logo" aria-hidden="true">${">_"}</span>DebugLab</h1>
        <nav class="progress" aria-label="Progress">
          ${SEQ.map((p, i) => html`<button key=${p} class=${i === idx ? "on" : i < reached ? "done" : ""} disabled=${i > reached} aria-current=${i === idx ? "page" : undefined}
            title=${i > reached ? "Finish the current section to unlock" : "Go to " + LABEL[p]} onClick=${() => i !== idx && go(p)}>${LABEL[p]}</button>`)}
        </nav>
      </header>
      <main id="main" tabindex="-1">${body}</main>
      <footer class="foot">
        <span>DebugLab${st.phase !== "intro" && st.phase !== "results" ? " · Progress is saved automatically in this browser." : ""}</span>
        ${st.phase !== "intro" && st.phase !== "results" && html`<button class="sec small" onClick=${() => { if (confirm("Erase your saved progress and start over?")) setSt(fresh()); }}>Start over</button>`}
      </footer>
    </div>`;
  }

  const MODE_TEXT = { guided: "Guided", hints: "Hints on request", minimal: "On your own" };
  function Intro({ st, next, onGo }) {
    const r = st.results;
    const started = !!r.diag || (st.progress && Object.keys(st.progress).length > 0);
    const items = [
      { id: "diag", name: "Pre-test", meta: "3 questions on a short buggy program · not a grade", score: r.diag && r.diag.score + " / " + r.diag.total },
      ...D.scenarios.map((s) => ({ id: s.id, name: s.title, score: r[s.id] && r[s.id].score + " / 100",
        meta: s.summative ? "Unseen problem · no hints · one try per question" : MODE_TEXT[s.mode] + " · " + s.kind + (s.fix.edit ? " · write and run your own fix" : "") })),
    ];
    const avail = items.filter((it) => !it.soon), nDone = avail.filter((it) => it.score).length;
    return html`<div class="intro-page">
      <div class="card intro">
        <h2>Debugging is a skill you can practice</h2>
        <p>DebugLab is for first-year undergraduates who can write basic JavaScript (conditionals, functions, loops) but tend to fix bugs by changing things until they work. Each scenario is a bug ticket. You work it like a developer, using a repeatable process:</p>
        <ol>
          <li><strong>Notice</strong> exactly what is unexpected (expected vs. actual).</li>
          <li><strong>Gather evidence</strong> from code, logs and data. Do not guess yet.</li>
          <li><strong>Form a cause</strong> and name the line or stage responsible.</li>
          <li><strong>Test a fix</strong> and check that it addresses the cause, not just the symptom.</li>
          <li><strong>Reflect</strong> on what worked.</li>
        </ol>
        <button class="primary" onClick=${() => onGo(next)}>${next === "results" ? "See your results" : started ? "Continue: " + LABEL[next] : "Begin pre-test"}</button>
      </div>
      <div class="card">
        <div class="o-head"><h3>Course outline</h3><span class="muted small">${nDone} of ${avail.length} complete</span></div>
        <div class="bar" role="progressbar" aria-label="Sections complete" aria-valuemin="0" aria-valuemax=${avail.length} aria-valuenow=${nDone}><i style=${{ width: (nDone / avail.length) * 100 + "%" }}></i></div>
        <ol class="outline">
          ${items.map((it, i) => {
            const state = it.soon ? "soon" : it.score ? "done" : it.id === next ? "next" : "locked";
            return html`<li key=${i} class=${"o-" + state}>
              <span class="o-ic" aria-hidden="true">${state === "done" ? "✓" : i + 1}</span>
              <span class="o-main"><strong>${it.name}</strong><span class="muted small">${it.meta}</span></span>
              ${state === "done" && html`<span class="o-score">${it.score}</span><button class="sec small" onClick=${() => onGo(it.id)}>Review</button>`}
              ${state === "next" && html`<button class="primary small" onClick=${() => onGo(it.id)}>${started ? "Continue" : "Start"}</button>`}
              ${state === "locked" && html`<span class="o-tag">Locked</span>`}
              ${state === "soon" && html`<span class="o-tag">Coming later</span>`}
            </li>`;
          })}
        </ol>
        <p class="muted small">About 40 minutes in total. Support fades as you go: guided prompts first, then hints only if you ask, then on your own. Nothing is installed, and your progress is saved in this browser. Works best on a laptop or desktop.</p>
      </div>
      <details class="card about">
        <summary>About this build</summary>
        <div class="phases">
          <div><span class="ph">Before</span><p>A 3-question <strong>pre-test</strong> on a short buggy program. It tells you where you start and is not a grade.</p></div>
          <div><span class="ph">During</span><p>Work each <strong>bug ticket</strong>: read the report, open the files in the workspace, find the cause, cite evidence, choose a fix and explain it.</p></div>
          <div><span class="ph">After</span><p>Take the unseen <strong>final challenge</strong> with no hints and one try per question. Then reflect on the strategies you used and see your score breakdown.</p></div>
        </div>
        <p class="muted small">Where things live: the <strong>technology</strong> is the workspace (files, console, preview, clickable evidence). The <strong>experience</strong> is the Before / During / After flow above. The <strong>assessments</strong> are embedded: the pre-test, the scored steps in every scenario, and the written explanation and reflection.</p>
      </details>
    </div>`;
  }

  const MARK_TEXT = { ok: "✓ Found", no: "✕ Not a clue", miss: "! Missed" };
  const FILE_ICON = { code: "JS", data: "{ }", log: ">_", output: "WWW" };
  const LANG = { code: "JavaScript", data: "JSON", log: "Console", output: "Browser preview" };
  const TOKEN = /(\/\/.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|\b(function|const|let|var|return|if|else|for|while|async|await|new|true|false|null|typeof)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\()/g;
  function highlight(type, ln) {
    if (type === "log") {
      if (/^>/.test(ln)) return [html`<span class="tk-prompt" key="p">${">"}</span>`, html`<span key="r" class="tk-cmd">${ln.slice(1)}</span>`];
      const m = /^(\[\w+\])(.*)$/.exec(ln);
      if (m) return [html`<span class="tk-tag" key="t">${m[1]}</span>`, html`<span key="r">${m[2]}</span>`];
      if (/^\s*[\d.]+\s*$/.test(ln)) return [html`<span class="tk-num" key="n">${ln}</span>`];
      return ln;
    }
    if (type === "output") return ln;
    const out = []; let last = 0, m, i = 0;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(ln))) {
      if (m.index > last) out.push(ln.slice(last, m.index));
      const cls = m[1] ? "tk-com" : m[2] ? "tk-str" : m[3] ? "tk-kw" : m[4] ? "tk-num" : "tk-fn";
      out.push(html`<span key=${i++} class=${cls}>${m[0]}</span>`);
      last = m.index + m[0].length;
    }
    if (last < ln.length) out.push(ln.slice(last));
    return out.length ? out : ln;
  }
  function Pane({ f, m, toggle }) {
    return html`<div class=${"pane t-" + f.type} role="tabpanel" aria-label=${f.name}>
      ${f.lines.map((ln, i) => {
        const key = f.id + ":" + (i + 1);
        const mk = m[key];
        const locked = !toggle || (mk && mk !== "sel");
        return html`<button key=${key} class=${"ln" + (mk ? " m-" + mk : "")} disabled=${locked} aria-pressed=${toggle ? mk === "sel" : undefined}
          aria-label=${"line " + (i + 1) + ": " + ln + (mk && MARK_TEXT[mk] ? ", " + MARK_TEXT[mk] : "")}
          onClick=${() => toggle && toggle(key)}><span class="n">${i + 1}</span><span class="txt">${ln ? highlight(f.type, ln) : " "}</span>${MARK_TEXT[mk] ? html`<span class=${"mark mk-" + mk}>${MARK_TEXT[mk]}</span>` : null}</button>`;
      })}
    </div>`;
  }
  function TabBar({ list, cur, pick, m, label, cls }) {
    return html`<div class=${"tabs" + (cls ? " " + cls : "")} role="tablist" aria-label=${label}>
      ${list.map((x) => {
        const n = Object.keys(m).filter((k) => k.split(":")[0] === x.id && m[k] === "sel").length;
        return html`<button key=${x.id} role="tab" aria-selected=${x.id === cur} onClick=${() => pick(x.id)}>${x.name}${n > 0 ? html`<span class="tcount" aria-label=${n + " selected"}>${n}</span>` : null}</button>`;
      })}
    </div>`;
  }

  function Viewer({ files, onOpen, marks, toggle, title }) {
    const top = files.filter((x) => x.type !== "log" && x.type !== "output");
    const bot = files.filter((x) => x.type === "log" || x.type === "output");
    const [tab, setTab] = useState(top[0].id);
    const [btab, setBtab] = useState(bot.length ? bot[0].id : null);
    const f = top.find((x) => x.id === tab), g = bot.find((x) => x.id === btab);
    const m = marks || {};
    const pick = (set) => (id) => { set(id); onOpen && onOpen(id); };
    return html`<div class="ide">
      <div class="ide-bar"><span class="ide-title">${title || "DebugLab workspace"}</span></div>
      <div class="ed">
        <${TabBar} list=${top} cur=${tab} pick=${pick(setTab)} m=${m} label="Files" />
        <${Pane} f=${f} m=${m} toggle=${toggle} />
      </div>
      ${g && html`<div class="panel">
        <${TabBar} list=${bot} cur=${btab} pick=${pick(setBtab)} m=${m} label="Console and preview" cls="ptabs" />
        ${g.type === "output" && html`<div class="addr" aria-hidden="true"><span>←</span><span>→</span><span class="url">${g.url || "localhost:3000/tickets"}</span></div>`}
        <${Pane} f=${g} m=${m} toggle=${toggle} />
      </div>`}
      <div class="ide-foot"><span>${LANG[f.type]}</span><span>${f.lines.length} lines</span><span class="grow">${toggle ? "Click any line to add it as evidence" : "Read-only"}</span></div>
    </div>`;
  }

  function Diagnostic({ saved, onSave, log, onDone }) {
    const dg = D.diagnostic;
    const [S, setS] = useState(() => saved || { ans: {}, submitted: false, order: Object.fromEntries(dg.questions.map((q) => [q.id, orderOf(q.options)])) });
    useEffect(() => onSave(S), [S]);
    const files = [{ id: "code", name: "sumScores.js", type: "code", lines: dg.code }, { id: "log", name: "Console", type: "log", lines: ["> node sumScores.js", "NaN"] }];
    const all = dg.questions.every((q) => S.ans[q.id]);
    const picked = (q) => q.options.find((o) => o.id === S.ans[q.id]);
    const score = dg.questions.filter((q) => picked(q) && picked(q).correct).length;
    const submit = () => {
      log("diagnostic", { score, ans: S.ans });
      setS({ ...S, submitted: true });
      window.scrollTo(0, 0);
    };
    const sub = S.submitted;
    return html`<div>
      <h2>${dg.title}</h2>
      <p class="muted">${sub ? "Here is how you did, and why. This is practice for you; it is not a grade." : dg.intro}</p>
      ${sub && html`<div class="card review-sum"><strong>${score} of ${dg.questions.length} correct.</strong> Read each explanation below, then continue to Scenario 1.</div>`}
      <div class="grid">
        <div class="sticky"><${Viewer} files=${files} title="sumScores.js" /></div>
        <div>${dg.questions.map((q, qi) => {
          const mine = picked(q), right = q.options.find((o) => o.correct);
          return html`<div class="card" key=${q.id}>
            <p><strong>${qi + 1}.</strong> ${q.prompt}</p>
            ${!sub && inOrder(q.options, S.order[q.id]).map((o) => html`<button key=${o.id} class="opt" aria-pressed=${S.ans[q.id] === o.id} onClick=${() => setS({ ...S, ans: { ...S.ans, [q.id]: o.id } })}>${o.text}</button>`)}
            ${sub && html`<div class="review">
              <p class=${"verdict " + (mine.correct ? "v-ok" : "v-no")}>${mine.correct ? "✓ Correct" : "✕ Not quite"}</p>
              <p class="ans"><span class="muted">Your answer:</span> ${mine.text}</p>
              ${!mine.correct && html`<p class="why"><strong>Why that isn't it.</strong> ${mine.why}</p>
                <p class="ans"><span class="muted">Correct answer:</span> ${right.text}</p>`}
              <p class="why"><strong>${mine.correct ? "Why this works." : "Why this is right."}</strong> ${right.why}</p>
            </div>`}
          </div>`;
        })}</div>
      </div>
      ${!sub
        ? html`<button class="primary" disabled=${!all} onClick=${submit}>Submit answers</button>`
        : html`<button class="primary" onClick=${() => onDone({ score, total: dg.questions.length, ans: S.ans })}>Continue to Scenario 1</button>`}
    </div>`;
  }

  const STEPS = ["cause", "evidence", "fix", "explain", "reflect"];
  const STEP_NAME = { cause: "Find the cause", evidence: "Cite evidence", fix: "Choose a fix", explain: "Explain it", reflect: "Reflect" };
  const STRATEGIES = ["Compared a working case with the failing one", "Read the error/log output first", "Traced a value through the code", "Used a hint", "Guessed and checked"];

  function Scenario({ sc, log, saved, onSave, onDone }) {
    const initial = () => (saved && { ...saved, running: false }) || {
      step: "cause", attempts: { cause: 0, fix: 0, explain: 0 }, checks: 0, credit: {}, choice: {}, fb: null,
      sel: [], confirmed: [], rejected: [], skipped: false,
      hintN: 0, opened: {}, refl: sc.reflectionPrompts.map(() => ""), strat: [], written: "", elapsed: 0,
      order: { cause: orderOf(sc.cause.options), fix: sc.fix.options ? orderOf(sc.fix.options) : [], explain: orderOf(sc.explain.options) },
    };
    const [S, setS] = useState(initial);
    const upd = (patch) => setS((s) => ({ ...s, ...patch }));
    const t0 = useRef(Date.now() - S.elapsed * 1000);
    useEffect(() => onSave({ ...S, elapsed: Math.round((Date.now() - t0.current) / 1000) }), [S]);

    const mode = sc.mode;
    const ev = (type, data) => log(type, { scenario: sc.id, ...data });

    const maxOf = (s) => Math.max(s.maxStep || 0, STEPS.indexOf(s.step));
    const goStep = (to) => {
      ev("step", { to });
      setS((s) => {
        const snap = { ...(s.snap || {}), [s.step]: { choice: s.choice, fb: s.fb } };
        const t = snap[to] || {};
        return { ...s, snap, step: to, choice: t.choice || {}, fb: t.fb || null, sel: [], maxStep: Math.max(maxOf(s), STEPS.indexOf(to)) };
      });
    };
    const next = () => goStep(STEPS[STEPS.indexOf(S.step) + 1]);
    const open = (fid) => { setS((s) => ({ ...s, opened: { ...s.opened, [fid]: (s.opened[fid] || 0) + 1 } })); ev("inspect", { file: fid }); };

    const submitChoice = (kind) => {
      const spec = sc[kind];
      const o = spec.options.find((x) => x.id === S.choice[kind]);
      const n = S.attempts[kind] + 1;
      const attempts = { ...S.attempts, [kind]: n };
      ev("answer", { step: kind, option: o.id, correct: o.correct, attempt: n });
      if (o.correct) upd({ attempts, credit: { ...S.credit, [kind]: ATTEMPT_CREDIT[Math.min(n - 1, 3)] }, fb: { ok: true, text: o.feedback || "Correct.", breakdown: o.breakdown } });
      else if (n >= (sc.summative ? 1 : 3)) {
        const right = spec.options.find((x) => x.correct);
        const why = sc.summative ? "Not quite. The final challenge gives one try, so here is the answer: " : "That was your third try, so here is the answer: ";
        upd({ attempts, credit: { ...S.credit, [kind]: 0 }, fb: { ok: true, revealed: true, openWhy: true, text: why + right.text, breakdown: right.breakdown } });
      } else upd({ attempts, fb: { ok: false, openWhy: n >= 2, text: o.feedback || "Not quite.", breakdown: o.breakdown } });
      if (!o.correct && n === 2) ev("why", { step: kind, auto: true });
    };

    const E = sc.fix.edit;
    const fixFile = E && sc.files.find((f) => f.id === E.file);
    const origLine = E && fixFile.lines[E.line - 1];
    const code = S.code !== undefined ? S.code : origLine;
    const runFix = async (override) => {
      if (S.running) return;
      const revealed = override !== undefined;
      const line = revealed ? override : code;
      upd({ running: true, code: line });
      const src = [E.prelude || "", fixFile.lines.map((l, i) => (i === E.line - 1 ? line : l)).join("\n"), E.harness || ""].join("\n");
      const res = await runInWorker(src, E.fn, E.tests.map((t) => t.input));
      if (res.syntax || res.timeout) {
        const text = res.timeout ? "Your code ran for too long and was stopped. Check for a loop that never ends." : "Your line doesn't run yet: " + res.syntax + ". Check brackets, operators and spelling. Errors like this don't cost credit.";
        ev("run", { code: line, error: res.timeout ? "timeout" : res.syntax });
        setS((s) => ({ ...s, running: false, fb: { ok: false, error: true, text } }));
        return;
      }
      const rows = E.tests.map((t, i) => {
        const r = res.out[i];
        const pass = r.ok && (E.pass ? E.pass(r.value, t.expect) : r.value && Object.keys(t.expect).every((k) => r.value[k] === t.expect[k]));
        return { t, pass, got: r.ok ? E.show(r.value) : "Error: " + r.error };
      });
      const failing = rows.filter((r) => !r.pass).length;
      const visual = { type: "table", caption: "Test run", columns: E.columns,
        rows: rows.map((r) => ({ cells: [r.t.label, r.t.want, { t: r.got, s: r.pass ? "ok" : "bad" }, { t: r.pass ? "Pass" : "Fail", s: r.pass ? "ok" : "bad" }] })) };
      setS((s) => {
        const runs = (s.attempts.fix || 0) + (revealed ? 0 : 1);
        const attempts = { ...s.attempts, fix: runs };
        const key = (s.runKey || 0) + 1;
        ev("run", { code: line, run: runs, failing, revealed });
        if (failing === 0) {
          const credit = revealed ? 0 : RUN_CREDIT[Math.min(runs - 1, 3)];
          const note = !revealed && E.magic && new RegExp(E.magic).test(line) ? E.magicNote : null;
          return { ...s, running: false, attempts, runKey: key, credit: { ...s.credit, fix: credit },
            fb: { ok: true, revealed, key, note, openWhy: revealed, text: revealed ? "Here is a working fix. Read it, then compare it with what you tried." : "All " + rows.length + " tests pass.", breakdown: { ...E.solved, visual } } };
        }
        const next = sc.summative ? null : rows[0].pass ? E.partialNext : E.failNext;
        return { ...s, running: false, attempts, runKey: key,
          fb: { ok: false, key, openWhy: runs >= 2, text: failing + " of " + rows.length + " tests fail.", breakdown: { title: "Test results", why: sc.summative ? [] : E.failWhy || [], visual, next } } };
      });
    };

    const c = sc.evidence.correct;
    const toggleLine = (k) => upd({ sel: S.sel.includes(k) ? S.sel.filter((x) => x !== k) : [...S.sel, k] });
    const accuracy = (conf, rej) => Math.max(0, (conf - rej) / c.length);
    const checkEvidence = () => {
      const hits = S.sel.filter((k) => c.includes(k));
      const wrong = S.sel.filter((k) => !c.includes(k));
      const confirmed = [...S.confirmed, ...hits];
      const rejected = [...S.rejected, ...wrong];
      const checks = S.checks + 1;
      ev("answer", { step: "evidence", selected: S.sel, confirmed: hits.length, wrong: wrong.length, check: checks });
      const left = c.length - confirmed.length;
      if (sc.summative) {
        upd({ confirmed, rejected, checks, sel: [], credit: { ...S.credit, evidence: accuracy(confirmed.length, rejected.length) },
          fb: { ok: true, done: true, text: "You found " + confirmed.length + " of " + c.length + " clues. The final challenge gives one check, so here is the full trail." } });
      } else if (left === 0) {
        upd({ confirmed, rejected, checks, sel: [], credit: { ...S.credit, evidence: accuracy(confirmed.length, rejected.length) * EVIDENCE_CREDIT[Math.min(checks - 1, 2)] },
          fb: { ok: true, done: true, text: "You found the full evidence trail." } });
      } else {
        const parts = [];
        if (hits.length) parts.push(hits.length + " line" + (hits.length > 1 ? "s are" : " is") + " real evidence and moved to your trail");
        if (wrong.length) parts.push(wrong.length + " line" + (wrong.length > 1 ? "s are" : " is") + " not a clue");
        upd({ confirmed, rejected, checks, sel: [], fb: { ok: false, text: parts.join("; ") + "." } });
      }
    };
    const skipEvidence = () => {
      ev("skip", { step: "evidence", confirmed: S.confirmed.length });
      upd({ sel: [], skipped: true, credit: { ...S.credit, evidence: accuracy(S.confirmed.length, S.rejected.length) * SKIP_CREDIT },
        fb: { ok: true, done: true, skipped: true, text: "Skipped. Here is the full evidence trail so you can keep going. Study the clues you missed; they are the reasoning you will use on the next scenario." } });
    };

    const finish = () => {
      const seconds = S.elapsed ? Math.max(S.elapsed, Math.round((Date.now() - t0.current) / 1000)) : Math.round((Date.now() - t0.current) / 1000);
      const parts = {};
      let total = 0;
      Object.keys(WEIGHTS).forEach((k) => { parts[k] = Math.round((S.credit[k] || 0) * WEIGHTS[k] * 10) / 10; total += parts[k]; });
      const r = { fixCode: E ? code : undefined, written: S.written, score: Math.round(total), parts, attempts: { ...S.attempts, evidenceChecks: S.checks }, evidenceSkipped: S.skipped, hintsUsed: S.hintN, opened: S.opened, seconds, reflection: S.refl, strategies: S.strat };
      ev("finish", { score: r.score, hintsUsed: S.hintN, seconds });
      onDone(r);
    };

    const step = S.step, fb = S.fb;
    const stepIdx = STEPS.indexOf(step);
    const canNext = fb && fb.ok && ["cause", "fix", "explain"].includes(step) || (step === "evidence" && fb && fb.done);
    const guide = mode === "guided" && sc.stepHelp[step];

    let marks = null;
    if (step === "evidence") {
      marks = {};
      S.sel.forEach((k) => (marks[k] = "sel"));
      S.confirmed.forEach((k) => (marks[k] = "ok"));
      S.rejected.forEach((k) => (marks[k] = "no"));
      if (fb && fb.done) c.filter((k) => !S.confirmed.includes(k)).forEach((k) => (marks[k] = "miss"));
    }
    const SN = (st) => (st === "fix" && E ? "Write a fix" : STEP_NAME[st]);
    const choiceProps = (kind) => ({ spec: sc[kind], kind, order: S.order[kind], choice: S.choice, setChoice: (ch) => upd({ choice: ch }), fb, onSubmit: submitChoice, onWhy: () => ev("why", { step: kind, option: S.choice[kind] }) });

    const T = sc.ticket;
    const tStatus = S.credit.fix !== undefined ? ["fixed", "Fixed"] : maxOf(S) > 0 ? ["prog", "In progress"] : ["open", "Open"];
    return html`<div>
      <h2>${sc.title}</h2>
      <p class="muted">${sc.kind} · ${sc.summative ? "Final challenge: no hints, one try per question" : mode === "guided" ? "Guided: prompts at every step" : mode === "hints" ? "Less guidance: hints only if you ask" : "On your own: no hints"}</p>
      <ol class="steps" aria-label="Steps">${STEPS.map((s, i) => html`<li key=${s}><button class=${i === stepIdx ? "on" : i < maxOf(S) ? "done" : ""} disabled=${i > maxOf(S)} aria-current=${i === stepIdx ? "step" : undefined}
        title=${i > maxOf(S) ? "Finish the earlier steps to unlock" : "Go to " + SN(s)} onClick=${() => i !== stepIdx && goStep(s)}>${SN(s)}</button></li>`)}</ol>
      <div class="work">
        <section class="ticket" style=${{ gridArea: "ticket" }} aria-label="Bug report">
          ${T ? html`<div>
            <div class="t-head"><span class="tid">${T.id}</span><span class="sev">${T.severity}</span><span class="tag">${T.type}</span><span class="tag">${T.area}</span>
              <span class=${"status s-" + tStatus[0]}>${tStatus[1]}</span></div>
            <h3>${T.title}</h3>
            <p class="muted small">Reported by ${T.reporter} · Assigned to you</p>
            <div class="ea"><div class="ea-ok"><span>Expected</span><strong>${T.expected}</strong></div><div class="ea-bad"><span>Actual</span><strong>${T.actual}</strong></div></div>
            <details class="steps-d"><summary>Steps to reproduce</summary><ol>${T.steps.map((x, i) => html`<li key=${i}>${x}</li>`)}</ol></details>
            <p class="req"><strong>Requirement.</strong> ${sc.spec.replace("Requirement: ", "")}</p>
          </div>` : html`<div><strong>Symptom.</strong> ${sc.symptom}<br /><span class="muted">${sc.spec}</span></div>`}
        </section>
        <div class="ide-col" style=${{ gridArea: "ide" }}>
          <${Viewer} files=${sc.files} onOpen=${open} marks=${marks} title=${(T ? T.id + " · " : "") + "debug workspace"} toggle=${step === "evidence" && !(fb && fb.done) ? toggleLine : null} />
        </div>
        <div class="stepcol" style=${{ gridArea: "steps" }}>
          <div class="card" aria-live="polite">
            ${guide && html`<p class="tip"><strong>Tip:</strong> ${guide}</p>`}
            ${step === "cause" && html`<${Choice} ...${choiceProps("cause")} />`}
            ${step === "evidence" && html`<${EvidenceStep} sc=${sc} S=${S} fb=${fb} once=${!!sc.summative} onRemove=${toggleLine} onCheck=${checkEvidence} onSkip=${skipEvidence} />`}
            ${step === "fix" && !E && html`<${Choice} ...${choiceProps("fix")} code />`}
            ${step === "fix" && E && html`<${EditFix} E=${E} prompt=${sc.fix.prompt} fixFile=${fixFile} code=${code} running=${S.running} runs=${S.attempts.fix || 0} fb=${fb}
              setCode=${(v) => upd({ code: v })} onRun=${() => runFix()} onReveal=${() => runFix(E.solution)} onReset=${() => upd({ code: origLine })} onWhy=${() => ev("why", { step: "fix" })} />`}
            ${step === "explain" && html`<div>
              <p><label><strong>In your own words:</strong> how does your fix resolve the issue?
                <textarea value=${S.written} onInput=${(e) => upd({ written: e.target.value })} placeholder="The cause was ..., so changing ... fixes it because ..." /></label></p>
              <p class="muted small">The app does not grade this box. After you submit, compare it with a sample answer to check your own thinking.</p>
              <${Choice} ...${choiceProps("explain")} disabled=${S.written.trim().length < 15} />
              ${S.written.trim().length < 15 && html`<p class="muted">Write at least a sentence before submitting.</p>`}
              ${fb && fb.ok && sc.explain.sample && html`<div class="sample"><strong>Sample explanation</strong><p>${sc.explain.sample}</p><p class="muted small">Does yours name the cause, the symptom, and why the fix addresses the cause? If one is missing, that is worth noticing.</p></div>`}
            </div>`}
            ${step === "reflect" && html`<div>
              <p><strong>Reflect</strong> (saved for your own review; not auto-scored)</p>
              <fieldset><legend class="muted">Strategies I used</legend>
                ${STRATEGIES.map((s) => html`<label key=${s} style=${{ display: "block" }}><input type="checkbox" checked=${S.strat.includes(s)} onChange=${() => upd({ strat: S.strat.includes(s) ? S.strat.filter((x) => x !== s) : [...S.strat, s] })} /> ${s}</label>`)}
              </fieldset>
              ${sc.reflectionPrompts.map((p, i) => html`<p key=${i}><label>${p}<textarea value=${S.refl[i]} onInput=${(e) => upd({ refl: S.refl.map((x, j) => (j === i ? e.target.value : x)) })} /></label></p>`)}
              <button class="primary" onClick=${finish}>Finish scenario</button>
            </div>`}
            ${canNext && html`<p><button class="primary" onClick=${next}>Next: ${SN(STEPS[stepIdx + 1])}</button></p>`}
          </div>
          ${mode === "hints" && step !== "reflect" && html`<div class="card">
            <button class="sec" disabled=${S.hintN >= sc.hints.length} onClick=${() => { upd({ hintN: S.hintN + 1 }); ev("hint", { n: S.hintN + 1 }); }}>Show hint (${S.hintN}/${sc.hints.length} used)</button>
            ${sc.hints.slice(0, S.hintN).map((h, i) => html`<div key=${i} class="fb hint"><strong>Hint ${i + 1}:</strong> ${h}</div>`)}
            <p class="muted">Hints do not cost points, but they are recorded so you can see how much support you needed.</p>
          </div>`}
        </div>
      </div>
    </div>`;
  }

  function Choice({ spec, kind, order, choice, setChoice, fb, onSubmit, onWhy, code, disabled }) {
    const done = fb && fb.ok;
    return html`<div>
      <p><strong>${spec.prompt}</strong></p>
      ${inOrder(spec.options, order).map((o) => html`<button key=${o.id} class=${"opt" + (code ? " code" : "")} disabled=${done}
        aria-pressed=${choice[kind] === o.id} onClick=${() => setChoice({ ...choice, [kind]: o.id })}>${o.text}</button>`)}
      ${!done && html`<button class="primary" disabled=${!choice[kind] || disabled} onClick=${() => onSubmit(kind)}>Submit</button>`}
      ${fb && !fb.breakdown && html`<div class=${"fb " + (fb.ok ? "ok" : "no")} role="status">${fb.text}</div>`}
      ${fb && fb.breakdown && html`<${Breakdown} key=${fb.text} b=${fb.breakdown} ok=${fb.ok} text=${fb.text} onWhy=${onWhy} openWhy=${fb.openWhy} revealed=${fb.revealed} />`}
    </div>`;
  }

  const WORKER_SRC = "onmessage=function(e){var d=e.data,f;try{f=new Function(d.src+'\\nreturn '+d.fn+';')();}catch(err){postMessage({syntax:String(err&&err.message||err)});return;}" +
    "postMessage({out:d.inputs.map(function(x){try{var v=f(x);return{ok:true,value:JSON.parse(JSON.stringify(v===undefined?null:v))};}catch(err){return{ok:false,error:String(err&&err.message||err)};}})});};";
  let workerURL = null;
  function runInWorker(src, fn, inputs) {
    return new Promise((resolve) => {
      if (!workerURL) workerURL = URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" }));
      const w = new Worker(workerURL);
      const done = (r) => { clearTimeout(timer); w.terminate(); resolve(r); };
      const timer = setTimeout(() => done({ timeout: true }), 1500);
      w.onmessage = (e) => done(e.data);
      w.onerror = (e) => { e.preventDefault(); done({ syntax: e.message || "Error" }); };
      w.postMessage({ src, fn, inputs });
    });
  }

  function EditFix({ E, prompt, fixFile, code, running, runs, fb, setCode, onRun, onReveal, onReset, onWhy }) {
    const solved = !!(fb && fb.ok);
    const orig = fixFile.lines[E.line - 1];
    return html`<div>
      <p><strong>${prompt}</strong></p>
      <div class="mini-ed">
        <div class="mini-bar"><span>${fixFile.name}</span><span>Line ${E.line} is editable</span></div>
        ${fixFile.lines.map((l, i) => i === E.line - 1
          ? html`<div key=${i} class="ml ml-edit"><span class="n">${i + 1}</span><input class="code-in" value=${code} disabled=${solved || running}
              spellcheck=${false} autocomplete="off" autocapitalize="off" aria-label=${"Edit line " + (i + 1) + " of " + fixFile.name}
              onInput=${(e) => setCode(e.target.value)} onKeyDown=${(e) => { if (e.key === "Enter") onRun(); }} /></div>`
          : html`<div key=${i} class="ml"><span class="n">${i + 1}</span><span class="txt">${l ? highlight("code", l) : " "}</span></div>`)}
      </div>
      ${!solved && html`<div class="row">
          <button class="primary" disabled=${running} onClick=${onRun}>${running ? "Running…" : "Run tests"}</button>
          <button class="sec" disabled=${running || code === orig} onClick=${onReset}>Reset line</button>
          ${runs >= 3 && html`<button class="sec" disabled=${running} onClick=${onReveal}>Show me a working fix</button>`}
        </div>
        <p class="muted small">Your code runs on ${E.tests.length} ${E.noun || "test cases"}. Passing on the first run earns full credit, and each failed run costs a little. Typos and errors don't count as runs.</p>`}
      ${fb && fb.error && html`<div class="fb no" role="status">${fb.text}</div>`}
      ${fb && fb.breakdown && html`<${Breakdown} key=${fb.key} b=${fb.breakdown} ok=${fb.ok} text=${fb.text} onWhy=${onWhy} openWhy=${fb.openWhy} revealed=${fb.revealed} />`}
      ${fb && fb.note && html`<p class="bd-next"><strong>Code review:</strong> ${fb.note}</p>`}
    </div>`;
  }

  function Breakdown({ b, ok, text, onWhy, openWhy, revealed }) {
    const tone = revealed ? "rev" : ok ? "ok" : "no";
    const steps = html`<ol class="bd-steps">${(b.why || []).map((w, i) => html`<li key=${i}>${w}</li>`)}</ol>`;
    return html`<section class=${"bd bd-" + tone} aria-label=${b.title}>
      <p class=${"verdict v-" + tone} role="status">${{ ok: "✓", no: "✕", rev: "→" }[tone]} ${text}</p>
      ${b.visual && html`<${Visual} v=${b.visual} />`}
      ${b.next && html`<p class="bd-next"><strong>Try next:</strong> ${b.next}</p>`}
      ${!(b.why && b.why.length) ? null : b.visual
        ? html`<details class="bd-why" open=${!!openWhy} onToggle=${(e) => e.target.open && onWhy && onWhy()}><summary>Why?</summary>${steps}</details>`
        : steps}
    </section>`;
  }

  const ICON = { ok: "✓", bad: "✕", warn: "!" };
  function Cell({ c }) {
    if (c && typeof c === "object") return html`<td class=${"st-" + c.s}><span class="ic" aria-hidden="true">${ICON[c.s]}</span> ${c.t}</td>`;
    return html`<td>${c}</td>`;
  }
  function Visual({ v }) {
    if (v.type === "table") return html`<figure class="viz">
      <figcaption>${v.caption}</figcaption>
      <div class="viz-scroll"><table><thead><tr>${v.columns.map((c) => html`<th key=${c} scope="col">${c}</th>`)}</tr></thead>
      <tbody>${v.rows.map((r, i) => html`<tr key=${i}>${r.cells.map((c, j) => html`<${Cell} key=${j} c=${c} />`)}</tr>`)}</tbody></table></div>
    </figure>`;
    if (v.type === "flow") return html`<figure class="viz">
      <figcaption>${v.caption}</figcaption>
      <ol class="flow">${v.nodes.map((n, i) => html`<li key=${i} class=${"node st-" + n.s}>
        <strong>${n.label}</strong><span class="val">${n.value}</span>
        <span class="note"><span class="ic" aria-hidden="true">${ICON[n.s]}</span> ${n.note}</span></li>`)}</ol>
    </figure>`;
    return null;
  }

  function lineRef(sc, key) {
    const [fid, n] = key.split(":");
    const f = sc.files.find((x) => x.id === fid);
    return { file: f.name, n, text: f.lines[n - 1].trim() };
  }
  function TrailCard({ sc, k, kind, title, why }) {
    const r = lineRef(sc, k);
    const label = { found: "Found", missed: "Missed", no: "Not a clue" }[kind];
    const icon = { found: "✓", missed: "!", no: "✕" }[kind];
    return html`<li class=${"tc tc-" + kind}>
      <div class="tc-head"><span class=${"badge b-" + kind}><span aria-hidden="true">${icon}</span> ${label}</span><strong>${title}</strong></div>
      <div class="tc-ref"><span class="chip">${r.file} · line ${r.n}</span><code>${r.text}</code></div>
      ${why && html`<p class="tc-why">${why}</p>`}
    </li>`;
  }
  function EvidenceStep({ sc, S, fb, once, onRemove, onCheck, onSkip }) {
    const ev = sc.evidence, c = ev.correct, items = ev.items;
    const done = !!(fb && fb.done);
    const fileName = (k) => sc.files.find((f) => f.id === k.split(":")[0]).name;
    const missed = c.filter((k) => !S.confirmed.includes(k));
    const left = c.length - S.confirmed.length;
    const started = S.checks > 0 || done;
    return html`<div class="evstep">
      <p><strong>${ev.prompt}</strong></p>
      ${!started && html`<p class="muted">Click a line in the workspace to select it. Pick the few lines that prove where the bug is, then check them.${once ? " On the final challenge you get one check, so select all of them first." : ""}</p>`}

      ${fb && html`<div class=${"fb " + (fb.ok ? "ok" : "info")} role="status">${fb.text}</div>`}

      ${!done && html`<section class="evbox ev-select" aria-label="Selected lines">
        <h4>Selected lines <span class="count">${S.sel.length}</span></h4>
        ${S.sel.length === 0
          ? html`<p class="muted">${started ? "Select the lines you think are still missing." : "Nothing selected yet."}</p>`
          : html`<ul class="selist">${S.sel.map((k) => { const r = lineRef(sc, k); return html`<li key=${k}>
              <span class="chip">${r.file} · line ${r.n}</span><code>${r.text}</code>
              <button class="x" aria-label=${"Remove line " + r.n + " of " + r.file} onClick=${() => onRemove(k)}>✕</button></li>`; })}</ul>`}
        <div class="row">
          <button class="primary" disabled=${!S.sel.length} onClick=${onCheck}>Check my evidence</button>
          ${!once && html`<button class="sec" onClick=${onSkip}>Skip and show me</button>`}
        </div>
        ${started && html`<p class="muted small">Skipping keeps a small part of the credit you have already earned.</p>`}
      </section>`}

      ${started && html`<section class="evbox ev-trail" aria-label="Evidence trail">
        <h4>Your evidence trail <span class="count">${S.confirmed.length} of ${c.length}</span></h4>
        <div class="meter" aria-hidden="true">${c.map((k, i) => html`<span key=${k} class=${i < S.confirmed.length ? "on" : ""}></span>`)}</div>
        ${S.confirmed.length === 0 && !done && html`<p class="muted">None of those lines pin down the bug yet.</p>`}
        <ol class="tc-list">${S.confirmed.map((k) => html`<${TrailCard} key=${k} sc=${sc} k=${k} kind="found" title=${items[k].title} why=${items[k].why} />`)}</ol>
        ${!done && left > 0 && html`<p class="tc-left"><strong>${left} more to find.</strong> Look in ${[...new Set(missed.map(fileName))].join(" and ")}. Which line shows the wrong behavior, and which shows the code that produces it?</p>`}
      </section>`}

      ${done && missed.length > 0 && html`<section class="evbox ev-missed" aria-label="Missed clues">
        <h4>Clues you missed</h4>
        <ol class="tc-list">${missed.map((k) => html`<${TrailCard} key=${k} sc=${sc} k=${k} kind="missed" title=${items[k].title} why=${items[k].why} />`)}</ol>
      </section>`}

      ${S.rejected.length > 0 && html`<details class="evbox ev-no" open=${!done}>
        <summary>Not clues (${S.rejected.length})</summary>
        <ol class="tc-list">${S.rejected.map((k) => html`<${TrailCard} key=${k} sc=${sc} k=${k} kind="no" title=${"Line " + k.split(":")[1] + " of " + fileName(k)} why=${ev.notClue} />`)}</ol>
      </details>`}
    </div>`;
  }

  function Results({ st, onReset }) {
    const r = st.results;
    const rows = D.scenarios.map((s) => ({ s, r: r[s.id] })).filter((x) => x.r);
    const download = () => {
      const blob = new Blob([JSON.stringify(st, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "debuglab-session.json";
      a.click();
    };
    return html`<div>
      <h2>Your results</h2>
      <div class="card">
        <div class="tiles">
          <div class="tile"><span class="tl">Pre-test</span><strong>${r.diag ? r.diag.score : "–"}<small> / ${r.diag ? r.diag.total : 3}</small></strong>
            <div class="bar" aria-hidden="true"><i style=${{ width: (r.diag ? (r.diag.score / r.diag.total) * 100 : 0) + "%" }}></i></div></div>
          ${D.scenarios.map((s) => html`<div class="tile" key=${s.id}><span class="tl">${s.title.split(":")[0]}</span><strong>${r[s.id] ? r[s.id].score : "–"}<small> / 100</small></strong>
            <div class="bar" aria-hidden="true"><i style=${{ width: (r[s.id] ? r[s.id].score : 0) + "%" }}></i></div></div>`)}
        </div>
        <p class="muted">The pre-test (3 questions) and the final challenge (scored out of 100) use different scales, so compare how you worked, not the two numbers.</p>
        <div class="viz-scroll"><table><thead><tr><th>Scenario</th><th>Cause /25</th><th>Evidence /30</th><th>Fix /30</th><th>Explain /15</th><th>Total</th><th>Hints</th><th>Time</th></tr></thead>
        <tbody>${rows.map(({ s, r: x }) => html`<tr key=${s.id}><td>${s.title.split(":")[0]}</td><td>${x.parts.cause}</td><td>${x.parts.evidence}${x.evidenceSkipped ? " (skipped)" : ""}</td><td>${x.parts.fix}</td><td>${x.parts.explain}</td><td><strong>${x.score}</strong></td><td>${x.hintsUsed}</td><td>${Math.round(x.seconds / 60 * 10) / 10} min</td></tr>`)}</tbody></table></div>
        <p class="muted">Cause 25%, evidence 30%, fix 30% and explanation 15% are auto-scored. Credit shrinks with extra attempts, so a first-try answer scores highest. The explain score covers the structured question only; written explanations and reflections are rubric-scored by the researcher in the study, not by the app.</p>
      </div>
      <div class="card">
        <h3>Next steps</h3>
        <ul>
          <li>On your next real bug: write down expected vs. actual before touching the code.</li>
          <li>Prefer a fix that addresses the cause over one that only hides the symptom.</li>
        </ul>
      </div>
      <div class="row">
        <button class="primary" onClick=${download}>Download my data (JSON)</button>
        <button class="sec" onClick=${() => { if (confirm("Erase all stored DebugLab data in this browser?")) onReset(); }}>Erase data and restart</button>
      </div>
    </div>`;
  }

  ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));
})();
