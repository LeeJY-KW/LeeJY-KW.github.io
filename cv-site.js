// Renders the published CV pages from cv.json. Shared by index.html (research) and ai.html (industry).
document.documentElement.classList.add("js");
const I = {
  out: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M8 7h9v9"/></svg>',
  copy: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/></svg>',
  pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  gh: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a11.5 11.5 0 00-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 015.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0012 .5z"/></svg>',
  replay: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.8L3 8"/><path d="M3 3v5h5"/></svg>'
};
const SIGCOL = { eeg: "#0e7c74", eye: "#c98a1b", periph: "#c2527a", speech: "#6366b8", graph: "#16211f" };

// Small deterministic random source so drawings stay identical between visits.
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hash = (str) => [...String(str)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const f1 = (v) => Math.round(v * 10) / 10;

// Signal shapes, used by the hero trace, the method figure and the thumbnails.
function wave(kind, x0, x1, y, amp, rnd) {
  const pts = [], n = Math.max(24, Math.round((x1 - x0) / 3));
  let level = 0, hold = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t;
    let v;
    if (kind === "eye") {             // fixations held, then quick saccades
      if (hold-- <= 0) { level = (rnd() * 2 - 1) * .9; hold = 3 + Math.floor(rnd() * 6); }
      v = level + (rnd() - .5) * .08;
    } else if (kind === "periph") {   // PPG-like pulse with a small second bump
      const ph = (t * 6.5) % 1;
      v = Math.exp(-Math.pow((ph - .18) / .06, 2)) * 1.1 + Math.exp(-Math.pow((ph - .42) / .08, 2)) * .35 - .35;
    } else {                           // EEG-like mixture of rhythms
      v = .55 * Math.sin(t * 38 + rnd() * .3) + .3 * Math.sin(t * 91) + .25 * Math.sin(t * 13) + (rnd() - .5) * .45;
    }
    pts.push(`${f1(x)},${f1(y - v * amp)}`);
  }
  return "M" + pts.join("L");
}
function speechBars(x0, x1, y, amp, rnd) {
  let d = "";
  for (let x = x0; x <= x1; x += 5) {
    const env = Math.abs(Math.sin((x - x0) / (x1 - x0) * Math.PI * 2.4)) * .8 + .2;
    const h = (rnd() * .6 + .4) * env * amp;
    d += `M${f1(x)},${f1(y - h)}V${f1(y + h)}`;
  }
  return d;
}
// Node-link graph: points around a centre, each joined to its nearest neighbours.
function graph(cx, cy, r, n, rnd, k = 2) {
  const nodes = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * .5, rr = r * (.45 + rnd() * .55);
    nodes.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .85]);
  }
  const edges = new Set();
  nodes.forEach((p, i) => {
    nodes.map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2]).filter(([j]) => j !== i)
      .sort((a, b) => a[1] - b[1]).slice(0, k).forEach(([j]) => edges.add(i < j ? `${i}-${j}` : `${j}-${i}`));
  });
  return { nodes, edges: [...edges].map((e) => e.split("-").map(Number)) };
}
const gSvg = (g, color, nr = 5, cls = "") =>
  g.edges.map(([a, b]) => `<line x1="${f1(g.nodes[a][0])}" y1="${f1(g.nodes[a][1])}" x2="${f1(g.nodes[b][0])}" y2="${f1(g.nodes[b][1])}" stroke="${color}" stroke-opacity=".45" stroke-width="1.5"/>`).join("") +
  g.nodes.map((p, i) => `<circle class="n ${cls}" style="--k:${i}" cx="${f1(p[0])}" cy="${f1(p[1])}" r="${nr}" fill="#fff" stroke="${color}" stroke-width="2"/>`).join("");

// Figure 1: the method of the featured paper, drawn from scratch (no figure is copied from the paper).
function methodFigure(classes) {
  const R = rng(20260916);
  const eeg = graph(370, 104, 46, 7, R), eye = graph(370, 250, 46, 7, R);
  const fused = graph(612, 176, 70, 11, R, 3);
  const arrow = (d) => `<path class="f-wire" d="${d}" marker-end="url(#ah)"/>`;
  const cy = (i) => 98 + i * 52;
  return `<svg viewBox="0 0 960 360" role="img" aria-labelledby="figT figD">
    <title id="figT">대표 연구의 처리 흐름</title>
    <desc id="figD">뇌파와 안구운동 신호로 각각 유사도 그래프를 만들고, 두 그래프를 하나로 융합한 뒤, 그래프 대조학습과 도메인 적대학습으로 새 피험자와 세션에서도 감정을 분류합니다.</desc>
    <defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#9fb0ac"/></marker></defs>
    <g class="s" style="--i:0">
      <text class="f-step" x="24" y="30">1단계</text><text class="f-lbl" x="24" y="50">생체신호 입력</text>
      <text class="f-sub" x="24" y="84">뇌파(EEG)</text>
      <path class="d" pathLength="1" d="${wave("eeg", 24, 214, 112, 15, R)}" fill="none" stroke="${SIGCOL.eeg}" stroke-width="1.8" stroke-linejoin="round"/>
      <text class="f-sub" x="24" y="230">안구운동</text>
      <path class="d" pathLength="1" d="${wave("eye", 24, 214, 258, 16, R)}" fill="none" stroke="${SIGCOL.eye}" stroke-width="1.8" stroke-linejoin="round"/>
    </g>
    ${arrow("M226 112 H300")}${arrow("M226 258 H300")}
    <g class="s" style="--i:1">
      <text class="f-step" x="316" y="30">2단계</text><text class="f-lbl" x="316" y="50">신호별 유사도 그래프</text>
      ${gSvg(eeg, SIGCOL.eeg)}${gSvg(eye, SIGCOL.eye)}
    </g>
    ${arrow("M432 112 C480 112 490 150 528 160")}${arrow("M432 250 C480 250 490 200 528 192")}
    <g class="s" style="--i:2">
      <text class="f-step" x="540" y="30">3단계</text><text class="f-lbl" x="540" y="50">위상 기반 융합 그래프</text>
      ${gSvg({ nodes: fused.nodes, edges: fused.edges.filter((_, i) => i % 2) }, SIGCOL.eeg, 6)}
      ${gSvg({ nodes: fused.nodes, edges: fused.edges.filter((_, i) => !(i % 2)) }, SIGCOL.eye, 6)}
      <text class="f-sub" x="540" y="290">두 신호의 연결을 한 그래프로</text>
    </g>
    ${arrow("M700 176 H738")}
    <g class="s" style="--i:3">
      <text class="f-step" x="744" y="30">4단계</text><text class="f-lbl" x="744" y="50">일반화 학습과 분류</text>
      <rect x="744" y="112" width="104" height="128" rx="14" fill="#fff" stroke="#c7d3d0"/>
      <text class="f-lbl" x="796" y="160" text-anchor="middle" style="font-size:13px">그래프</text>
      <text class="f-lbl" x="796" y="178" text-anchor="middle" style="font-size:13px">대조학습</text>
      <line x1="760" y1="192" x2="832" y2="192" stroke="#dde3e1"/>
      <text class="f-lbl" x="796" y="212" text-anchor="middle" style="font-size:13px">도메인</text>
      <text class="f-lbl" x="796" y="230" text-anchor="middle" style="font-size:13px">적대학습</text>
      ${classes.map((c, i) => `<path class="f-wire" d="M848 176 C866 176 862 ${cy(i) - 6} 878 ${cy(i) - 6}" style="stroke-dasharray:none;stroke-opacity:.6"/>
        <rect x="880" y="${cy(i) - 20}" width="62" height="28" rx="14" fill="${i === 3 ? "#0e7c74" : "#e2f1ef"}"/>
        <text x="911" y="${cy(i) - 1}" text-anchor="middle" style="font:700 12.5px 'SUIT Variable',sans-serif;fill:${i === 3 ? "#fff" : "#0a5e58"}">${c}</text>`).join("")}
    </g>
  </svg>`;
}

// Thumbnail per publication: its signal types as small traces, plus a graph when it uses graph learning.
function thumb(p) {
  const R = rng(hash(p.title));
  const tags = (p.tags || []).filter((t) => t !== "graph");
  const hasG = (p.tags || []).includes("graph");
  const W = 200, H = 125, x1 = hasG ? 128 : 186;
  const rows = tags.length || 1;
  let body = "";
  (tags.length ? tags : ["eeg"]).forEach((t, i) => {
    const y = (H / (rows + 1)) * (i + 1);
    const col = SIGCOL[t] || "#64736f";
    if (t === "speech") body += `<path d="${speechBars(14, x1 + 14, y, 12, R)}" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`;
    else body += `<path d="${wave(t, 14, x1 + 14, y, rows > 1 ? 12 : 22, R)}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round"/>`;
  });
  let g = "";
  if (hasG) {
    const gr = graph(166, H / 2, 30, 7, R);
    g = `<rect x="134" y="0" width="66" height="${H}" fill="#fff" opacity=".85"/>` + gSvg(gr, "#16211f", 3.6);
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="w">${body}</g>${g}</svg>`;
}

CVCore.boot(function (raw) {
  // Each page names its profile on <html data-variant>; content and layout code are shared.
  const cv = CVCore.variant(raw, document.documentElement.dataset.variant || "research");
  const C = CVCore, esc = C.esc, $ = (s) => document.querySelector(s);
  const root = document.documentElement.dataset;
  const base = root.base || "";
  const hero = cv.hero || {};
  const all = C.pubs(cv);
  const n = (k) => (cv.publications || []).filter((p) => p.kind === k).length;
  C.jsonld(cv);

  const r = cv.results, rt = r ? C.thread(cv, r.thread) : null;
  const fp = r ? all.find((p) => p.thread === r.thread && p.kind === "journal") : null;
  const fpi = fp ? all.indexOf(fp) : -1;
  const LABEL = { featured: "대표 연구", questions: "연구 질문", papers: "논문", record: "연도별 기록", funding: "과제와 특허", projects: "프로젝트", skills: "수상과 기술", contact: "연락" };
  const ORDER = C.ordered(cv, ["featured", "questions", "papers", "record", "funding", "projects", "skills"]).concat(["contact"]);
  const NAV = ORDER.map((id) => [id, LABEL[id]]);
  const devFirst = cv.variant.lead[0] === "projects";

  $("#bar").innerHTML = `<div class="wrap">
    <a class="brand" href="#top">${esc(cv.name.ko)}<span lang="en">${esc(cv.name.en)}</span></a>
    <nav class="menu" aria-label="섹션 이동">${NAV.map(([id, l]) => `<a href="#${id}" data-id="${id}">${l}</a>`).join("")}</nav>
    <div class="tools">
      ${root.alt ? `<a class="btn alt" href="${esc(root.alt)}">${esc(root.altLabel || "다른 버전")}</a>` : ""}
      <a class="btn" href="${C.safeHref(cv.github)}" aria-label="GitHub">${I.gh}<span>GitHub</span></a>
      <button class="btn dark" type="button" onclick="window.print()" aria-label="PDF로 저장">${I.pdf}<span>PDF 저장</span></button>
    </div></div>`;

  const linkA = (ls) => (ls || []).filter((l) => l.href).map((l) => `<a href="${C.safeHref(l.href)}">${esc(l.label)} ${I.out}</a>`).join("");
  const sig = (tags) => (tags && tags.length ? `<span class="sig">${tags.map((k) => `<span class="${esc(k)}">${C.tagName(cv, k)}</span>`).join("")}</span>` : "");
  const num = (s) => parseFloat(String(s)) || 0;
  const head = (id, title, sub) => `<div class="sh"><h2 id="h-${id}">${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>`;
  const R = rng(7);
  const trace = `<svg class="trace" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
      <path pathLength="1" d="${wave("eeg", 0, 1440, 92, 26, R)}" stroke="#0e7c74" stroke-opacity=".22"/>
      <path pathLength="1" d="${wave("eye", 0, 1440, 118, 18, R)}" stroke="#c98a1b" stroke-opacity=".2" style="animation-delay:.6s"/></svg>`;

  const evs = C.events(cv);
  const years = [...new Set(evs.map((e) => e.y))];
  const cats = Object.keys(C.CAT).filter((c) => evs.some((e) => e.cat === c));
  const outs = (id) => [["논문", cv.publications], ["특허", cv.patents], ["과제", cv.grants], ["프로젝트", cv.projects]]
    .map(([k, a]) => [k, (a || []).filter((x) => x.thread === id).length]).filter(([, v]) => v);
  const tagsOf = (id) => [...new Set([cv.publications, cv.patents, cv.projects].flatMap((a) => (a || []).filter((x) => x.thread === id).flatMap((x) => x.tags || [])))];
  const ab = r && r.ablation;
  const abMax = ab ? Math.max(...ab.items.map((i) => Number(i.value) || 0)) : 0;

  const HERO = `
  <div class="hero" id="top">
    ${trace}
    <div class="wrap">
      <div>
        <p class="aff a1">${esc(cv.affiliation)}</p>
        <h1 class="a1">${esc(cv.name.ko)}<small lang="en">${esc(cv.name.en)}</small></h1>
        <p class="typing a2"><span id="typed"></span><span class="caret" aria-hidden="true"></span><span class="hide">${(hero.roles || []).map(esc).join(", ")}</span></p>
        <p class="lede a2">${esc(cv.statement || hero.headline || "")}</p>
        <div class="cta a3">
          ${devFirst ? `<a class="btn dark" href="#projects">프로젝트 보기</a><a class="btn" href="#featured">대표 연구 보기</a>`
            : `<a class="btn dark" href="#featured">대표 연구 보기</a><a class="btn" href="#papers">논문 ${all.length}편 보기</a>`}
        </div>
        <div class="stats a3">
          <div><b data-count="${n("journal")}">${n("journal")}</b><span>학술지 논문</span></div>
          <div><b data-count="${n("conf")}">${n("conf")}</b><span>학술대회 논문</span></div>
          <div><b data-count="${(cv.patents || []).length}">${(cv.patents || []).length}</b><span>특허 출원</span></div>
          <div><b data-count="${(cv.grants || []).length}">${(cv.grants || []).length}</b><span>연구과제</span></div>
        </div>
      </div>
      <div class="card me a3">
        ${cv.photo ? `<img src="${esc(base + cv.photo)}" alt="${esc(cv.name.ko)} 프로필 사진" width="713" height="951">` : ""}
        <dl>${(hero.meta || []).map((m) => `<div><dt>${esc(m.label)}</dt><dd>${esc(m.value)}</dd></div>`).join("")}
          <div><dt>수정</dt><dd>${C.updated(cv)}</dd></div></dl>
      </div>
    </div>
  </div>`;
  const S = {};
  S.featured = r && fp ? `<section id="featured" aria-labelledby="h-featured"><div class="wrap">
    ${head("featured", "대표 연구", "논문 한 편을 프로젝트 페이지처럼 정리했습니다")}
    <article class="card feat reveal">
      <div class="ptop" lang="en">
        <p class="venue" lang="ko"><span>${esc(r.source)}</span>${fp.role ? `<span class="role">${esc(fp.role)}</span>` : ""}</p>
        <h3>${esc(fp.title)}</h3>
        <p class="au">${C.authors(fp)}</p>
        <div class="cta" lang="ko">
          ${(fp.links || []).filter((l) => l.href).map((l, i) => `<a class="btn ${i ? "" : "dark"}" href="${C.safeHref(l.href)}">${esc(l.label === "DOI" ? "논문(DOI)" : l.label)} ${I.out}</a>`).join("")}
          <button class="btn" type="button" data-copy="bib-feat">${I.copy}<span class="lbl">BibTeX 복사</span></button>
        </div>
      </div>
      <figure class="fig" id="fig">
        <div class="scroller">${methodFigure(["중립", "슬픔", "공포", "기쁨"])}</div>
        <figcaption><span><b>그림 1.</b> 처리 흐름을 직접 다시 그린 그림입니다. <span class="swipe">옆으로 밀어 보세요.</span></span>
          <button class="replay" type="button" id="replay">${I.replay}다시 재생</button></figcaption>
      </figure>
      <div class="two">
        <div>
          <p class="k">풀고 싶었던 질문</p>
          ${rt ? `<p class="q">${esc(rt.question)}</p><p class="a">${esc(rt.answer)}</p>${rt.note ? `<p class="n">${esc(rt.note)}</p>` : ""}` : ""}
          ${sig(fp.tags)}
        </div>
        <div>
          <p class="k">${esc(r.caption)}</p>
          <div class="bars">${r.rows.map((row) => `
            <div class="row"><p>${esc(row.label)}</p>
            ${r.cols.map((c, j) => `<div class="bar-line"><span class="nm" lang="en">${esc(c)}</span>
              <span class="track"><span class="fill ${j ? "alt" : ""}" data-bar="${num(row.values[j])}"></span></span>
              <span class="vl">${esc(row.values[j])}</span></div>`).join("")}</div>`).join("")}
          </div>
          <p class="scale" aria-hidden="true"><span>0</span><span>50</span><span>100%</span></p>
          ${ab ? `<div class="abl"><p class="k">${esc(ab.label)}${ab.items.length === 2 ? `<span class="gain">+${f1(ab.items[1].value - ab.items[0].value)}%p</span>` : ""}</p>
            ${ab.items.map((it) => `<div class="bar-line"><span class="nm">${esc(it.name)}</span>
              <span class="track"><span class="fill ${Number(it.value) === abMax ? "" : "gray"}" data-bar="${Number(it.value) || 0}"></span></span>
              <span class="vl">${esc(it.value)}%</span></div>`).join("")}</div>` : ""}
        </div>
      </div>
      <details class="bib"><summary>BibTeX 보기</summary>
        <div class="box"><pre id="bib-feat">${esc(C.bibtex(fp, fpi))}</pre>
        <button class="btn" type="button" data-copy="bib-feat">${I.copy}<span class="lbl">복사</span></button></div>
      </details>
    </article>
  </div></section>` : "";
  S.questions = `<section id="questions" aria-labelledby="h-questions"><div class="wrap">
    ${head("questions", "연구 질문", "논문, 특허, 과제가 어떤 질문에서 나왔는지 묶었습니다")}
    <ol class="qs">${(cv.threads || []).filter((t) => !r || t.id !== r.thread).map((t) => `
      <li class="card qc reveal"><h3>${esc(t.question)}</h3><p>${esc(t.answer)}</p>
        <div class="foot">${outs(t.id).map(([k, v], i) => `<span class="pill ${i ? "" : "ink"}">${k} ${v}</span>`).join("")}${sig(tagsOf(t.id))}</div></li>`).join("")}</ol>
  </div></section>`;
  S.papers = `<section id="papers" aria-labelledby="h-papers"><div class="wrap">
    ${head("papers", "논문", `${C.counts(cv)}. 썸네일은 사용한 신호를 그린 것입니다`)}
    <div class="card pubs reveal">${C.kinds(cv).map((k) => `
      <p class="grp">${esc(C.kindName(k))}</p>
      <ol>${all.filter((p) => p.kind === k).map((p) => {
        const i = all.indexOf(p), t = C.thread(cv, p.thread);
        return `<li class="pub ${p === fp ? "star" : ""}">
          <div class="th">${thumb(p)}</div>
          <div>
            <h3 ${p.lang ? `lang="${esc(p.lang)}"` : ""}>${esc(p.title)}</h3>
            <p class="au">${C.authors(p)}</p>
            <p class="vn">${esc(p.venue)}${p.where ? `, ${esc(p.where)}` : ""}, ${p.kind === "submitted" ? "심사 중" : esc(p.date || p.year)}</p>
            ${t ? `<p class="why"><b>연구 질문</b> ${esc(t.question)}</p>` : ""}
            <div class="row">${sig(p.tags)}
              <span class="lk">${linkA(p.links)}${p.kind !== "submitted" ? `<button type="button" data-copy="bib-${i}">${I.copy}<span class="lbl">BibTeX</span></button>` : ""}</span>
            </div>
            ${p.kind !== "submitted" ? `<template id="bib-${i}">${esc(C.bibtex(p, i))}</template>` : ""}
          </div></li>`;
      }).join("")}</ol>`).join("")}
    </div>
  </div></section>`;
  S.record = `<section id="record" aria-labelledby="h-record"><div class="wrap">
    ${head("record", "연도별 기록", "cv.json의 날짜에서 자동으로 만들어집니다")}
    <div class="chips" role="group" aria-label="기록 종류로 거르기">
      <button class="chip" type="button" data-f="all" aria-pressed="true">전체 ${evs.length}</button>
      ${cats.map((c) => `<button class="chip" type="button" data-f="${c}" aria-pressed="false">${C.CAT[c]} ${evs.filter((e) => e.cat === c).length}</button>`).join("")}
    </div>
    <div class="card rec reveal">${years.map((y) => `<div class="yg"><p>${y}</p><ol>${evs.filter((e) => e.y === y).map((e) => `
      <li class="ev" data-c="${e.cat}"><span class="m">${e.m ? `${Number(e.m)}월` : ""}</span><span><span class="badge k-${e.cat}">${C.CAT[e.cat]}</span></span><span class="t">${esc(e.title)}</span></li>`).join("")}</ol></div>`).join("")}</div>
  </div></section>`;
  S.funding = `<section id="funding" aria-labelledby="h-funding"><div class="wrap">
    ${head("funding", "과제와 특허")}
    <div class="cols">
      <div class="card pane reveal"><h3>연구과제</h3><ol>${C.byDateDesc(cv.grants).map((g) => `
        <li class="li"><p class="d">${C.range(g)}</p><p class="t">${esc(g.title)}</p><p class="x">${esc(g.detail)}</p><span class="pill ${g.role === "연구책임자" ? "ink" : ""}">${esc(g.role)}</span></li>`).join("")}</ol></div>
      <div class="card pane reveal"><h3>특허</h3><ol>${C.byDateDesc(cv.patents).map((p) => `
        <li class="li"><p class="d">${C.range(p)}</p><p class="t">${esc(p.title)}</p><p class="x">${esc(p.detail)}</p><span class="pill">특허 ${esc(p.status || "출원")}</span></li>`).join("")}</ol></div>
    </div>
  </div></section>`;
  S.projects = `<section id="projects" aria-labelledby="h-projects"><div class="wrap">
    ${head("projects", "프로젝트")}
    <div class="projs">${C.byDateDesc(cv.projects).map((p) => `
      <article class="card pj reveal"><p class="d">${C.range(p)}</p><h3 lang="en">${esc(p.title)}</h3><p class="s">${esc(p.sub)}</p><p>${esc(p.detail)}</p>
        ${p.links && p.links.length ? `<div class="lk">${linkA(p.links)}</div>` : ""}</article>`).join("")}</div>
  </div></section>`;
  S.skills = `<section id="skills" aria-labelledby="h-skills"><div class="wrap">
    ${head("skills", "수상과 기술")}
    <div class="cols">
      <div class="card pane reveal"><h3>수상과 활동</h3><ol>${C.byDateDesc(cv.honors).map((h) => `
        <li class="li"><p class="d">${C.range(h)}</p><p class="t">${esc(h.title)}</p><p class="x">${esc(h.detail)}</p><span class="pill ${h.type === "활동" ? "" : "ink"}">${esc(h.type || "수상")}</span></li>`).join("")}</ol></div>
      <div class="card pane reveal"><h3>기술</h3>${(cv.skills || []).map((s) => `<h4>${esc(s.group)}</h4>
        <div class="skills">${String(s.items).split(/,\s*(?![^()]*\))/).map((x) => `<span>${esc(x.trim())}</span>`).join("")}</div>`).join("")}</div>
    </div>
  </div></section>`;
  S.contact = `<section id="contact" aria-labelledby="h-contact"><div class="wrap">
    <div class="contact reveal">
      <div><h2 id="h-contact">연구나 채용 관련 문의는<br>GitHub로 연락 주세요.</h2>
        <p>생체신호, 멀티모달 학습, 그래프 신경망 연구와 개발에 관심이 있습니다.${cv.location ? ` ${esc(cv.location)}.` : ""}</p></div>
      <a class="btn" href="${C.safeHref(cv.github)}">${I.gh}GitHub 열기</a>
    </div>
  </div></section>`;
  const FOOT = `<footer><div class="wrap">${esc(cv.name.ko)}, ${C.updated(cv)} 기준. 모든 내용은 cv.json에서 읽어 옵니다.</div></footer>`;
  $("#main").innerHTML = HERO + ORDER.map((id) => S[id] || "").join("") + FOOT;

  CVUI.typeRoles($("#typed"), hero.roles);
  CVUI.reveals(); CVUI.countUp(); CVUI.bars(); CVUI.copyButtons();
  CVUI.spy(".menu a"); CVUI.toTop($("#totop")); CVUI.progress($("#progress"));
  CVUI.chips(document.querySelector("#record .chips"), "#record .ev", "#record .yg");
  addEventListener("scroll", () => $("#bar").classList.toggle("scrolled", scrollY > 10), { passive: true });

  // The method figure plays once when it scrolls into view; "다시 재생" restarts it.
  const fig = $("#fig");
  if (fig) {
    const play = () => { fig.classList.remove("play"); void fig.offsetWidth; fig.classList.add("play"); };
    if (CVUI.reduce()) fig.classList.add("play");
    else new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { play(); io.disconnect(); } }), { threshold: .2 }).observe(fig);
    $("#replay").addEventListener("click", play);
  }
});
