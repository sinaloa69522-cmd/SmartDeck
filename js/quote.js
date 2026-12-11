/* SmartDeck client quote (printable, signable). */
(function (SD) {
  const t = (k, v) => SD.t(k, v), fi = v => SD.fi(v);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  SD.esc = esc;
  const money = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const money2 = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  SD.money = money; SD.money2 = money2;
  SD.dateStr = d => new Date(d).toLocaleDateString(SD.lang === 'es' ? 'es-US' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  SD.describe = function (m) {
    const s = m.s, d0 = SD.DECK[s.deck];
    const parts = [];
    parts.push(t('q_shape_' + s.shape, { w: fi(s.W), d: fi(s.D), w2: fi(s.W2), d2: fi(s.D2), c: fi(s.C), w3: fi(s.W3), d3: fi(s.D3), pw: fi(s.PW), pl: fi(s.PL), pb: fi(s.PB), pt: t('pt_' + s.ptype).toLowerCase() }));
    parts.push(t('q_area', { a: Math.round(m.area), h: s.H }));
    parts.push(t('q_decking', { mat: t('deck_' + s.deck), col: d0.colors ? ', ' + t('col_' + s.col).toLowerCase() : '' }) + (s.frame ? ' ' + t('q_withframe', { col: d0.colors ? t('col_' + s.fcol).toLowerCase() : '' }) : ''));
    if (s.rail !== 'none') parts.push(t('q_rail', { type: t('rail_' + s.rail).toLowerCase() }));
    if (m.stairs.some(x => x.kind === 'main')) parts.push(t('q_stairs', { r: m.stairs.filter(x => x.kind === 'main').reduce((a, x) => a + x.risers, 0) }) + (m.landings.length ? ' ' + t('q_landing', { n: m.landings.length }) : ''));
    if (m.roofType === 'roof') parts.push(t(s.screen ? 'q_screenporch' : 'q_roof'));
    if (m.roofType === 'pergola') parts.push(t('q_pergola'));
    if (s.lights) parts.push(t('q_lights'));
    if (s.skirt !== 'none') parts.push(t('q_skirt_' + s.skirt));
    return parts;
  };

  SD.scope = function (m) {
    const s = m.s, f = m.frames[0], out = [];
    out.push(t('sc_layout'));
    out.push(t('sc_footings', { n: m.frames.reduce((a, x) => a + x.beams.reduce((b, y) => b + (y.diag ? y.pts.length : y.posts.length), 0), 0), frost: s.frost }));
    if (m.secs[0].ledger) out.push(t('sc_ledger'));
    out.push(t('sc_framing', { js: SD.X(f.js), sp: m.sp }));
    out.push(t('sc_decking', { mat: t('deck_' + s.deck), fast: t(SD.DECK[s.deck].clip ? 'sc_hidden' : 'sc_screws') }));
    if (s.frame) out.push(t('sc_frame'));
    if (s.rail !== 'none') out.push(t('sc_rail', { type: t('rail_' + s.rail).toLowerCase() }));
    m.stairs.forEach(S => out.push(t(S.kind === 'level' ? 'sc_levelsteps' : S.pad ? 'sc_stairs' : 'sc_flight', { r: S.risers, w: fi(S.sw) })));
    if (m.landings.length) out.push(t('sc_landing', { n: m.landings.length }));
    if (m.pool) out.push(t('sc_pool'));
    if (m.roofType === 'roof') out.push(t('sc_roof'));
    if (m.roofType === 'pergola') out.push(t('sc_pergola'));
    if (s.screen && m.roofType === 'roof') out.push(t('sc_screen'));
    if (s.lights) out.push(t('sc_lights'));
    if (s.skirt !== 'none') out.push(t('sc_skirt'));
    out.push(t('sc_permit'));
    out.push(t('sc_cleanup'));
    return out;
  };

  SD.quoteHTML = function (m, proj, ST, opt) {
    const c = ST.company || {}, cl = proj.client || {}, tot = m.totals, k = 1 + tot.mkPct / 100;
    const qn = 'Q-' + proj.id.slice(-6).toUpperCase();
    const today = new Date(), until = new Date(today.getTime() + (+ST.valid || 30) * 864e5);
    const groups = ['fr', 'dk', 'rs', 'rf', 'ex', 'lb'];
    let rows = '';
    groups.forEach(g => {
      const its = m.items.filter(i => i.grp === g); if (!its.length) return;
      const sub = its.reduce((a, i) => a + i.total, 0) * k;
      rows += `<tr class="qg"><td>${t('grp_' + g)}</td><td class="n">${money(sub)}</td></tr>`;
      if (opt.itemized) its.forEach(i => { rows += `<tr class="qi"><td>${esc(i.name)} <span>· ${Math.ceil(i.qty).toLocaleString('en-US')} ${t('un_' + i.unit)}</span></td><td class="n">${money(i.total * k)}</td></tr>`; });
    });
    const dep = tot.tot * (+ST.deposit || 0) / 100;
    const terms = (ST.terms && ST.terms.trim()) ? ST.terms : t('q_terms_default', { dep: ST.deposit || 0, valid: ST.valid || 30 });
    const sig = proj.sig || {};
    const desc = SD.describe(m);
    const contact = [c.phone, c.email, c.web].filter(Boolean).map(esc).join(' · ');
    return `
<div class="q-head">
  <div class="q-co">${c.logo ? `<img src="${esc(c.logo)}" alt="">` : ''}<div><b>${esc(c.name || t('q_company_placeholder'))}</b>${c.license ? `<span>${t('q_license')} ${esc(c.license)}</span>` : ''}${c.address ? `<span>${esc(c.address)}</span>` : ''}${contact ? `<span>${contact}</span>` : ''}</div></div>
  <div class="q-meta"><h2>${t('q_title')}</h2><span>${t('q_number')} ${qn}</span><span>${t('q_date')} ${SD.dateStr(today)}</span><span>${t('q_valid')} ${SD.dateStr(until)}</span></div>
</div>
<div class="q-two">
  <div><h3>${t('q_for')}</h3><p><b>${esc(cl.name || '—')}</b>${cl.addr ? '<br>' + esc(cl.addr) : ''}${cl.phone ? '<br>' + esc(cl.phone) : ''}${cl.email ? '<br>' + esc(cl.email) : ''}</p></div>
  <div><h3>${t('q_project')}</h3><p><b>${esc(proj.name || '')}</b><br>${desc.map(esc).join('<br>')}</p></div>
</div>
<div class="q-figs"><figure>${opt.svg}<figcaption>${t('q_plan')}</figcaption></figure>${opt.img ? `<figure><img src="${opt.img}" alt=""><figcaption>${t('q_render')}</figcaption></figure>` : ''}</div>
<h3>${t('q_scope')}</h3>
<ul class="q-scope">${SD.scope(m).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
<h3>${t('q_price')}</h3>
<table class="q-tbl"><tbody>${rows}</tbody><tfoot>
  <tr><td>${t('q_subtotal')}</td><td class="n">${money(tot.tot - tot.tax)}</td></tr>
  <tr><td>${t('q_tax', { p: m.s.tax })}</td><td class="n">${money(tot.tax)}</td></tr>
  <tr class="qt"><td>${t('q_total')}</td><td class="n">${money(tot.tot)}</td></tr>
  ${dep ? `<tr><td>${t('q_deposit', { p: ST.deposit })}</td><td class="n">${money(dep)}</td></tr><tr><td>${t('q_balance')}</td><td class="n">${money(tot.tot - dep)}</td></tr>` : ''}
</tfoot></table>
<h3>${t('q_terms')}</h3>
<p class="q-terms">${esc(terms).replace(/\n/g, '<br>')}</p>
<div class="q-sign">
  <div><div class="q-line">${sig.img ? `<img src="${esc(sig.img)}" alt="">` : ''}</div><span>${t('q_client_sig')}${sig.name ? ': ' + esc(sig.name) : ''}</span><span>${t('q_date')} ${sig.date ? SD.dateStr(sig.date) : '__________'}</span></div>
  <div><div class="q-line"></div><span>${t('q_contractor_sig')}${c.name ? ': ' + esc(c.name) : ''}</span><span>${t('q_date')} __________</span></div>
</div>
<p class="q-disc">${t('q_disclaimer')}</p>`;
  };
})(window.SD);
