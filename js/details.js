/* SmartDeck construction details: parametric SVG drawings built from the current design. */
(function (SD) {
  const t = (k, v) => SD.t(k, v), fi = v => SD.fi(v), X = v => SD.X(v);
  const INK = '#1c2023', WOOD = '#ead9b5', WOOD2 = '#dcc595', PTW = '#cfc39a', CONC = '#d9d8d3', MUTE = '#6b7277', ACC = '#b5531e', RAILC = '#3a3f43';
  const W = 640, H = 420;
  const n2 = v => (+v).toFixed(1);

  function Sheet(id) {
    let body = '';
    const defs = `<defs>
      <pattern id="${id}soil" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" stroke="#a8916f" stroke-width="1"/></pattern>
      <pattern id="${id}conc" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${CONC}"/><circle cx="3" cy="4" r="0.9" fill="#9b9a94"/><circle cx="9" cy="9" r="0.7" fill="#9b9a94"/><circle cx="8" cy="2" r="0.5" fill="#9b9a94"/></pattern>
      <pattern id="${id}grav" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#e6e2d8"/><circle cx="2.5" cy="3" r="1.6" fill="none" stroke="#9b9a94"/><circle cx="7" cy="7" r="1.3" fill="none" stroke="#9b9a94"/></pattern>
      <marker id="${id}tk" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto"><line x1="2" y1="8" x2="8" y2="2" stroke="${INK}" stroke-width="1.4"/></marker>
    </defs>`;
    const S = {
      id,
      raw: s => { body += s; },
      rect: (x, y, w, h, fill = WOOD, extra = '') => { body += `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(Math.max(0.5, w))}" height="${n2(Math.max(0.5, h))}" fill="${fill}" stroke="${INK}" stroke-width="1.2" ${extra}/>`; },
      xrect: (x, y, w, h, fill = WOOD) => { S.rect(x, y, w, h, fill); body += `<path d="M${n2(x)} ${n2(y)}L${n2(x + w)} ${n2(y + h)}M${n2(x + w)} ${n2(y)}L${n2(x)} ${n2(y + h)}" stroke="${INK}" stroke-width=".7"/>`; },
      line: (x1, y1, x2, y2, w = 1.2, c = INK, extra = '') => { body += `<line x1="${n2(x1)}" y1="${n2(y1)}" x2="${n2(x2)}" y2="${n2(y2)}" stroke="${c}" stroke-width="${w}" ${extra}/>`; },
      path: (d, fill = 'none', w = 1.2, c = INK, extra = '') => { body += `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" ${extra}/>`; },
      text: (x, y, s, extra = '') => { body += `<text x="${n2(x)}" y="${n2(y)}" ${extra}>${SD.esc(s)}</text>`; },
      soil: (x, y, w, h) => { body += `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="url(#${id}soil)"/>`; },
      dimH: (x1, x2, y, label, up = true) => { S.line(x1, y, x2, y, 1, INK, `marker-start="url(#${id}tk)" marker-end="url(#${id}tk)"`); S.line(x1, y - 6, x1, y + 6, .8); S.line(x2, y - 6, x2, y + 6, .8); S.text((x1 + x2) / 2, up ? y - 5 : y + 14, label, 'text-anchor="middle" class="dm"'); },
      dimV: (x, y1, y2, label, left = false) => { S.line(x, y1, x, y2, 1, INK, `marker-start="url(#${id}tk)" marker-end="url(#${id}tk)"`); S.line(x - 6, y1, x + 6, y1, .8); S.line(x - 6, y2, x + 6, y2, .8); S.text(left ? x - 6 : x + 6, (y1 + y2) / 2 + 4, label, `class="dm" text-anchor="${left ? 'end' : 'start'}"`); },
      labels: [],
      label: (px, py, s) => { S.labels.push([px, py, s]); },
      svg() {
        // right-hand label column with leaders
        const col = W - 168, ls = S.labels.slice().sort((a, b) => a[1] - b[1]);
        let y = 0; const placed = [];
        ls.forEach(([px, py, s]) => { const lines = wrap(s, 26); const h = lines.length * 14; y = Math.max(py - h / 2, y + 4, 14); placed.push([px, py, lines, y]); y += h; });
        const over = y - (H - 8); if (over > 0) placed.forEach(p => { p[3] -= over * (p[3] / Math.max(1, y)); });
        let lb = '';
        placed.forEach(([px, py, lines, ty]) => {
          lb += `<path d="M${n2(px)} ${n2(py)}L${n2(col - 8)} ${n2(ty + 4)}L${n2(col - 2)} ${n2(ty + 4)}" fill="none" stroke="${ACC}" stroke-width="1"/><circle cx="${n2(px)}" cy="${n2(py)}" r="2.4" fill="${ACC}"/>`;
          lines.forEach((l, i) => { lb += `<text x="${col}" y="${n2(ty + 8 + i * 14)}" class="lb">${SD.esc(l)}</text>`; });
        });
        return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" class="dsvg" role="img">${defs}<rect width="${W}" height="${H}" fill="#fff"/>${body}${lb}</svg>`;
      }
    };
    return S;
  }
  function wrap(s, n) { const out = []; let cur = ''; String(s).split(' ').forEach(w => { if ((cur + ' ' + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) out.push(cur); return out; }

  const mainInfo = m => {
    const f = m.frames[0], sec = f.sec, beams = f.beams.filter(b => !b.diag).sort((a, b) => a.v - b.v), b = beams[beams.length - 1];
    return { f, sec, beams, b, jdIn: SD.DEP[f.js], bdIn: SD.DEP[b.size] };
  };

  // 1. Typical section (to scale)
  function section(m) {
    const { f, sec, beams, jdIn } = mainInfo(m), s = m.s;
    const Hf = sec.h / 12, jd = jdIn / 12, d = sec.d, fr = s.frost / 12, led = !!sec.ledger;
    const x0 = led ? -2.4 : -1.2, x1 = d + 1.4, y0 = -(fr + 0.7), y1 = Hf + 4.4;
    const avail = W - 168 - 46;
    const k = Math.min(avail / (x1 - x0), (H - 30) / (y1 - y0));
    const ox = 34 - x0 * k, oy = (H - (y1 - y0) * k) / 2 + y1 * k;
    const PX = x => ox + x * k, PY = y => oy - y * k;
    const S = Sheet('s1');
    // soil and grade
    S.soil(PX(x0), PY(0), (x1 - x0) * k, (fr + 0.7) * k);
    S.line(PX(x0), PY(0), PX(x1), PY(0), 2);
    // house
    if (led) {
      S.rect(PX(-2.4), PY(Hf + 3.6), (2.4 - 0.04) * k, (Hf + 3.6 - Hf + jd + 0.1) * k, '#eeeae2');
      S.rect(PX(-1.6), PY(Hf - jd - 0.1), 1.55 * k, (Hf - jd - 0.1) * k + 0.01, '#d5d3ce');
      S.rect(PX(-0.17), PY(Hf + 0.05), 0.125 * k, (jd + 0.15) * k, WOOD2);
      S.label(PX(-0.1), PY(Hf - jd / 2), t('d_houserim'));
      S.rect(PX(0), PY(Hf), 0.125 * k, jd * k, PTW);
      S.label(PX(0.06), PY(Hf - jd * 0.75), t('d_ledger', { s: X(f.js) }));
    }
    // joist (side) + decking
    S.rect(PX(0.125), PY(Hf), (d - 0.25) * k, jd * k, PTW);
    S.label(PX(d * 0.35), PY(Hf - jd / 2), t('d_joist', { s: X(f.js), sp: m.sp }));
    S.rect(PX(d - 0.125), PY(Hf), 0.125 * k, jd * k, PTW);
    S.rect(PX(0.1), PY(Hf + 1 / 12), (d + 0.02) * k, Math.max(2, k / 12), WOOD);
    S.label(PX(d * 0.6), PY(Hf + 1 / 24), t('d_decking', { mat: t('deckshort_' + s.deck) }));
    S.rect(PX(d), PY(Hf + 1 / 12), Math.max(2, 0.06 * k), (jd + 1 / 12) * k, WOOD2);
    // beams, posts, footings
    beams.forEach((b, i) => {
      const bw = b.plies * 0.125, bd = b.bd, top = Hf - jd;
      S.xrect(PX(b.v - bw / 2), PY(top), bw * k, bd * k, PTW);
      const pTop = Math.min(top - bd, b.postH + 0.15);
      S.rect(PX(b.v - 0.23), PY(pTop), 0.46 * k, (pTop - 0.15) * k, PTW);
      const r = b.dia / 24;
      S.raw(`<rect x="${n2(PX(b.v - r))}" y="${n2(PY(0.15))}" width="${n2(2 * r * k)}" height="${n2((fr + 0.15) * k)}" fill="url(#s1conc)" stroke="${INK}" stroke-width="1.2"/>`);
      S.raw(`<rect x="${n2(PX(b.v - r - 0.1))}" y="${n2(PY(-fr))}" width="${n2((2 * r + 0.2) * k)}" height="${n2(0.33 * k)}" fill="url(#s1grav)" stroke="${INK}" stroke-width=".8"/>`);
      if (i === beams.length - 1) {
        S.label(PX(b.v), PY(top - bd / 2), t('d_beam', { p: b.plies, s: X(b.size) }));
        S.label(PX(b.v + 0.1), PY((pTop + 0.15) / 2), t('d_post'));
        S.label(PX(b.v + r * 0.6), PY(-fr / 2), t('d_footing', { d: b.dia, f: s.frost }));
        S.dimV(PX(b.v + r) + 12, PY(0), PY(-fr), s.frost + '"');
      }
    });
    // guard
    if (s.rail !== 'none') {
      const g0 = Hf + 1 / 12;
      S.rect(PX(d - 0.36), PY(g0 + 3.1), 0.29 * k, (3.1 + jd) * k, s.rail === 'wood' ? PTW : RAILC);
      S.rect(PX(d - 0.45), PY(g0 + 3.15), 0.5 * k, 0.12 * k, s.rail === 'wood' ? PTW : RAILC);
      S.label(PX(d - 0.2), PY(g0 + 2.2), t('d_guard', { type: t('rail_' + s.rail).toLowerCase() }));
      S.dimV(PX(d) + 14, PY(g0), PY(g0 + 3), '36"');
    }
    // dims: height and spans
    S.dimV(PX(x1) - 6, PY(0), PY(Hf + 1 / 12), sec.h + '"');
    const ly = PY(Hf + 4.1), stops = [0].concat(beams.map(b => b.v), [d]);
    for (let i = 0; i < stops.length - 1; i++) { const a = stops[i], b = stops[i + 1]; if (b - a > 0.3) S.dimH(PX(a), PX(b), ly, fi(b - a)); }
    S.label(PX(x0 + 0.4), PY(-0.05), t('d_grade'));
    const notes = [t('dn_sec1', { js: X(f.js), sp: m.sp, span: fi(f.seg), lim: fi(SD.SPAN[f.js][m.sp]) }), t('dn_sec2', { c: fi(f.c), max: fi(f.seg / 4) }), t('dn_sec3')];
    return { key: 'sec', title: t('dt_section'), svg: S.svg(), notes };
  }

  // 2. Ledger connection (schematic, inches)
  function ledger(m) {
    const { f, jdIn } = mainInfo(m);
    const S = Sheet('s2'), k = 15, ox = -40, oy = 150, X0 = x => ox + x * k, Y0 = y => oy + y * k; // y down from top of decking
    const jd = jdIn, top = 1; // ledger top at y = 1 (below 1" decking)
    // house: floor + rim
    S.rect(X0(4), Y0(top - 0.75), 8 * k, 0.75 * k, WOOD2);
    S.rect(X0(10), Y0(top - 0.75 - 3.5), 1.5 * k, 3.5 * k, WOOD2);
    S.xrect(X0(10.5), Y0(top), 1.5 * k, jd * k, WOOD2);
    S.label(X0(11.2), Y0(top + jd * 0.6), t('d_houserim'));
    S.rect(X0(12), Y0(top - 8), 0.5 * k, (jd + 14) * k, '#f2efe8'); S.rect(X0(4), Y0(top - 8), 6 * k, (8 - 0.75) * k, '#f6f3ee'); S.rect(X0(4), Y0(top + jd), 6.5 * k, 6 * k, '#f6f3ee');
    S.label(X0(12.25), Y0(top + jd + 3), t('d_sheathing'));
    S.rect(X0(12.5), Y0(top - 8), 0.6 * k, 5 * k, '#e5e1d6'); S.rect(X0(12.5), Y0(top + jd + 1.5), 0.6 * k, 3 * k, '#e5e1d6');
    S.label(X0(12.8), Y0(top - 6), t('d_siding'));
    S.xrect(X0(12.5), Y0(top), 1.5 * k, jd * k, PTW);
    S.label(X0(13.25), Y0(top + jd - 1.2), t('d_ledger', { s: X(f.js) }));
    // flashing
    S.path(`M${X0(12.55)} ${Y0(top - 4)} L${X0(12.55)} ${Y0(top - 0.15)} L${X0(14.4)} ${Y0(top - 0.15)} L${X0(14.4)} ${Y0(top + 0.6)}`, 'none', 2.2, ACC);
    S.label(X0(13.6), Y0(top - 0.15), t('d_flashing'));
    // screws
    [2, jd - 2].forEach(y => { S.line(X0(10.6), Y0(top + y), X0(14.6), Y0(top + y), 2.4, '#55595c'); S.rect(X0(14.6), Y0(top + y - 0.5), 0.35 * k, 1 * k, '#55595c'); });
    S.label(X0(10.9), Y0(top + 2), t('d_ledgerscrew'));
    S.dimV(X0(9) - 6, Y0(top), Y0(top + 2), '2"', true);
    // joist + hanger
    S.rect(X0(14.1), Y0(top), 13 * k, jd * k, PTW);
    S.path(`M${X0(14.05)} ${Y0(top + 1)} L${X0(14.05)} ${Y0(top + jd + 0.12)} L${X0(18)} ${Y0(top + jd + 0.12)} L${X0(18)} ${Y0(top + 1)}`, 'none', 2, '#55595c');
    S.label(X0(16.5), Y0(top + jd + 0.1), t('d_hanger', { s: X(f.js) }));
    S.rect(X0(14.3), Y0(top - 1), 13 * k, 1 * k, WOOD);
    S.label(X0(14.3), Y0(top - 0.5), t('d_deckgap'));
    S.raw(`<text x="${X0(21.5)}" y="${Y0(top + jd / 2) + 4}" text-anchor="middle" class="dm">${SD.esc(t('d_joist', { s: X(f.js), sp: m.sp }))}</text>`);
    const notes = [t('dn_led1'), t('dn_led2'), t('dn_led3')];
    return { key: 'led', title: t('dt_ledger'), svg: S.svg(), notes };
  }

  // 3. Post and footing (schematic)
  function footing(m) {
    const { f, b, jdIn, bdIn } = mainInfo(m), s = m.s;
    const S = Sheet('s3'), k = 4.2, cx = 210;
    const gy = 205, fr = s.frost, dia = b.dia;
    const PY = inch => gy - inch * k; // inch above grade (+) / below (-)
    S.soil(40, gy, 380, H - gy);
    S.line(40, gy, 420, gy, 2);
    S.label(60, gy - 1, t('d_grade'));
    S.raw(`<rect x="${n2(cx - dia / 2 * k)}" y="${n2(PY(2))}" width="${n2(dia * k)}" height="${n2((fr + 2) * k)}" fill="url(#s3conc)" stroke="${INK}" stroke-width="1.2"/>`);
    S.raw(`<rect x="${n2(cx - (dia / 2 + 2) * k)}" y="${n2(PY(-fr))}" width="${n2((dia + 4) * k)}" height="${n2(4 * k)}" fill="url(#s3grav)" stroke="${INK}" stroke-width=".8"/>`);
    S.label(cx + dia / 2 * k * 0.4, PY(-fr / 2), t('d_footing', { d: dia, f: fr }));
    S.label(cx - dia / 2 * k * 0.6, PY(-fr - 2), t('d_gravel'));
    S.dimH(cx - dia / 2 * k, cx + dia / 2 * k, PY(-fr - 4) + 18, dia + '" Ø', false);
    S.dimV(cx + dia / 2 * k + 16, gy, PY(-fr), fr + '"');
    // standoff base + post (broken)
    S.rect(cx - 3.5 * k, PY(3), 7 * k, 1 * k, '#8d9296');
    S.label(cx + 3.5 * k, PY(2.5), t('d_standoff'));
    const pt = 20, pb = 3;
    S.rect(cx - 2.75 * k, PY(pt + 12), 5.5 * k, (pt + 12 - pb) * k, PTW);
    S.path(`M${n2(cx - 3.4 * k)} ${n2(PY(pt))} l${n2(2 * k)} -6 l${n2(2.5 * k)} 12 l${n2(2.3 * k)} -6`, '#fff', 1.2);
    S.label(cx - 2.75 * k, PY(pt - 6), t('d_post'));
    // post cap + beam (section) + joist
    const by = pt + 12;
    S.path(`M${n2(cx - 3 * k)} ${n2(PY(by + 3))} L${n2(cx - 3 * k)} ${n2(PY(by))} L${n2(cx + 3 * k)} ${n2(PY(by))} L${n2(cx + 3 * k)} ${n2(PY(by + 3))}`, 'none', 2.2, '#55595c');
    S.label(cx + 3 * k, PY(by + 1.5), t('d_postcap'));
    const bw = b.plies * 1.5;
    for (let i = 0; i < b.plies; i++) S.xrect(cx - bw / 2 * k + i * 1.5 * k, PY(by + bdIn), 1.5 * k, bdIn * k, PTW);
    S.label(cx, PY(by + bdIn / 2), t('d_beam', { p: b.plies, s: X(b.size) }));
    S.rect(cx - 30 * k, PY(by + bdIn + jdIn), 60 * k, jdIn * k, PTW);
    S.label(cx - 22 * k, PY(by + bdIn + jdIn / 2), t('d_joist', { s: X(f.js), sp: m.sp }));
    S.path(`M${n2(cx + bw / 2 * k + 2)} ${n2(PY(by + bdIn - 3))} L${n2(cx + bw / 2 * k + 2)} ${n2(PY(by + bdIn + 2.5))}`, 'none', 2.4, '#55595c');
    S.label(cx + bw / 2 * k + 2, PY(by + bdIn + 1), t('d_h1'));
    const notes = [t('dn_ftg1', { f: fr, d: dia }), t('dn_ftg2'), t('dn_ftg3', { n: m.frames.reduce((a, x) => a + x.beams.reduce((c, y) => c + (y.diag ? y.pts.length : y.posts.length), 0), 0) })];
    return { key: 'ftg', title: t('dt_footing'), svg: S.svg(), notes };
  }

  // 4. Guard post at rim
  function guard(m) {
    const { f, jdIn } = mainInfo(m), s = m.s;
    if (s.rail === 'none') return null;
    const S = Sheet('s4'), k = 6.4, ox = 170, gy = 330;
    const PY = inch => gy - inch * k;
    const deckTop = jdIn + 1;
    // joist side + rim section
    S.rect(ox - 40 * k / 2, PY(jdIn), 38 * k / 2, jdIn * k, PTW);
    S.label(ox - 30 * k / 2, PY(jdIn / 2), t('d_joist', { s: X(f.js), sp: m.sp }));
    S.xrect(ox, PY(jdIn), 1.5 * k, jdIn * k, PTW);
    S.label(ox + 0.75 * k, PY(jdIn * 0.25), t('d_rim'));
    S.rect(ox + 1.5 * k, PY(jdIn + 1), 0.75 * k, (jdIn + 1) * k, WOOD2);
    S.label(ox + 1.9 * k, PY(jdIn * 0.7), t('d_fascia'));
    S.rect(ox - 20 * k, PY(deckTop), 22.6 * k, 1 * k, WOOD);
    S.label(ox - 14 * k, PY(deckTop - 0.5), t('d_decking', { mat: t('deckshort_' + s.deck) }));
    const top = deckTop + 36;
    if (s.rail === 'wood') {
      S.rect(ox - 3.5 * k, PY(top + 2), 3.5 * k, (top + 2) * k, PTW);
      [2.5, jdIn - 2.5].forEach(y => { S.line(ox - 4.5 * k, PY(y), ox + 2.3 * k, PY(y), 2.4, '#55595c'); });
      S.label(ox - 1.5 * k, PY(jdIn - 2.5), t('d_bolts'));
      S.xrect(ox - 5 * k, PY(jdIn), 1.5 * k, jdIn * k, PTW);
      S.label(ox - 4.2 * k, PY(jdIn * 0.5), t('d_blocking'));
      S.label(ox - 1.7 * k, PY(top - 8), t('d_post4'));
    } else {
      S.rect(ox - 2.2 * k, PY(deckTop + 0.4), 4.4 * k, 0.4 * k, RAILC);
      S.rect(ox - 1.3 * k, PY(top + 1), 2.6 * k, (top + 1 - deckTop - 0.4) * k, RAILC);
      S.line(ox - 1.6 * k, PY(deckTop + 0.4), ox - 1.6 * k, PY(jdIn - 3), 2.2, '#55595c'); S.line(ox + 1.6 * k, PY(deckTop + 0.4), ox + 1.6 * k, PY(jdIn - 3), 2.2, '#55595c');
      S.xrect(ox - 3 * k, PY(jdIn), 3 * k, jdIn * k, PTW);
      S.label(ox - 2 * k, PY(jdIn * 0.45), t('d_blocking'));
      S.label(ox, PY(deckTop + 0.4), t('d_mount'));
      S.label(ox, PY(top - 10), t('d_railpost', { type: t('rail_' + s.rail).toLowerCase() }));
    }
    S.rect(ox - 26 * k, PY(top), 28 * k, 1.5 * k, s.rail === 'wood' ? PTW : RAILC);
    S.label(ox - 20 * k, PY(top - 0.7), t('d_toprail'));
    for (let i = 1; i < 6; i++) { const x = ox - 4 * k - i * 4 * k; if (s.rail === 'cable') S.line(x + 2 * k, PY(deckTop + 3), x + 2 * k, PY(deckTop + 3), 0); else S.rect(x, PY(top - 0.1), s.rail === 'alu' ? 0.75 * k : 1.5 * k, (top - deckTop - 3.6) * k, s.rail === 'wood' ? PTW : RAILC); }
    if (s.rail === 'cable') for (let j = 1; j <= 10; j++) S.line(ox - 26 * k, PY(deckTop + 3.2 * j), ox - 1.3 * k, PY(deckTop + 3.2 * j), 1.4, '#8d9296');
    S.raw(`<circle cx="${n2(ox - 10 * k)}" cy="${n2(PY(deckTop + 12))}" r="${n2(2 * k)}" fill="none" stroke="${ACC}" stroke-width="1.5" stroke-dasharray="3 2"/>`);
    S.label(ox - 10 * k, PY(deckTop + 14), t('d_sphere'));
    S.dimV(ox + 4 * k, PY(deckTop), PY(top + 1.5), '36"');
    const notes = [t('dn_grd1'), t(s.rail === 'wood' ? 'dn_grd2w' : 'dn_grd2m'), t('dn_grd3')];
    return { key: 'grd', title: t('dt_guard'), svg: S.svg(), notes };
  }

  // 5. Stairs (to scale)
  function stairs(m) {
    const st = m.stairs.find(x => x.kind === 'main'); if (!st) return null;
    const S = Sheet('s5');
    const rise = st.rise, runIn = 10.5, tot = st.treads * runIn, landing = 36;
    const k = Math.min((W - 168 - 120) / (tot + landing + 30), (H - 90) / (rise + 40));
    const ox = 60, gy = H - 40, PX = x => ox + x * k, PY = y => gy - y * k;
    S.soil(20, gy, W - 190, 40); S.line(20, gy, W - 170, gy, 2);
    // deck edge (rim + decking)
    S.rect(PX(-14), PY(rise - 1), 14 * k, 1 * k, WOOD);
    S.xrect(PX(-1.5), PY(rise - 1), 1.5 * k, 9.25 * k, PTW);
    S.label(PX(-8), PY(rise - 0.5), t('d_deckedge'));
    // stringer outline
    let d = `M${n2(PX(0))} ${n2(PY(rise - 1))}`;
    for (let i = 0; i < st.treads; i++) { d += ` L${n2(PX(i * runIn))} ${n2(PY(rise - (i + 1) * st.ur))} L${n2(PX((i + 1) * runIn))} ${n2(PY(rise - (i + 1) * st.ur))}`; }
    d += ` L${n2(PX(tot))} ${n2(PY(0))} L${n2(PX(tot - 8))} ${n2(PY(0))} L${n2(PX(0))} ${n2(PY(rise - 1 - 11))} Z`;
    S.path(d, PTW, 1.2);
    S.label(PX(tot * 0.45), PY(rise * 0.45), t('d_stringer', { n: st.nStr, oc: SD.DECK[m.s.deck].clip ? 12 : 16 }));
    for (let i = 0; i < st.treads; i++) { const y = rise - (i + 1) * st.ur; S.rect(PX(i * runIn - 1), PY(y + 1), (runIn + 1) * k, 1 * k, WOOD); }
    // landing pad
    S.raw(`<rect x="${n2(PX(tot - 2))}" y="${n2(PY(0))}" width="${n2(landing * k)}" height="${n2(4 * k)}" fill="url(#s5conc)" stroke="${INK}" stroke-width="1.2"/>`);
    S.label(PX(tot + landing / 2), PY(-2), t('d_landing'));
    // handrail
    if (st.risers >= 4) { S.line(PX(-6), PY(rise + 36), PX(tot + 2), PY(36 + st.ur), 3, RAILC); S.label(PX(tot * 0.3), PY(rise - tot * 0.3 / runIn * st.ur + 36), t('d_handrail')); }
    // dims
    S.dimV(PX(tot + landing) + 14, PY(0), PY(rise), t('d_totrise', { r: rise }));
    S.dimH(PX(0), PX(tot), gy + 24, t('d_totrun', { r: fi(tot / 12) }), false);
    S.dimV(PX(runIn * 1) - 8, PY(rise - st.ur), PY(rise - 2 * st.ur), st.ur.toFixed(2) + '"', true);
    S.dimH(PX(runIn), PX(2 * runIn), PY(rise - 2 * st.ur) - 10, '10½"');
    const notes = [t('dn_st1', { r: st.risers, ur: st.ur.toFixed(2), tr: st.treads }), t('dn_st2'), t('dn_st3')];
    return { key: 'st', title: t('dt_stairs'), svg: S.svg(), notes };
  }

  // 6. Decking layout and fastening (plan, schematic)
  function decking(m) {
    const s = m.s, d0 = SD.DECK[s.deck], sp = m.sp;
    const S = Sheet('s6'), k = 1.55, ox = 26, oy = 30;  // px per inch
    const wIn = 270, hIn = 230, PX = x => ox + x * k, PY = y => oy + y * k;
    // joists
    for (let x = 0; x <= wIn; x += sp) S.rect(PX(x - 0.75), PY(0), 1.5 * k, hIn * k, PTW, 'stroke-width=".8"');
    S.label(PX(sp * 2), PY(hIn - 6), t('d_joist', { s: X(m.frames[0].js), sp }));
    const seamX = sp * 8;
    S.rect(PX(seamX + 0.75), PY(0), 1.5 * k, hIn * k, PTW, 'stroke-width=".8"');
    S.label(PX(seamX + 1.5), PY(hIn - 30), t('d_sister'));
    const fw = s.frame ? 5.5 : 0;
    // boards
    const gap = 3 / 16, pitch = 5.5 + gap;
    for (let y = fw + gap, i = 0; y < hIn - 5.5 - fw; y += pitch, i++) {
      const seam = i % 2 ? seamX : seamX + sp * (i % 4 === 0 ? -4 : 4);
      S.rect(PX(fw + 0.2), PY(y), (Math.min(seam, wIn - fw) - fw - 0.3) * k, 5.5 * k, WOOD, 'stroke-width=".7"');
      if (seam < wIn - fw) S.rect(PX(seam + 0.1), PY(y), (wIn - fw - seam - 0.3) * k, 5.5 * k, WOOD, 'stroke-width=".7"');
      for (let x = 0; x <= wIn; x += sp) {
        if (d0.clip) S.rect(PX(x - 0.6), PY(y + 5.5 - 0.3), 1.2 * k, 0.6 * k, '#55595c', 'stroke="none"');
        else { S.raw(`<circle cx="${n2(PX(x - 0.35))}" cy="${n2(PY(y + 1))}" r="1.3" fill="#3a3f43"/><circle cx="${n2(PX(x - 0.35))}" cy="${n2(PY(y + 4.5))}" r="1.3" fill="#3a3f43"/>`); }
      }
    }
    S.label(PX(sp * 5 - 0.5), PY(fw + gap + 5.5 + 1.5), t(d0.clip ? 'd_clips' : 'd_screws'));
    S.label(PX(seamX), PY(fw + 2 * pitch), t('d_seam'));
    if (s.frame) {
      S.rect(PX(0), PY(0), wIn * k, 5.5 * k, d0.colors ? SD.COLORS[s.fcol] + '99' : WOOD2);
      S.rect(PX(0), PY(hIn - 5.5), wIn * k, 5.5 * k, d0.colors ? SD.COLORS[s.fcol] + '99' : WOOD2);
      for (let x = sp; x < wIn; x += sp) S.rect(PX(x + 0.75), PY(hIn - 11), (sp - 1.5) * k, 1.5 * k, '#c9b98a', 'stroke-width=".6" stroke-dasharray="3 2"');
      S.label(PX(sp * 10), PY(hIn - 3), t('d_frameboard'));
      S.label(PX(sp * 11 + 4), PY(hIn - 10.2), t('d_frameblock'));
    }
    S.dimH(PX(sp * 3), PX(sp * 4), PY(0) - 10, sp + '" OC');
    const notes = [t(d0.clip ? 'dn_dk1c' : 'dn_dk1s'), t('dn_dk2'), t(s.pat === 'diag' ? 'dn_dk3d' : 'dn_dk3')];
    if (s.frame) notes.push(t('dn_dk4'));
    return { key: 'dk', title: t('dt_decking'), svg: S.svg(), notes };
  }

  SD.details = function (m) { return [section(m), m.secs[0].ledger ? ledger(m) : null, footing(m), guard(m), stairs(m), decking(m)].filter(Boolean); };
  SD.detailsHTML = function (m) {
    return SD.details(m).map((d, i) => `<article class="dcard"><h3>${i + 1}. ${SD.esc(d.title)}</h3>${d.svg}<ul>${d.notes.map(n => `<li>${SD.esc(n)}</li>`).join('')}</ul></article>`).join('');
  };
})(window.SD);
