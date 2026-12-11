/* SmartDeck 3D view (three.js r128). */
(function (SD) {
  let T = null;
  const V3 = () => window.THREE;
  SD.v3d = {
    ok: () => !!T,
    init(canvas) {
      if (T) return true;
      if (!window.THREE) return false;
      const THREE = V3();
      const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.localClippingEnabled = true;
      const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 0.5, 800);
      sc.add(new THREE.HemisphereLight(0xffffff, 0x77705f, 0.8));
      const sun = new THREE.DirectionalLight(0xfff4e0, 0.75); sun.position.set(-30, 55, 45); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 220 }); sc.add(sun);
      const g = new THREE.Group(); sc.add(g);
      T = { r, sc, cam, g, th: -0.65, ph: 1.08, rad: 40, tgt: new THREE.Vector3(), canvas };
      let drag = null, pinch = null; const pts = new Map();
      canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
      canvas.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId)) return;
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2) { const [a, b] = [...pts.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { T.rad = Math.min(200, Math.max(8, T.rad * pinch / dd)); } pinch = dd; SD.v3d.render(); return; }
        if (!drag) return;
        T.th -= (e.clientX - drag[0]) * 0.008; T.ph = Math.min(1.5, Math.max(0.25, T.ph - (e.clientY - drag[1]) * 0.006)); drag = [e.clientX, e.clientY]; SD.v3d.render();
      });
      const up = e => { pts.delete(e.pointerId); pinch = null; drag = pts.size ? [...pts.values()][0] : null; canvas.style.cursor = 'grab'; };
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('wheel', e => { e.preventDefault(); T.rad = Math.min(200, Math.max(8, T.rad * (1 + e.deltaY * 0.001))); SD.v3d.render(); }, { passive: false });
      return true;
    },
    hide: {},
    setLayers(h) { this.hide = h || {}; this.applyLayers(); this.render(); },
    applyLayers() { if (!T || !T.layers) return; Object.entries(T.layers).forEach(([k, grp]) => { grp.visible = !this.hide[k]; }); },
    ensure(m) {
      if (!T && !this.init(document.getElementById('cv'))) return false;
      if (T.model !== m) { this.build(m, !this.built); this.built = true; }
      return true;
    },
    // every mesh as world-space points (model coordinates), for 2D elevations and sections
    solids() {
      const THREE = V3(); T.sc.updateMatrixWorld(true);
      const out = [], v = new THREE.Vector3();
      T.g.traverse(o => {
        if (!o.isMesh) return;
        const g = o.geometry, mat = o.material;
        if (g.type === 'PlaneGeometry' || (mat.clippingPlanes && mat.clippingPlanes.length)) return;
        const pts = [];
        if (g.type === 'BoxGeometry') {
          const p = g.parameters;
          for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) { v.set(a * p.width / 2, b * p.height / 2, c * p.depth / 2).applyMatrix4(o.matrixWorld); pts.push([v.x + T.cx, v.y, v.z + T.cz]); }
        } else {
          const a = g.attributes.position, st = Math.max(1, Math.floor(a.count / 48));
          for (let i = 0; i < a.count; i += st) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); pts.push([v.x + T.cx, v.y, v.z + T.cz]); }
        }
        let layer = '', q = o.parent; while (q && !layer) { layer = q.userData.layer || ''; q = q.parent; }
        out.push({ pts, col: '#' + mat.color.getHexString(), layer, glow: mat.type === 'MeshBasicMaterial', alpha: mat.transparent ? mat.opacity : 1 });
      });
      return out;
    },
    zoom(f) { if (T) { T.rad = Math.min(200, Math.max(8, T.rad * f)); this.render(); } },
    resetView(m) { if (T) { T.th = -0.65; T.ph = 1.08; this.build(m, true); this.render(); } },
    render(w, h) {
      if (!T) return;
      const cv = T.r.domElement; w = w || cv.clientWidth; h = h || cv.clientHeight; if (!w || !h) return;
      T.r.setSize(w, h, false); T.cam.aspect = w / h; T.cam.updateProjectionMatrix();
      const { th, ph, rad, tgt } = T;
      T.cam.position.set(tgt.x + rad * Math.sin(ph) * Math.sin(th), tgt.y + rad * Math.cos(ph), tgt.z + rad * Math.sin(ph) * Math.cos(th));
      T.cam.lookAt(tgt); T.r.render(T.sc, T.cam);
    },
    snapshot(w, h) {
      if (!T) return '';
      this.render(w, h);
      const url = T.r.domElement.toDataURL('image/jpeg', 0.88);
      this.render();
      return url;
    },
    build(m, reset) {
      if (!T) return;
      const THREE = V3(), root = T.g;
      while (root.children.length) { const grp = root.children.pop(); grp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      const LY = {}; ['site', 'pool', 'frame', 'deck', 'rail', 'roof'].forEach(k => { LY[k] = new THREE.Group(); LY[k].userData.layer = k; root.add(LY[k]); });
      let g = LY.site; const layer = k => { g = LY[k]; };
      T.layers = LY; SD.v3d.applyLayers();
      const cache = {}; const M = c => cache[c] || (cache[c] = new THREE.MeshLambertMaterial({ color: c }));
      const bb = SD.bbox(m), cx = (bb.x0 + bb.x1) / 2, cz = (bb.z0 + bb.z1) / 2;
      T.model = m; T.cx = cx; T.cz = cz;
      const V = (x, y, z) => new THREE.Vector3(x - cx, y, z - cz);
      const add = (me, shadow = true) => { me.castShadow = shadow; me.receiveShadow = true; g.add(me); return me; };
      const boxG = (x0, x1, y0, y1, z0, z1, mat) => { const me = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.01, x1 - x0), Math.max(0.01, y1 - y0), Math.max(0.01, z1 - z0)), typeof mat === 'string' ? M(mat) : mat); me.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); return add(me); };
      const boxL = (sec, u0, u1, v0, v1, y0, y1, mat) => { const a = SD.G(sec, u0, v0), b = SD.G(sec, u1, v1); return boxG(Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[1], b[1]), Math.max(a[1], b[1]), mat); };
      const bar = (a, b, w, h, mat, shadow = true) => { const pa = V(...a), pb = V(...b), me = new THREE.Mesh(new THREE.BoxGeometry(w, h, Math.max(0.01, pa.distanceTo(pb))), typeof mat === 'string' ? M(mat) : mat); me.position.copy(pa).add(pb).multiplyScalar(0.5); me.lookAt(pb); return add(me, shadow); };
      const s = m.s, d0 = SD.DECK[s.deck], dc = d0.colors ? SD.COLORS[s.col] : d0.c, fcc = d0.colors ? SD.COLORS[s.fcol] : new THREE.Color(dc).offsetHSL(0, 0, -0.08).getStyle();
      const PT = SD.PT, t = 1 / 12;
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M('#86a05c')); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; g.add(gr);
      const main = m.secs[0], hp = main.h / 12 + 8;
      const roofTop = m.roofType === 'roof' ? hp + main.d * 4 / 12 : hp + 1;
      if (m.house) {
        // floors: the deck opens onto one of them; a deck above 6' sits at a second floor
        const H = m.house, dkF = main.h / 12, up = main.h > 72, f1 = up ? Math.max(0.6, dkF - 10) : dkF;
        const nF = Math.max(+s.stories || 1, up ? 2 : 1), floors = up ? [f1] : []; for (let i = 0; floors.length < nF; i++) floors.push(dkF + i * 10);
        const wh = Math.max(roofTop + 3, floors[nF - 1] + 10);
        boxG(H.x0, H.x1, 0, wh, H.z0, 0, '#dcd6c9');
        boxG(H.x0 - 0.5, H.x1 + 0.5, wh, wh + 0.4, H.z0 - 0.5, 0.5, '#5b5e61');
        const dcx = main.ledger ? (main.ledger[0] + main.ledger[1]) / 2 : main.w / 2;
        floors.forEach((fy, i) => {
          if (i > 0) boxG(H.x0, H.x1, fy - 0.9, fy - 0.6, -0.04, 0.03, '#c9c2b3');
          const atDeck = Math.abs(fy - dkF) < 0.5, roofed = m.roofType === 'roof' && fy > hp - 1 && fy < roofTop + 1;
          if (roofed) return;
          if (atDeck || i === 0) boxG(dcx - 1.5, dcx + 1.5, fy + 0.1, fy + 6.9, -0.03, 0.02, atDeck ? '#34495a' : '#3e5566');
          const xs = atDeck || i === 0 ? [-1, 1].map(sg => dcx + sg * (Math.min(dcx - 2, 7) + 1.5)) : [-1, 0, 1].map(sg => dcx + sg * Math.min(dcx - 2, 7));
          xs.forEach(wx => { if (wx > H.x0 + 2 && wx < H.x1 - 2) boxG(wx - 1.75, wx + 1.75, fy + 2.5, fy + 6.5, -0.03, 0.02, '#a9bfcc'); });
        });
      }
      // pool
      if (m.pool) {
        layer('pool');
        const P = m.pool, ab = P.type === 'above', yT = ab ? main.h / 12 + 1 / 12 + 0.25 : 0.06, wc = ab ? '#d3dadf' : '#c9c4b8', e = 0.25;
        if (ab) {
          boxG(P.x0, P.x1, 0, yT, P.z0, P.z0 + e, wc); boxG(P.x0, P.x1, 0, yT, P.z1 - e, P.z1, wc);
          boxG(P.x0, P.x0 + e, 0, yT, P.z0, P.z1, wc); boxG(P.x1 - e, P.x1, 0, yT, P.z0, P.z1, wc);
          boxG(P.x0 + e, P.x1 - e, yT - 0.55, yT - 0.5, P.z0 + e, P.z1 - e, '#4fa6cf');
        } else {
          boxG(P.x0, P.x1, 0, 0.05, P.z0, P.z1, '#4fa6cf');
          boxG(P.x0 + 1, P.x0 + 4, 0.05, 0.07, P.z0 + 1, P.z0 + 3, '#7cc3e0');
        }
      }
      layer('frame');
      const mats = [0, 1, 2, 3, 4].map(i => { const c = new THREE.Color(dc); c.offsetHSL(0, 0, (i - 2) * 0.018); return new THREE.MeshLambertMaterial({ color: c }); });
      const fmat = new THREE.MeshLambertMaterial({ color: fcc });
      const fasc = M(dc);
      m.frames.forEach((f, si) => {
        layer('frame');
        const sec = f.sec, top = sec.h / 12, jd = f.jd;
        f.beams.forEach(b => {
          (b.diag ? b.pts : b.posts.map(u => [u, b.v])).forEach(([u, vv]) => {
            const p = SD.G(sec, u, vv);
            const c = new THREE.Mesh(new THREE.CylinderGeometry(b.dia / 24, b.dia / 24, 0.3, 20), M('#b8b5ad')); c.position.copy(V(p[0], 0.15, p[1])); g.add(c);
            boxG(p[0] - 0.23, p[0] + 0.23, 0.15, 0.15 + b.postH, p[1] - 0.23, p[1] + 0.23, PT);
            if (b.braces) {
              const ax = SD.GV(sec, 1, 0), yb = 0.15 + b.postH;
              [-1, 1].forEach(sg => { if ((sg < 0 && u - 2 < b.uA) || (sg > 0 && u + 2 > b.uB)) return; bar([p[0] + ax[0] * 0.23 * sg, yb - 2, p[1] + ax[1] * 0.23 * sg], [p[0] + ax[0] * 2 * sg, yb, p[1] + ax[1] * 2 * sg], 0.125, 0.46, PT); });
            }
          });
          const bw = b.plies * 0.125;
          if (b.diag) { const A = SD.G(sec, ...b.p), B = SD.G(sec, ...b.q), y = top - jd - b.bd / 2; bar([A[0], y, A[1]], [B[0], y, B[1]], bw, b.bd, PT); return; }
          boxL(sec, b.uA, b.uB, b.v - bw / 2, b.v + bw / 2, top - jd - b.bd, top - jd, PT);
        });
        if (sec.ledger) boxL(sec, sec.ledger[0], sec.ledger[1], 0, 0.125, top - jd, top, PT);
        f.joists.forEach(j => { const u = Math.min(sec.w - 0.0625, Math.max(0.0625, j.u)); boxL(sec, u - 0.0625, u + 0.0625, j.v0, j.v1, top - jd, top, PT); });
        // outline rim + fascia
        layer('deck');
        const P = [[0, 0], [sec.w, 0], [sec.w, sec.d - sec.cr], [sec.w - sec.cr, sec.d], [sec.cl, sec.d], [0, sec.d - sec.cl]];
        for (let i = 0; i < 6; i++) {
          const a = P[i], b = P[(i + 1) % 6]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.01) continue;
          if (i === 0 && sec.ledger) continue;
          const A = SD.G(sec, ...a), B = SD.G(sec, ...b);
          layer('frame'); bar([A[0], top - jd / 2, A[1]], [B[0], top - jd / 2, B[1]], 0.125, jd, PT);
          layer('deck'); bar([A[0], top - jd / 2 + t / 2, A[1]], [B[0], top - jd / 2 + t / 2, B[1]], 0.14, jd + t, fasc);
        }
        // decking
        const dk = m.decks[si];
        if (s.pat === 'par') dk.rows.forEach((r, i) => boxL(sec, r.uA, r.uB, r.v, r.v + r.wv, top, top + t, mats[(i * 7) % 5]));
        else {
          const a0 = SD.G(sec, 0, 0), a1 = SD.G(sec, sec.w, sec.d);
          const X0 = Math.min(a0[0], a1[0]) - cx, X1 = Math.max(a0[0], a1[0]) - cx, Z0 = Math.min(a0[1], a1[1]) - cz, Z1 = Math.max(a0[1], a1[1]) - cz;
          const pl = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -X0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), X1), new THREE.Plane(new THREE.Vector3(0, 0, 1), -Z0), new THREE.Plane(new THREE.Vector3(0, 0, -1), Z1)];
          const ctr = SD.G(sec, sec.w / 2, sec.d / 2);
          const cham = (p, q) => { const A = SD.G(sec, ...p), B = SD.G(sec, ...q); let nx = -(B[1] - A[1]), nz = B[0] - A[0]; const L = Math.hypot(nx, nz); nx /= L; nz /= L; if (nx * (ctr[0] - A[0]) + nz * (ctr[1] - A[1]) < 0) { nx = -nx; nz = -nz; } pl.push(new THREE.Plane(new THREE.Vector3(nx, 0, nz), -(nx * (A[0] - cx) + nz * (A[1] - cz)))); };
          if (sec.cl) cham([0, sec.d - sec.cl], [sec.cl, sec.d]);
          if (sec.cr) cham([sec.w - sec.cr, sec.d], [sec.w, sec.d - sec.cr]);
          const cm = mats.map(mm => { const c = mm.clone(); c.clippingPlanes = pl; return c; });
          const span = sec.w + sec.d, half = span / Math.SQRT2 / 2 + 0.6, step = 5.6875 / 12;
          for (let o = -half, i = 0; o <= half; o += step, i++) {
            const c = [ctr[0] + o / Math.SQRT2, ctr[1] + o / Math.SQRT2], L = span * 0.8;
            bar([c[0] - L / Math.SQRT2, top + t / 2, c[1] + L / Math.SQRT2], [c[0] + L / Math.SQRT2, top + t / 2, c[1] - L / Math.SQRT2], 5.5 / 12, t, cm[(i * 7) % 5], false);
          }
        }
        layer('deck');
        dk.frameSegs.forEach(fs => { const A = SD.G(sec, ...fs.p), B = SD.G(sec, ...fs.q); bar([A[0], top + t / 2 + 0.005, A[1]], [B[0], top + t / 2 + 0.005, B[1]], 5.5 / 12, t + 0.01, fmat); });
      });
      layer('deck');
      // skirting
      if (s.skirt !== 'none') {
        const sk = s.skirt === 'lattice' ? M('#d9d0b8') : fasc;
        m.exposed.forEach(e => { const sec = m.secs.find(x => x.id === e.sec), f = m.frames.find(x => x.sec === sec), y1 = sec.h / 12 - f.jd; if (y1 > 0.2) bar([e.a[0], y1 / 2, e.a[1]], [e.b[0], y1 / 2, e.b[1]], 0.06, y1, sk); });
      }
      layer('rail');
      // railing
      const R = SD.RAIL[s.rail], rh = 3, rc = R.c || '#333', pw = R.pw || 0.25;
      const glow = new THREE.MeshBasicMaterial({ color: '#ffe9a8' });
      const run = (a, b) => {
        const len = Math.hypot(b[0] - a[0], b[2] - a[2]), np = Math.ceil(len / 6) + 1;
        for (let i = 0; i < np; i++) {
          const f = i / (np - 1), p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
          boxG(p[0] - pw / 2, p[0] + pw / 2, p[1], p[1] + rh + 0.15, p[2] - pw / 2, p[2] + pw / 2, rc);
          if (s.lights) boxG(p[0] - pw / 2 - 0.01, p[0] + pw / 2 + 0.01, p[1] + rh + 0.05, p[1] + rh + 0.12, p[2] - pw / 2 - 0.01, p[2] + pw / 2 + 0.01, glow);
        }
        bar([a[0], a[1] + rh, a[2]], [b[0], b[1] + rh, b[2]], 0.29, 0.12, rc);
        if (s.rail === 'cable') { for (let j = 1; j <= 10; j++) bar([a[0], a[1] + j * 0.27, a[2]], [b[0], b[1] + j * 0.27, b[2]], 0.02, 0.02, '#b8bcc0', false); }
        else {
          bar([a[0], a[1] + 0.3, a[2]], [b[0], b[1] + 0.3, b[2]], 0.2, 0.1, rc);
          const sp = s.rail === 'alu' ? 4.5 / 12 : 5 / 12, n = Math.floor(len / sp), bw = s.rail === 'alu' ? 0.06 : 0.125;
          for (let i = 1; i < n; i++) { const f = i / n, p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; boxG(p[0] - bw / 2, p[0] + bw / 2, p[1] + 0.35, p[1] + rh - 0.06, p[2] - bw / 2, p[2] + bw / 2, rc); }
        }
      };
      layer('rail');
      if (s.rail !== 'none') m.railSegs.forEach(e => run([e.a[0], e.h / 12 + t, e.a[1]], [e.b[0], e.h / 12 + t, e.b[1]]));
      // stairs
      m.stairs.forEach(S => {
        const top = S.hTop / 12, bot = S.hBot / 12, ur = S.ur / 12, A = S.p0, a = S.a, o = S.o;
        const at = (u, v) => [A[0] + a[0] * u + o[0] * v, A[1] + a[1] * u + o[1] * v];
        layer('frame');
        {
          // notched (cut) stringer: sawtooth top sits under each tread, 2x12 throat below
          const sh = new THREE.Shape(), yb = i => top - (i + 1) * ur - t, th = 0.62;
          sh.moveTo(0, top - t); sh.lineTo(0, yb(0));
          for (let i = 0; i < S.treads; i++) { sh.lineTo((i + 1) * S.run, yb(i)); if (i < S.treads - 1) sh.lineTo((i + 1) * S.run, yb(i + 1)); }
          sh.lineTo(S.tot, bot); sh.lineTo(Math.max(0, S.tot - th * S.run / ur * 1.0), bot);
          sh.lineTo(0, Math.min(yb(0), top - t) - th * Math.hypot(S.run, ur) / S.run); sh.lineTo(0, top - t);
          const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.125, bevelEnabled: false });
          const Xv = new THREE.Vector3(o[0], 0, o[1]), Yv = new THREE.Vector3(0, 1, 0), Zv = new THREE.Vector3().crossVectors(Xv, Yv);
          for (let x = 0; x < S.nStr; x++) {
            const u = 0.07 + x * (S.sw - 0.14) / (S.nStr - 1), p = at(u, 0);
            const me = new THREE.Mesh(geo, M(PT));
            const mtx = new THREE.Matrix4().makeBasis(Xv, Yv, Zv);
            const pos = V(p[0], 0, p[1]).sub(Zv.clone().multiplyScalar(0.0625));
            mtx.setPosition(pos); me.applyMatrix4(mtx); add(me);
          }
        }
        layer('deck');
        for (let i = 0; i < S.treads; i++) {
          const yt = top - (i + 1) * ur, p = at(S.sw / 2, i * S.run - 0.02), q = at(S.sw / 2, (i + 1) * S.run + 0.04);
          bar([p[0], yt - t / 2, p[1]], [q[0], yt - t / 2, q[1]], S.sw, t, mats[i % 5]);
        }
        for (let i = 0; i <= S.treads; i++) {
          const yc = top - i * ur - ur / 2, p = at(0, i * S.run + 0.02), q = at(S.sw, i * S.run + 0.02);
          bar([p[0], yc, p[1]], [q[0], yc, q[1]], 0.04, ur, fasc);
          if (s.lights) { const c = at(S.sw / 2, i * S.run + 0.05); boxG(c[0] - 0.15, c[0] + 0.15, yc - 0.03, yc + 0.03, c[1] - 0.05, c[1] + 0.05, glow); }
        }
        if (S.pad) { const p = at(S.sw / 2, S.tot), q = at(S.sw / 2, S.tot + 3); bar([p[0], 0.165, p[1]], [q[0], 0.165, q[1]], S.sw + 1, 0.33, '#c2bfb7'); }
        layer('rail');
        if (s.rail !== 'none' && S.risers >= 2) [pw / 2, S.sw - pw / 2].forEach(u => { const p = at(u, 0), q = at(u, S.tot); run([p[0], top + t, p[1]], [q[0], bot + ur, q[1]]); });
      });
      // stair landings
      (m.landings || []).forEach(l => {
        const y = l.h / 12, A = l.p0, at = (u, v) => [A[0] + l.a[0] * u + l.o[0] * v, A[1] + l.a[1] * u + l.o[1] * v];
        const c0 = at(0, 0), c1 = at(l.sw, l.L), x0 = Math.min(c0[0], c1[0]), x1 = Math.max(c0[0], c1[0]), z0 = Math.min(c0[1], c1[1]), z1 = Math.max(c0[1], c1[1]);
        layer('frame');
        [[0.25, 0.25], [l.sw - 0.25, 0.25], [0.25, l.L - 0.25], [l.sw - 0.25, l.L - 0.25]].forEach(([u, v]) => { const p = at(u, v); boxG(p[0] - 0.23, p[0] + 0.23, 0.15, y - 0.6, p[1] - 0.23, p[1] + 0.23, PT); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16), M('#b8b5ad')); c.position.copy(V(p[0], 0.15, p[1])); g.add(c); });
        boxG(x0, x1, y - 0.6, y, z0, z1, PT);
        layer('deck');
        boxG(x0 - 0.02, x1 + 0.02, y - 0.6, y - 0.05, z0 - 0.02, z1 + 0.02, fasc);
        const n = Math.ceil(l.L / (5.6875 / 12));
        for (let i = 0; i < n; i++) { const p = at(0, i * l.L / n), q = at(l.sw, i * l.L / n + 5.5 / 12); boxG(Math.min(p[0], q[0]), Math.max(p[0], q[0]), y, y + t, Math.min(p[1], q[1]), Math.max(p[1], q[1]), mats[i % 5]); }
      });
      layer('roof');
      // roof / pergola / screen
      const mf = m.frames[0];
      if (m.roofType === 'roof') {
        const yH = hp + main.d * 4 / 12, z0 = main.ledger ? 0 : -1;
        bar([main.w / 2, yH + 0.45, z0], [main.w / 2, hp - 0.33 + 0.45, main.d + 1], main.w + 2, 0.25, '#4a4c4f');
        const nr = Math.ceil((main.w + 2) * 12 / 24) + 1;
        for (let i = 0; i < nr; i++) { const x = -1 + i * (main.w + 2) / (nr - 1); bar([x, yH, z0], [x, hp - 0.33, main.d + 1], 0.125, 0.6, '#d8cdb8'); }
        mf.beams.filter(b => b.isRoof).forEach(b => boxL(main, b.uA, b.uB, b.v - 0.125, b.v + 0.125, b.postH + 0.15 - 0.77, b.postH + 0.15, PT));
        if (s.screen) {
          const sm = new THREE.MeshLambertMaterial({ color: '#202426', transparent: true, opacity: 0.32, depthWrite: false });
          m.railSegs.filter(e => e.sec === 'main').forEach(e => { const y0 = main.h / 12 + t, y1 = hp + 0.15 - 0.77; bar([e.a[0], (y0 + y1) / 2, e.a[1]], [e.b[0], (y0 + y1) / 2, e.b[1]], 0.03, y1 - y0, sm, false); });
        }
      } else if (m.roofType === 'pergola') {
        const top = hp + 0.15;
        mf.beams.filter(b => b.isRoof).forEach(b => boxL(main, b.uA - 1, b.uB + 1, b.v - 0.125, b.v + 0.125, top - 0.77, top, PT));
        if (main.ledger) boxL(main, 0, main.w, 0, 0.125, top - 0.77, top, PT);
        const nr = Math.ceil(main.w * 12 / 16) + 1;
        for (let i = 0; i < nr; i++) { const u = i * main.w / (nr - 1); boxL(main, Math.max(0, u - 0.0625), Math.min(main.w, u + 0.0625), main.ledger ? 0 : -1, main.d + 1, top, top + 0.6, '#9a8a60'); }
        for (let v = 0; v <= main.d + 0.5; v += 1) boxL(main, -1, main.w + 1, v - 0.0625, v + 0.0625, top + 0.6, top + 0.73, '#9a8a60');
      }
      if (reset) {
        const ext = Math.max(bb.x1 - bb.x0, bb.z1 - bb.z0, main.h / 12 * 1.5);
        T.tgt.set(0, Math.min(main.h / 24 + 1.5, 6), 0);
        T.rad = ext * 1.6 + 12;
      }
    }
  };
})(window.SD);
