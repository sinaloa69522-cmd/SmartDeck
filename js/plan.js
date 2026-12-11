/* SmartDeck 2D framing plan (SVG). */
(function (SD) {
  const t = (k, v) => SD.t(k, v), fi = v => SD.fi(v), X = v => SD.X(v);
  SD.draw2D = function (m, svg, opt = {}) {
    const Wp = opt.W || svg.clientWidth, Hp = opt.H || svg.clientHeight;
    if (!Wp || !Hp || !m) return;
    let ink, cedar, mute, deckc;
    if (opt.print) { ink = '#1c2023'; cedar = '#9c4b19'; mute = '#8a8f93'; deckc = '#efe3d3'; }
    else {
      const cs = getComputedStyle(document.documentElement);
      ink = getComputedStyle(document.body).color; cedar = cs.getPropertyValue('--cedar').trim() || '#9c4b19';
      mute = '#8a8f93'; deckc = cs.getPropertyValue('--deck').trim() || '#efe3d3';
    }
    const fcol = SD.DECK[m.s.deck].colors ? SD.COLORS[m.s.fcol] : '#7a5a3a';
    const bb = SD.bbox(m);
    const x0 = bb.x0 - 0.6, x1 = bb.x1 + 0.6, z0 = Math.min(bb.z0, m.house ? -2.6 : bb.z0) - 0.6, z1 = bb.z1 + 0.6;
    const small = Wp < 520;
    const ml = small ? 40 : 56, mr = 14, mt = 14, mb = small ? 38 : 46;
    const k = Math.min((Wp - ml - mr) / (x1 - x0), (Hp - mt - mb) / (z1 - z0));
    const ox = ml + ((Wp - ml - mr) - (x1 - x0) * k) / 2 - x0 * k, oy = mt + ((Hp - mt - mb) - (z1 - z0) * k) / 2 - z0 * k;
    const PX = x => ox + x * k, PY = z => oy + z * k, pt = p => `${PX(p[0]).toFixed(1)},${PY(p[1]).toFixed(1)}`;
    let h = `<defs><pattern id="hat${opt.id || ''}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="${mute}" stroke-width="1.2" opacity=".5"/></pattern></defs>`;
    const txt = (x, y, s, extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${extra}>${s}</text>`;
    // house
    if (m.house) {
      const hx0 = Math.max(m.house.x0, x0), hx1 = Math.min(m.house.x1, x1), hz0 = Math.max(m.house.z0, z0), hz1 = 0;
      h += `<rect x="${PX(hx0)}" y="${PY(hz0)}" width="${(hx1 - hx0) * k}" height="${(hz1 - hz0) * k}" fill="url(#hat${opt.id || ''})"/>`;
      h += `<polyline points="${pt([hx0, 0])} ${pt([hx1, 0])}${m.house.x1 < x1 ? ' ' + pt([hx1, hz0]) : ''}" fill="none" stroke="${ink}" stroke-width="2"/>`;
      h += txt(PX(hx0) + 8, PY(Math.max(hz0, -2.6) / 2) + 5, t('plan_house'));
    }
    // pool
    if (m.pool) {
      const P = m.pool, r = Math.min(2, (P.x1 - P.x0) / 4) * k;
      h += `<rect x="${PX(P.x0)}" y="${PY(P.z0)}" width="${(P.x1 - P.x0) * k}" height="${(P.z1 - P.z0) * k}" rx="${P.type === 'above' ? r : 0}" fill="#bfe1f0" stroke="#3b8db3" stroke-width="2"/>`;
      h += txt(PX((P.x0 + P.x1) / 2), PY((P.z0 + P.z1) / 2) - 4, t('plan_pool'), 'text-anchor="middle" font-weight="700" fill="#1f6b8c"');
      h += txt(PX((P.x0 + P.x1) / 2), PY((P.z0 + P.z1) / 2) + 14, `${fi(P.x1 - P.x0)} × ${fi(P.z1 - P.z0)}`, 'text-anchor="middle" fill="#1f6b8c"');
    }
    // sections
    m.secs.forEach(sec => {
      const P = [[0, 0], [sec.w, 0], [sec.w, sec.d - sec.cr], [sec.w - sec.cr, sec.d], [sec.cl, sec.d], [0, sec.d - sec.cl]].map(p => SD.G(sec, ...p));
      h += `<polygon points="${P.map(pt).join(' ')}" fill="${deckc}" stroke="${ink}" stroke-width="1.5"/>`;
    });
    if (m.roofType !== 'none') { const mn = m.secs[0]; h += `<rect x="${PX(-1)}" y="${PY(mn.ledger ? 0 : -1)}" width="${(mn.w + 2) * k}" height="${(mn.d + (mn.ledger ? 1 : 2)) * k}" fill="none" stroke="${ink}" stroke-dasharray="10 6" opacity=".6"/>`; }
    // frame boards
    m.decks.forEach((dk, i) => { const sec = m.secs[i]; dk.frameSegs.forEach(g => { h += `<line x1="${PX(SD.G(sec, ...g.p)[0])}" y1="${PY(SD.G(sec, ...g.p)[1])}" x2="${PX(SD.G(sec, ...g.q)[0])}" y2="${PY(SD.G(sec, ...g.q)[1])}" stroke="${fcol}" stroke-width="${Math.max(3, 5.5 / 12 * k)}" opacity=".45"/>`; }); });
    // footings, joists, beams, posts, ledger
    m.frames.forEach(f => {
      const sec = f.sec;
      f.beams.forEach(b => (b.diag ? b.pts : b.posts.map(u => [u, b.v])).forEach(([u, vv]) => { const p = SD.G(sec, u, vv); h += `<circle cx="${PX(p[0])}" cy="${PY(p[1])}" r="${Math.max(6, b.dia / 24 * k)}" fill="none" stroke="${mute}" stroke-width="1.5" stroke-dasharray="4 3"/>`; }));
      f.joists.forEach(j => { const a = SD.G(sec, j.u, j.v0), b = SD.G(sec, j.u, j.v1); h += `<line x1="${PX(a[0])}" y1="${PY(a[1])}" x2="${PX(b[0])}" y2="${PY(b[1])}" stroke="${mute}" stroke-width="${k > 14 ? 2 : 1.2}"/>`; });
      f.beams.forEach(b => {
        if (b.diag) {
          const a = SD.G(sec, ...b.p), c = SD.G(sec, ...b.q), s = Math.max(7, 5.5 / 12 * k);
          h += `<line x1="${PX(a[0])}" y1="${PY(a[1])}" x2="${PX(c[0])}" y2="${PY(c[1])}" stroke="${cedar}" stroke-width="${Math.max(5, b.plies * 1.5 / 12 * k)}"/>`;
          b.pts.forEach(q => { const p = SD.G(sec, ...q); h += `<rect x="${PX(p[0]) - s / 2}" y="${PY(p[1]) - s / 2}" width="${s}" height="${s}" fill="${ink}"/>`; });
          return;
        }
        const a = SD.G(sec, b.uA, b.v), c = SD.G(sec, b.uB, b.v);
        h += `<line x1="${PX(a[0])}" y1="${PY(a[1])}" x2="${PX(c[0])}" y2="${PY(c[1])}" stroke="${cedar}" stroke-width="${Math.max(5, b.plies * 1.5 / 12 * k)}"/>`;
        b.posts.forEach(u => { const p = SD.G(sec, u, b.v), s = Math.max(7, 5.5 / 12 * k); h += `<rect x="${PX(p[0]) - s / 2}" y="${PY(p[1]) - s / 2}" width="${s}" height="${s}" fill="${ink}"/>`; });
      });
      if (sec.ledger) { const a = SD.G(sec, sec.ledger[0], 0), b = SD.G(sec, sec.ledger[1], 0); h += `<line x1="${PX(a[0])}" y1="${PY(a[1])}" x2="${PX(b[0])}" y2="${PY(b[1])}" stroke="${ink}" stroke-width="${Math.max(4, 1.5 / 12 * k)}"/>`; }
    });
    // stairs
    m.stairs.forEach(S => {
      const A = S.p0, B = [A[0] + S.a[0] * S.sw, A[1] + S.a[1] * S.sw], C = [B[0] + S.o[0] * S.tot, B[1] + S.o[1] * S.tot], D = [A[0] + S.o[0] * S.tot, A[1] + S.o[1] * S.tot];
      h += `<polygon points="${[A, B, C, D].map(pt).join(' ')}" fill="${deckc}" stroke="${ink}"/>`;
      for (let i = 1; i < S.treads; i++) { const a = [A[0] + S.o[0] * i * S.run, A[1] + S.o[1] * i * S.run], b = [B[0] + S.o[0] * i * S.run, B[1] + S.o[1] * i * S.run]; h += `<line x1="${PX(a[0])}" y1="${PY(a[1])}" x2="${PX(b[0])}" y2="${PY(b[1])}" stroke="${ink}" opacity=".5"/>`; }
      const c = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
      if (S.tot * k > 16 && S.sw * k > 50) h += txt(PX(c[0]), PY(c[1]) + 5, t('plan_risers', { n: S.risers }), 'text-anchor="middle"');
    });
    (m.landings || []).forEach(l => {
      const A = l.p0, B = [A[0] + l.a[0] * l.sw, A[1] + l.a[1] * l.sw], C = [B[0] + l.o[0] * l.L, B[1] + l.o[1] * l.L], D = [A[0] + l.o[0] * l.L, A[1] + l.o[1] * l.L];
      h += `<polygon points="${[A, B, C, D].map(pt).join(' ')}" fill="${deckc}" stroke="${ink}" stroke-width="1.5"/>`;
      const c = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
      if (l.sw * k > 50) h += txt(PX(c[0]), PY(c[1]) + 5, t('plan_landing'), 'text-anchor="middle" font-size="12"');
    });
    if (m.s.rail !== 'none') m.railSegs.forEach(g => { h += `<line x1="${PX(g.a[0])}" y1="${PY(g.a[1])}" x2="${PX(g.b[0])}" y2="${PY(g.b[1])}" stroke="#f2c230" stroke-width="5" stroke-linecap="round"/>`; });
    // dimensions (overall)
    const dx0 = Math.min(...m.secs.map(s => SD.G(s, 0, 0)[0]), ...m.secs.map(s => SD.G(s, s.w, s.d)[0]));
    const dx1 = Math.max(...m.secs.map(s => SD.G(s, 0, 0)[0]), ...m.secs.map(s => SD.G(s, s.w, s.d)[0]));
    const dz0 = Math.min(...m.secs.map(s => SD.G(s, 0, 0)[1])), dz1 = Math.max(...m.secs.map(s => SD.G(s, s.w, s.d)[1]));
    const dy = PY(z1) + (small ? 20 : 26);
    h += `<g stroke="${ink}"><line x1="${PX(dx0)}" x2="${PX(dx1)}" y1="${dy - 8}" y2="${dy - 8}"/><line x1="${PX(dx0)}" x2="${PX(dx0)}" y1="${dy - 14}" y2="${dy - 2}"/><line x1="${PX(dx1)}" x2="${PX(dx1)}" y1="${dy - 14}" y2="${dy - 2}"/></g>`;
    h += txt(PX((dx0 + dx1) / 2), dy + 10, fi(dx1 - dx0), 'text-anchor="middle" font-weight="700"');
    const dxx = PX(x0) - (small ? 16 : 24);
    h += `<g stroke="${ink}"><line x1="${dxx}" x2="${dxx}" y1="${PY(dz0)}" y2="${PY(dz1)}"/><line x1="${dxx - 6}" x2="${dxx + 6}" y1="${PY(dz0)}" y2="${PY(dz0)}"/><line x1="${dxx - 6}" x2="${dxx + 6}" y1="${PY(dz1)}" y2="${PY(dz1)}"/></g>`;
    h += `<text transform="translate(${dxx - 6},${PY((dz0 + dz1) / 2)}) rotate(-90)" text-anchor="middle" font-weight="700">${fi(dz1 - dz0)}</text>`;
    // labels
    m.frames.forEach((f, i) => {
      const sec = f.sec;
      const sb = f.beams.filter(x => !x.diag), zl = sb.length > 1 ? (sb[0].v + sb[1].v) / 2 : (sec.ledger ? sb[0].v / 2 : sec.d / 2);
      const c = SD.G(sec, sec.w / 2, zl);
      const lines = [];
      if (m.secs.length > 1) lines.push(`${t('sec_' + sec.id)} · ${fi(sec.w)} × ${fi(sec.d)}`);
      const gw = sec.ori === 'z' ? sec.w : sec.d;
      if (gw * k > 150) lines.push(t('plan_joists', { js: X(f.js), sp: f.sp }));
      lines.forEach((s, j) => { h += txt(PX(c[0]), PY(c[1]) + 5 + (j - (lines.length - 1) / 2) * 17, s, `text-anchor="middle"${j === 0 && m.secs.length > 1 ? ' font-weight="700"' : ''}`); });
      if (i === 0 && sec.w * k > 150 && (m.secs.length === 1 || sec.d * k > 90)) {
        const b = f.beams.filter(x => !x.diag).pop(), p = SD.G(sec, b.posts.length > 1 ? (b.posts[0] + b.posts[1]) / 2 : sec.w / 2, b.v);
        h += txt(PX(p[0]), PY(p[1]) - 10, t('plan_beam', { p: b.plies, s: X(b.size) }), `text-anchor="middle" fill="${cedar}" font-weight="700"`);
        if (sec.ledger && sec.d * k > 70) { const q = SD.G(sec, sec.ledger[1], 0); h += txt(PX(q[0]) - 6, PY(q[1]) + 18, t('plan_ledger', { s: X(f.js) }), 'text-anchor="end"'); }
      }
    });
    svg.setAttribute('viewBox', `0 0 ${Wp} ${Hp}`);
    svg.innerHTML = h;
  };
})(window.SD);
