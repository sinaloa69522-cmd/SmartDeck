/* SmartDeck app: state, projects, settings, UI wiring. */
(function (SD) {
  const $ = id => document.getElementById(id);
  const t = (k, v) => SD.t(k, v), fi = v => SD.fi(v), esc = s => SD.esc(s);
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return v === undefined ? null : false; } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // ---------- state ----------
  let ST = Object.assign({}, SD.SETTINGS_DEFAULT, LS('smartdeck.settings') || {});
  ST.company = Object.assign({}, SD.SETTINGS_DEFAULT.company, ST.company || {});
  if (!LS('smartdeck.settings')) ST.lang = /^es\b/i.test(navigator.language || '') ? 'es' : 'en';
  SD.lang = ST.lang;
  let P = LS('smartdeck.prices') || {};
  let projects = LS('smartdeck.projects') || {};
  const newProject = (design, name) => ({ id: uid(), name: name || t('new_project_name', { n: Object.keys(projects).length + 1 }), client: { name: '', addr: '', phone: '', email: '' }, design: Object.assign({}, SD.DEFAULT, design || {}), created: Date.now(), updated: Date.now(), sig: null });
  if (!Object.keys(projects).length) {
    const old = LS('smartdeck.v1');
    let d = {};
    if (old) { d = Object.assign({}, old); d.roof = old.roof === '1' ? 'roof' : 'none'; d.shape = 'rect'; }
    const p = newProject(d, t('first_project_name')); projects[p.id] = p;
  }
  Object.values(projects).forEach(p => { p.design = Object.assign({}, SD.DEFAULT, p.design); });
  let curId = LS('smartdeck.current');
  if (!projects[curId]) curId = Object.values(projects).sort((a, b) => b.updated - a.updated)[0].id;
  const cur = () => projects[curId];
  const saveAll = () => { LS('smartdeck.projects', projects); LS('smartdeck.current', curId); };
  const saveSettings = () => LS('smartdeck.settings', ST);
  let model = null;

  // ---------- i18n apply ----------
  function applyLang() {
    SD.lang = ST.lang; document.documentElement.lang = ST.lang;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $('bLang').textContent = ST.lang === 'en' ? 'Español' : 'English';
    $('bLang').setAttribute('aria-label', t('b_lang'));
    fillSelects();
  }
  const opts = (sel, list) => { const v = sel.value; sel.innerHTML = list.map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join(''); if (list.some(x => x[0] === v)) sel.value = v; };
  function fillSelects() {
    opts($('pre'), [['', t('o_choose')]].concat(SD.PRESETS.map((p, i) => [String(i), t(p[0])])));
    opts($('d-shape'), ['rect', 'L', 'chamfer', 'wrap', 'two', 'three', 'pool'].map(k => [k, t('shape_' + k)]));
    opts($('d-deck'), Object.keys(SD.DECK).map(k => [k, t('deck_' + k)]));
    opts($('d-col'), Object.keys(SD.COLORS).map(k => [k, t('col_' + k)]));
    opts($('d-fcol'), Object.keys(SD.COLORS).map(k => [k, t('col_' + k)]));
    opts($('d-rail'), Object.keys(SD.RAIL).map(k => [k, t('rail_' + k)]));
    opts($('elView'), SD.ELEV_VIEWS.map(k => [k, t('ev_' + k)]));
    opts($('d-skirt'), ['none', 'lattice', 'boards'].map(k => [k, t('skirt_' + k)]));
    opts($('d-stories'), ['1', '2', '3'].map(k => [k, t('st_' + k)]));
    opts($('d-ptype'), ['above', 'in'].map(k => [k, t('pt_' + k)]));
    opts($('d-psides'), ['all', 'three', 'one'].map(k => [k, t('ps_' + k)]));
    opts($('d-cut'), ['both', 'left', 'right'].map(k => [k, t('cut_' + k)]));
    opts($('d-state'), Object.entries(SD.STATES).sort((a, b) => a[1][0].localeCompare(b[1][0])).map(([k, v]) => [k, v[0]]));
  }
  const secsFor = S => ({ rect: ['main'], chamfer: ['main'], L: ['main', 'ext'], wrap: ['main', 'wing'], two: ['main', 'lower'], three: ['main', 'lower', 'third'],
    pool: S.psides === 'one' ? ['main'] : S.psides === 'three' ? ['main', 'pright'] : ['main', 'pright', 'pfront'] })[S.shape] || ['main'];
  function shapeUI(S) {
    const sh = S.shape, show = (id, on) => $(id).classList.toggle('hidden', !on), lv = sh === 'two' || sh === 'three', pool = sh === 'pool';
    show('w-W2', ['L', 'wrap'].includes(sh) || lv); show('w-D2', ['L', 'wrap'].includes(sh) || lv);
    show('w-H2', lv); show('w-C', sh === 'chamfer'); show('w-cut', sh === 'chamfer'); show('w-side', sh === 'L' || lv);
    ['W3', 'D3', 'H3'].forEach(k => show('w-' + k, sh === 'three'));
    ['PW', 'PL', 'PB', 'ptype', 'psides'].forEach(k => show('w-' + k, pool));
    show('w-W', !pool); show('w-D', !pool);
    show('shapeExtra', sh !== 'rect'); show('attWrap', sh !== 'wrap');
    show('w-stories', S.att === '1' || sh === 'wrap');
    $('lW2').textContent = t('lW2_' + (sh === 'three' ? 'two' : sh), {}); $('lD2').textContent = t('lD2_' + (sh === 'three' ? 'two' : sh), {});
    opts($('d-side'), (lv ? ['left', 'center', 'right'] : ['left', 'right']).map(k => [k, t('side_' + k)]));
    const secs = secsFor(S);
    opts($('d-stairSec'), secs.map(k => [k, t('sec_' + k)]));
    show('w-stairSec', secs.length > 1);
    show('stairOpts', S.stairs);
    show('colWrap', !!SD.DECK[S.deck].colors); show('fcolWrap', S.frame && !!SD.DECK[S.deck].colors);
    show('screenWrap', S.roof === 'roof');
  }

  // ---------- form <-> state ----------
  const DKEYS = ['shape', 'W', 'D', 'H', 'W2', 'D2', 'H2', 'W3', 'D3', 'H3', 'PW', 'PL', 'PB', 'ptype', 'psides', 'stories', 'C', 'cut', 'side', 'deck', 'col', 'fcol', 'rail', 'sw', 'stairSec', 'stairPos', 'skirt', 'state', 'frost', 'tax'];
  const DBOOL = ['frame', 'stairs', 'screen', 'lights', 'lab'];
  const DRADIO = ['roof', 'att', 'pat', 'sp', 'stairSide'];
  const NUMS = { W: [4, 60], D: [4, 40], H: [6, 180], W2: [4, 40], D2: [4, 40], H2: [6, 180], W3: [4, 40], D3: [4, 40], H3: [6, 180], PW: [8, 30], PL: [8, 50], PB: [3, 16], C: [1, 12], sw: [3, 16], stairPos: [0, 100], frost: [12, 72], tax: [0, 15] };
  function toForm() {
    const p = cur(), S = p.design;
    $('p-name').value = p.name || ''; $('c-name').value = p.client.name || ''; $('c-addr').value = p.client.addr || ''; $('c-phone').value = p.client.phone || ''; $('c-email').value = p.client.email || '';
    shapeUI(S);
    DKEYS.forEach(k => { const el = $('d-' + k); if (el) el.value = S[k]; });
    DBOOL.forEach(k => { $('d-' + k).checked = !!S[k]; });
    DRADIO.forEach(k => { const r = document.querySelector(`input[name=${k}][value="${S[k]}"]`); if (r) r.checked = true; });
    $('s-markup').value = ST.markup;
  }
  function fromForm() {
    const p = cur(), S = p.design;
    p.name = $('p-name').value; p.client = { name: $('c-name').value, addr: $('c-addr').value, phone: $('c-phone').value, email: $('c-email').value };
    DKEYS.forEach(k => {
      const el = $('d-' + k); if (!el) return;
      if (NUMS[k]) { const v = parseFloat(el.value); if (isFinite(v)) S[k] = Math.min(NUMS[k][1], Math.max(NUMS[k][0], v)); }
      else if (el.value !== '') S[k] = el.value;
    });
    DBOOL.forEach(k => { S[k] = $('d-' + k).checked; });
    DRADIO.forEach(k => { const r = document.querySelector(`input[name=${k}]:checked`); if (r) S[k] = r.value; });
    const mk = parseFloat($('s-markup').value); if (isFinite(mk)) { ST.markup = Math.max(0, Math.min(100, mk)); saveSettings(); }
    p.updated = Date.now();
  }

  // ---------- render ----------
  const mode = () => $('t3d').getAttribute('aria-selected') === 'true' ? '3d' : $('tEl').getAttribute('aria-selected') === 'true' ? 'el' : '2d';
  const is3D = () => mode() === '3d';
  function renderElev() {
    const box = $('elev'), v = $('elView').value || 'front';
    if (!window.THREE || !SD.v3d.ensure(model)) { box.innerHTML = `<p style="padding:20px">${esc(t('h_3dfail'))}</p>`; return; }
    const W = Math.max(320, box.clientWidth || 800), H = Math.max(240, box.clientHeight || 550);
    box.innerHTML = SD.elevSVG(model, v, { W, H, id: 'm' }) + (v.startsWith('sec') ? `<div class="keyw">${SD.keyPlan(model, v)}</div>` : '');
  }
  function update(fromInputs = true) {
    if (fromInputs) fromForm();
    const p = cur(), S = p.design;
    shapeUI(S);
    model = SD.calc(S, { P, settings: ST });
    saveAll();
    $('hName').textContent = p.name || '—'; $('hClient').textContent = p.client.name ? '· ' + p.client.name : '';
    SD.draw2D(model, $('plan'));
    renderTable(); renderNotes(); renderCut();
    $('details').innerHTML = SD.detailsHTML(model);
    if (is3D()) show3D();
    $('elevs').innerHTML = window.THREE && SD.v3d.ensure(model) ? SD.elevHTML(model) : '';
    if (mode() === 'el') renderElev();
  }
  function renderTable() {
    const m = model, groups = ['fr', 'dk', 'rs', 'rf', 'ex', 'lb'];
    let rows = '';
    groups.forEach(g => {
      const its = m.items.filter(i => i.grp === g); if (!its.length) return;
      rows += `<tr class="g"><td colspan="5">${t('grp_' + g)}</td></tr>`;
      its.forEach(i => { rows += `<tr><td>${esc(i.name)}${i.uses.length ? ` <span style="color:var(--mute)">· ${esc(i.uses.join(', '))}</span>` : ''}</td><td class="n">${Math.ceil(i.qty).toLocaleString('en-US')}</td><td>${t('un_' + i.unit)}</td><td class="n"><input type="number" min="0" step="0.01" value="${i.unitPrice}" data-k="${esc(i.k)}" aria-label="${esc(t('a_price', { item: i.name }))}"></td><td class="n">${SD.money(i.total)}</td></tr>`; });
    });
    const T = m.totals;
    $('tbl').innerHTML = `<thead><tr><th>${t('th_mat')}</th><th class="n">${t('th_qty')}</th><th>${t('th_unit')}</th><th class="n">${t('th_price')}</th><th class="n">${t('th_sub')}</th></tr></thead><tbody>${rows}</tbody><tfoot>
      <tr><td colspan="4">${t('f_mat')}</td><td class="n">${SD.money(T.mat)}</td></tr>
      ${m.s.lab ? `<tr><td colspan="4">${t('f_lab')}</td><td class="n">${SD.money(T.lab)}</td></tr>` : ''}
      <tr><td colspan="4">${t('f_markup', { p: T.mkPct })}</td><td class="n">${SD.money(T.markup)}</td></tr>
      <tr><td colspan="4">${t('f_tax', { p: m.s.tax })}</td><td class="n">${SD.money(T.tax)}</td></tr>
      <tr class="t"><td colspan="4">${t('f_total')}</td><td class="n">${SD.money(T.tot)}</td></tr></tfoot>`;
    $('kTot').textContent = SD.money(T.tot); $('kArea').textContent = t('v_sqft', { n: Math.round(m.area) }); $('kPsf').textContent = SD.money(T.tot / m.area);
    $('kStr').textContent = `${SD.X(m.frames[0].js)} @ ${m.sp}"`;
  }
  function renderNotes() { $('notes').innerHTML = model.notes.map(([c, x]) => `<li class="${c}">${esc(x)}</li>`).join(''); }
  function renderCut() {
    const c = model.cut, lens = (o) => Object.entries(o).sort((a, b) => a[0] - b[0]);
    let h = lens(c.field).map(([L, n]) => `<div><b>${n}</b><span>${t('cut_boards', { len: L })}</span></div>`).join('');
    h += lens(c.frame).map(([L, n]) => `<div><b>${n}</b><span>${t('cut_boards', { len: L })} · ${t('cut_frame').toLowerCase()}</span></div>`).join('');
    h += `<div><b>${Math.round(c.waste * 100)}%</b><span>${t('cut_waste')}</span></div>`;
    $('order').innerHTML = h;
    $('cutg').innerHTML = c.groups.map(g => `<h4>${esc(g.label)}</h4><table><thead><tr><th>${t('cut_pieces')}</th><th class="n">${t('cut_rows')}</th></tr></thead><tbody>${g.rows.map(r => `<tr><td>${esc(r.sig)}</td><td class="n">${r.n || ''}</td></tr>`).join('')}</tbody></table>`).join('');
  }
  function show3D() {
    if (!SD.v3d.init($('cv'))) { $('hint').textContent = t('h_3dfail'); return; }
    SD.v3d.ensure(model);
    SD.v3d.render();
  }
  function tab(md) {
    const three = md === '3d', el = md === 'el';
    $('t2d').setAttribute('aria-selected', md === '2d'); $('t3d').setAttribute('aria-selected', three); $('tEl').setAttribute('aria-selected', el);
    $('plan').style.display = md === '2d' ? '' : 'none'; $('tFrame').classList.toggle('hidden', !three); $('cv').style.display = three ? 'block' : 'none'; $('zoom').style.display = three ? 'flex' : 'none'; $('legend').style.display = md === '2d' ? '' : 'none';
    $('elev').classList.toggle('hidden', !el); $('elView').classList.toggle('hidden', !el);
    $('hint').textContent = t(three ? 'h_3d' : el ? 'p_elev' : 'h_2d');
    if (three) show3D(); else if (el) renderElev(); else SD.draw2D(model, $('plan'));
    try { localStorage.setItem('smartdeck.tab', md); } catch (e) { }
  }

  // ---------- modals ----------
  let lastFocus = null;
  const openM = id => { lastFocus = document.activeElement; $(id).hidden = false; const b = $(id).querySelector('button'); if (b) b.focus(); };
  const closeM = el => { el.hidden = true; if (lastFocus) lastFocus.focus(); };
  document.querySelectorAll('.modal').forEach(m => {
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeM(m); });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.modal:not([hidden])').forEach(closeM); });

  // projects
  const cmpSel = new Set();
  function renderProjects() {
    const list = Object.values(projects).sort((a, b) => b.updated - a.updated);
    $('plist').innerHTML = list.map(p => {
      const m = SD.calc(p.design, { P, settings: ST });
      return `<div class="pitem${p.id === curId ? ' cur' : ''}" data-id="${esc(p.id)}">
        <input type="checkbox" data-cmp ${cmpSel.has(p.id) ? 'checked' : ''} aria-label="${esc(t('a_compare', { n: p.name }))}">
        <div><b>${esc(p.name || '—')}</b><small>${esc(p.client.name || t('no_client'))} · ${esc(t('shape_' + p.design.shape))} · ${fi(p.design.W)} × ${fi(p.design.D)} · ${esc(t('deckshort_' + p.design.deck))} · ${SD.money(m.totals.tot)}</small><small>${t('updated')} ${SD.dateStr(p.updated)}</small></div>
        <div class="pa"><button class="btn" data-act="open" type="button">${t('b_open')}</button><button class="btn" data-act="dup" type="button">${t('b_dup')}</button><button class="btn danger" data-act="del" type="button">${t('b_del')}</button></div></div>`;
    }).join('');
    renderCompare();
  }
  function renderCompare() {
    const ps = [...cmpSel].map(id => projects[id]).filter(Boolean);
    if (ps.length < 2) { $('cmp').innerHTML = ps.length === 1 ? `<p class="sub">${t('cmp_more')}</p>` : ''; return; }
    const ms = ps.map(p => SD.calc(p.design, { P, settings: ST }));
    const row = (lbl, f) => `<tr><th scope="row">${lbl}</th>${ms.map((m, i) => `<td>${f(m, ps[i])}</td>`).join('')}</tr>`;
    const best = Math.min(...ms.map(m => m.totals.tot));
    $('cmp').innerHTML = `<h3>${t('cmp_title')}</h3><table><thead><tr><th></th>${ps.map(p => `<th>${esc(p.name)}</th>`).join('')}</tr></thead><tbody>
      ${row(t('cmp_client'), (m, p) => esc(p.client.name || '—'))}
      ${row(t('l_shape'), m => esc(t('shape_' + m.s.shape)))}
      ${row(t('cmp_size'), m => `${fi(m.s.W)} × ${fi(m.s.D)} · ${t('v_sqft', { n: Math.round(m.area) })}`)}
      ${row(t('l_H'), m => m.s.H + '"')}
      ${row(t('l_material'), m => esc(t('deck_' + m.s.deck)))}
      ${row(t('cmp_life'), m => t('cmp_years', { y: SD.DECK[m.s.deck].life }))}
      ${row(t('cmp_maint'), m => esc(t('maint_' + m.s.deck)))}
      ${row(t('l_rail'), m => esc(t('rail_' + m.s.rail)))}
      ${row(t('cmp_cover'), m => esc(t('o_' + (m.roofType === 'none' ? 'open' : m.roofType))))}
      ${row(t('f_mat'), m => SD.money(m.totals.mat))}
      ${row(t('f_lab'), m => SD.money(m.totals.lab))}
      ${row(t('f_total'), m => `<b>${SD.money(m.totals.tot)}</b>${m.totals.tot === best ? ' ✓' : ''}`)}
      ${row(t('k_psf'), m => SD.money(m.totals.tot / m.area))}
    </tbody></table>`;
  }
  $('plist').addEventListener('click', e => {
    const it = e.target.closest('.pitem'); if (!it) return; const id = it.dataset.id;
    if (e.target.matches('[data-cmp]')) { if (e.target.checked) { if (cmpSel.size >= 3) { e.target.checked = false; return; } cmpSel.add(id); } else cmpSel.delete(id); renderCompare(); return; }
    const act = e.target.dataset.act; if (!act) return;
    if (act === 'open') { curId = id; saveAll(); toForm(); SD.v3d.built = false; update(false); closeM($('mProjects')); }
    if (act === 'dup') { const src = projects[id], p = JSON.parse(JSON.stringify(src)); p.id = uid(); p.name = t('copy_of', { n: src.name }); p.created = p.updated = Date.now(); p.sig = null; projects[p.id] = p; saveAll(); renderProjects(); }
    if (act === 'del') {
      if (e.target.dataset.confirm !== '1') { e.target.dataset.confirm = '1'; e.target.textContent = t('b_confirm'); return; }
      if (Object.keys(projects).length === 1) { const p = newProject({}); projects[p.id] = p; }
      delete projects[id]; cmpSel.delete(id);
      if (curId === id) { curId = Object.values(projects).sort((a, b) => b.updated - a.updated)[0].id; toForm(); update(false); }
      saveAll(); renderProjects();
    }
  });
  $('pNew').addEventListener('click', () => { const p = newProject({ state: cur().design.state, frost: cur().design.frost, tax: cur().design.tax }); projects[p.id] = p; curId = p.id; saveAll(); toForm(); SD.v3d.built = false; update(false); closeM($('mProjects')); $('p-name').focus(); });
  $('bProjects').addEventListener('click', () => { renderProjects(); openM('mProjects'); });

  // settings
  const LABOR = () => [['labd-' + 'pt', 'lab_deck', { mat: t('deckshort_pt') }, 'sqft', SD.DECK.pt.lab]].concat(
    Object.keys(SD.DECK).filter(k => k !== 'pt').map(k => ['labd-' + k, 'lab_deck', { mat: t('deckshort_' + k) }, 'sqft', SD.DECK[k].lab]),
    [['labf', 'lab_frame', {}, 'lf', 4], ['labr', 'lab_rail', {}, 'lf', 18], ['labs', 'lab_stairs', {}, 'riser', 85], ['labt', 'lab_roof', {}, 'sqft', 24], ['labp', 'lab_perg', {}, 'sqft', 16], ['labsc', 'lab_screen', {}, 'lf', 30], ['labl', 'lab_lights', {}, 'ea', 45], ['labk', 'lab_skirt', {}, 'lf', 12]]);
  function renderSettings() {
    const c = ST.company;
    ['name', 'license', 'phone', 'email', 'address', 'web'].forEach(k => { $('co-' + k).value = c[k] || ''; });
    $('logoPrev').hidden = !c.logo; if (c.logo) $('logoPrev').src = c.logo;
    $('s-deposit').value = ST.deposit; $('s-valid').value = ST.valid; $('s-terms').value = ST.terms || ''; $('s-terms').placeholder = t('q_terms_default', { dep: ST.deposit, valid: ST.valid });
    $('labTbl').innerHTML = `<thead><tr><th>${t('th_mat')}</th><th>${t('th_unit')}</th><th class="n">${t('th_price')}</th></tr></thead><tbody>${LABOR().map(([k, key, v, u, def]) => `<tr><td>${esc(t(key, v))}</td><td>${t('un_' + u)}</td><td class="n"><input type="number" min="0" step="0.5" data-k="${k}" value="${P[k] ?? def}"></td></tr>`).join('')}</tbody>`;
  }
  $('bSettings').addEventListener('click', () => { renderSettings(); openM('mSettings'); });
  $('mSettings').addEventListener('input', e => {
    const el = e.target;
    if (el.id.startsWith('co-') && el.type !== 'file') ST.company[el.id.slice(3)] = el.value;
    if (el.id === 's-deposit') ST.deposit = Math.max(0, Math.min(100, +el.value || 0));
    if (el.id === 's-valid') ST.valid = Math.max(1, +el.value || 30);
    if (el.id === 's-terms') ST.terms = el.value;
    if (el.dataset.k) { const v = parseFloat(el.value); if (isFinite(v) && v >= 0) P[el.dataset.k] = v; else delete P[el.dataset.k]; LS('smartdeck.prices', P); }
    saveSettings(); update(false);
  });
  $('co-logo').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const img = new Image(), rd = new FileReader();
    rd.onload = () => { img.onload = () => { const k = Math.min(1, 400 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ST.company.logo = c.toDataURL('image/png'); saveSettings(); renderSettings(); }; img.src = rd.result; };
    rd.readAsDataURL(f);
  });
  const resetPrices = () => { P = {}; LS('smartdeck.prices', P); update(false); if (!$('mSettings').hidden) renderSettings(); $('msg').textContent = t('m_reset'); };
  $('rp').addEventListener('click', resetPrices); $('rp2').addEventListener('click', resetPrices);

  // quote
  function renderQuote() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    SD.draw2D(model, svg, { W: 800, H: 550, print: true, id: 'q' });
    let img = '';
    if (SD.v3d.ensure(model)) img = SD.v3d.snapshot(1000, 690);
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    $('qdoc').innerHTML = SD.quoteHTML(model, cur(), ST, { svg: svg.outerHTML, img, itemized: $('qItem').checked }) + ($('qDet').checked ? `<div class="qdet"><h2>${t('h_details')}</h2><div class="dgrid">${SD.elevHTML(model)}${SD.detailsHTML(model)}</div></div>` : '');
    $('qnote').textContent = ST.company.name ? '' : t('q_note_company');
  }
  $('bQuote').addEventListener('click', () => { renderQuote(); openM('mQuote'); });
  $('qItem').addEventListener('change', renderQuote); $('qDet').addEventListener('change', renderQuote);
  $('qPrint').addEventListener('click', () => { try { window.print(); } catch (e) { $('qnote').textContent = t('q_noprint'); } });
  // signature pad
  const pad = $('sigpad'); let pctx = null, drawing = false, hasInk = false;
  const sizePad = () => { const r = pad.getBoundingClientRect(); pad.width = Math.round(r.width * 2); pad.height = Math.round(r.height * 2); pctx = pad.getContext('2d'); pctx.scale(2, 2); pctx.lineWidth = 2.2; pctx.lineCap = 'round'; pctx.lineJoin = 'round'; pctx.strokeStyle = '#111'; hasInk = false; };
  const pos = e => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  pad.addEventListener('pointerdown', e => { drawing = true; pad.setPointerCapture(e.pointerId); const [x, y] = pos(e); pctx.beginPath(); pctx.moveTo(x, y); });
  pad.addEventListener('pointermove', e => { if (!drawing) return; const [x, y] = pos(e); pctx.lineTo(x, y); pctx.stroke(); hasInk = true; });
  pad.addEventListener('pointerup', () => { drawing = false; });
  $('qSign').addEventListener('click', () => { $('sigbox').hidden = !$('sigbox').hidden; if (!$('sigbox').hidden) { sizePad(); $('sigName').value = (cur().sig && cur().sig.name) || cur().client.name || ''; } });
  $('sigClear').addEventListener('click', sizePad);
  $('sigSave').addEventListener('click', () => { if (!hasInk) { $('qnote').textContent = t('q_sig_empty'); return; } cur().sig = { img: pad.toDataURL('image/png'), name: $('sigName').value, date: Date.now() }; saveAll(); $('sigbox').hidden = true; renderQuote(); $('qnote').textContent = t('q_sig_saved'); });
  $('sigDel').addEventListener('click', () => { cur().sig = null; saveAll(); renderQuote(); });

  // ---------- events ----------
  $('f').addEventListener('input', e => { if (e.target.id === 'pre') return; update(); });
  $('f').addEventListener('change', e => {
    if (e.target.id === 'pre') return;
    if (e.target.id === 'd-state') { const s = SD.STATES[e.target.value]; if (s) $('d-frost').value = Math.max(12, s[1]); }
    if (e.target.id === 'd-shape') { const S = cur().design; S.shape = e.target.value; const secs = secsFor(S); if (!secs.includes(S.stairSec)) S.stairSec = secs[secs.length - 1]; if ((S.shape === 'two' || S.shape === 'three') && !['left', 'center', 'right'].includes(S.side)) S.side = 'center'; if (S.shape === 'L' && S.side === 'center') S.side = 'right'; toForm(); }
    update();
  });
  $('f').addEventListener('submit', e => e.preventDefault());
  $('pre').addEventListener('change', e => { const pr = SD.PRESETS[+e.target.value]; if (!pr || e.target.value === '') return; Object.assign(cur().design, SD.DEFAULT, { state: cur().design.state, frost: cur().design.frost, tax: cur().design.tax }, pr[1]); e.target.value = ''; toForm(); SD.v3d.built = false; update(false); });
  const setFrame = on => { $('tFrame').setAttribute('aria-pressed', on); SD.v3d.setLayers(on ? { deck: true, rail: true, roof: true } : {}); };
  $('tFrame').addEventListener('click', () => setFrame($('tFrame').getAttribute('aria-pressed') !== 'true'));
  $('t2d').addEventListener('click', () => tab('2d')); $('t3d').addEventListener('click', () => tab('3d')); $('tEl').addEventListener('click', () => tab('el'));
  $('elView').addEventListener('change', renderElev);
  $('zin').addEventListener('click', () => SD.v3d.zoom(0.8)); $('zout').addEventListener('click', () => SD.v3d.zoom(1.25)); $('zre').addEventListener('click', () => SD.v3d.resetView(model));
  $('tbl').addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; const v = parseFloat(e.target.value); if (isFinite(v) && v >= 0) P[k] = v; else delete P[k]; LS('smartdeck.prices', P); update(false); });
  $('bLang').addEventListener('click', () => { ST.lang = ST.lang === 'en' ? 'es' : 'en'; saveSettings(); applyLang(); toForm(); update(false); tab(mode()); });
  $('copy').addEventListener('click', async () => {
    const m = model, p = cur(), lines = [[t('th_mat'), t('th_qty'), t('th_unit'), t('th_price'), t('th_sub')].join('\t')];
    m.items.forEach(i => lines.push(`${i.name}${i.uses.length ? ' (' + i.uses.join(', ') + ')' : ''}\t${Math.ceil(i.qty)}\t${t('un_' + i.unit)}\t${i.unitPrice.toFixed(2)}\t${i.total.toFixed(2)}`));
    lines.push(`${t('f_markup', { p: m.totals.mkPct })}\t\t\t\t${m.totals.markup.toFixed(2)}`, `${t('f_tax', { p: m.s.tax })}\t\t\t\t${m.totals.tax.toFixed(2)}`, `${t('f_total')}\t\t\t\t${m.totals.tot.toFixed(2)}`);
    const head = `SmartDeck · ${p.name}${p.client.name ? ' · ' + p.client.name : ''} · ${SD.describe(m).slice(0, 3).join(', ')}`;
    try { await navigator.clipboard.writeText(head + '\n' + lines.join('\n')); $('msg').textContent = t('m_copied'); } catch (e) { $('msg').textContent = t('m_nocopy'); }
  });
  const ro = new ResizeObserver(() => { if (!model) return; const md = mode(); if (md === '3d') SD.v3d.render(); else if (md === 'el') renderElev(); else SD.draw2D(model, $('plan')); }); ro.observe($('plan').parentElement);
  const mo = new MutationObserver(() => { if (model) SD.draw2D(model, $('plan')); }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // ---------- install (PWA) ----------
  {
    const btn = $('inst'), help = $('ihelp'), site = 'https://sinaloa69522-cmd.github.io/SmartDeck/';
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let deferred = null;
    if (!standalone) btn.hidden = false;
    if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { });
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; btn.hidden = false; });
    addEventListener('appinstalled', () => { deferred = null; btn.hidden = true; help.hidden = false; help.textContent = t('i_done'); });
    btn.addEventListener('click', async () => {
      if (deferred) { deferred.prompt(); try { await deferred.userChoice; } catch (e) { } deferred = null; return; }
      help.hidden = false;
      if (!location.href.startsWith(site)) help.innerHTML = t('i_site', { url: `<a href="${site}">${site.replace('https://', '')}</a>` });
      else help.textContent = t(ios ? 'i_ios' : 'i_other');
    });
  }

  // ---------- boot ----------
  applyLang(); toForm(); update(false);
  let st = null; try { st = localStorage.getItem('smartdeck.tab'); } catch (e) { }
  tab(st === '3' || st === '3d' ? '3d' : st === 'el' ? 'el' : '2d');
})(window.SD);
