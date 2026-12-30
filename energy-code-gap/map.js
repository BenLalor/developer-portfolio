const $ = (i) => document.getElementById(i),
  esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt() + ";");
// Red to green for good and bad, checked for color blindness by lightness as well as hue. Blue where neither applies.
const GOOD = [
    "#8f1420",
    "#cc3a2e",
    "#f08a4b",
    "#fde08a",
    "#a3cc6a",
    "#4fa56b",
    "#0f6b4a",
  ],
  PLAIN = [
    "#cce3fd",
    "#9dc8f7",
    "#6aabf1",
    "#338ced",
    "#2370cd",
    "#1757ac",
    "#0e3d7e",
  ];
const c = $("c"),
  x = c.getContext("2d");
let L,
  C,
  by = {},
  P = [],
  SB,
  cur,
  g = "homes",
  sel,
  hov,
  k = 1,
  tx = 0,
  ty = 0,
  S,
  meta;
const dark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t == "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
};
const css = (v) => {
  const e = $("wrap");
  e.style.color = `var(--${v})`;
  const r = getComputedStyle(e).color;
  e.style.color = "";
  return r;
};
const ramp = (l) =>
  l.c == "down" || (!l.c && dark())
    ? [...(l.c ? GOOD : PLAIN)].reverse()
    : l.c
      ? GOOD
      : PLAIN;
// A layer can read a column under another name, like grid carbon in both groups
const val = (l, r) => r[l.col || l.k];
const bin = (l, v) => {
  if (v === "" || v == null) return -1;
  let i = 0;
  while (i < l.b.length && v >= l.b[i]) i++;
  return i;
};
const suf = (l) => (l.u == "%" ? l.u : ""),
  unit = (l) => (suf(l) ? "" : l.u);
const num = (l, v) =>
  l.u == "%" && v > 0 && v < 0.5 ? "<1%" : (+v).toFixed(l.p) + suf(l);
// What a county shows: its number, its code, or why it has neither
const why = (l, r) => {
  const x = r[l.g[0] + "x"];
  return x == "none"
    ? "No energy code"
    : x == "?"
      ? "Code not looked up"
      : l.k == "h_ach"
        ? "No limit"
        : "No data";
};
const has = (l) => l.s == "Meets local code" || l.c == "code";
const fmt = (l, r) => {
  const v = val(l, r);
  if (v === "" || v == null) return has(l) ? why(l, r) : "No data";
  return l.c == "code" ? r[l.g[0] + "c"] : num(l, v);
};
const thin = (l, r) =>
  l.col == "grid" || l.c == "code"
    ? false
    : l.g == "homes"
      ? r.h_n < meta.thin.h
      : r.c_n < meta.thin.c;
// What the local code asks for the part on the map, like "Code asks for R-20"
const asks = (l, r) => {
  const v = r["q" + l.k.slice(1)],
    y = r[l.g[0] + "c"];
  if (l.c == "code") return y && r.place ? "Set by " + r.place : "";
  if (!has(l) || !y) return "";
  return (v ? `Code asks for ${v}` : "Local code") + `, ${y}`;
};
const topo = (t) => {
  const [sx, sy] = t.transform.scale,
    [ox, oy] = t.transform.translate,
    A = t.arcs.map((a) => {
      let X = 0,
        Y = 0;
      return a.map((p) => [(X += p[0]) * sx + ox, (Y += p[1]) * sy + oy]);
    });
  const ring = (a) => {
    let o = [];
    for (const i of a) {
      const s = i < 0 ? [...A[~i]].reverse() : A[i];
      o = o.concat(o.length ? s.slice(1) : s);
    }
    return o;
  };
  const own = new Map();
  for (const o of t.objects.counties.geometries) {
    const p = new Path2D();
    let b = [1e9, 1e9, -1e9, -1e9];
    for (const poly of o.type == "Polygon" ? [o.arcs] : o.arcs || [])
      for (const r of poly) {
        ring(r).forEach((q, i) => {
          i ? p.lineTo(...q) : p.moveTo(...q);
          b = [
            Math.min(b[0], q[0]),
            Math.min(b[1], q[1]),
            Math.max(b[2], q[0]),
            Math.max(b[3], q[1]),
          ];
        });
        p.closePath();
      }
    P.push({ id: o.id, p, b, r: by[o.id] });
    for (const poly of o.type == "Polygon" ? [o.arcs] : o.arcs || [])
      for (const r of poly)
        for (let i of r) {
          i = i < 0 ? ~i : i;
          const s = own.get(i);
          own.set(i, s ? s + "|" + o.id.slice(0, 2) : o.id.slice(0, 2));
        }
  }
  SB = new Path2D();
  for (const [i, s] of own) {
    const q = s.split("|");
    if (q.length == 1 || q[0] != q[1])
      A[i].forEach((p, j) => (j ? SB.lineTo(...p) : SB.moveTo(...p)));
  }
};
const hatch = () => {
  const h = document.createElement("canvas"),
    d = devicePixelRatio || 1;
  h.width = h.height = 6 * d;
  const y = h.getContext("2d");
  y.scale(d, d);
  y.strokeStyle = dark() ? "rgba(255,255,255,.62)" : "rgba(10,20,35,.55)";
  y.lineWidth = 0.9;
  y.beginPath();
  for (const o of [-6, 0, 6]) {
    y.moveTo(o, 6);
    y.lineTo(o + 6, 0);
  }
  y.stroke();
  return x.createPattern(h, "repeat");
};
let q = 0;
const draw = () => {
  if (!q)
    q = requestAnimationFrame(() => {
      q = 0;
      paint();
    });
};
const paint = () => {
  if (!cur) return;
  const d = devicePixelRatio || 1,
    w = c.clientWidth,
    h = c.clientHeight;
  if (c.width != Math.round(w * d)) {
    c.width = Math.round(w * d);
    c.height = Math.round(h * d);
  }
  S = w / 975;
  const z = S * k,
    cols = ramp(cur),
    none = css("none"),
    edge = css("edge"),
    hp = hatch(),
    sh = $("thin").checked;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, c.width, c.height);
  x.setTransform(d * z, 0, 0, d * z, d * tx, d * ty);
  x.lineWidth = 0.35 / z;
  x.strokeStyle = edge;
  x.lineJoin = "round";
  const vis = P.filter(
    ({ b }) =>
      b[2] * z + tx > 0 &&
      b[0] * z + tx < w &&
      b[3] * z + ty > 0 &&
      b[1] * z + ty < h,
  );
  for (const o of vis) {
    const i = o.r ? bin(cur, val(cur, o.r)) : -1;
    x.fillStyle = i < 0 ? none : cols[i];
    x.fill(o.p);
    x.stroke(o.p);
  }
  if (sh) {
    hp.setTransform(new DOMMatrix([1 / (d * z), 0, 0, 1 / (d * z), 0, 0]));
    x.fillStyle = hp;
    for (const o of vis)
      if (o.r && thin(cur, o.r) && bin(cur, val(cur, o.r)) >= 0) x.fill(o.p);
  }
  x.strokeStyle = css("state");
  x.lineWidth = 0.8 / z;
  x.stroke(SB);
  for (const [o, l] of [
    [hov, 1.6],
    [sel, 2.6],
  ])
    if (o) {
      x.strokeStyle = css("ink");
      x.lineWidth = l / z;
      x.stroke(o.p);
    }
};
const at = (X, Y) => {
  const u = (X - tx) / (S * k),
    v = (Y - ty) / (S * k);
  x.setTransform(1, 0, 0, 1, 0, 0);
  return P.find(
    ({ p, b }) =>
      u >= b[0] &&
      u <= b[2] &&
      v >= b[1] &&
      v <= b[3] &&
      x.isPointInPath(p, u, v),
  );
};
const clamp = () => {
  k = Math.max(1, Math.min(24, k));
  const w = c.clientWidth,
    h = c.clientHeight;
  tx = Math.min(0, Math.max(w * (1 - k), tx));
  ty = Math.min(0, Math.max(h * (1 - k), ty));
  c.style.touchAction = k > 1 ? "none" : "pan-y";
};
const zoom = (f, X = c.clientWidth / 2, Y = c.clientHeight / 2) => {
  const o = k;
  k = Math.max(1, Math.min(24, k * f));
  tx = X - ((X - tx) * k) / o;
  ty = Y - ((Y - ty) * k) / o;
  clamp();
  draw();
};
const tip = (o, X, Y) => {
  const t = $("tip");
  if (!o) {
    t.hidden = true;
    return;
  }
  const r = o.r,
    l = cur;
  t.hidden = false;
  t.innerHTML = `<b>${esc(r ? fmt(l, r) : "No data")}</b>${esc(r ? r.name : "")}${r && asks(l, r) ? `<br>${esc(asks(l, r))}` : ""}${r && thin(l, r) ? `<br>Thin: ${(l.g == "homes" ? r.h_n : r.c_n).toLocaleString()} models` : ""}`;
  const w = c.clientWidth;
  t.style.left = Math.max(4, Math.min(w - t.offsetWidth - 4, X + 14)) + "px";
  t.style.top = Math.max(0, Y - t.offsetHeight - 12) + "px";
};
const legend = () => {
  const l = cur,
    r = ramp(l);
  $("leg").innerHTML = r
    .map((h, i) =>
      `<div><i style="background:${h}"></i><span>${i ? esc(l.b[i - 1] + suf(l)) : l.u == "%" ? "0%" : l.c == "code" ? "Older" : "Less"}</span></div>`,
    )
    .join("");
  $("nonel").textContent = has(l)
    ? "No energy code, or not looked up"
    : "No data";
};
const states = () => {
  const l = cur;
  $("sh").textContent = l.h + ", by state";
  $("states").classList.toggle("codes", l.c == "code");
  if (l.c == "code") {
    $("sd").textContent =
      "The statewide code as of December 2026. Tap a county above for the code its largest place uses where cities and counties decide.";
    $("states").innerHTML = meta.states
      .map(
        (s) =>
          `<div class="st"><span>${esc(s.st)}</span><span>${esc(s[l.k])}</span></div>`,
      )
      .join("");
    return;
  }
  const A = meta.states
      .filter((s) => s[l.k] != null)
      .sort((a, b) => b[l.k] - a[l.k]);
  const m = Math.max(...A.map((s) => s[l.k]));
  $("sd").textContent =
    `State figures pool many more models than one county, so they are the steadier comparison. US: ${num(l, l.n)}${unit(l) && " " + unit(l)}.`;
  $("states").innerHTML = A.map(
    (s) =>
      `<div class="st"><span>${esc(s.st)}</span><i style="width:${((100 * s[l.k]) / m).toFixed(1)}%"></i><span>${esc(num(l, s[l.k]))}</span></div>`,
  ).join("");
};
const card = () => {
  const r = sel?.r;
  if (!r) return;
  $("cn").textContent = r.name;
  const N = (v) => Math.round(+v).toLocaleString();
  $("cs").textContent =
    `${N(r.homes)} homes averaging ${N(r.h_size)} sq ft` +
    (r.bldgs === ""
      ? ". ComStock has no commercial buildings here."
      : `, and ${N(r.bldgs)} commercial buildings averaging ${N(r.c_size)} sq ft. Climate zone ${r.cz}. Built from ${N(r.h_n)} home models and ${N(r.c_n)} commercial models${r.h_n < meta.thin.h || r.c_n < meta.thin.c ? ", which is thin, so read the shares loosely" : ""}.`);
  const by = r.place ? `, set by ${r.place}` : "",
    said = (g) =>
      (r[g + "c"] && "the " + r[g + "c"]) ||
      (r[g + "x"] == "none" ? "no energy code" : "a code I haven't looked up");
  $("cc").innerHTML =
    `<b>Measured against</b> ${esc(r.hc == r.cc ? said("h") : `${said("h")} for homes and ${said("c")} for commercial`)}${esc(by)}.` +
    (r.hc && r.q_wall
      ? ` For a new home here that means ${esc([r.q_wall + " walls", r.q_ceil + " attic", r.q_win ? r.q_win + " windows" : "", r.q_ach].filter(Boolean).join(", "))}.`
      : "");
  $("card").innerHTML = ["homes", "commercial"]
    .map(
      (G) =>
        `<table><thead><tr><th>${G == "homes" ? "Homes" : "Commercial"}</th><th>County</th><th>US</th></tr></thead><tbody>${L.filter(
          (l) => l.g == G,
        )
          .map(
            (l, i, A) =>
              `${i && A[i - 1].s == l.s ? "" : `<tr class="grp"><th colspan="3" scope="rowgroup">${esc(l.s)}</th></tr>`}<tr class="${l == cur ? "on" : ""}"><td><button data-k="${l.k}">${esc(l.t)}${unit(l) ? `<span class="mute">, ${esc(unit(l))}</span>` : ""}</button></td><td>${esc(fmt(l, r))}</td><td>${l.c == "code" ? "" : esc(num(l, l.n))}</td></tr>`,
          )
          .join("")}</tbody></table>`,
    )
    .join("");
};
const menu = () => {
  const A = L.filter((l) => l.g == g),
    G = [...new Set(A.map((l) => l.s))];
  $("m").dataset.g = g;
  for (const b of document.querySelectorAll(".seg button"))
    b.setAttribute("aria-pressed", b.dataset.g == g);
  $("list").innerHTML = G.map(
    (s) =>
      `<h3>${esc(s)}</h3>` +
      A.filter((l) => l.s == s)
        .map(
          (l) =>
            `<button data-k="${l.k}" aria-pressed="${l == cur}">${esc(l.t)}</button>`,
        )
        .join(""),
  ).join("");
  $("pick").innerHTML = G.map(
    (s) =>
      `<optgroup label="${esc(s)}">` +
      A.filter((l) => l.s == s)
        .map(
          (l) =>
            `<option value="${l.k}"${l == cur ? " selected" : ""}>${esc(l.t)}</option>`,
        )
        .join("") +
      "</optgroup>",
  ).join("");
};
const show = (key, push = 1) => {
  cur = L.find((l) => l.k == key) || L[0];
  g = cur.g;
  menu();
  $("t").textContent = cur.h;
  $("d").textContent = cur.d;
  $("n").textContent = cur.c == "code" ? Math.round(cur.n) + "%" : num(cur, cur.n);
  $("nl").textContent =
    cur.c == "code"
      ? `of ${g == "homes" ? "homes" : "floor area"} under a 2021 or newer code`
      : (unit(cur) && unit(cur) + ", ") + "US overall";
  $("w").textContent = cur.w;
  $("thinl").textContent =
    g == "commercial"
      ? `Mark counties with under ${meta.thin.c} models`
      : `Mark counties with under ${meta.thin.h.toLocaleString()} models`;
  $("thin").closest("label").hidden = cur.col == "grid" || cur.c == "code";
  legend();
  states();
  card();
  draw();
  if (push)
    try {
      history.replaceState(null, "", "#" + cur.k.replace(/_/g, "-"));
    } catch {}
};
const go = (o) => {
  sel = o;
  card();
  if (o) {
    const b = o.b,
      w = c.clientWidth,
      h = c.clientHeight;
    k = Math.max(
      1,
      Math.min(7, (0.22 * 975) / Math.max(b[2] - b[0], b[3] - b[1])),
    );
    tx = w / 2 - ((b[0] + b[2]) / 2) * S * k;
    ty = h / 2 - ((b[1] + b[3]) / 2) * S * k;
    clamp();
  }
  draw();
};
const pt = new Map();
let dn, mv, pd;
const loc = (e) => {
  const r = c.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};
c.addEventListener("pointerdown", (e) => {
  pt.set(e.pointerId, loc(e));
  dn = loc(e);
  mv = 0;
  pd = 0;
  if (k > 1) c.setPointerCapture(e.pointerId);
});
c.addEventListener("pointermove", (e) => {
  const p = loc(e);
  if (pt.has(e.pointerId)) {
    const o = pt.get(e.pointerId);
    pt.set(e.pointerId, p);
    if (pt.size == 2) {
      mv = 99;
      const [a, b] = [...pt.values()],
        D = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pd) zoom(D / pd, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      pd = D;
      return;
    }
    mv += Math.hypot(p[0] - o[0], p[1] - o[1]);
    if (k > 1 && mv > 4) {
      tx += p[0] - o[0];
      ty += p[1] - o[1];
      clamp();
      tip();
      draw();
      return;
    }
  }
  if (e.pointerType == "mouse") {
    const h = at(...p);
    if (h != hov) {
      hov = h;
      draw();
    }
    tip(h, ...p);
  }
});
c.addEventListener("pointerup", (e) => {
  pt.delete(e.pointerId);
  if (mv < 6) {
    const p = loc(e),
      o = at(...p);
    if (o) {
      sel = o;
      hov = o;
      card();
      draw();
      tip(o, ...p);
    } else tip();
  }
});
for (const t of ["pointercancel", "pointerleave"])
  c.addEventListener(t, (e) => {
    pt.delete(e.pointerId);
    if (e.pointerType == "mouse") {
      hov = null;
      tip();
      draw();
    }
  });
c.addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY / (e.ctrlKey ? 120 : 300)), ...loc(e));
    }
  },
  { passive: false },
);
c.addEventListener("dblclick", (e) => zoom(2, ...loc(e)));
c.addEventListener("keydown", (e) => {
  const m = {
    ArrowLeft: [60, 0],
    ArrowRight: [-60, 0],
    ArrowUp: [0, 60],
    ArrowDown: [0, -60],
  }[e.key];
  if (e.key == "+" || e.key == "=") zoom(1.5);
  else if (e.key == "-") zoom(1 / 1.5);
  else if (m && k > 1) {
    e.preventDefault();
    tx += m[0];
    ty += m[1];
    clamp();
    draw();
  }
});
$("zi").onclick = () => zoom(1.7);
$("zo").onclick = () => zoom(1 / 1.7);
$("zr").onclick = () => {
  k = 1;
  tx = ty = 0;
  clamp();
  draw();
};
$("thin").onchange = draw;
$("pick").onchange = (e) => show(e.target.value);
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-k]");
  if (b) {
    const inL = b.closest("#list");
    show(b.dataset.k);
    if (inL) document.querySelector("#list button[aria-pressed=true]")?.focus();
    else
      $("app").scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
          ? "auto"
          : "smooth",
      });
    return;
  }
  const s = e.target.closest(".seg button");
  if (s && L && s.dataset.g != g) {
    const tw = cur.k
      .replace(/^h_/, "c_")
      .replace(/^c_/, s.dataset.g == "homes" ? "h_" : "c_");
    show(
      (
        L.find((l) => l.g == s.dataset.g && l.k == tw) ||
        L.find((l) => l.g == s.dataset.g)
      ).k,
    );
  }
  const h = e.target.closest("#hits button");
  if (h) {
    $("hits").hidden = true;
    $("q").value = "";
    go(P.find((o) => o.id == h.dataset.id));
    $("app").scrollIntoView();
  } else if (!e.target.closest("#find")) $("hits").hidden = true;
});
// "Miami-Dade", "miami dade" and "Prince Georges" should all find their county.
const plain = (s) =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ");
$("q").oninput = (e) => {
  const t = plain(e.target.value).split(/\s+/).filter(Boolean),
    H = t.length
      ? P.filter(
          (o) => o.r && t.every((w) => (" " + o.r.find).includes(" " + w)),
        ).slice(0, 7)
      : [];
  $("hits").innerHTML =
    H.map(
      (o) => `<button data-id="${esc(o.id)}">${esc(o.r.name)}</button>`,
    ).join("") || '<p style="padding:12px 14px">No county by that name</p>';
  $("hits").hidden = !t.length;
};
$("q").onkeydown = (e) => {
  if (e.key == "Enter") $("hits").querySelector("button")?.click();
  if (e.key == "Escape") $("hits").hidden = true;
};
const ro = new ResizeObserver(() => {
  if (S) {
    const s = c.clientWidth / 975 / S;
    tx *= s;
    ty *= s;
  }
  draw();
});
const theme = () => {
  if (cur) {
    legend();
    draw();
  }
};
new MutationObserver(theme).observe(document.documentElement, {
  attributeFilter: ["data-theme"],
});
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", theme);
addEventListener(
  "hashchange",
  () => L && show(location.hash.slice(1).replace(/-/g, "_"), 0),
);
const load = async () => {
  const get = async (f) => {
    const r = await fetch(f);
    if (!r.ok) throw Error(f);
    return r;
  };
  try {
    const [m, t, s] = await Promise.all([
      get("layers.json").then((r) => r.json()),
      get("counties-albers-10m.json").then((r) => r.json()),
      get("counties.csv").then((r) => r.text()),
    ]);
    meta = m[0];
    L = m.slice(1);
    const [H, ...rows] = s
      .trim()
      .split("\n")
      .map((l) => l.replace(/\r$/, "").split("|"));
    C = rows.map((v) =>
      Object.fromEntries(
        H.map((h, i) => [
          h,
          h == "id" || v[i] === "" || isNaN(v[i]) ? v[i] : +v[i],
        ]),
      ),
    );
    for (const r of C) {
      const [n, a] = [r.name.slice(0, -4), r.name.slice(-2)];
      r.find = plain(n + " " + a + " " + (meta.names[a] || ""));
      by[r.id] = r;
    }
    topo(t);
    $("top").innerHTML = meta.top
      .map(
        (f) =>
          `<button data-k="${f.k}"><b>${esc(f.n)}</b><span>${esc(f.t)}</span></button>`,
      )
      .join("");
    $("stand").innerHTML = meta.stand
      .map(
        (f) =>
          `<div><button data-k="${f.k}">${esc(f.t)}</button><p>${esc(f.d)}</p></div>`,
      )
      .join("");
    $("notes").innerHTML = meta.notes
      .map(
        (n) =>
          `<div><h3>${esc(n.t)}</h3>${n.p.map((p) => `<p>${esc(p)}</p>`).join("")}${(n.l || []).map((a) => `<p><a href="${esc(a[1])}">${esc(a[0])}</a></p>`).join("")}</div>`,
      )
      .join("");
    S = c.clientWidth / 975;
    sel = P.find((o) => o.id == meta.start);
    show(location.hash.slice(1).replace(/-/g, "_") || L[0].k, 0);
    ro.observe(c);
  } catch (e) {
    $("t").textContent = "The map data did not load";
    $("d").textContent = "Reload the page to try again.";
    console.error(e);
  }
};
load();
