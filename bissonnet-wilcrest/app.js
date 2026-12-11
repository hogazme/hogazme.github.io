// Bissonnet at Wilcrest: one scene, five views. Every figure in the words comes from data/numbers.json.
// The words are set up first and do not depend on the 3D library, so they survive it failing to load.

const $ = (id) => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = matchMedia("(max-width: 760px)");  // read when needed: the window may change size
const params = new URLSearchParams(location.search);

const [copy, register, scene3, meta] = await Promise.all(
  ["copy", "numbers", "scene", "points"].map((n) => fetch(`data/${n}.json`).then((r) => r.json())));
const numbers = register.numbers;
const sections = await fetch("data/sections.json").then((r) => (r.ok ? r.json() : null)).catch(() => null);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---- words -------------------------------------------------------------------------------
function fill(text) {
  return esc(text).replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!numbers[key]) throw new Error(`no number ${key} in the register`);
    return `<b title="${esc(numbers[key].kind + ": " + numbers[key].source)}">${esc(numbers[key].text)}</b>`;
  });
}
const [first, ...rest] = copy.title.split(" ");
$("title").innerHTML = `${esc(first)} <span>${esc(rest.join(" "))}</span>`;
$("question").textContent = copy.question;
$("about-open").textContent = copy.about.heading;
$("about-heading").textContent = copy.about.heading;
$("about-method").textContent = copy.about.method;
$("about-limits").textContent = copy.about.limits;
$("about-software").textContent = copy.about.software;
$("about-sources").innerHTML = copy.about.sources.map((s) => `<li>${fill(s)}</li>`).join("");
$("about-by").textContent = scene3.prepared || "";
$("figures-summary").textContent = copy.about.figures;
$("figures").innerHTML = Object.entries(numbers).map(([key, n]) =>
  `<tr><th scope="row">${esc(key)}</th><td>${esc(n.text)}</td><td>${esc(n.kind)}</td><td>${esc(n.source)}</td></tr>`).join("");
const switchButtons = [...$("switch").querySelectorAll("button")];
switchButtons[0].textContent = copy.views.design.before;
switchButtons[1].textContent = copy.views.design.after;

const order = ["scan", "measure", "record", "design", "section", "sheets"].filter((k) => k !== "section" || sections);
for (const key of order) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = copy.views[key].label;
  b.dataset.view = key;
  b.addEventListener("click", () => show(key));
  $("views").append(b);
}

// the "about" panel is a dialog: the page behind it is inert while it is open, and focus returns on close
const behind = [document.querySelector(".plate"), $("views"), $("about-open"), $("sheet-panel"), $("section-panel")];
function about(open) {
  $("about").hidden = !open;
  for (const el of behind) el.inert = open;
  (open ? $("about-close") : $("about-open")).focus();
}
$("about-open").addEventListener("click", () => about(true));
$("about-close").addEventListener("click", () => about(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("about").hidden) about(false); });

// ---- state shared by the words and the scene ----------------------------------------------
let current = null, state = params.get("state") === "after" ? "after" : "before";
let three = null;  // set once the 3D scene is ready; until then only the words change
let leg = "north", mode = "across";

// ---- the section chart: ground across one crosswalk, as cut from the OpenRoads terrain ---------
const words = copy.views.section || {};
if (sections) {
  $("section-panel").setAttribute("aria-label", words.chart);
  $("legs").setAttribute("aria-label", words.pick);
  $("model-link").textContent = words.model;
  for (const name of Object.keys(words.legs).filter((n) => sections.legs[n])) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = words.legs[name];
    b.dataset.leg = name;
    b.addEventListener("click", () => { leg = name; show("section"); });
    $("legs").append(b);
  }
  $("modes").setAttribute("aria-label", words.mode);
  for (const name of Object.keys(words.modes).filter((n) => n === "across" || sections.along)) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = words.modes[name];
    b.dataset.mode = name;
    b.addEventListener("click", () => { mode = name; show("section"); });
    $("modes").append(b);
  }
  addEventListener("resize", () => { if (current === "section") drawSection(); });
}
function drawAlong(svg) {
  const data = sections.along[leg], after = state === "after";
  const W = svg.clientWidth || 600, H = svg.clientHeight || 300, L = 46, R = 10, T = 34, B = 26;
  const all = [...data.existing, ...data.concept];
  const x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0]));
  let z0 = Infinity, z1 = -Infinity;
  for (const l of Object.values(sections.along)) for (const p of [...l.existing, ...l.concept]) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  z0 = Math.floor(z0 * 2) / 2; z1 = Math.ceil(z1 * 2) / 2 + 0.5;
  const X = (x) => L + (x - x0) / (x1 - x0) * (W - L - R), Y = (z) => T + (z1 - z) / (z1 - z0) * (H - T - B);
  const line = (pts) => pts.map(([x, z], i) => `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(z).toFixed(1)}`).join("");
  let out = "";
  for (let z = z0 + 0.5; z < z1; z += 0.5) {
    out += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(z)}" y2="${Y(z)}"/>`;
    if (Number.isInteger(z)) out += `<text x="${L - 6}" y="${Y(z) + 4}" text-anchor="end">${z}</text>`;
  }
  out += `<text x="${L - 40}" y="${T - 20}">${esc(words.elevation)}</text>`;
  out += `<text x="${L}" y="${H - 6}">${esc(words.toward)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${esc(words.away)}</text>`;
  const band = after ? data.cut : data.crosswalk_today;
  if (band) {
    out += `<rect class="cut" x="${X(band[0])}" y="${T}" width="${X(band[1]) - X(band[0])}" height="${H - T - B}"/>`;
    out += `<text class="cut-text" x="${(X(band[0]) + X(band[1])) / 2}" y="${T - 6}" text-anchor="middle">${esc(after ? words.cut : words.crosswalk)}</text>`;
  }
  out += `<path class="under" d="${line(data.existing)}L${X(x1)} ${H - B}L${X(x0)} ${H - B}Z"/>`;
  out += `<path class="${after ? "was" : "ground"}" d="${line(data.existing)}"/>`;
  if (after) out += `<path class="will" d="${line(data.concept)}"/>`;
  const key = after ? [["will-text", words.concept_line], ["", words.today_line]] : [["", words.today_line]];
  key.forEach(([cls, text], i) => { out += `<text class="${cls}" x="${W - R}" y="${T + 14 + 15 * i}" text-anchor="end">${esc(text)}</text>`; });
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("aria-label", `${words.modes.along}: ${words.legs[leg]}`);
  svg.innerHTML = out;
  const times = ((H - T - B) / (z1 - z0)) / ((W - L - R) / (x1 - x0));
  $("section-scale").textContent = `${words.scale} ${Math.round(times)}.`;
}
function drawSection() {
  for (const b of $("legs").children) b.setAttribute("aria-pressed", b.dataset.leg === leg ? "true" : "false");
  for (const b of $("modes").children) b.setAttribute("aria-pressed", b.dataset.mode === mode ? "true" : "false");
  if (mode === "along" && sections.along && sections.along[leg]) return drawAlong($("section-chart"));
  const svg = $("section-chart"), data = sections.legs[leg];
  const cut = (state === "after" && data.concept) || data.existing;
  const concept = cut === data.concept;
  const W = svg.clientWidth || 600, H = svg.clientHeight || 300, L = 46, R = 10, T = 34, B = 26;
  const flip = cut.ends[0] === "east" || cut.ends[0] === "north";  // west or south is drawn on the left
  const pts = cut.pts.map(([o, z]) => [flip ? -o : o, z]).sort((a, b) => a[0] - b[0]);
  const side = flip ? [cut.ends[1], cut.ends[0]] : cut.ends;
  const xs = pts.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
  let z0 = Infinity, z1 = -Infinity;  // one height range for every crossing, so they can be compared
  for (const l of Object.values(sections.legs)) for (const s of [l.existing, l.concept]) if (s) for (const p of s.pts) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  z0 = Math.floor(z0 * 2) / 2 - 0.5; z1 = Math.ceil(z1 * 2) / 2;
  const X = (x) => L + (x - x0) / (x1 - x0) * (W - L - R), Y = (z) => T + (z1 - z) / (z1 - z0) * (H - T - B);
  const at = (o) => X(flip ? -o : o);
  let out = "";
  for (let z = z0 + 0.5; z <= z1; z += 0.5) {
    out += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(z)}" y2="${Y(z)}"/>`;
    if (Number.isInteger(z)) out += `<text x="${L - 6}" y="${Y(z) + 4}" text-anchor="end">${z}</text>`;
  }
  out += `<text x="${L - 40}" y="${T - 20}">${esc(words.elevation)}</text>`;
  out += `<text x="${L}" y="${H - 6}">${esc(words.sides[side[0]])}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${esc(words.sides[side[1]])}</text>`;
  const bracket = (a, b, cls, text) => {
    const xa = Math.min(at(a), at(b)), xb = Math.max(at(a), at(b)), y = T - 6;
    return `<path class="${cls}" fill="none" d="M${xa} ${y + 5}V${y}H${xb}V${y + 5}"/><text class="${cls}-text" x="${(xa + xb) / 2}" y="${y - 6}" text-anchor="middle">${esc(text)}</text>`;
  };
  if (concept && cut.median) {
    const [a, b] = cut.median.map(at).sort((p, q) => p - q);
    out += `<rect class="refuge" x="${a}" y="${T}" width="${b - a}" height="${H - T - B}"/>`;
    out += `<text class="refuge-text" x="${(a + b) / 2}" y="${H - B - 8}" text-anchor="middle">${esc(words.refuge)}</text>`;
    const stage = numbers[`design_stage_${leg}_ft`];
    const longer = Math.abs(cut.curbs[0] - cut.median[0]) > Math.abs(cut.curbs[1] - cut.median[1]) ? [cut.curbs[0], cut.median[0]] : [cut.median[1], cut.curbs[1]];
    if (stage) out += bracket(longer[0], longer[1], "stage", `${words.stage} ${stage.text}`);
  } else {
    const n = numbers[`width_${leg}_ft`];
    if (n) out += bracket(cut.curbs[0], cut.curbs[1], "span", `${words.width} ${n.text}`);
  }
  for (const c of cut.curbs) out += `<line class="curb" x1="${at(c)}" x2="${at(c)}" y1="${T}" y2="${H - B}"/>`;
  const path = pts.map(([x, z], i) => `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(z).toFixed(1)}`).join("");
  out += `<path class="under" d="${path}L${X(x1)} ${H - B}L${X(x0)} ${H - B}Z"/><path class="ground" d="${path}"/>`;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("aria-label", `${words.chart}: ${words.legs[leg]}`);
  svg.innerHTML = out;
  const times = ((H - T - B) / (z1 - z0)) / ((W - L - R) / (x1 - x0));
  $("section-scale").textContent = `${words.scale} ${Math.round(times)}.`;
}

function show(key) {
  current = key;
  document.body.dataset.view = key;
  for (const b of $("views").children) b.setAttribute("aria-current", b.dataset.view === key ? "true" : "false");
  $("text").innerHTML = fill(copy.views[key].text);
  $("switch").hidden = key !== "design" && key !== "section";
  $("sheet-panel").hidden = key !== "sheets";
  $("section-panel").hidden = key !== "section";
  if (key === "section") drawSection();
  const drag = three && key !== "sheets" ? (narrow.matches ? copy.drag.narrow : copy.drag.wide) : "";
  const note = three === false ? copy.no_3d : "";
  $("hint").innerHTML = [fill(copy.views[key].hint || ""), drag, note].filter(Boolean).join(" ");
  for (const b of switchButtons) b.setAttribute("aria-pressed", b.dataset.state === state ? "true" : "false");
  history.replaceState(null, "", `${location.pathname}${location.search}#${key}`);
  if (three) three.show(key);
}
for (const b of switchButtons) b.addEventListener("click", () => { state = b.dataset.state; show(current); });
addEventListener("hashchange", () => { const k = location.hash.slice(1); if (order.includes(k) && k !== current) show(k); });
show(order.includes(location.hash.slice(1)) ? location.hash.slice(1) : "scan");

// ---- the scene ---------------------------------------------------------------------------
try {
  three = await startScene();
  show(current);
} catch (err) {
  console.warn("3D scene unavailable:", err);
  three = false;  // no WebGL, or the 3D library could not be loaded: the still image and the words
  $("poster").hidden = false;
  $("scene").hidden = true;
  show(current);
}

async function startScene() {
  const THREE = await import("three");
  const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
  const { Line2 } = await import("three/addons/lines/Line2.js");
  const { LineGeometry } = await import("three/addons/lines/LineGeometry.js");
  const { LineMaterial } = await import("three/addons/lines/LineMaterial.js");

  const renderer = new THREE.WebGLRenderer({ canvas: $("scene"), antialias: true, preserveDrawingBuffer: params.has("shot") });
  const up = (x, y, z = 0) => new THREE.Vector3(x, z, -y);  // east, north, up -> three's x, y up, z south
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 5, 9000);
  const controls = new OrbitControls(camera, renderer.domElement);
  const lineMaterials = [], labels = [], groups = {};
  let tween = null, shown = null;

  function fat(pts, colour, width, dashed = false) {
    const g = new LineGeometry();
    g.setPositions(pts.flatMap(([x, y, z]) => { const v = up(x, y, (z || 0) + 0.6); return [v.x, v.y, v.z]; }));
    const m = new LineMaterial({ color: colour, linewidth: width, transparent: true, depthTest: false, dashed, dashSize: 4, gapSize: 3 });
    lineMaterials.push(m);
    const line = new Line2(g, m);
    if (dashed) line.computeLineDistances();
    line.renderOrder = 2;
    return line;
  }
  function slab(pts, colour, opacity) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
    g.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthTest: false, side: THREE.DoubleSide }));
    mesh.position.y = (pts[0][2] || 0) + 0.5;
    mesh.renderOrder = 1;
    return mesh;
  }
  function label(group, text, [x, y, z], cls) {
    if (!text) return;
    const el = document.createElement("span");
    el.className = cls;
    el.textContent = text;
    el.hidden = true;
    $("labels").append(el);
    labels.push({ el, pos: up(x, y, (z || 0) + 2), group });
  }
  const mid = (pts) => pts.length > 2 ? pts[Math.floor(pts.length / 2)]
    : [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2, ((pts[0][2] || 0) + (pts[1][2] || 0)) / 2];
  const outward = (at, by) => { const d = Math.hypot(at[0], at[1]) || 1; return [at[0] + at[0] / d * by, at[1] + at[1] / d * by, at[2]]; };

  // the scan
  const points = await fetch("data/points.bin").then((r) => r.arrayBuffer());
  const n = meta.count, step = narrow.matches ? 3 : 1, kept = Math.floor(n / step);
  const i16 = new Int16Array(points), u8 = new Uint8Array(points);
  const pos = new Float32Array(kept * 3), inten = new Float32Array(kept), klass = new Float32Array(kept), seed = new Float32Array(kept);
  for (let k = 0, j = 0; j < kept; k += step, j++) {
    pos[3 * j] = i16[4 * k] * meta.scale_ft;
    pos[3 * j + 1] = i16[4 * k + 2] * meta.scale_ft;
    pos[3 * j + 2] = -i16[4 * k + 1] * meta.scale_ft;
    inten[j] = u8[8 * k + 6] / 255;
    klass[j] = u8[8 * k + 7];
    seed[j] = Math.random();
  }
  const cloudGeometry = new THREE.BufferGeometry();
  cloudGeometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  cloudGeometry.setAttribute("intensity", new THREE.BufferAttribute(inten, 1));
  cloudGeometry.setAttribute("klass", new THREE.BufferAttribute(klass, 1));
  cloudGeometry.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  const cloudMaterial = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uScale: { value: 1 }, uSettle: { value: still || params.has("still") ? 1 : 0 }, uAbove: { value: 1 }, uGround: { value: 1 },
      uDensity: { value: step === 3 ? 1.7 : 1 } },
    vertexShader: `
      attribute float intensity; attribute float klass; attribute float seed;
      uniform float uScale, uSettle, uAbove, uGround, uDensity;
      varying vec3 vCol; varying float vA;
      void main() {
        vec3 p = position;
        float t = clamp(uSettle * 1.6 - seed * 0.6, 0.0, 1.0);
        float e = 1.0 - pow(1.0 - t, 3.0);
        p.y += (1.0 - e) * (140.0 + seed * 260.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = max(1.0, uScale * uDensity / -mv.z);
        if (klass < 1.5) {
          float h = clamp(position.y / 60.0, 0.0, 1.0);
          vCol = mix(vec3(0.62, 0.36, 0.08), vec3(0.95, 0.72, 0.30), h);
          vA = (0.15 + 0.13 * h) * uAbove;
        } else {
          vCol = vec3(0.914, 0.933, 0.941);
          vA = (0.09 + 0.80 * pow(intensity, 2.2)) * uGround;
        }
        vA *= e * uDensity;
      }`,
    fragmentShader: `
      varying vec3 vCol; varying float vA;
      void main() {
        vec2 d = gl_PointCoord - 0.5; float r = dot(d, d);
        if (r > 0.25) discard;
        gl_FragColor = vec4(vCol, vA * (1.0 - r * 3.0));
      }`,
  });
  const cloud = new THREE.Points(cloudGeometry, cloudMaterial);
  cloud.frustumCulled = false;
  world.add(cloud);

  // what was measured
  const measure = groups.measure = new THREE.Group();
  for (const m of scene3.measures) {
    if (m.kind === "median") continue;
    measure.add(fat(m.pts, m.kind === "cross" ? 0x6fd6ff : 0x4fa3c4, m.kind === "cross" ? 4 : 2.6));
    const words = { cross: "crossing ", width: "curb to curb ", radius: "radius " }[m.kind] + m.text;
    label(measure, words, m.kind === "radius" ? outward(mid(m.pts), 34) : mid(m.pts), "measure");
  }
  for (const pts of Object.values(scene3.existing.unresolved)) measure.add(fat(pts, 0x4fa3c4, 1.6, true));  // dashed: not resolved

  // street names, on the east and north legs where no measurement is labelled, and the compass
  const names = groups.names = new THREE.Group();
  for (const [x, y, axis] of [[100, 24, "ew"], [0, 125, "ns"]]) label(names, copy.streets[axis], [x, y, 0], "street");
  const needle = $("compass").querySelector("svg");
  needle.querySelector("text").textContent = copy.north.slice(0, 1);
  $("compass").setAttribute("aria-label", copy.north);
  $("compass").hidden = false;

  // the record: one dot per report, stacked where the source places it
  const record = groups.record = new THREE.Group();
  const stacks = new Map(), cp = [], cc = [], cs = [];
  const rank = { K: 0, A: 1, B: 2, C: 3, O: 4, U: 5 };
  const tone = { K: [1, 0.1, 0.1], A: [1, 0.25, 0.18], B: [1, 0.48, 0.25], C: [1, 0.72, 0.42], O: [0.62, 0.66, 0.68], U: [0.45, 0.48, 0.5] };
  for (const c of scene3.crashes.filter((c) => c.in).sort((a, b) => rank[a.sev] - rank[b.sev])) {
    const key = `${Math.round(c.x / 6)}_${Math.round(c.y / 6)}`;
    const k = stacks.get(key) || 0;
    stacks.set(key, k + 1);
    const v = up(c.x, c.y, 4 + k * 2.3);
    cp.push(v.x, v.y, v.z); cc.push(...tone[c.sev]); cs.push(c.ped ? 2.1 : 1);
  }
  const crashGeometry = new THREE.BufferGeometry();
  crashGeometry.setAttribute("position", new THREE.Float32BufferAttribute(cp, 3));
  crashGeometry.setAttribute("color", new THREE.Float32BufferAttribute(cc, 3));
  crashGeometry.setAttribute("big", new THREE.Float32BufferAttribute(cs, 1));
  const crashMaterial = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, uniforms: { uPx: { value: 7 } },
    vertexShader: `attribute vec3 color; attribute float big; uniform float uPx; varying vec3 vC; varying float vB;
      void main() { vC = color; vB = big; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = uPx * big; }`,
    fragmentShader: `varying vec3 vC; varying float vB;
      void main() { vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;
        float ring = vB > 1.5 ? smoothstep(0.30, 0.34, r) : 1.0;  // a person on foot: drawn as a ring
        gl_FragColor = vec4(vC, ring); }`,
  });
  const dots = new THREE.Points(crashGeometry, crashMaterial);
  dots.renderOrder = 3;
  record.add(dots);
  const ring = [];
  for (let a = 0; a <= 96; a++) ring.push([Math.cos(a / 96 * 2 * Math.PI) * scene3.selection_radius_ft, Math.sin(a / 96 * 2 * Math.PI) * scene3.selection_radius_ft, 0]);
  record.add(fat(ring, 0x5a6164, 1.2, true));

  // today's edges and the concept
  const today = groups.today = new THREE.Group();
  for (const pts of Object.values(scene3.existing.curbs)) today.add(fat(pts, 0xe9eef0, 2));
  for (const pts of Object.values(scene3.existing.unresolved)) today.add(fat(pts, 0x8f989b, 1.4, true));
  for (const pts of Object.values(scene3.existing.medians)) today.add(fat(pts, 0xe9eef0, 2));
  for (const pair of Object.values(scene3.existing.crosswalks)) for (const pts of pair) today.add(fat(pts, 0x8f989b, 1.2, true));
  const concept = groups.concept = new THREE.Group();
  for (const pts of Object.values(scene3.existing.curbs)) concept.add(fat(pts, 0x6b7376, 1.2));  // today's curbs, for comparison
  for (const pts of Object.values(scene3.existing.unresolved)) concept.add(fat(pts, 0x6b7376, 1.2, true));
  for (const pts of Object.values(scene3.proposed.curbs)) concept.add(fat(pts, 0x63e58f, 2.6));
  for (const pts of Object.values(scene3.existing.medians)) concept.add(fat(pts, 0x63e58f, 1.6));
  for (const list of Object.values(scene3.proposed.islands)) for (const pts of list) concept.add(slab(pts, 0x63e58f, 0.8));
  for (const pts of Object.values(scene3.proposed.cuts)) concept.add(slab(pts, 0xe9eef0, 0.9));
  for (const pair of Object.values(scene3.proposed.crosswalks)) for (const pts of pair) concept.add(fat(pts, 0xe9eef0, 1.4, true));
  for (const leg of Object.keys(scene3.proposed.cuts)) {
    const stage = numbers[`design_stage_${leg}_ft`];
    if (stage) label(concept, `longest stage ${stage.text}`, mid(scene3.proposed.cuts[leg]), "concept");
  }
  // where the sections are cut
  const cuts = groups.section = new THREE.Group(), cutLines = {};
  for (const [name, l] of Object.entries(sections ? sections.legs : {})) {
    cutLines[name] = {};
    for (const s of ["existing", "concept"]) {
      if (!l[s]) continue;
      cutLines[name][s] = fat(l[s].line.map(([x, y]) => [x, y, 1]), 0x6fd6ff, 2);
      cuts.add(cutLines[name][s]);
    }
  }
  for (const g of Object.values(groups)) { g.visible = false; world.add(g); }

  // views: azimuth and elevation in degrees, distance in feet
  const poses = () => ({
    scan: { az: 215, el: 36, d: narrow.matches ? 1150 : 760, above: 1, ground: 1, spin: true },
    measure: { az: 0, el: 66, d: narrow.matches ? 980 : 560, above: 0.25, ground: 0.8 },
    record: { az: 35, el: 30, d: narrow.matches ? 1350 : 900, above: 0.2, ground: 0.7 },
    design: { az: 0, el: 62, d: narrow.matches ? 900 : 470, above: 0.18, ground: 0.6 },
    section: { az: 0, el: 58, d: narrow.matches ? 1050 : 620, above: 0.2, ground: 0.8 },
    sheets: { az: 200, el: 48, d: narrow.matches ? 1300 : 900, above: 0.5, ground: 0.5 },
  });
  function place(az, el, d) {
    const a = az * Math.PI / 180, e = el * Math.PI / 180;
    camera.position.set(d * Math.cos(e) * Math.sin(a), d * Math.sin(e), d * Math.cos(e) * Math.cos(a));
    camera.lookAt(0, 0, 0);
  }
  function spherical() {
    const p = camera.position, d = p.length();
    return { az: Math.atan2(p.x, p.z) * 180 / Math.PI, el: Math.asin(p.y / d) * 180 / Math.PI, d };
  }
  function showScene(key) {
    groups.measure.visible = key === "measure";
    groups.record.visible = key === "record";
    groups.today.visible = key === "design" && state === "before";
    groups.concept.visible = key === "design" && state === "after";
    groups.section.visible = key === "section";
    groups.names.visible = key !== "sheets" && key !== "section";  // the panels of those two views cover the streets
    for (const [name, pair] of Object.entries(cutLines)) {
      const use = state === "after" && pair.concept ? "concept" : "existing";
      for (const [s, line] of Object.entries(pair)) {
        line.visible = s === use;
        line.material.linewidth = name === leg ? 5 : 1.6;
        line.material.opacity = name === leg ? 1 : 0.55;
      }
    }
    if (key === shown) return;  // only the Today / Concept switch changed: leave the camera alone
    shown = key;
    controls.target.set(0, 0, 0);
    const from = { ...spherical(), above: cloudMaterial.uniforms.uAbove.value, ground: cloudMaterial.uniforms.uGround.value };
    const to = poses()[key];
    tween = { from, to, daz: ((to.az - from.az + 540) % 360) - 180, t0: performance.now(), ms: still ? 1 : 1400 };
    controls.autoRotate = !!to.spin && !still && !params.has("still");
  }

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, narrow.matches ? 0 : -w * 0.08, narrow.matches ? h * 0.16 : h * 0.08, w, h);
    camera.updateProjectionMatrix();
    for (const m of lineMaterials) m.resolution.set(w, h);
    cloudMaterial.uniforms.uScale.value = h * renderer.getPixelRatio() * 1.9;
    crashMaterial.uniforms.uPx.value = (narrow.matches ? 6 : 8) * renderer.getPixelRatio();
  }

  const projected = new THREE.Vector3();
  const started = performance.now();
  function frame(now) {
    if (tween) {
      const k = Math.min(1, (now - tween.t0) / tween.ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      place(tween.from.az + tween.daz * e, tween.from.el + (tween.to.el - tween.from.el) * e, tween.from.d + (tween.to.d - tween.from.d) * e);
      cloudMaterial.uniforms.uAbove.value = tween.from.above + (tween.to.above - tween.from.above) * e;
      cloudMaterial.uniforms.uGround.value = tween.from.ground + (tween.to.ground - tween.from.ground) * e;
      if (k === 1) tween = null;
    } else {
      controls.update();
    }
    if (cloudMaterial.uniforms.uSettle.value < 1) cloudMaterial.uniforms.uSettle.value = Math.min(1, (now - started) / 4200);
    renderer.render(world, camera);
    // the needle points to where north is on the screen: straight up when the camera looks north
    needle.style.transform = `rotate(${(Math.atan2(camera.position.x, camera.position.z) * 180 / Math.PI).toFixed(1)}deg)`;
    const w = innerWidth, h = innerHeight;
    for (const l of labels) {
      if (l.group.visible && !tween) {
        projected.copy(l.pos).project(camera);
        l.el.hidden = projected.z > 1;
        l.el.style.transform = `translate(${((projected.x * 0.5 + 0.5) * w).toFixed(0)}px, ${((-projected.y * 0.5 + 0.5) * h).toFixed(0)}px) translate(-50%, -50%)`;
      } else {
        l.el.hidden = true;
      }
    }
  }

  controls.enableDamping = true;
  controls.enablePan = false;  // the views turn about the intersection centre
  controls.autoRotateSpeed = 0.35;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minDistance = 120;
  controls.maxDistance = 3200;
  controls.addEventListener("start", () => { controls.autoRotate = false; tween = null; });
  place(poses().scan.az, poses().scan.el, poses().scan.d);
  addEventListener("resize", resize);
  resize();
  renderer.setAnimationLoop(frame);
  return { show: showScene };
}
