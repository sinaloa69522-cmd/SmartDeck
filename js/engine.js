/* SmartDeck engine: turns a design into sections, framing, stairs, railings, materials, cut list and notes. */
(function (SD) {
  const t = (k, v) => SD.t(k, v);
  const fi = SD.fi = ft => { const n = Math.round(ft * 12), f = Math.floor(n / 12), i = n % 12; return i ? `${f}' ${i}"` : `${f}'`; };
  const X = SD.X = s => String(s).replace('x', '×');
  const PITCH = 5.6875 / 12, BW = 5.5 / 12;
  const stock = (L, list = SD.LUMBER_STOCK) => {
    for (const x of list) if (x >= L + 0.1) return { len: x, mult: 1 };
    const mx = list.includes(16) ? 16 : list[list.length - 1];
    return { len: mx, mult: Math.ceil(L / (mx - 0.5)) };
  };

  // ---------- geometry ----------
  SD.G = (sec, u, v) => sec.ori === 'z' ? [sec.x0 + u, sec.z0 + v] : [sec.x0 + v, sec.z0 + u];
  SD.GV = (sec, du, dv) => sec.ori === 'z' ? [du, dv] : [dv, du];

  SD.buildSections = function (s) {
    const att = s.att === '1' || s.shape === 'wrap';
    const W = s.W, D = s.D;
    const main = { id: 'main', x0: 0, z0: 0, ori: 'z', w: W, d: D, h: s.H, ledger: att ? [0, W] : null, cl: 0, cr: 0 };
    const secs = [main];
    if (s.shape === 'chamfer') { const C = Math.max(1, Math.min(s.C, W / 2 - 0.5, D - 2)); main.cl = s.cut !== 'right' ? C : 0; main.cr = s.cut !== 'left' ? C : 0; }
    if (s.shape === 'L') { const w2 = Math.min(s.W2, W); secs.push({ id: 'ext', x0: s.side === 'left' ? 0 : W - w2, z0: D, ori: 'z', w: w2, d: s.D2, h: s.H, ledger: null, near0: true, cl: 0, cr: 0 }); }
    if (s.shape === 'two') { const w2 = s.W2, x0 = s.side === 'left' ? 0 : s.side === 'right' ? W - w2 : (W - w2) / 2; secs.push({ id: 'lower', x0, z0: D, ori: 'z', w: w2, d: s.D2, h: Math.min(s.H2, s.H), ledger: null, near0: true, cl: 0, cr: 0 }); }
    if (s.shape === 'three') {
      const w2 = s.W2, x0 = s.side === 'left' ? 0 : s.side === 'right' ? W - w2 : (W - w2) / 2;
      const lower = { id: 'lower', x0, z0: D, ori: 'z', w: w2, d: s.D2, h: Math.min(s.H2, s.H), ledger: null, near0: true, cl: 0, cr: 0 };
      const w3 = s.W3, x3 = s.side === 'left' ? x0 : s.side === 'right' ? x0 + w2 - w3 : x0 + (w2 - w3) / 2;
      secs.push(lower, { id: 'third', x0: x3, z0: D + s.D2, ori: 'z', w: w3, d: s.D3, h: Math.min(s.H3, lower.h), ledger: null, near0: true, cl: 0, cr: 0 });
    }
    if (s.shape === 'pool') {
      const B = s.PB, TW = s.PW + 2 * B;
      main.w = TW; main.d = B; main.ledger = att ? [0, TW] : null;
      if (s.psides !== 'one') secs.push(
        { id: 'pleft', x0: 0, z0: B, ori: 'x', w: s.PL, d: B, h: s.H, ledger: null, near0: true, cl: 0, cr: 0 },
        { id: 'pright', x0: B + s.PW, z0: B, ori: 'x', w: s.PL, d: B, h: s.H, ledger: null, near0: true, cl: 0, cr: 0 });
      if (s.psides === 'all') secs.push({ id: 'pfront', x0: 0, z0: B + s.PL, ori: 'z', w: TW, d: B, h: s.H, ledger: null, near0: true, cl: 0, cr: 0 });
    }
    if (s.shape === 'wrap') { const Dw = s.W2, Lw = s.D2; main.w = W + Dw; main.ledger = [0, W]; secs.push({ id: 'wing', x0: W, z0: -Lw, ori: 'x', w: Lw, d: Dw, h: s.H, ledger: [0, Lw], cl: 0, cr: 0 }); }
    return secs;
  };

  function secEdges(sec) {
    const { w, d, cl, cr } = sec;
    const P = [[0, 0], [w, 0], [w, d - cr], [w - cr, d], [cl, d], [0, d - cl]], tags = ['near', 'right', 'chamR', 'front', 'chamL', 'left'];
    const out = [];
    for (let i = 0; i < 6; i++) {
      const a = P[i], b = P[(i + 1) % 6];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.01) out.push({ tag: tags[i], la: a, lb: b, a: SD.G(sec, ...a), b: SD.G(sec, ...b), sec });
    }
    return out;
  }
  // axis info for a global edge: {axis:'x'|'z', c: const coord, lo, hi} or null if diagonal
  const axisOf = e => {
    if (Math.abs(e.a[1] - e.b[1]) < 1e-6) return { axis: 'x', c: e.a[1], lo: Math.min(e.a[0], e.b[0]), hi: Math.max(e.a[0], e.b[0]) };
    if (Math.abs(e.a[0] - e.b[0]) < 1e-6) return { axis: 'z', c: e.a[0], lo: Math.min(e.a[1], e.b[1]), hi: Math.max(e.a[1], e.b[1]) };
    return null;
  };
  const subtract = (lo, hi, blocks) => {
    let parts = [[lo, hi]];
    for (const [b0, b1] of blocks) {
      const nx = [];
      for (const [p0, p1] of parts) {
        if (b1 <= p0 + 1e-6 || b0 >= p1 - 1e-6) { nx.push([p0, p1]); continue; }
        if (b0 > p0 + 0.05) nx.push([p0, b0]);
        if (b1 < p1 - 0.05) nx.push([b1, p1]);
      }
      parts = nx;
    }
    return parts.filter(p => p[1] - p[0] > 0.3);
  };
  const toSeg = (ax, p0, p1) => ax.axis === 'x' ? [[p0, ax.c], [p1, ax.c]] : [[ax.c, p0], [ax.c, p1]];

  // ---------- framing per section ----------
  function frameSection(sec, sp, roofType) {
    const { w, d } = sec;
    const hasLed = !!sec.ledger, fullLed = hasLed && sec.ledger[0] <= 0.01 && sec.ledger[1] >= w - 0.01;
    const isRoofSec = sec.id === 'main' && roofType !== 'none';
    const c = (isRoofSec || d < 6 || sec.cl || sec.cr) ? 0 : Math.min(2, Math.floor(d / 4 * 2) / 2);
    const near = (hasLed || sec.near0) ? 0 : c;
    const lines = [near], L = (d - c) - near;
    const nseg = Math.max(1, Math.ceil(L / SD.SPAN['2x12'][sp])), seg = L / nseg;
    for (let i = 1; i <= nseg; i++) lines.push(near + seg * i);
    const js = ['2x8', '2x10', '2x12'].find(z => SD.SPAN[z][sp] >= seg) || '2x12';
    const jd = SD.DEP[js] / 12;
    const vEnd = u => d - Math.max(0, sec.cl - u) - Math.max(0, sec.cr - (w - u));
    const n = Math.ceil(w * 12 / sp) + 1, joists = [];
    for (let i = 0; i < n; i++) { const u = i < n - 1 ? i * sp / 12 : w; joists.push({ u, v0: 0, v1: vEnd(u) }); }
    const beams = [];
    const mkBeam = (v, uA, uB, trib, isRoof, extraTop) => {
      const [plies, size] = trib <= 8 ? [2, '2x10'] : trib <= 12 ? [2, '2x12'] : [3, '2x12'];
      const bd = SD.DEP[size] / 12, span = uB - uA, e = Math.min(1.5, span * 0.1), usable = Math.max(0.5, span - 2 * e);
      const np = Math.max(2, Math.ceil(usable / 8) + 1), ps = usable / (np - 1);
      const posts = []; for (let k = 0; k < np; k++) posts.push(uA + e + k * ps);
      const top = isRoof ? sec.h / 12 + 8 + extraTop : sec.h / 12 - jd - bd;
      const load = 50 * trib * ps + (isRoof ? (roofType === 'roof' ? 35 : 15) * ((d + 1) / 2) * ps : 0);
      const dia = [12, 16, 18, 20, 24, 30].find(x => Math.PI * (x / 24) ** 2 * 1500 >= load) || 30;
      beams.push({ v, uA, uB, trib, plies, size, bd, posts, ps, postH: Math.max(0.5, top), dia, isRoof });
    };
    lines.forEach((v, i) => {
      if (i === 0 && hasLed) return;
      const trib = (i > 0 ? seg / 2 : 0) + (i < lines.length - 1 ? seg / 2 : (d - v)) + (i === 0 ? v : 0);
      const uA = Math.max(0, sec.cl - (d - v)), uB = w - Math.max(0, sec.cr - (d - v));
      const isRoof = isRoofSec && (i === lines.length - 1 || (!hasLed && i === 0));
      const extra = (isRoof && roofType === 'roof' && i === 0) ? d * 4 / 12 : 0;
      mkBeam(v, uA, uB, trib, isRoof, extra);
    });
    if (hasLed && !fullLed) mkBeam(0, sec.ledger[1], w, seg / 2, false, 0);
    // angled beams under cut corners, so the short joists there are supported
    const last = beams[beams.length - 1];
    const diag = (p, q) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), np = Math.max(2, Math.ceil(L / 8) + 1), pts = [];
      for (let k = 0; k < np; k++) pts.push([p[0] + (q[0] - p[0]) * k / (np - 1), p[1] + (q[1] - p[1]) * k / (np - 1)]);
      beams.push({ diag: true, p, q, L, pts, posts: [], plies: last.plies, size: last.size, bd: last.bd, ps: L / (np - 1), postH: sec.h / 12 - jd - last.bd, dia: last.dia, isRoof: false, trib: last.trib });
    };
    const ins = 0.4 / Math.SQRT2;
    if (sec.cl) diag([ins, d - sec.cl - ins], [sec.cl + ins, d - ins]);
    if (sec.cr) diag([w - sec.cr - ins, d - ins], [w - ins, d - sec.cr - ins]);
    return { sec, c, lines, seg, nseg, js, jd, sp, n, joists, beams, hasLed, fullLed, vEnd };
  }

  // ---------- cut list ----------
  function cutPieces(L, stocks, sp, parity) {
    const max = stocks[stocks.length - 1], pieces = [];
    let rem = L;
    const pref = Math.min(parity ? 16 : 12, max);
    while (rem > max + 1e-6) { let p = Math.floor(pref * 12 / sp) * sp / 12; if (p <= 0) p = max; pieces.push(p); rem -= p; }
    pieces.push(rem);
    return pieces;
  }
  function tally(pieces, stocks, tal, pool) {
    for (const p of pieces) {
      const need = p + 0.01;
      pool.sort((a, b) => a - b);
      const j = pool.findIndex(o => o >= need);
      if (j >= 0) { pool[j] -= need; if (pool[j] < 1) pool.splice(j, 1); continue; }
      const st = stocks.find(x => x >= need) || stocks[stocks.length - 1];
      tal[st] = (tal[st] || 0) + 1;
      if (st - need >= 1) pool.push(st - need);
    }
  }

  // ---------- main calc ----------
  SD.calc = function (s, opt = {}) {
    const P = opt.P || {}, ST = opt.settings || SD.SETTINGS_DEFAULT;
    const d0 = SD.DECK[s.deck], roofType = s.roof || 'none';
    const items = new Map(), notes = [];
    const add = (k, name, qty, unit, price, grp, use) => {
      if (!(qty > 0)) return;
      const e = items.get(k);
      if (e) { e.qty += qty; if (use && !e.uses.includes(use)) e.uses.push(use); }
      else items.set(k, { k, name, qty, unit, price, grp, uses: use ? [use] : [] });
    };
    const lum = (size, L, qty, use, grp = 'fr') => {
      if (!(L > 0) || !(qty > 0)) return;
      const st = stock(L); add('lum-' + size + '-' + st.len, t('it_lumber', { size: X(size), len: st.len }), qty * st.mult, 'ea', +(SD.LF[size] * st.len).toFixed(2), grp, use);
    };
    let sp = +s.sp; const maxSp = s.pat === 'diag' ? 12 : 16;
    if (sp > maxSp) { notes.push(['w', t('n_spacing', { sp: maxSp, why: t(s.pat === 'diag' ? 'n_spacing_diag' : 'n_spacing_irc') })]); sp = maxSp; }

    const secs = SD.buildSections(s);
    const frames = secs.map(sec => frameSection(sec, sp, roofType));
    const secName = sec => t('sec_' + sec.id);
    const multi = secs.length > 1;
    let conc = 0, area = 0, hangers = 0;

    // framing materials
    frames.forEach(f => {
      const { sec } = f;
      area += sec.w * sec.d - (sec.cl ** 2 + sec.cr ** 2) / 2;
      f.joists.forEach(j => lum(f.js, j.v1, 1, t('u_joists')));
      lum(f.js, Math.max(1, sec.w - sec.cl - sec.cr), 1, t('u_rim'));
      if (sec.cl) lum(f.js, sec.cl * Math.SQRT2, 1, t('u_rim'));
      if (sec.cr) lum(f.js, sec.cr * Math.SQRT2, 1, t('u_rim'));
      if (!f.hasLed) lum(f.js, sec.w, 1, t('u_rim'));
      if (f.hasLed) {
        const L = sec.ledger[1] - sec.ledger[0];
        lum(f.js, L, 1, t('u_ledger'));
        add('lag', t('it_lag'), Math.ceil(L * 12 / 16) * 2, 'ea', 3.2, 'fr');
        add('flash', t('it_flash'), Math.ceil((L + 1) / 10), 'ea', 14, 'fr');
        add('dtt', t('it_dtt'), 2, 'ea', 22, 'fr');
        hangers += f.joists.filter(j => j.u >= sec.ledger[0] - 0.01 && j.u <= sec.ledger[1] + 0.01).length;
        add('hang-' + f.js, t('it_hanger', { size: X(f.js) }), f.joists.filter(j => j.u >= sec.ledger[0] - 0.01 && j.u <= sec.ledger[1] + 0.01).length, 'ea', 2.6, 'fr');
      }
      add('h1', t('it_h1'), f.n * f.beams.length, 'ea', 0.95, 'fr');
      if (f.seg > 8) lum(f.js, 16, Math.ceil((f.n - 1) * (sp - 1.5) / 12 * f.nseg / 15), t('u_blocking'));
      f.beams.forEach(b => {
        const np = b.diag ? b.pts.length : b.posts.length;
        lum(b.size, b.diag ? b.L : b.uB - b.uA, b.plies, t('u_beams'));
        lum('6x6', b.postH, np, t('u_posts'));
        if (!b.isRoof && !b.diag && b.postH > 6) { b.braces = true; lum('2x6', 4, np * 2, t('u_braces')); add('brbolt', t('it_brbolt'), np * 4, 'ea', 4.5, 'fr'); }
        add('tube' + b.dia, t('it_tube', { d: b.dia }), np, 'ea', { 12: 12, 16: 18, 18: 22, 20: 26, 24: 34, 30: 48 }[b.dia], 'fr');
        add('pbase', t('it_pbase'), np, 'ea', 24, 'fr');
        add('pcap', t('it_pcap'), np, 'ea', 26, 'fr');
        conc += np * Math.ceil(Math.PI * (b.dia / 24) ** 2 * (s.frost / 12) / 0.6);
      });
      add('tape', t('it_tape'), Math.ceil((f.joists.reduce((a, j) => a + j.v1, 0) + f.beams.reduce((a, b) => a + (b.diag ? b.L : b.uB - b.uA), 0)) / 50), 'roll', 22, 'fr');
      const lbl = multi ? secName(sec) + ': ' : '';
      notes.push(['', lbl + t('n_joist', { js: X(f.js), sp, seg: fi(f.seg), lim: fi(SD.SPAN[f.js][sp]) }) + (f.c ? ' ' + t('n_cant', { c: fi(f.c) }) : '')]);
      if (f.nseg > 1) notes.push(['w', lbl + t('n_addbeam', { n: f.nseg - 1 })]);
      const ps = Math.max(...f.beams.filter(b => !b.diag).map(b => b.ps));
      notes.push(['', lbl + t('n_beams', { beams: [...new Set(f.beams.map(b => `(${b.plies}) ${X(b.size)}`))].join(', '), ps: fi(ps), dia: [...new Set(f.beams.map(b => b.dia + '"'))].join(t('and')), frost: s.frost })]);
    });

    // ---------- edges, stairs, rails ----------
    const allEdges = secs.flatMap(secEdges);
    const openings = []; // {sec, tag, a:[x,z], b:[x,z]}
    const stairs = [];
    const landings = [];
    const mkStair = (sec, side, sw0, pos, hTop, hBot, kind, at) => {
      const { w, d, cl, cr } = sec;
      let rA, rB, p0l, al, ol;
      if (side === 'front') { rA = cl; rB = w - cr; }
      else if (side === 'left') { rA = sec.ledger ? 0.5 : 0; rB = d - cl; }
      else { rA = sec.ledger ? 0.5 : 0; rB = d - cr; }
      const sw = Math.max(2, Math.min(sw0, rB - rA));
      const st = at != null ? at : rA + (rB - rA - sw) * pos / 100;
      if (side === 'front') { p0l = [st, d]; al = [1, 0]; ol = [0, 1]; }
      else if (side === 'left') { p0l = [0, st]; al = [0, 1]; ol = [-1, 0]; }
      else { p0l = [w, st]; al = [0, 1]; ol = [1, 0]; }
      const p0 = SD.G(sec, ...p0l), a = SD.GV(sec, ...al), o = SD.GV(sec, ...ol);
      const rise = hTop - hBot, risers = Math.ceil(rise / 7.75), ur = rise / risers, run = 10.5 / 12;
      const nStr = Math.ceil(sw * 12 / (d0.clip ? 12 : 16)) + 1;
      // IRC R311.7.3: at most 151" of rise per flight, so tall stairs get 3' landings
      const nFl = Math.max(1, Math.ceil(rise / 151)), per = [];
      for (let i = 0; i < nFl; i++) per.push(Math.floor(risers / nFl) + (i < risers % nFl ? 1 : 0));
      let off = 0, h = hTop;
      per.forEach((r, i) => {
        const hb = h - r * ur, last = i === nFl - 1;
        const S = { sec: sec.id, side, p0: [p0[0] + o[0] * off, p0[1] + o[1] * off], a, o, sw, rise: r * ur, risers: r, ur, treads: r - 1, run, tot: (r - 1) * run, nStr, hTop: h, hBot: last ? hBot : hb, kind, pad: last && kind === 'main', flight: i, flights: nFl };
        stairs.push(S); off += S.tot;
        if (!last) { landings.push({ sec: sec.id, p0: [p0[0] + o[0] * off, p0[1] + o[1] * off], a, o, sw, L: 3, h: hb }); off += 3; }
        h = hb;
      });
      openings.push({ sec: sec.id, tag: side, a: p0, b: [p0[0] + a[0] * sw, p0[1] + a[1] * sw] });
      return { risers, ur, treads: risers - nFl, nStr, flights: nFl, sw };
    };
    // level change steps (two or three levels)
    if (s.shape === 'two' || s.shape === 'three') {
      for (let k = 1; k < secs.length; k++) {
        const up = secs[k - 1], lo = secs[k], diff = up.h - lo.h;
        if (diff > 8) {
          const ovA = Math.max(up.x0 + up.cl, lo.x0), ovB = Math.min(up.x0 + up.w - up.cr, lo.x0 + lo.w), wd = Math.min(ovB - ovA, 8);
          if (wd >= 3) {
            const S = mkStair(up, 'front', wd, 0, up.h, lo.h, 'level', ovA - up.x0 + (ovB - ovA - wd) / 2);
            notes.push(['', t('n_levels', { diff: diff.toFixed(0), r: S.risers })]);
          }
        } else notes.push(['', t('n_single_step')]);
      }
    }
    if (s.stairs) {
      const sec = secs.find(x => x.id === s.stairSec) || secs[0];
      const ground = sec.h;
      if (ground > 8) {
        const S = mkStair(sec, s.stairSide, s.sw, s.stairPos, ground, 0, 'main');
        if (S.flights > 1) notes.push(['w', t('n_landing', { n: S.flights - 1, h: fi(sec.h / 12) })]);
        if (S.risers >= 4) notes.push(['', t('n_handrail', { r: S.risers })]);
        notes.push(['', t('n_stairs', { r: S.risers, ur: S.ur.toFixed(2), tr: S.treads, n: S.nStr, oc: d0.clip ? 12 : 16 })]);
      } else notes.push(['', t('n_single_step')]);
    }

    // exposed edges (for skirting/fascia) and rail edges (minus openings)
    const exposed = [], railSegs = [];
    allEdges.forEach(e => {
      const sec = e.sec, ax = axisOf(e);
      if (!ax) { exposed.push({ a: e.a, b: e.b, h: sec.h, sec: sec.id }); railSegs.push({ a: e.a, b: e.b, h: sec.h, sec: sec.id }); return; }
      const blocks = [];
      if (e.tag === 'near' && sec.ledger) { const p = SD.G(sec, sec.ledger[0], 0), q = SD.G(sec, sec.ledger[1], 0); blocks.push(ax.axis === 'x' ? [Math.min(p[0], q[0]), Math.max(p[0], q[0])] : [Math.min(p[1], q[1]), Math.max(p[1], q[1])]); }
      allEdges.forEach(f => {
        if (f.sec === sec) return;
        const bx = axisOf(f);
        if (!bx || bx.axis !== ax.axis || Math.abs(bx.c - ax.c) > 0.02) return;
        if (f.sec.h >= sec.h - 30) blocks.push([bx.lo, bx.hi]);
      });
      const parts = subtract(ax.lo, ax.hi, blocks);
      parts.forEach(([p0, p1]) => { const [a, b] = toSeg(ax, p0, p1); exposed.push({ a, b, h: sec.h, sec: sec.id }); });
      const ob = openings.filter(o => o.sec === sec.id && o.tag === e.tag).map(o => ax.axis === 'x' ? [Math.min(o.a[0], o.b[0]), Math.max(o.a[0], o.b[0])] : [Math.min(o.a[1], o.b[1]), Math.max(o.a[1], o.b[1])]);
      parts.forEach(([p0, p1]) => subtract(p0, p1, ob).forEach(([q0, q1]) => { const [a, b] = toSeg(ax, q0, q1); railSegs.push({ a, b, h: sec.h, sec: sec.id }); }));
    });
    // pool: no guard or skirting along the pool edge
    const pool = s.shape === 'pool' ? { x0: s.PB, x1: s.PB + s.PW, z0: s.PB, z1: s.PB + s.PL, type: s.ptype } : null;
    if (pool) {
      const onPool = g => { const x = (g.a[0] + g.b[0]) / 2, z = (g.a[1] + g.b[1]) / 2; return x > pool.x0 - 0.05 && x < pool.x1 + 0.05 && z > pool.z0 - 0.05 && z < pool.z1 + 0.05; };
      for (const arr of [railSegs, exposed]) for (let i = arr.length - 1; i >= 0; i--) if (onPool(arr[i])) arr.splice(i, 1);
    }
    landings.forEach(l => {
      if (l.h <= 30) return;
      [0, l.sw].forEach(u => { const a = [l.p0[0] + l.a[0] * u, l.p0[1] + l.a[1] * u]; railSegs.push({ a, b: [a[0] + l.o[0] * l.L, a[1] + l.o[1] * l.L], h: l.h, sec: 'landing' }); });
    });
    const segLen = g => Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]);
    const exposedLf = exposed.reduce((a, g) => a + segLen(g), 0);

    // ---------- decking + cut list ----------
    const colName = d0.colors ? ' (' + t('col_' + s.col).toLowerCase() + ')' : '';
    const fcolName = d0.colors ? ' (' + t('col_' + s.fcol).toLowerCase() + ')' : '';
    const fw = s.frame ? PITCH : 0;
    const talField = {}, talFrame = {}, poolF = [], poolB = [];
    let usedLf = 0, crossings = 0;
    const cutGroups = [];
    const decks = frames.map(f => {
      const sec = f.sec, { w, d, cl, cr } = sec, rows = [], frameSegs = [];
      const vS = f.fullLed ? 0 : fw, vE = d - fw;
      if (s.pat === 'par') {
        for (let v = vS, i = 0; v < vE - 0.02; v += PITCH, i++) {
          const wv = Math.min(BW, vE - v), vc = v + wv / 2;
          const uA = fw + Math.max(0, cl - (d - vc) + (cl && fw ? fw * 0.414 : 0));
          const uB = w - fw - Math.max(0, cr - (d - vc) + (cr && fw ? fw * 0.414 : 0));
          if (uB - uA > 0.1) rows.push({ v, wv, uA, uB, len: uB - uA, i });
        }
        const sig = new Map();
        rows.forEach(r => {
          const pcs = cutPieces(r.len, d0.stock, sp, r.i % 2);
          r.pieces = pcs; usedLf += r.len; crossings += Math.ceil(r.len * 12 / sp) + 1;
          tally(pcs, d0.stock, talField, poolF);
          const key = pcs.map(p => fi(p)).join(' + ');
          sig.set(key, (sig.get(key) || 0) + 1);
        });
        cutGroups.push({ label: secName(sec), rows: [...sig.entries()].map(([k, n]) => ({ sig: k, n })) });
      } else {
        const fieldA = (w - 2 * fw) * (d - (f.fullLed ? fw : 2 * fw)) - (cl ** 2 + cr ** 2) / 2;
        const lf = fieldA / PITCH * 1.15, L = d0.stock.includes(16) ? 16 : d0.stock[d0.stock.length - 1];
        talField[L] = (talField[L] || 0) + Math.ceil(lf / L); usedLf += lf / 1.15; crossings += lf * 12 / sp * 1.4;
        cutGroups.push({ label: secName(sec), rows: [{ sig: t('cut_diag', { lf: Math.round(lf) }), n: 0 }] });
      }
      if (s.frame) {
        const ln = [];
        ln.push([[cl, d - fw / 2], [w - cr, d - fw / 2]]);
        ln.push([[fw / 2, f.fullLed ? 0 : 0], [fw / 2, d - cl]]);
        ln.push([[w - fw / 2, 0], [w - fw / 2, d - cr]]);
        if (cl) ln.push([[0, d - cl], [cl, d]]);
        if (cr) ln.push([[w - cr, d], [w, d - cr]]);
        if (!f.fullLed) ln.push([[0, fw / 2], [w, fw / 2]]);
        ln.forEach(([p, q]) => {
          const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
          frameSegs.push({ p, q, L });
          const pcs = cutPieces(L, d0.stock, sp, 1); usedLf += L; crossings += L * 12 / sp;
          tally(pcs, d0.stock, talFrame, poolB);
        });
        cutGroups.push({ label: secName(sec) + ' · ' + t('cut_frame'), rows: frameSegs.map(g => ({ sig: fi(g.L), n: 1 })) });
      }
      return { rows, frameSegs };
    });
    // stair treads
    const treadPool = [];
    stairs.forEach(S => { for (let i = 0; i < S.treads * 2; i++) tally([S.sw], d0.stock, talField, treadPool); usedLf += S.treads * 2 * S.sw; });
    landings.forEach(l => { for (let i = 0; i < Math.ceil(l.L / PITCH); i++) tally([l.sw], d0.stock, talField, treadPool); usedLf += l.sw * l.L / PITCH; });
    if (stairs.length) cutGroups.push({ label: t('cut_treads'), rows: stairs.map(S => ({ sig: fi(S.sw), n: S.treads * 2 })) });
    const boardName = (len, cn) => t('it_board', { mat: t('deckshort_' + s.deck), col: cn, len });
    let stockLf = 0;
    Object.entries(talField).forEach(([L, n]) => { stockLf += L * n; add('deck-f-' + L, boardName(L, colName), n, 'ea', +(d0.lf * L).toFixed(2), 'dk'); });
    Object.entries(talFrame).forEach(([L, n]) => { stockLf += L * n; add('deck-b-' + L, boardName(L, fcolName) + ' · ' + t('cut_frame').toLowerCase(), n, 'ea', +(d0.lf * L).toFixed(2), 'dk'); });
    if (d0.clip) add('clip', t('it_clips'), Math.ceil(crossings / 90), 'box', 48, 'dk');
    else add('scr', t('it_screws'), Math.ceil(crossings * 2 / 350), 'box', 38, 'dk');
    const waste = stockLf ? Math.max(0, (stockLf - usedLf) / stockLf) : 0;

    // stairs materials
    let fasciaLf = exposedLf, riserTotal = 0;
    stairs.forEach(S => {
      lum('2x12', Math.hypot(S.rise / 12, S.tot) + 1, S.nStr, t('u_stringers'), 'rs');
      fasciaLf += S.risers * S.sw; riserTotal += S.risers;
      if (S.pad) conc += Math.ceil((S.sw + 1) * 3 * (4 / 12) / 0.6);
    });
    landings.forEach(l => {
      lum('6x6', l.h / 12, 4, t('u_landing')); lum('2x8', l.sw, 2, t('u_landing')); lum('2x8', l.L, Math.ceil(l.sw * 12 / 16) + 1, t('u_landing'));
      add('tube12', t('it_tube', { d: 12 }), 4, 'ea', 12, 'fr'); add('pbase', t('it_pbase'), 4, 'ea', 24, 'fr'); add('pcap', t('it_pcap'), 4, 'ea', 26, 'fr');
      conc += 4 * Math.ceil(Math.PI * 0.25 * (s.frost / 12) / 0.6); area += l.sw * l.L;
    });
    add('fascia', t('it_fascia', { mat: t('deckshort_' + s.deck) }), Math.ceil(fasciaLf * 1.1 / 12), 'ea', +(d0.lf * 1.3 * 12).toFixed(2), 'dk');
    add('conc', t('it_conc'), conc, 'bag', 6.8, 'fr');

    // railing
    const R = SD.RAIL[s.rail], maxH = Math.max(...secs.map(x => x.h));
    let railLf = 0, railPosts = 0;
    if (maxH > 30 && s.rail === 'none') notes.push(['e', t('n_rail_missing')]);
    else if (maxH > 30) notes.push(['', t('n_rail_req')]);
    if (s.rail !== 'none') {
      railSegs.forEach(g => { const L = segLen(g); railLf += L; railPosts += Math.ceil(L / 6) + 1; });
      add('rail', t('it_rail', { type: t('rail_' + s.rail).toLowerCase() }), Math.ceil(railLf), 'lf', R.lf, 'rs');
      add('rpost', t('it_rpost', { type: t('rail_' + s.rail).toLowerCase() }), railPosts, 'ea', R.post, 'rs');
      stairs.forEach(S => {
        if (S.risers < 2) return;
        const sl = Math.hypot(S.rise / 12, S.tot) * 2;
        railLf += sl;
        add('srail', t('it_srail', { type: t('rail_' + s.rail).toLowerCase() }), Math.ceil(sl), 'lf', +(R.lf * 1.15).toFixed(2), 'rs');
        add('rpost', '', 4, 'ea', R.post, 'rs'); railPosts += 4;
      });
    }

    // roof / pergola / screen (over the main section)
    const main = secs[0], mf = frames[0];
    let roofA = 0, pergA = 0, screenLf = 0;
    if (roofType === 'roof') {
      const run = main.d + 1, sf = Math.hypot(1, 4 / 12); roofA = (main.w + 2) * run * sf;
      const nr = Math.ceil((main.w + 2) * 12 / 24) + 1;
      lum('2x8', run * sf + 0.5, nr, t('u_rafters'), 'rf');
      if (main.ledger) lum('2x8', main.w + 2, 1, t('u_roofledger'), 'rf');
      mf.beams.filter(b => b.isRoof).forEach(b => lum('2x10', b.uB - b.uA, 2, t('u_roofbeam'), 'rf'));
      add('osb', t('it_osb'), Math.ceil(roofA / 32 * 1.1), 'sheet', 19, 'rf');
      add('und', t('it_und'), Math.ceil(roofA * 1.1 / 1000), 'roll', 95, 'rf');
      add('shin', t('it_shin'), Math.ceil(roofA / 100 * 3 * 1.1), 'bundle', 42, 'rf');
      add('drip', t('it_drip'), Math.ceil(((main.w + 2) + 2 * run * sf) / 10), 'ea', 9, 'rf');
      add('h1', '', nr * 2, 'ea', 0.95, 'fr');
      notes.push(['', t('n_roof', { a: Math.round(roofA) })]);
    } else if (roofType === 'pergola') {
      pergA = main.w * main.d;
      mf.beams.filter(b => b.isRoof).forEach(b => lum('2x10', b.uB - b.uA + 2, 2, t('u_pergbeam'), 'rf'));
      if (main.ledger) lum('2x10', main.w, 1, t('u_pergbeam'), 'rf');
      const nr = Math.ceil(main.w * 12 / 16) + 1;
      lum('2x8', main.d + 2, nr, t('u_pergrafter'), 'rf');
      lum('2x2', main.w + 2, Math.ceil(main.d + 2) + 1, t('u_purlin'), 'rf');
      add('h1', '', nr * 2, 'ea', 0.95, 'fr');
      notes.push(['', t('n_pergola')]);
    }
    if (s.screen) {
      if (roofType !== 'roof') notes.push(['w', t('n_screen_noroof')]);
      else {
        screenLf = railSegs.filter(g => g.sec === 'main').reduce((a, g) => a + segLen(g), 0);
        add('screen', t('it_screen'), Math.ceil(screenLf), 'lf', 46, 'ex');
        add('sdoor', t('it_sdoor'), 1, 'ea', 340, 'ex');
      }
    }
    // lights
    let lights = 0;
    if (s.lights) {
      const caps = railPosts, rl = riserTotal;
      lights = caps + rl;
      if (caps) add('plight', t('it_postlight'), caps, 'ea', 34, 'ex');
      if (rl) add('rlight', t('it_riserlight'), rl, 'ea', 24, 'ex');
      if (roofType !== 'none') { add('dlight', t('it_downlight'), Math.max(2, Math.round(main.w / 6)), 'ea', 39, 'ex'); lights += Math.max(2, Math.round(main.w / 6)); }
      add('xfmr', t('it_transformer'), Math.max(1, Math.ceil(lights / 20)), 'ea', 95, 'ex');
    }
    // skirting
    let skirtA = 0;
    if (s.skirt !== 'none') {
      exposed.forEach(g => { const sec = secs.find(x => x.id === g.sec); skirtA += segLen(g) * Math.max(0, sec.h / 12 - 0.15); });
      if (skirtA > 0) {
        if (s.skirt === 'lattice') add('lattice', t('it_lattice'), Math.ceil(skirtA / 32 * 1.1), 'sheet', 38, 'ex');
        else add('skboard', t('it_skirtboard', { mat: t('deckshort_' + s.deck) }), Math.ceil(skirtA / BW * 1.08 / 16), 'ea', +(d0.lf * 16).toFixed(2), 'ex');
        lum('2x4', 16, Math.ceil(exposedLf * 2 / 15), t('u_skirtframe'), 'ex');
      }
    }

    // labor
    if (s.lab) {
      add('labd-' + s.deck, t('lab_deck', { mat: t('deckshort_' + s.deck) }), Math.round(area), 'sqft', d0.lab, 'lb');
      if (s.frame) add('labf', t('lab_frame'), Math.ceil(decks.reduce((a, dk) => a + dk.frameSegs.reduce((b, g) => b + g.L, 0), 0)), 'lf', 4, 'lb');
      if (railLf) add('labr', t('lab_rail'), Math.ceil(railLf), 'lf', 18, 'lb');
      if (riserTotal) add('labs', t('lab_stairs'), riserTotal, 'riser', 85, 'lb');
      if (roofA) add('labt', t('lab_roof'), Math.ceil(roofA), 'sqft', 24, 'lb');
      if (pergA) add('labp', t('lab_perg'), Math.ceil(pergA), 'sqft', 16, 'lb');
      if (screenLf) add('labsc', t('lab_screen'), Math.ceil(screenLf), 'lf', 30, 'lb');
      if (lights) add('labl', t('lab_lights'), lights, 'ea', 45, 'lb');
      if (skirtA) add('labk', t('lab_skirt'), Math.ceil(exposedLf), 'lf', 12, 'lb');
    }

    // general notes
    if (s.shape === 'wrap') notes.push(['', t('n_wrap')]);
    if (pool) {
      notes.push(['w', t('n_pool_barrier')]); notes.push(['', t('n_pool_bond')]);
      if (pool.type === 'above') add('pgate', t('it_pgate'), 1, 'ea', 260, 'ex');
    }
    if (main.h > 96) notes.push(['w', t('n_tall')]);
    if (s.shape === 'chamfer') notes.push(['', t('n_chamfer')]);
    if (s.frame) notes.push(['', t('n_frame')]);
    if (main.ledger) notes.push(['', t('n_ledger')]);
    const stInfo = SD.STATES[s.state];
    notes.push(['', t('n_frost', { frost: s.frost, st: stInfo ? stInfo[0] : '', typ: stInfo ? stInfo[1] : '' })]);
    if (stInfo && stInfo[2] && roofType !== 'none') notes.push(['w', t('n_snow', { st: stInfo[0] })]);
    const maxPost = Math.max(0, ...frames.flatMap(f => f.beams.filter(b => !b.isRoof).map(b => b.postH)));
    if (maxPost > 8) notes.push(['w', t('n_posts8')]);
    if (d0.clip && s.deck !== 'ipe' && Math.min(...secs.map(x => x.h)) < 18 && s.skirt !== 'lattice') notes.push(['w', t('n_vent')]);
    notes.push(['', t('n_uc4a')]);
    const perm = !!main.ledger || maxH > 30 || area > 200 || roofType !== 'none';
    notes.push([perm ? 'w' : '', t(perm ? 'n_permit_yes' : 'n_permit_maybe')]);

    // totals
    const list = [...items.values()];
    let mat = 0, lab = 0;
    list.forEach(i => { const pr = P[i.k] ?? i.price; i.unitPrice = pr; i.total = pr * Math.ceil(i.qty); if (i.grp === 'lb') lab += i.total; else mat += i.total; });
    const tax = mat * (s.tax || 0) / 100, mk = (mat + lab) * (+ST.markup || 0) / 100;
    const totals = { mat, lab, tax, markup: mk, mkPct: +ST.markup || 0, tot: mat + lab + tax + mk };

    return {
      s, secs, frames, decks, stairs, railSegs, exposed, items: list, notes, area, roofA, pergA, sp, roofType,
      cut: { groups: cutGroups, field: talField, frame: talFrame, waste }, totals, house: houseRect(s, secs), pool, landings,
      cutAt: pool ? [(pool.x0 + pool.x1) / 2, (pool.z0 + pool.z1) / 2] : SD.G(main, main.w / 2, main.d / 2)
    };
  };

  function houseRect(s, secs) {
    const main = secs[0];
    if (!main.ledger) return null;
    if (s.shape === 'wrap') { const wing = secs[1]; return { x0: -8, x1: s.W, z0: -Math.max(wing.w + 6, 24), z1: 0 }; }
    return { x0: -6, x1: main.w + 6, z0: -24, z1: 0 };
  }

  SD.bbox = function (m) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const P = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
    m.secs.forEach(sec => { P(...SD.G(sec, 0, 0)); P(...SD.G(sec, sec.w, sec.d)); });
    (m.landings || []).forEach(l => { P(...l.p0); P(l.p0[0] + l.a[0] * l.sw + l.o[0] * l.L, l.p0[1] + l.a[1] * l.sw + l.o[1] * l.L); });
    m.stairs.forEach(S => { const e = [S.p0[0] + S.a[0] * S.sw + S.o[0] * S.tot, S.p0[1] + S.a[1] * S.sw + S.o[1] * S.tot]; P(...S.p0); P(...e); });
    if (m.roofType !== 'none') { const mn = m.secs[0]; P(-1, mn.ledger ? 0 : -1); P(mn.w + 1, mn.d + 1); }
    return { x0, x1, z0, z1 };
  };
})(window.SD);
