/* SmartDeck elevations and sections: orthographic 2D drawings projected from the 3D model. */
(function (SD) {
  const t = (k, v) => SD.t(k, v), fi = v => SD.fi(v);
  const INK = '#1c2023', ACC = '#b5531e';
  const n1 = v => (+v).toFixed(1);
  const hull = P => {
    const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (p.length < 3) return p;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  };
  const mix = (hex, f) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; const m = c => Math.round(c + (255 - c) * f); return `rgb(${m(r)},${m(g)},${m(b)})`; };

  SD.ELEV_VIEWS = ['front', 'side', 'secA', 'secB'];

  // view: front | side | secA | secB
  SD.elevSVG = function (m, view, opt = {}) {
    if (!window.THREE || !SD.v3d.ensure(m)) return `<p class="sub">${t('h_3dfail')}</p>`;
    const W = opt.W || 900, H = opt.H || 540;
    const sideLike = view === 'side' || view === 'secA';
    const main = m.secs[0];
    const mc = m.cutAt || SD.G(main, main.w / 2, main.d / 2);
    const cut = view === 'secA' ? mc[0] : view === 'secB' ? mc[1] : null;
    // projection: [horizontal, vertical, depth toward the viewer]
    const PR = sideLike ? p => [-p[2], p[1], p[0]] : p => [p[0], p[1], p[2]];
    const all = SD.v3d.solids().map(s => {
      const q = s.pts.map(PR); let d0 = Infinity, d1 = -Infinity;
      q.forEach(p => { d0 = Math.min(d0, p[2]); d1 = Math.max(d1, p[2]); });
      return Object.assign(s, { q, d0, d1 });
    });
    // add a plain deck slab for diagonal decking (its clipped boards are skipped)
    if (m.s.pat === 'diag') {
      const d0c = SD.DECK[m.s.deck], dc = d0c.colors ? SD.COLORS[m.s.col] : d0c.c;
      m.secs.forEach(sec => {
        const a = SD.G(sec, 0, 0), b = SD.G(sec, sec.w, sec.d), y0 = sec.h / 12, y1 = y0 + 1 / 12, pts = [];
        for (const x of [Math.min(a[0], b[0]), Math.max(a[0], b[0])]) for (const z of [Math.min(a[1], b[1]), Math.max(a[1], b[1])]) for (const y of [y0, y1]) pts.push([x, y, z]);
        const q = pts.map(PR); all.push({ pts, q, col: dc, layer: 'deck', d0: Math.min(...q.map(p => p[2])), d1: Math.max(...q.map(p => p[2])), alpha: 1 });
      });
    }
    let list = all;
    if (cut !== null) {
      list = all.filter(s => s.d0 <= cut + 0.01);
      // clip members that cross the cutting plane (convex: keep near points + plane crossings of every pair)
      list.forEach(s => {
        if (s.d1 <= cut + 0.01 || s.layer === 'site') return;
        const keep = s.q.filter(p => p[2] <= cut);
        for (let i = 0; i < s.q.length; i++) for (let j = i + 1; j < s.q.length; j++) {
          const a = s.q[i], b = s.q[j];
          if ((a[2] - cut) * (b[2] - cut) < 0) { const f = (cut - a[2]) / (b[2] - a[2]); keep.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, cut]); }
        }
        s.q = keep; s.d1 = cut;
      });
    }
    // extents (without the house)
    let h0 = Infinity, h1 = -Infinity, v1 = 0;
    list.forEach(s => { if (s.layer === 'site') return; s.q.forEach(p => { h0 = Math.min(h0, p[0]); h1 = Math.max(h1, p[0]); v1 = Math.max(v1, p[1]); }); });
    const frost = m.s.frost / 12, v0 = -(frost + 0.9);
    const padL = 2.2, padR = 4.2, top = v1 + 1.6;
    const ml = 70, mr = 175, mt = 24, mb = 54;
    const k = Math.min((W - ml - mr) / (h1 - h0 + padL + padR), (H - mt - mb) / (top - v0));
    const ox = ml + ((W - ml - mr) - (h1 - h0 + padL + padR) * k) / 2 - (h0 - padL) * k, oy = mt + ((H - mt - mb) - (top - v0) * k) / 2 + top * k;
    const X = h => ox + h * k, Y = v => oy - v * k;
    const id = 'e' + view + (opt.id || '');
    const cx0 = X(h0 - padL), cx1 = X(h1 + padR);
    let svg = `<defs>
      <pattern id="${id}s" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" stroke="#a8916f" stroke-width="1"/></pattern>
      <pattern id="${id}c" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="${INK}" stroke-width=".8"/></pattern>
      <clipPath id="${id}k"><rect x="${n1(cx0)}" y="${n1(Y(top))}" width="${n1(cx1 - cx0)}" height="${n1(H - Y(top))}"/></clipPath>
      <marker id="${id}t" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto"><line x1="2" y1="8" x2="8" y2="2" stroke="${INK}" stroke-width="1.4"/></marker>
    </defs><rect width="${W}" height="${H}" fill="#fff"/>`;
    // soil and footings
    svg += `<g clip-path="url(#${id}k)"><rect x="${n1(cx0)}" y="${n1(Y(0))}" width="${n1(cx1 - cx0)}" height="${n1((frost + 0.9) * k)}" fill="url(#${id}s)"/>`;
    m.frames.forEach(f => f.beams.forEach(b => (b.diag ? b.pts : b.posts.map(u => [u, b.v])).forEach(([u, vv]) => {
      const g = SD.G(f.sec, u, vv), p = PR([g[0], 0, g[1]]), r = b.dia / 24;
      if (cut !== null && p[2] > cut + 0.01) return;
      const inSec = cut !== null;
      svg += `<rect x="${n1(X(p[0] - r))}" y="${n1(Y(0.15))}" width="${n1(2 * r * k)}" height="${n1((frost + 0.15) * k)}" fill="${inSec ? '#d9d8d3' : 'none'}" stroke="${inSec ? INK : '#7a8186'}" stroke-width="1" ${inSec ? '' : 'stroke-dasharray="4 3"'}/>`;
    })));
    // solids: far to near
    list.sort((a, b) => (a.d0 + a.d1) - (b.d0 + b.d1));
    list.forEach(s => {
      const P = hull(s.q.map(p => [X(p[0]), Y(p[1])]));
      if (P.length < 3) return;
      const isCut = cut !== null && s.d1 >= cut - 0.01 && s.layer !== 'site';
      const far = cut !== null && !isCut && s.layer !== 'site';
      let fill = s.glow ? '#f7d774' : (far ? mix(s.col, 0.45) : s.col);
      const pts = P.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
      const sw = isCut ? 1.4 : 0.6, op = s.alpha < 1 ? ` fill-opacity="${s.alpha}"` : '';
      svg += `<polygon points="${pts}" fill="${fill}"${op} stroke="${isCut ? INK : 'rgba(28,32,35,.55)'}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      if (isCut && s.layer === 'frame') svg += `<polygon points="${pts}" fill="url(#${id}c)" stroke="none" opacity=".55"/>`;
    });
    svg += `</g>`;
    svg += `<line x1="${n1(cx0)}" x2="${n1(cx1)}" y1="${n1(Y(0))}" y2="${n1(Y(0))}" stroke="${INK}" stroke-width="2"/>`;
    // level markers on the right
    const levels = [[0, t('e_grade')]];
    m.secs.forEach(sec => levels.push([sec.h / 12 + 1 / 12, new Set(m.secs.map(x => x.h)).size > 1 ? t('e_tod', { n: t('sec_' + sec.id) }) : t('e_tod1')]));
    if (m.s.rail !== 'none') levels.push([main.h / 12 + 1 / 12 + 3, t('e_guard')]);
    if (m.roofType === 'roof') levels.push([main.h / 12 + 8 + main.d * 4 / 12 + 0.6, t('e_roof')]);
    if (m.roofType === 'pergola') levels.push([main.h / 12 + 8 + 0.9, t('e_perg')]);
    const seen = []; const mx = X(h1 + padR) + 6; let ly = Infinity;
    levels.sort((a, b) => a[0] - b[0]).forEach(([v, lbl]) => {
      if (seen.some(y => Math.abs(y - v) < 0.3)) return; seen.push(v);
      const y = Y(v), ft = Math.floor(v + 1e-6), inch = Math.round((v - ft) * 12);
      const yl = Math.min(y, ly - 38); ly = yl;
      svg += `<path d="M${n1(X(h1) + 4)} ${n1(y)} H${n1(mx - 8)} L${n1(mx)} ${n1(yl)}" fill="none" stroke="${ACC}" stroke-width=".8" stroke-dasharray="5 3"/>`;
      svg += `<path d="M${n1(mx)} ${n1(yl)} l6 -7 h-12 z" fill="${ACC}"/>`;
      svg += `<text x="${n1(mx + 12)}" y="${n1(yl - 2)}" class="lb">${SD.esc(lbl)}</text><text x="${n1(mx + 12)}" y="${n1(yl + 12)}" class="dm" text-anchor="start">${v < 0.01 ? "0'-0\"" : `+${ft}'-${inch}"`}</text>`;
    });
    // overall horizontal dimension
    const dy = Y(v0) + 22;
    svg += `<line x1="${n1(X(h0))}" x2="${n1(X(h1))}" y1="${n1(dy)}" y2="${n1(dy)}" stroke="${INK}" marker-start="url(#${id}t)" marker-end="url(#${id}t)"/><text x="${n1((X(h0) + X(h1)) / 2)}" y="${n1(dy - 5)}" text-anchor="middle" class="dm">${fi(h1 - h0)}</text>`;
    // scale bar (0-10 ft or 0-5 ft)
    const sb = (h1 - h0) > 24 ? 10 : 5, sx = ml - 50, sy = H - 14;
    for (let i = 0; i < sb; i++) svg += `<rect x="${n1(sx + i * k)}" y="${sy - 5}" width="${n1(k)}" height="5" fill="${i % 2 ? '#fff' : INK}" stroke="${INK}" stroke-width=".6"/>`;
    svg += `<text x="${n1(sx)}" y="${sy - 8}" class="dm" text-anchor="start">0</text><text x="${n1(sx + sb * k)}" y="${sy - 8}" class="dm" text-anchor="middle">${sb}'</text>`;
    if (cut !== null) svg += `<text x="${n1(cx0 + 4)}" y="${n1(Y(top) + 14)}" class="lb">${SD.esc(t('e_cutnote'))}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" class="dsvg" role="img" aria-label="${SD.esc(t('ev_' + view))}">${svg}</svg>`;
  };

  // a key plan showing where sections A and B are cut
  SD.keyPlan = function (m) {
    const main = m.secs[0], c = m.cutAt || SD.G(main, main.w / 2, main.d / 2), bb = SD.bbox(m);
    const W = 220, H = 170, k = Math.min((W - 40) / (bb.x1 - bb.x0), (H - 40) / (bb.z1 - bb.z0));
    const X = x => 20 + (x - bb.x0) * k, Y = z => 20 + (z - bb.z0) * k;
    let s = '';
    m.secs.forEach(sec => { const P = [[0, 0], [sec.w, 0], [sec.w, sec.d - sec.cr], [sec.w - sec.cr, sec.d], [sec.cl, sec.d], [0, sec.d - sec.cl]].map(p => SD.G(sec, ...p)); s += `<polygon points="${P.map(p => n1(X(p[0])) + ',' + n1(Y(p[1]))).join(' ')}" fill="#efe3d3" stroke="${INK}"/>`; });
    if (m.pool) { const P = m.pool; s += `<rect x="${n1(X(P.x0))}" y="${n1(Y(P.z0))}" width="${n1((P.x1 - P.x0) * k)}" height="${n1((P.z1 - P.z0) * k)}" fill="#bfe1f0" stroke="#3b8db3"/>`; }
    s += `<line x1="${n1(X(c[0]))}" x2="${n1(X(c[0]))}" y1="8" y2="${H - 8}" stroke="${ACC}" stroke-width="1.6" stroke-dasharray="8 4"/><text x="${n1(X(c[0]) + 4)}" y="16" class="dm" text-anchor="start" fill="${ACC}">A</text>`;
    s += `<line y1="${n1(Y(c[1]))}" y2="${n1(Y(c[1]))}" x1="8" x2="${W - 8}" stroke="${ACC}" stroke-width="1.6" stroke-dasharray="8 4"/><text x="${W - 14}" y="${n1(Y(c[1]) - 4)}" class="dm" fill="${ACC}">B</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" class="dsvg keyp" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" fill="#fff"/>${s}</svg>`;
  };

  SD.elevHTML = function (m) {
    return SD.ELEV_VIEWS.map(v => `<article class="dcard"><h3>${SD.esc(t('ev_' + v))}</h3>${SD.elevSVG(m, v, { id: 'd' })}</article>`).join('');
  };
})(window.SD);
