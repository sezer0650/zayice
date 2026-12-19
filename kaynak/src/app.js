/* Arayüz */
(function () {
  const C = window.AstroCore, D = window.AstroData, A = window.AstroAnalysis;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const G = id => (D.PLANETS[id] ? D.PLANETS[id].g : '') + '︎';
  const SG = i => D.SIGNS[i].g + '︎';
  const fmtDate = ms => new Date(ms).toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', day: 'numeric' });
  const LS_KEY = 'zayice_kayitlar_v1', LS_ASP = 'zayice_aci_ayar_v1';
  let LAST = null, CUR = null, RESTORE = null;
  const snap = () => ({ name: $('#name').value.trim(), date: $('#date').value, time: $('#time').value, city: $('#city').value, lat: $('#lat').value, lon: $('#lon').value, tz: $('#tz').value, off: $('#off').value, hs: $('#hs').value, city2: $('#city2').value });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const push = (st) => { try { history.pushState(Object.assign({ v: 1 }, st), '', '#' + (st.tab || 'giris')); } catch (e) { } };
  function aspOpts() { const po = ptsOpts(), ex = { stars: po.stars, starOrb: po.starOrb }; try { const o = JSON.parse(localStorage.getItem(LS_ASP) || 'null'); if (o && Array.isArray(o.types)) return Object.assign({}, A.DEFAULT_OPTS, o, ex); } catch (e) { } return Object.assign({}, A.DEFAULT_OPTS, ex); }
  const LS_PTS = 'zayice_nokta_v1';
  function ptsOpts() {
    let o = null; try { o = JSON.parse(localStorage.getItem(LS_PTS) || 'null'); } catch (e) { }
    return { pts: (o && Array.isArray(o.pts)) ? o.pts : D.DEFAULT_POINTS.slice(), stars: (o && Array.isArray(o.stars)) ? o.stars : A.DEFAULT_STARS.slice(), starOrb: (o && +o.starOrb) || 1 };
  }
  function savePtsOpts(o) { try { localStorage.setItem(LS_PTS, JSON.stringify(o)); } catch (e) { } }
  function saveAspOpts(o) { try { localStorage.setItem(LS_ASP, JSON.stringify(o)); } catch (e) { } }

  /* ---------- Form ---------- */
  function initForm() {
    const dl = $('#cityList');
    D.CITIES.forEach(c => { const o = document.createElement('option'); o.value = c[0]; dl.appendChild(o); });
    $('#city').addEventListener('change', onCity); $('#city').addEventListener('input', onCity);
    $('#form').addEventListener('submit', e => { e.preventDefault(); runSoon(); });
    $('#saveBtn').addEventListener('click', savePerson);
    $('#editBtn').addEventListener('click', () => { push({ p: CUR, tab: currentTab(), edit: true }); $('#formCard').classList.remove('collapsed'); $('#formCard').scrollIntoView({ behavior: 'smooth' }); });
    $('#printBtn').addEventListener('click', () => {
      let framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
      if (framed) { msg('Bu görünümde yazdırma kapalı. PDF için indirdiğin zayice.html dosyasını bilgisayarında açıp bu düğmeye bas (ya da Ctrl+P).', true); return; }
      try { window.print(); } catch (e) {}
    });
    $('#horaryBtn').addEventListener('click', () => { $('#results').hidden = false; const t = document.querySelector('.tab[data-tab="horary"]'); if (t) { t.click(); setTimeout(() => t.scrollIntoView({ block: 'start', behavior: 'smooth' }), 50); } });
    $('#exampleBtn').addEventListener('click', () => {
      fill({ name: 'Örnek kişi', date: '1985-05-21', time: '14:30', city: 'İstanbul', lat: 41.01, lon: 28.98, tz: 'Europe/Istanbul', off: '', hs: 'placidus' }); runSoon();
    });
    document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { if (b.classList.contains('on')) return; showTab(b.dataset.tab); push({ p: CUR, tab: b.dataset.tab }); const top = $('#results').getBoundingClientRect().top + window.scrollY; if (window.scrollY > top) window.scrollTo(0, top); }));
    bindSwipe();
    const tb = document.querySelector('.tabs'); if (tb) tb.addEventListener('wheel', e => { if (tb.scrollWidth > tb.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tb.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    renderSaved();
    $('#switchSel').addEventListener('change', e => {
      const v = e.target.value; e.target.value = '';
      if (v === 'new') { push({ p: CUR, tab: currentTab(), edit: true }); $('#formCard').classList.remove('collapsed'); fill({ date: '', time: '', lat: '', lon: '' }); $('#name').focus(); return; }
      const list = store() || []; if (list[+v]) { fill(list[+v]); runSoon(); }
    });
    try { history.replaceState({ v: 1, home: true }, '', location.pathname + location.search); } catch (e) { }
    window.addEventListener('popstate', e => {
      const st = e.state;
      if (!st || st.home) { $('#formCard').classList.remove('collapsed'); window.scrollTo(0, 0); return; }
      if (st.p && !same(st.p, CUR)) { fill(st.p); RESTORE = st; runSoon(); return; }
      if (st.edit) { $('#formCard').classList.remove('collapsed'); $('#formCard').scrollIntoView(); }
      else if (window.innerWidth < 820 && CUR) $('#formCard').classList.add('collapsed');
      showTab(st.tab || 'ozet');
    });
  }
  function currentTab() { const b = document.querySelector('.tab.on'); return b ? b.dataset.tab : 'ozet'; }
  function onCity() {
    const c = D.CITIES.find(x => x[0].toLocaleLowerCase('tr') === $('#city').value.trim().toLocaleLowerCase('tr'));
    if (c) { $('#lat').value = c[1]; $('#lon').value = c[2]; $('#tz').value = c[3] || 'Europe/Istanbul'; }
  }
  function readForm() {
    const [y, mo, d] = ($('#date').value || '').split('-').map(Number);
    const [h, mi] = ($('#time').value || '').split(':').map(Number);
    const lat = parseFloat(String($('#lat').value).replace(',', '.')), lon = parseFloat(String($('#lon').value).replace(',', '.'));
    const offRaw = String($('#off').value).trim().replace(',', '.');
    const errs = [];
    if (!y || !mo || !d) errs.push('Doğum tarihini gir.');
    if (isNaN(h) || isNaN(mi)) errs.push('Doğum saatini gir.');
    if (isNaN(lat) || lat < -66 || lat > 66) errs.push('Enlem -66 ile 66 arasında olmalı (bir şehir seçebilirsin).');
    if (isNaN(lon) || lon < -180 || lon > 180) errs.push('Boylam -180 ile 180 arasında olmalı.');
    if (offRaw !== '' && (isNaN(+offRaw) || Math.abs(+offRaw) > 14)) errs.push('Elle UTC farkı -14 ile +14 arasında bir sayı olmalı (ör. 3 veya 2).');
    return { errs, inp: { name: $('#name').value.trim(), year: y, month: mo, day: d, hour: h, minute: mi, lat, lon,
      tz: $('#tz').value, manualOffset: offRaw === '' ? null : +offRaw, houseSystem: $('#hs').value, city: $('#city').value, points: ptsOpts().pts } };
  }
  function fill(p) {
    $('#name').value = p.name || ''; $('#date').value = p.date; $('#time').value = p.time; $('#city').value = p.city || '';
    $('#lat').value = p.lat; $('#lon').value = p.lon; $('#tz').value = p.tz || 'Europe/Istanbul'; $('#off').value = p.off ?? ''; $('#hs').value = p.hs || 'placidus'; $('#city2').value = p.city2 || '';
  }
  function store() { try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch (e) { return null; } }
  function savePerson() {
    const list = store(); if (list === null) { msg('Bu tarayıcı kayıt tutmaya izin vermiyor.'); return; }
    const p = { name: $('#name').value.trim() || 'İsimsiz', date: $('#date').value, time: $('#time').value, city: $('#city').value,
      lat: $('#lat').value, lon: $('#lon').value, tz: $('#tz').value, off: $('#off').value, hs: $('#hs').value, city2: $('#city2').value };
    if (!p.date || !p.time) { msg('Kaydetmeden önce tarih ve saati gir.'); return; }
    const i = list.findIndex(x => x.name === p.name); if (i >= 0) list[i] = p; else list.push(p);
    try { localStorage.setItem(LS_KEY, JSON.stringify(list)); msg(`"${p.name}" bu tarayıcıya kaydedildi.`); } catch (e) { msg('Kayıt yapılamadı.'); }
    renderSaved();
  }
  function renderSaved() {
    const list = store() || []; const box = $('#saved');
    const sw = $('#switchSel'); if (sw) sw.innerHTML = '<option value="">Kişi değiştir…</option>' + list.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('') + '<option value="new">+ Yeni kişi</option>';
    box.innerHTML = list.length ? '<span class="muted">Kayıtlı kişiler:</span> ' + list.map((p, i) =>
      `<span class="chip"><button type="button" data-i="${i}" class="load">${esc(p.name)}</button><button type="button" data-d="${i}" class="del" title="Sil">×</button></span>`).join('') : '';
    box.querySelectorAll('.load').forEach(b => b.onclick = () => { fill(list[+b.dataset.i]); runSoon(); });
    box.querySelectorAll('.del').forEach(b => b.onclick = () => { list.splice(+b.dataset.d, 1); try { localStorage.setItem(LS_KEY, JSON.stringify(list)); } catch (e) {} renderSaved(); });
  }
  function msg(t, err) { const m = $('#msg'); m.textContent = t; m.className = err ? 'msg err' : 'msg'; }
  /* Parmakla yana kaydırarak sekmeler arasında geçiş (telefon ve dokunmatik ekran). */
  function bindSwipe() {
    const area = $('#results'); if (!area) return;
    let sx = 0, sy = 0, st = 0, ok = false;
    const scrollsX = el => { for (; el && el !== area; el = el.parentElement) { if (el.matches && el.matches('input,select,textarea,.tabs,svg,canvas')) return true; const cs = getComputedStyle(el); if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 2) return true; } return false; };
    area.addEventListener('touchstart', e => { if (e.touches.length !== 1) { ok = false; return; } const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); ok = !scrollsX(e.target); }, { passive: true });
    area.addEventListener('touchend', e => {
      if (!ok) return; ok = false;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 70 || Math.abs(dx) < 1.8 * Math.abs(dy) || Date.now() - st > 800) return;
      const tabs = [...document.querySelectorAll('.tab')], i = tabs.findIndex(b => b.classList.contains('on'));
      const j = dx < 0 ? i + 1 : i - 1; if (j < 0 || j >= tabs.length) return;
      const panel = document.querySelector('.panel.on');
      tabs[j].click();
      const np = document.querySelector('.panel.on');
      if (np && np !== panel && np.animate) try { np.animate([{ transform: `translateX(${dx < 0 ? 40 : -40}px)`, opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' }); } catch (er) { }
    }, { passive: true });
  }

  function showTab(t) {
    document.querySelectorAll('.tab').forEach(b => { b.classList.toggle('on', b.dataset.tab === t); if (b.dataset.tab === t && b.scrollIntoView) try { b.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) { } });
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('on', p.id === 'p-' + t));
  }

  /* ---------- Çalıştır ---------- */
  function runSoon() { msg('Hesaplanıyor… (birkaç saniye sürebilir)'); setTimeout(run, 30); }
  function run() {
    const y0 = window.scrollY;
    const { errs, inp } = readForm();
    if (errs.length) { msg(errs.join(' '), true); return; }
    let ch, W, Z, K;
    try { ch = C.computeChart(inp); W = A.western(ch, aspOpts()); Z = A.zayice(ch, new Date()); K = A.compare(ch, W, Z); }
    catch (e) { msg('Hesaplama sırasında hata: ' + e.message, true); console.error(e); return; }
    const off = ch.offsetMin / 60;
    msg(`Hesaplandı. Kullanılan UTC farkı: ${off >= 0 ? '+' : ''}${off} saat (${ch.offsetSource === 'manual' ? 'elle girildi' : 'saat dilimi veritabanından'}). Dünya saatiyle doğum: ${ch.utc.toISOString().slice(0, 16).replace('T', ' ')}.`);
    $('#results').hidden = false;
    LAST = { ch, Z }; renderSummary(ch, W, Z, K); renderWestern(ch, W); renderZayice(ch, W, Z);
    let X = null;
    try { X = window.AstroSkyUI.render(ch, W, Z, Date.now()); } catch (e) { console.error(e); msg('Göksel olaylar bölümü hesaplanırken hata: ' + e.message, true); }
    try { const pr = window.AstroProgUI.render(ch, Date.now(), window.AstroSkyUI.residence(ch.input)); if (X) X.prog = pr; } catch (e) { console.error(e); msg('İlerletim bölümü hesaplanırken hata: ' + e.message, true); }
    renderCompare(ch, W, Z, K, X);
    try { window.AstroCharts.render(ch); } catch (e) { console.error(e); msg('Harita türleri hazırlanırken hata: ' + e.message, true); }
    try { window.AstroAsk.render(ch, W, Z); } catch (e) { console.error(e); msg('Soru sekmesi hazırlanırken hata: ' + e.message, true); }
    $('#printHead').innerHTML = header(ch);
    const PREV = CUR; CUR = snap();
    if (RESTORE) { showTab(RESTORE.tab || 'ozet'); RESTORE = null; }
    else if (PREV && same(PREV, CUR)) { /* aynı kişi, ayar değişikliği: sekmeyi koru */ }
    else { showTab('ozet'); push({ p: CUR, tab: 'ozet' }); }
    const i = ch.input;
    $('#fsumText').innerHTML = `<b>${esc(i.name || 'Doğum haritası')}</b> · ${String(i.day).padStart(2, '0')}.${String(i.month).padStart(2, '0')}.${i.year} ${String(i.hour).padStart(2, '0')}:${String(i.minute).padStart(2, '0')} · ${esc(i.city || (i.lat.toFixed(2) + ', ' + i.lon.toFixed(2)))}`;
    if (PREV && same(PREV, CUR) && !RESTORE) { window.scrollTo(0, y0); return; }
    if (window.innerWidth < 820) $('#formCard').classList.add('collapsed');
    $('#results').scrollIntoView({ behavior: 'smooth' });
  }
  function header(ch) {
    const i = ch.input;
    return `<div class="phead"><b>${esc(i.name || 'Doğum haritası')}</b> — ${String(i.day).padStart(2, '0')}.${String(i.month).padStart(2, '0')}.${i.year} ${String(i.hour).padStart(2, '0')}:${String(i.minute).padStart(2, '0')}, ${esc(i.city || '')} (${i.lat.toFixed(2)}°, ${i.lon.toFixed(2)}°)</div>`;
  }

  /* ---------- Özet ---------- */
  function renderSummary(ch, W, Z, K) {
    const b = W.byId;
    const big3 = [['Güneş', b.sun.sign], ['Ay', b.moon.sign], ['Yükselen', W.ascSign]];
    $('#p-ozet').innerHTML = `
      <section class="card avoid"><h2>Kısa Özet</h2>${header(ch)}
        <div class="big3">${big3.map(([k, s]) => `<div><div class="g">${SG(s)}</div><div class="k">${k}</div><div class="v">${D.SIGNS[s].tr}</div></div>`).join('')}</div>
        <p>${D.SIGNS[b.sun.sign].core}</p>
        <p class="muted">Doğum ${Z.isDay ? 'gündüz' : 'gece'} gerçekleşmiş (Güneş ufkun ${Z.isDay ? 'üstünde' : 'altında'}). Baskın element: <b>${D.ELEMENTS[W.domEl[0][0]].tr}</b>, baskın nitelik: <b>${D.MODES[W.domMd[0][0]].tr}</b>. ${Z.planetDay ? (Z.planetDay.beforeSunrise ? `Doğum günü takvimde <b>${Z.planetDay.calWeekday}</b>; güneş doğmadan önce olduğu için gezegen saati hesabında hâlâ ${({ 'Pazar': "Pazar'ın", 'Pazartesi': "Pazartesi'nin", 'Salı': "Salı'nın", 'Çarşamba': "Çarşamba'nın", 'Perşembe': "Perşembe'nin", 'Cuma': "Cuma'nın", 'Cumartesi': "Cumartesi'nin" })[Z.planetDay.weekday]} gece saatlerine, yani <b>${D.PLANETS[Z.planetDay.ruler].ot}</b> gününe sayılır` : `Doğum günü <b>${Z.planetDay.weekday}</b> (${D.PLANETS[Z.planetDay.ruler].ot} günü)`) : ''}${Z.planetHour ? `, gezegen saati <b>${D.PLANETS[Z.planetHour].ot}</b>.` : '.'}</p>
      </section>
      <section class="card avoid"><h2>Bölümler</h2>
        <ul class="toc">
          <li><b>Natal Harita</b> — modern astrolojinin dairesel haritası, gezegen konumları, açılar ve yorumlar.</li>
          <li><b>Harita Türleri</b> — transit, progresyon, güneş yayı, üçlü harita, güneş ve ay dönüşü, sinastri, kompozit, Davison ve ayna (antiscia) haritaları; tarih ileri geri alınabilir.</li>
          <li><b>Zâyiçe</b> — Osmanlı/İslam dünyasının klasik ilm-i ahkâm-ı nücûm geleneği: yedi seyyâre, makamlar, sa'd-nahs, talih noktası, Ay menzili, fardâr dönemleri.</li>
          <li><b>Bugünkü Gökyüzü</b> — şu anki gezegenler, Ay'ın evresi ve menzili, sana etki eden transitler, bugünün gezegen saatleri ve Saatlerin Hazinesi kitabına sayfa bağlantıları.</li>
          <li><b>Takvim</b> — önümüzdeki 12 ayın tutulmaları, Yeni Ay ve Dolunayları, burç değişimleri, retro dönemleri ve yaklaşan transitler.</li>
          <li><b>Yıllık Dönem</b> — tahvîl-i sâl (yıllık harita), intihâ ve yılın sahibi, Jüpiter–Satürn dönüşleri, kırânlar.</li>
          <li><b>İlerletim</b> — ilerletilmiş harita (bir gün = bir yıl), ilerletilmiş Ay ve 30 yıllık evre döngüsü, güneş yayı yönlendirmeleri, Ay dönüşü, ömür boyu ilerletim takvimi.</li>
          <li><b>Karşılaştırma</b> — iki geleneğin aynı doğum anına ne dediği: ${K.agree} noktada örtüşüyor, ${K.differ} noktada ayrışıyor.</li>
          <li><b>Soru Sor</b> — haritanın, transitlerin ve ilerletimlerin verilerini tek metin hâline getirir; kopyalayıp kullandığın yapay zekâya kendi sorunla birlikte yapıştırırsın.</li>
        </ul>
        <p class="muted small">Gezegen konumları gerçek astronomik hesaptır. Yorumlar ise tarihî bir sembol sisteminin geleneksel okumalarıdır; bilimsel olarak kanıtlanmış tahminler değildir. Merak ve kültürel inceleme amacıyla okunmalıdır.</p>
      </section>`;
  }

  /* ---------- Batı ---------- */
  function renderWestern(ch, W) {
    const STSP = { mercury: 0.33, venus: 0.12, mars: 0.06, jupiter: 0.03, saturn: 0.015, uranus: 0.009, neptune: 0.008, pluto: 0.006, chiron: 0.01 }; // bu hızın altı: durağan (istasyon)
    const dm = v => { const a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60); return `${String(d).padStart(2, '0')}° ${String(m).padStart(2, '0')}'`; };
    const dms = v => { const a = Math.abs(v), d = Math.floor(a), mf = (a - d) * 60, m = Math.floor(mf), sc = Math.floor((mf - m) * 60); return `${v < 0 ? '-' : ''}${String(d).padStart(2, '0')}° ${String(m).padStart(2, '0')}' ${String(sc).padStart(2, '0')}"`; };
    const mark = p => {
      if (['node', 'snode', 'sun', 'moon'].includes(p.id) || !p.speed) return '';
      const st = STSP[p.id] && Math.abs(p.speed) < STSP[p.id];
      const t = st ? (p.speed < 0 ? 'SR' : 'S') : p.retro ? 'R' : '';
      const tip = { SR: 'durağan, geri harekete geçiyor ya da geri hareketin sonunda (istasyon)', S: 'durağan (istasyon), yön değiştirmek üzere', R: 'geri hareket (retro)' }[t];
      return t ? ` <b class="rmark" title="${tip}">${t}</b>` : '';
    };
    const SHORT = { node: 'K. Düğüm', snode: 'G. Düğüm' };
    const prow = p => `<tr><td>${G(p.id)} ${SHORT[p.id] || D.PLANETS[p.id].tr}${mark(p)}</td><td>${SG(p.sign)} ${D.SIGNS[p.sign].tr}</td><td class="num">${dm(p.lon % 30)}</td><td class="num">${p.house}</td><td class="num">${p.speed ? dms(p.speed) : '—'}</td></tr>`;
    const rowsAst = W.pos.filter(p => D.PLANETS[p.id].ast).map(prow).join('');
    const rows = W.pos.filter(p => !D.PLANETS[p.id].ast).map(prow).join('');
    const hs = { placidus: 'Placidus', porphyry: 'Porphyry', equal: 'Eşit', whole: 'Tam burç', regiomontanus: 'Regiomontanus' }[ch.houseSystem];
    const cusps = ch.cusps.map((c, i) => `<td><small>${i + 1}</small><br>${SG(A.signIdx(c))} ${A.fmtDeg(c, false)}</td>`);
    const elRow = Object.entries(W.el).map(([k, v]) => `<div class="bar"><span>${D.ELEMENTS[k].tr}</span><i style="width:${v * 6}%"></i><b>${v}</b></div>`).join('');
    const mdRow = Object.entries(W.md).map(([k, v]) => `<div class="bar"><span>${D.MODES[k].tr}</span><i style="width:${v * 6}%"></i><b>${v}</b></div>`).join('');
    $('#p-bati').innerHTML = `
      <section class="card avoid"><h2>Natal Harita (doğum haritası, Batı astrolojisi)</h2>
        <div class="two"><div>${wheel(ch, W)}</div>
        <div><table class="t postab"><thead><tr><th>Gezegen</th><th>Burç</th><th>Derece</th><th>Ev</th><th>Hız</th></tr></thead><tbody>
          ${rows}
          <tr><td>Yükselen</td><td>${SG(W.ascSign)} ${D.SIGNS[W.ascSign].tr}</td><td class="num">${dm(ch.asc % 30)}</td><td class="num">1</td><td></td></tr>
          <tr><td>MC</td><td>${SG(W.mcSign)} ${D.SIGNS[W.mcSign].tr}</td><td class="num">${dm(ch.mc % 30)}</td><td class="num">10</td><td></td></tr>
          ${rowsAst ? `<tr><td colspan="5" class="muted small" style="padding-top:10px">Asteroitler ve sanal noktalar</td></tr>${rowsAst}` : ''}</tbody></table>
          <p class="muted small">Ev sistemi: ${hs}${ch.houseSystem !== ($('#hs').value) ? ' (bu enlemde Placidus hesaplanamadığı için Porphyry kullanıldı)' : ''}. Hız: gezegenin bir günde katettiği yol (eksi = geri gidiyor). <b class="rmark">R</b> geri hareket (retro), <b class="rmark">S</b> durağan (istasyon; yön değiştirmek üzere), <b class="rmark">SR</b> geri harekette durağan. K./G. Düğüm: Kuzey ve Güney Ay Düğümü (Re's ve Zeneb), MC: Tepe noktası.</p></div></div>
        <table class="t cusps"><tr>${cusps.slice(0, 6).join('')}</tr><tr>${cusps.slice(6).join('')}</tr></table>
        <nav class="toc small"><b>Bu sekmede:</b> <a href="#natEmp">Yoğunlaşmalar (stelyum)</a> · <a href="#natAsp">Gezegen açıları</a> · <a href="#natPat">Açı desenleri</a> · <a href="#natKey">Yükselen ve kişilik</a> · <a href="#natPl">Gezegen yorumları</a> · <a href="#natAspTx">Açı yorumları</a> · <a href="#libNat">Kitaplığım</a></nav>
      </section>
      ${emphasisSection(ch)}
      ${natalAspects(W)}
      ${patternSection(W)}
      <div id="libNat"></div>
      <section class="card avoid"><h2>Element ve Nitelik Dengesi</h2><div class="two"><div>${elRow}</div><div>${mdRow}</div></div>
        <p>${D.ELEMENTS[W.domEl[0][0]].text} ${D.MODES[W.domMd[0][0]].text}</p>
        ${W.domEl[3][1] <= 1 ? `<p>${D.ELEMENTS[W.domEl[3][0]].tr} elementi zayıf: bu elementin temsil ettiği nitelikler hayatında bilinçli olarak geliştirilmesi gereken bir alan olarak yorumlanır.</p>` : ''}
      </section>
      <div id="natKey"></div>
      ${keyRising(ch, W)}
      ${keyCore(ch, W)}
      ${keyHouses(ch, W)}
      <section class="card" id="natPl"><h2>Gezegen Yorumları</h2>
        ${W.texts.filter(t => !t.ast).map(t => `<div class="item avoid"><h3>${t.key === 'asc' ? 'ASC' : G(t.key)} ${esc(t.title)}</h3><p>${esc(t.body)}</p></div>`).join('')}
      </section>
      ${aspectSection(ch, W)}
      ${pointsSection(W)}
      ${W.texts.some(t => t.ast) ? `<section class="card"><h2>Asteroitler ve Sanal Noktalar</h2>
        <p class="muted small">Asteroitler (Kiron 1977'de keşfedildi), Lilith, Vertex gibi hesaplanan noktalar ve Hamburg okulunun Uranyen noktaları modern astrolojinin eklemeleridir; klasik Doğu geleneğinde yer almazlar. Ana gezegenlere göre daha ince, ikincil temalar olarak okunurlar. Açılarında daha dar tolerans kullanılır. Hangi noktaların gösterileceğini "Noktalar ve Sabit Yıldızlar" bölümünden seçebilirsin.</p>
        ${W.texts.filter(t => t.ast).map(t => `<div class="item avoid"><h3>${G(t.key)} ${esc(t.title)}</h3><p>${esc(t.body)}</p></div>`).join('')}
      </section>` : ''}
      ${starSection(ch, W)}`;
    bindAspectControls(); bindPointControls(); try { window.AstroLib && window.AstroLib.natalSection(ch, W); } catch (e) { console.error(e); }
  }

  const PT_GROUPS = [['Asteroitler', ['chiron', 'pholus', 'ceres', 'pallas', 'juno', 'vesta']],
    ['Sanal noktalar', ['truenode', 'lilith', 'selena', 'vertex', 'antivertex', 'eastpoint', 'fortune']],
    ['Uranyen noktalar (Hamburg okulu) ve Transplüton', ['cupido', 'hades', 'zeus', 'kronos', 'apollon', 'admetos', 'vulkanus', 'poseidon', 'transpluto']]];
  function mpcBlock(po) {
    const M = window.AstroMPC; if (!M) return '';
    const mine = po.pts.filter(id => /^mp\d+$/.test(id)).filter(id => M.register(id, D));
    return `<div class="mpcbox"><b class="small">Diğer asteroitler</b> <span class="muted small">(adı konmuş ${M.count().toLocaleString('tr-TR')} asteroit; adıyla ya da numarasıyla ara)</span>
      <div class="mpcsel">${mine.map(id => `<span class="chip">${esc(D.PLANETS[id].tr)} <small class="muted">${D.PLANETS[id].mpc}</small> <button type="button" class="x" data-mpdel="${id}" aria-label="${esc(D.PLANETS[id].tr)} çıkar">×</button></span>`).join('') || '<span class="muted small">Henüz seçilmedi.</span>'}</div>
      <input type="search" id="mpQ" placeholder="ör. Karma, 3811, Eros, Psyche, Sappho" autocomplete="off"><div id="mpRes" class="mpres"></div>
      <p class="muted small">Konumlar Minor Planet Center'ın yörünge öğelerinden (dönem 2026-06-09) Güneş ve yedi gezegenin çekimi hesaba katılarak hesaplanır; 1950–2100 arası hata yaklaşık 1 yay dakikası, 1900'lerin başında 3 yay dakikasından küçük.</p></div>`;
  }
  function pointsSection(W) {
    const po = ptsOpts(), sel = new Set(po.stars);
    const pcb = id => `<label class="cb"><input type="checkbox" data-pt="${id}" ${po.pts.includes(id) ? 'checked' : ''}> <b class="glyph">${esc(D.PLANETS[id].g)}</b> ${esc(D.PLANETS[id].tr)}</label>`;
    const cat = A.CAT.slice().sort((a, b) => (sel.has(b[0]) - sel.has(a[0])) || ((a[6] === null ? -9 : a[6]) - (b[6] === null ? -9 : b[6])));
    const zod = l => D.SIGNS[A.signIdx(l)].tr;
    const cent = LAST ? (LAST.ch.jdUt - 2451545) / 36525 : 0;
    const row = r => { const lon = ((r[3] + r[4] * cent) % 360 + 360) % 360; return `<label class="srow" data-s="${esc((r[0] + ' ' + r[2].join(' ') + ' ' + r[1]).toLocaleLowerCase('tr'))}"><input type="checkbox" data-star="${esc(r[0])}" ${sel.has(r[0]) ? 'checked' : ''}><span>${esc(r[0])}${r[2].length ? ` <small class="muted">(${esc(r[2].slice(0, 2).join(', '))})</small>` : ''}</span><small class="muted">${A.fmtDeg(lon, false)} ${zod(lon)} · ${r[6] === null ? 'galaktik nokta' : 'kadir ' + r[6]}</small></label>`; };
    return `<section class="card avoid" id="ptsCard"><h2>Noktalar ve Sabit Yıldızlar</h2>
      <p class="muted small">Haritada gösterilecek asteroitleri, sanal noktaları ve sabit yıldızları seç. Seçimler bu tarayıcıda hatırlanır ve bütün haritalarda kullanılır. Konumlar Swiss Ephemeris'ten alınmış tablolarla hesaplanır (1900–2100 arası, hata 0,004°'den küçük).</p>
      <div class="aspctl">${PT_GROUPS.map(([t, ids]) => `<div><b class="small">${t}</b><br>${ids.map(pcb).join('')}</div>`).join('')}</div>
      ${mpcBlock(po)}
      <div class="btns" style="margin-top:10px"><button type="button" class="btn sec" data-ptset="none">Hiçbiri</button><button type="button" class="btn sec" data-ptset="def">Varsayılan</button><button type="button" class="btn sec" data-ptset="all">Hepsi</button></div>
      <h3 style="margin-top:18px">Sabit yıldızlar <small class="muted">(${A.CAT.length} yıldız; ${sel.size} seçili)</small></h3>
      <div class="starbar"><input type="search" id="starQ" placeholder="Yıldız ara (ör. Regulus, Algol, Spica)"><label>Kavuşum toleransı <select id="starOrb">${[0.5, 1, 1.5, 2].map(v => `<option value="${v}" ${po.starOrb === v ? 'selected' : ''}>${String(v).replace('.', ',')}°</option>`).join('')}</select></label>
        <button type="button" class="btn sec" data-starset="def">Varsayılan 17</button><button type="button" class="btn sec" data-starset="bright">Parlak olanlar (kadir ≤ 2)</button><button type="button" class="btn sec" data-starset="none">Hiçbiri</button></div>
      <div class="starlist" id="starList">${cat.map(row).join('')}</div>
      <p class="muted small">Güneş, Ay, Yükselen ve MC için tolerans 1,5 katıdır. "Kadir" yıldızın parlaklığıdır; sayı küçüldükçe yıldız parlaklaşır.</p>
    </section>`;
  }
  function bindPointControls() {
    const card = $('#ptsCard'); if (!card) return;
    const savePts = pts => { const o = ptsOpts(); o.pts = pts; savePtsOpts(o); runSoon(); };
    const mpIds = () => ptsOpts().pts.filter(id => /^mp\d+$/.test(id));
    card.querySelectorAll('[data-pt]').forEach(x => x.addEventListener('change', () => savePts([...card.querySelectorAll('[data-pt]')].filter(y => y.checked).map(y => y.dataset.pt).concat(mpIds()))));
    card.querySelectorAll('[data-ptset]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.ptset; savePts(k === 'none' ? [] : (k === 'all' ? D.EXTRA_IDS.slice() : D.DEFAULT_POINTS.slice()).concat(mpIds())); }));
    card.querySelectorAll('[data-mpdel]').forEach(b => b.addEventListener('click', () => savePts(ptsOpts().pts.filter(id => id !== b.dataset.mpdel))));
    const mq = $('#mpQ'), mr = $('#mpRes');
    if (mq && window.AstroMPC) {
      const show = () => { const rs = window.AstroMPC.search(mq.value, 25), have = new Set(ptsOpts().pts); mr.innerHTML = rs.map(r => `<button type="button" class="libbtn" data-mpadd="${r.num}" ${have.has('mp' + r.num) ? 'disabled' : ''}>${esc(r.name)} <small>${r.num}</small></button>`).join('') || (mq.value.trim() ? '<span class="muted small">Bulunamadı.</span>' : ''); };
      mq.addEventListener('input', show);
      mr.addEventListener('click', e => { const b = e.target.closest('[data-mpadd]'); if (!b) return; const id = 'mp' + b.dataset.mpadd; const pts = ptsOpts().pts; if (!pts.includes(id)) savePts(pts.concat(id)); });
    }
    const saveStars = (stars, orb) => { const o = ptsOpts(); if (stars) o.stars = stars; if (orb) o.starOrb = orb; savePtsOpts(o); rerenderWestern(); };
    card.querySelectorAll('[data-star]').forEach(x => x.addEventListener('change', () => { const o = ptsOpts(); const set = new Set(o.stars); x.checked ? set.add(x.dataset.star) : set.delete(x.dataset.star); saveStars([...set]); }));
    card.querySelectorAll('[data-starset]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.starset; saveStars(k === 'none' ? [] : k === 'bright' ? A.CAT.filter(r => r[6] !== null && r[6] <= 2).map(r => r[0]) : A.DEFAULT_STARS.slice()); }));
    $('#starOrb').addEventListener('change', e => saveStars(null, +e.target.value));
    const q = $('#starQ'); q.addEventListener('input', () => { const v = q.value.trim().toLocaleLowerCase('tr'); card.querySelectorAll('.srow').forEach(r => { r.hidden = v && !r.dataset.s.includes(v); }); });
  }

  const ASP_IDS_MAJOR = ['conj', 'sext', 'square', 'trine', 'opp'], ASP_IDS_MINOR = ['semisext', 'semisq', 'quintile', 'sesqui', 'biquintile', 'quincunx'];
  function keyRising(ch, W) {
    const KY = window.AstroKey; if (!KY || !KY.RISE) return '';
    const si = W.ascSign, rid = D.SIGNS[si].ruler, rp = ch.planets.find(p => p.id === rid);
    const R = KY.RISE[si], RU = KY.RULER[rid], RH = rp && KY.RHOUSE[rp.house];
    const rsArr = KY.RSIGN && KY.RSIGN[rid], RS = rp && rsArr ? rsArr[A.signIdx(rp.lon)] : null;
    const src = (ch, e) => `<p class="muted small">Kaynak: ${esc(KY.REF)}, Bölüm ${ch}, paragraf ${e.n}, s. ${e.p}.</p>`;
    const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    const rsCh = { sun: 'IV', moon: 'V', mercury: 'VI', venus: 'VII', mars: 'VIII', jupiter: 'IX', saturn: 'X' }[rid];
    const pn = id => D.PLANETS[id].tr;
    return `<section class="card"><h2>Klasik Kaynak: Alan Leo'ya Göre Yükselen ve Yönetici Gezegen</h2>
      <p class="muted small">Alan Leo'nun <i>The Key to Your Own Nativity</i> kitabının ilk bölümlerinin tam Türkçe çevirisi; metin olduğu gibi bırakıldı, Leo okura "sen" diye hitap eder. Leo'ya göre Yükselen burç horoskoptaki en önemli burçtur; ama yönetici gezegenin ve Yükselen'e yakın doğan gezegenlerin konumuyla değişikliğe uğrar. Leo yönetici gezegen olarak eski (klasik) yöneticileri kullanır: Kova'nın yöneticisi Satürn, Balık'ın Jüpiter, Akrep'in Mars'tır.</p>
      <div class="item avoid"><h3>Yükselen burcun: ${D.SIGNS[si].tr}</h3><p>${esc(R.tr)}</p>${src('I', R)}
        <details class="small"><summary>Leo'ya göre ${D.SIGNS[si].tr} yükselenin yaklaşık dış görünüşü</summary><p>${esc(KY.LOOKS[si])}</p><p class="muted">${esc(KY.LOOKS_NOTE)}</p><p class="muted">s. 8–9.</p></details></div>
      ${RU ? `<div class="item avoid"><h3>Yönetici gezegenin: ${pn(rid)}</h3><p>${esc(RU.tr)}</p>${src('II', RU)}</div>` : ''}
      ${RH ? `<div class="item avoid"><h3>Yönetici gezegen ${rp.house}. evde</h3><p>${esc(RH.tr)}</p>${src('III', RH)}</div>` : ''}
      ${RS ? `<div class="item avoid"><h3>Yönetici gezegen ${pn(rid)} ${D.SIGNS[A.signIdx(rp.lon)].tr} burcunda</h3><p>${esc(RS.tr)}</p>${src(rsCh, RS)}</div>` : rp ? `<p class="muted small">Leo'nun "yönetici olarak ${pn(rid)}'in burçlardaki konumu" bölümünün çevirisi sonraki sürümde eklenecek.</p>` : ''}
      <p class="muted small">${esc(KY.RHOUSE_INTRO)}</p>
      <details><summary>Bölüm I: on iki yükselen burcun tamamı ve dış görünüş tasvirleri</summary><p>${esc(KY.RISE_INTRO)}</p>${KY.RISE.map((x, i) => `<div class="avoid"><h4>${D.SIGNS[i].tr} yükselen</h4><p>${esc(x.tr)}</p><p class="muted small">${esc(KY.LOOKS[i])}</p><p class="muted small">Paragraf ${x.n}, s. ${x.p}.</p></div>`).join('')}</details>
      <details><summary>Bölüm II: yönetici gezegenlerin tamamı</summary><p>${esc(KY.RULER_INTRO)}</p>${Object.keys(KY.RULER).map(k => `<div class="avoid"><h4>${pn(k)}</h4><p>${esc(KY.RULER[k].tr)}</p><p class="muted small">Paragraf ${KY.RULER[k].n}, s. ${KY.RULER[k].p}.</p></div>`).join('')}<p class="muted small">${esc(KY.RULER_MODERN)}</p></details>
      <details><summary>Bölüm III: yönetici gezegenin on iki evdeki konumu</summary>${KY.RHOUSE.slice(1).map((x, i) => `<div class="avoid"><h4>${i + 1}. ev</h4><p>${esc(x.tr)}</p><p class="muted small">Paragraf ${x.n}, s. ${x.p}.</p></div>`).join('')}</details>
      ${Object.keys(KY.RSIGN || {}).map(k => `<details><summary>Bölüm ${{ sun: 'IV', moon: 'V', mercury: 'VI', venus: 'VII', mars: 'VIII', jupiter: 'IX', saturn: 'X' }[k]}: yönetici olarak ${pn(k)} on iki burçta</summary>${KY.RSIGN[k].map((x, i) => `<div class="avoid"><h4>${pn(k)} ${D.SIGNS[i].tr} burcunda</h4><p>${esc(x.tr)}</p><p class="muted small">Paragraf ${x.n}, s. ${x.p}.</p></div>`).join('')}</details>`).join('')}
    </section>`;
  }

  function keyCore(ch, W) {
    const KY = window.AstroKey; if (!KY || !KY.INDIV) return '';
    const P = id => ch.planets.find(p => p.id === id), si = p => A.signIdx(p.lon), pn = id => D.PLANETS[id].tr;
    const src = (c, e) => `<p class="muted small">Kaynak: Leo, The Key to Your Own Nativity, Bölüm ${c}, paragraf ${e.n}, s. ${e.p}.</p>`;
    const su = P('sun'), mo = P('moon'), me = P('mercury'), ur = P('uranus'), ne = P('neptune');
    const blk = (h, e, c, extra) => e ? `<div class="item avoid"><h3>${h}</h3><p>${esc(e.tr)}</p>${extra || ''}${src(c, e)}</div>` : '';
    const ph = (id, p, c) => p && KY.PHOUSE && KY.PHOUSE[id] ? blk(`${pn(id)} ${p.house}. evde`, KY.PHOUSE[id][p.house], c, KY.PHOUSE_NOTE && KY.PHOUSE_NOTE[id] ? `<p class="muted small">${esc(KY.PHOUSE_NOTE[id])}</p>` : '') : '';
    const all = (title, arr, lab) => `<details><summary>${title}</summary>${arr.map((x, i) => x ? `<div class="avoid"><h4>${lab(i)}</h4><p>${esc(x.tr)}</p><p class="muted small">Paragraf ${x.n}, s. ${x.p}.</p></div>` : '').join('')}</details>`;
    const SG12 = i => D.SIGNS[i].tr;
    return `<section class="card"><h2>Klasik Kaynak: Alan Leo'ya Göre Bireysellik, Kişilik ve Zihin</h2>
      <p class="muted small">Leo, The Key to Your Own Nativity, Bölüm XI–XVII'nin tam Türkçe çevirisi. Leo'ya göre Güneş <b>bireyselliği</b> (doğanın sabit temeli), Ay <b>kişiliği</b> (değişen ruh hâlleri ve duygular), Merkür ise <b>zihni</b> gösterir; burç türü, ev ise yönü anlatır.</p>
      ${blk(`Bireysellik: Güneş ${SG12(si(su))} burcunda`, KY.INDIV[si(su)], 'XIII')}
      ${blk(`Kişilik: Ay ${SG12(si(mo))} burcunda`, KY.PERS[si(mo)], 'XIV')}
      ${KY.POLAR && KY.POLAR[si(su)] ? blk(`Kutupluluk (Güneş–Ay birleşimi): Güneş ${SG12(si(su))}, Ay ${SG12(si(mo))}`, KY.POLAR[si(su)][si(mo)], 'XXXIII', '<p class="muted small">Leo\'ya göre bu, bireysellik ile kişiliğin kaynaşması, yani "gündelik insanın kendisi"dir ve horoskopun "küçük odağı" sayılır.</p>') : ''}
      ${ph('moon', mo, 'XV')}
      ${blk(`Zihin: Merkür ${SG12(si(me))} burcunda`, KY.MENTAL[si(me)], 'XVI')}
      ${ph('mercury', me, 'XVII')}
      ${ph('uranus', ur, 'XI')}
      ${ph('neptune', ne, 'XII')}
      <details><summary>Bölüm girişleri (tam çeviri)</summary><p><b>Bireysellik.</b> ${KY.INDIV_INTRO.map(esc).join(' ')}</p><p><b>Kişilik.</b> ${KY.PERS_INTRO.map(esc).join(' ')}</p><p><b>Ay'ın evleri.</b> ${esc(KY.PHOUSE_INTRO.moon)}</p><p><b>Zihin.</b> ${KY.MENTAL_INTRO.map(esc).join(' ')}</p><p><b>Merkür'ün evleri.</b> ${esc(KY.PHOUSE_INTRO.mercury)}</p><p><b>Uranüs.</b> ${esc(KY.PHOUSE_INTRO.uranus)}</p><p><b>Neptün.</b> ${esc(KY.PHOUSE_INTRO.neptune)}</p></details>
      ${all('Bölüm XIII: Güneş on iki burçta (bireysellik)', KY.INDIV, i => 'Güneş ' + SG12(i))}
      ${all('Bölüm XIV: Ay on iki burçta (kişilik)', KY.PERS, i => 'Ay ' + SG12(i))}
      ${KY.POLAR && KY.POLAR.length === 12 ? `<details><summary>Bölüm XXXIII: 144 Güneş–Ay kutupluluğu (tam çeviri)</summary>${KY.POLAR_INTRO.map(x => `<p class="muted">${esc(x)}</p>`).join('')}${KY.POLAR.map((row, i) => `<h4>Güneş ${SG12(i)}</h4>` + row.map((x, j) => `<div class="avoid"><p><b>Ay ${SG12(j)}:</b> ${esc(x.tr)}</p><p class="muted small">Paragraf ${x.n}, s. ${x.p}.</p></div>`).join('')).join('')}</details>` : ''}
      ${all('Bölüm XV: Ay on iki evde', KY.PHOUSE.moon, i => 'Ay ' + i + '. evde')}
      ${all('Bölüm XVI: Merkür on iki burçta (zihin)', KY.MENTAL, i => 'Merkür ' + SG12(i))}
      ${all('Bölüm XVII: Merkür on iki evde', KY.PHOUSE.mercury, i => 'Merkür ' + i + '. evde')}
      ${all('Bölüm XI: Uranüs on iki evde', KY.PHOUSE.uranus, i => 'Uranüs ' + i + '. evde')}
      ${all('Bölüm XII: Neptün on iki evde', KY.PHOUSE.neptune, i => 'Neptün ' + i + '. evde')}
    </section>`;
  }

  /* Leo, Key — Bölüm XIX–XXX: evlerin konuları. Kural: evde gezegen varsa o gezegen(ler); yoksa kuspteki burcun yöneticisi
     ve (varsa) burcun niteliği / üçlüsü. 7. ev: kuspe en yakın gezegen + Venüs'ün burcu. */
  function keyHouseReading(ch, h) {
    const KY = window.AstroKey, H = KY && KY.HOUSES && KY.HOUSES[h]; if (!H) return null;
    const LEO_P = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
    const cusp = ch.cusps[h - 1], cs = A.signIdx(cusp), sg = D.SIGNS[cs];
    const inH = ch.planets.filter(p => LEO_P.includes(p.id) && p.house === h);
    const out = [];
    const pn = id => D.PLANETS[id].tr;
    if (h === 7 && inH.length) {
      const near = inH.slice().sort((a, b) => Math.abs(C.norm(a.lon - cusp + 180) - 180) - Math.abs(C.norm(b.lon - cusp + 180) - 180))[0];
      out.push({ why: `${pn(near.id)} 7. evde (kuspe en yakın gezegen)`, e: H.planets[near.id] });
    } else if (inH.length) {
      inH.forEach(p => H.planets[p.id] && out.push({ why: `${pn(p.id)} ${h}. evde`, e: H.planets[p.id] }));
    } else if (h === 12) {
      out.push(cs === 4 ? { why: '12. evde gezegen yok, evin başında Aslan var (Leo\'nun kuralı: Güneş paragrafı)', e: H.planets.sun } : { why: '12. evde gezegen yok', e: H.empty });
    } else if (h === 11 && H.triplicity) {
      out.push({ why: `11. evde gezegen yok; evin başındaki ${sg.tr} burcunun üçlüsüne göre`, e: H.triplicity[sg.el] });
    } else if (h === 10 && H.quality) {
      const q = { oncu: 'cardinal', sabit: 'fixed', degisken: 'mutable' }[D.SIGNS[A.signIdx(ch.mc)].mod];
      out.push({ why: `10. evde gezegen yok; MC'deki ${D.SIGNS[A.signIdx(ch.mc)].tr} burcunun niteliğine göre`, e: H.quality[q] });
    } else {
      const r = sg.ruler; if (H.planets[r]) out.push({ why: `${h}. evde gezegen yok; evin başındaki ${sg.tr} burcunun yöneticisi ${pn(r)}`, e: H.planets[r] });
      if (H.quality) { const q = { oncu: 'cardinal', sabit: 'fixed', degisken: 'mutable' }[sg.mod]; out.push({ why: `Evin başındaki burcun niteliği (${sg.tr})`, e: H.quality[q] }); }
    }
    if (h === 2 && H.extra) {
      ['venus', 'jupiter'].forEach(id => { const p = ch.planets.find(x => x.id === id); if (p && [1, 4, 7, 10].includes(p.house)) { const e = H.extra.find(x => x.key === 'angular:' + id); if (e) out.push({ why: `${pn(id)} köşe evde (${p.house}. ev)`, e }); } });
    }
    if (h === 7 && KY.VENMAR) { const v = ch.planets.find(p => p.id === 'venus'); out.push({ why: `Venüs ${D.SIGNS[A.signIdx(v.lon)].tr} burcunda (Bölüm XXV)`, e: KY.VENMAR[A.signIdx(v.lon)], ch: 'XXV' }); }
    return { H, out: out.filter(x => x.e) };
  }
  function keyHouses(ch, W) {
    const KY = window.AstroKey; if (!KY || !KY.HOUSES) return '';
    const pn = id => D.PLANETS[id].tr;
    const blocks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(h => {
      const r = keyHouseReading(ch, h); if (!r) return '';
      const items = r.out.map(x => `<p><b class="small">${esc(x.why)}:</b> ${esc(x.e.tr)}</p><p class="muted small">Bölüm ${x.ch || r.H.ch}, paragraf ${x.e.n}, s. ${x.e.p}.</p>`).join('');
      const all = Object.keys(r.H.planets).map(k => `<div class="avoid"><h4>${pn(k)}</h4><p>${esc(r.H.planets[k].tr)}</p><p class="muted small">Paragraf ${r.H.planets[k].n}, s. ${r.H.planets[k].p}.</p></div>`).join('')
        + (r.H.quality ? Object.entries({ cardinal: 'Öncü burç', fixed: 'Sabit burç', mutable: 'Değişken burç' }).map(([k, l]) => `<div class="avoid"><h4>${l}</h4><p>${esc(r.H.quality[k].tr)}</p><p class="muted small">Paragraf ${r.H.quality[k].n}, s. ${r.H.quality[k].p}.</p></div>`).join('') : '')
        + (r.H.triplicity ? Object.entries({ ates: 'Ateş üçlüsü', toprak: 'Toprak üçlüsü', hava: 'Hava üçlüsü', su: 'Su üçlüsü' }).map(([k, l]) => `<div class="avoid"><h4>${l}</h4><p>${esc(r.H.triplicity[k].tr)}</p><p class="muted small">Paragraf ${r.H.triplicity[k].n}, s. ${r.H.triplicity[k].p}.</p></div>`).join('') : '')
        + (r.H.extra ? r.H.extra.map(x => `<div class="avoid"><h4>${x.key === 'angular:venus' ? 'Venüs köşe evde' : 'Jüpiter köşe evde'}</h4><p>${esc(x.tr)}</p><p class="muted small">Paragraf ${x.n}, s. ${x.p}.</p></div>`).join('') : '')
        + (r.H.empty ? `<div class="avoid"><h4>Evde gezegen yoksa</h4><p>${esc(r.H.empty.tr)}</p><p class="muted small">Paragraf ${r.H.empty.n}, s. ${r.H.empty.p}.</p></div>` : '')
        + (h === 7 && KY.VENMAR ? `<h4>Bölüm XXV: Venüs'ün burçlarına göre evlilik</h4><p class="muted small">${esc(KY.VENMAR_INTRO)}</p>` + KY.VENMAR.map((x, i) => `<div class="avoid"><h4>Venüs ${D.SIGNS[i].tr}</h4><p>${esc(x.tr)}</p><p class="muted small">Paragraf ${x.n}, s. ${x.p}.</p></div>`).join('') : '');
      return `<div class="item"><h3>${h}. ev — ${esc(r.H.title)}</h3>${items || '<p class="muted small">Bu ev için Leo\'nun kuralına uyan bir yorum bulunamadı.</p>'}
        <details class="small"><summary>Bölüm ${r.H.ch}: Leo'nun girişi ve bütün yorumlar</summary><p class="muted">${esc(r.H.intro)}</p>${all}</details></div>`;
    }).join('');
    return `<section class="card"><h2>Klasik Kaynak: Alan Leo'ya Göre Hayatın Konuları (Evler)</h2>
      <p class="muted small">Leo, The Key to Your Own Nativity, Bölüm XIX–XXX'un tam Türkçe çevirisi (para, yolculuk, ev, girişim ve aşk, hastalık, evlilik, kalıtlar, felsefe, meslek, dostlar, gizli işler). Leo'nun kuralı: bir konu, o evde bulunan gezegenden okunur; evde gezegen yoksa evin başındaki (kuspundaki) burcun yöneticisinden ya da burcun niteliğinden. Evlilikte kuspe en yakın gezegen ve Venüs'ün burcu da okunur. Birinci ev yukarıdaki "Yükselen ve Yönetici Gezegen" bölümündedir. Plüton Leo'nun kitabında yoktur. Leo kendisi de bu kuralların yalnızca genel eğilimleri verdiğini, tam bir yargının çok deneyim istediğini söyler.</p>
      ${blocks}</section>`;
  }

  function aspectSection(ch, W) {
    const o = W.opts;
    const cb = id => { const a = D.ASPECTS.find(x => x.id === id); return `<label class="cb"><input type="checkbox" data-asp="${id}" ${o.types.includes(id) ? 'checked' : ''}> <span style="color:${a.color}">${a.g}</span> ${a.tr.replace(/ \(.*\)/, '')} <small class="muted">${a.angle}°</small></label>`; };
    const maj = W.aspTexts.filter(t => t.major), min = W.aspTexts.filter(t => !t.major);
    const PT = window.AstroPtolemy, CAND = ['saturn', 'jupiter', 'mars', 'venus', 'mercury'];
    const classic = t => {
      if (!PT || !CAND.includes(t.a) || !CAND.includes(t.b)) return '';
      const k = CAND.indexOf(t.a) < CAND.indexOf(t.b) ? t.a + '+' + t.b : t.b + '+' + t.a; const tx = PT.PAIR[k]; if (!tx) return '';
      const PC = window.AstroPtolCalc, Zc = LAST && LAST.Z;
      let hd = null, gov = null;
      try { if (PC && Zc) { hd = [PC.honourOf(Zc, t.a), PC.honourOf(Zc, t.b)]; gov = PC.compute(LAST.ch, Zc).govs; } } catch (e) { console.error(e); }
      const nm = id => D.PLANETS[id].tr;
      if (!hd) return `<details class="small"><summary>Klasik kaynak: Ptolemaios bu iki gezegenin birleşimi hakkında ne der?</summary><p><b>İtibarlı konumda:</b> ${esc(tx[0])}</p><p><b>Karşıt konumda:</b> ${esc(tx[1])}</p></details>`;
      const ng = hd.filter(h => h.good).length, which = ng === 2 ? 0 : ng === 0 ? 1 : -1;
      const why = hd.map(h => `<b>${nm(h.id)}</b>: ${h.reasons.join(', ')} → <b>${h.good ? 'itibarlı' : 'itibarsız'}</b>`).join('<br>');
      const isGov = gov && gov.length === 2 && gov.includes(t.a) && gov.includes(t.b);
      const govNote = isGov ? 'Bu haritada bu iki gezegen gerçekten "ruhun yöneticisi"; metin doğrudan bu haritaya uygulanır.' : `Ptolemaios bu metni, iki gezegen birlikte "ruhun yöneticisi" olduğunda verir. Bu haritada ruhun yöneticisi ${gov ? gov.map(nm).join(' ve ') : '—'}; bu yüzden aşağıdaki metin karakterin tamamını değil, yalnızca bu ikisinin birleşik etkisini anlatan ikincil bir renk olarak okunmalı.`;
      const head = which === 0 ? 'Bu haritada <b>ikisi de itibarlı</b>; geçerli olan "İtibarlı konumda" metnidir:' : which === 1 ? 'Bu haritada <b>ikisi de itibarsız</b>; geçerli olan "Karşıt konumda" metnidir:' : 'Bu haritada <b>biri itibarlı, diğeri itibarsız</b>. Ptolemaios bu durumda iki yönün karışarak birlikte işlediğini söyler; aşağıdaki iki metin birlikte okunur:';
      const main = which === -1 ? `<p><b>İtibarlı yönü:</b> ${esc(tx[0])}</p><p><b>Karşıt yönü:</b> ${esc(tx[1])}</p>` : `<p>${esc(tx[which])}</p>`;
      const other = which === -1 ? '' : `<details class="small"><summary>Öbür durumun metni (bu haritaya uymuyor)</summary><p class="muted">${esc(tx[1 - which])}</p></details>`;
      return `<details class="small"><summary>Klasik kaynak: Ptolemaios bu iki gezegenin birleşimi hakkında ne der?</summary><p>${head}</p>${main}${other}<p class="muted small">Neden? ${why}<br>(Ölçüt: kendi makamında olmak, doğumun gündüz/gece hayyizine uygunluk, köşe evde olmak artı; vebal/hubût, hayyize aykırılık, düşen ev ve Güneş altında yanmak eksi.) ${govNote} Kaynak: ${esc(PT.REF)}.</p></details>`;
    };
    const KY = window.AstroKey, KCLS = { conj: 'conj', trine: 'ben', sext: 'ben', semisext: 'ben', square: 'adv', opp: 'adv', semisq: 'adv', sesqui: 'adv' };
    const KCLS_TR = { conj: 'kavuşum', ben: 'uğurlu (benefik) açı', adv: 'sıkıntılı (adverse) açı' };
    const leoKey = t => {
      if (!KY || !KY.ASP) return '';
      const k = KCLS[t.type]; if (!k) return '';
      const e = KY.ASP.find(x => ((x.a === t.a && x.b === t.b) || (x.a === t.b && x.b === t.a)) && x.k === k);
      if (!e) return '';
      const miss = e.note === 'missing95' ? `<p class="muted small">${esc(KY.MISSING_95)}</p>` : '';
      return `<details class="small leokey"><summary>Klasik kaynak: Alan Leo'ya göre (doğum haritası)</summary><p>${esc(e.tr)}</p>${miss}<p class="muted small">Leo açıları üç sınıfta yorumlar: kavuşum, uğurlu (üçgen, altmışlık, yarım altmışlık) ve sıkıntılı (kare, karşıt, yarım kare, bir buçuk kare). Bu açı Leo'nun "${KCLS_TR[k]}" sınıfına girer. Kaynak: ${esc(KY.REF)}, Bölüm XVIII, paragraf ${e.n}, s. ${e.p}.</p></details>`;
    };
    const item = t => `<div class="item avoid" id="asp-${t.a}-${t.b}-${t.type}"><h3><span style="color:${D.ASPECTS.find(x => x.id === t.type).color}">${esc(t.title)}</span></h3><p>${esc(t.body)}</p>${leoKey(t)}${classic(t)}</div>`;
    const fam = k => D.ASPECT_FAMILY[k] || '';
    return `<section class="card avoid"><h2>Açı Ayarları</h2>
        <div class="aspctl">
          <div><b class="small">Majör açılar</b><br>${ASP_IDS_MAJOR.map(cb).join('')}</div>
          <div><b class="small">Minör açılar</b><br>${ASP_IDS_MINOR.map(cb).join('')}</div>
          <div><label class="small">En fazla tolerans (orb)<select id="aspOrb">${[1, 2, 3, 4, 5, 6, 8].map(v => `<option value="${v}" ${+o.maxOrb === v ? 'selected' : ''}>${v}°</option>`).join('')}</select></label>
            <label class="small" style="margin-top:8px;display:block">Güneş ve Ay için ek tolerans<select id="aspLum">${[0, 1, 2, 3, 5].map(v => `<option value="${v}" ${+o.lumExtra === v ? 'selected' : ''}>+${v}°</option>`).join('')}</select></label>
            <label class="cb small"><input type="checkbox" id="aspNodes" ${o.nodes ? 'checked' : ''}> Ay Düğümlerinin açıları (kavuşum, kare)</label>
            <p class="muted small" style="margin:6px 0 0">Varsayılan 3°; Güneş ve Ay'ın majör açılarında +2° (toplam 5°), çünkü ışıklar gelenekte daha geniş tolerans alır. Düğüm açılarında en fazla 3°. Minör açılarda tolerans en fazla ${o.minorOrb}° tutulur. Seçimler bu tarayıcıda hatırlanır.</p>
            <button type="button" class="btn sec" id="aspReset" style="margin-top:6px;padding:4px 10px">Varsayılana dön</button></div>
        </div>
      </section>
      <section class="card avoid"><h2>Açı Türleri Ne Anlatır?</h2>
        ${D.ASPECTS.filter(a => a.major).map(a => `<p><b style="color:${a.color}">${a.g} ${a.tr}${a.ot ? ' / ' + a.ot : ''} (${a.angle}°)</b> — ${a.text}</p>`).join('')}
        <p class="muted small">${fam('uyumlu')} ${fam('gergin')}</p>
      </section>
      <section class="card" id="natAspTx"><h2>Majör Açılar</h2>
        <p class="muted small">Sıralama: tam dereceye en yakın olan en güçlü. Yaklaşan (ittisâl) açılar ayrılan (infisâl) açılardan daha etkili sayılır.</p>
        ${maj.map(item).join('') || '<p>Seçili ayarlarla majör açı bulunamadı.</p>'}
      </section>
      ${min.length ? `<section class="card"><h2>Minör Açılar</h2>
        <p class="muted small">Minör açılar 17. yüzyılda Kepler'le yaygınlaşmıştır, klasik Doğu geleneğinde yer almaz. Majör açılara göre daha ince ve arka planda çalışan etkiler olarak okunur.</p>
        ${min.map(item).join('')}</section>` : ''}
      ${keyChapter()}`;
  }
  function keyChapter() {
    const KY = window.AstroKey; if (!KY || !KY.ASP) return '';
    const PN = id => D.PLANETS[id].tr, KT = { conj: 'Kavuşum', ben: 'Uğurlu açı', adv: 'Sıkıntılı açı' };
    const ORD = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus'];
    const groups = ORD.map(a => { const L = KY.ASP.filter(e => e.a === a); if (!L.length) return ''; return `<h3>${{ sun: "Güneş'e", moon: "Ay'a", mercury: "Merkür'e", venus: "Venüs'e", mars: "Mars'a", jupiter: "Jüpiter'e", saturn: "Satürn'e", uranus: 'Uranüs ile Neptün arasındaki' }[a]} açılar</h3>` + L.map(e => `<div class="avoid"><h4>${PN(e.a)} – ${PN(e.b)}: ${KT[e.k]}</h4><p>${esc(e.tr)}</p>${e.note === 'missing95' ? `<p class="muted small">${esc(KY.MISSING_95)}</p>` : ''}<p class="muted small">Paragraf ${e.n}, s. ${e.p}.</p></div>`).join(''); }).join('');
    return `<section class="card"><h2>Klasik Kaynak: Alan Leo'ya Göre Doğum Haritasındaki Açılar</h2>
      <p class="muted small">Alan Leo'nun <i>The Key to Your Own Nativity</i> kitabının XVIII. bölümünün ("Güneş, Ay ve Gezegenlerin Konumları ve Açıları") tam Türkçe çevirisi. Metin olduğu gibi çevrildi; dönemin dili ve sert ifadeleri değiştirilmedi. Leo okura "sen" diye hitap eder. Her açının altındaki "Alan Leo'ya göre" kutusu bu bölümden gelir. Leo Plüton'u bilmiyordu; Yükselen ve MC'ye açıları bu bölümde yorumlamaz. ${esc(KY.MISSING_95)}</p>
      <details><summary>Leo'nun bölüm girişi (tam çeviri)</summary>${KY.ASP_INTRO.map(p => `<p>${esc(p)}</p>`).join('')}<p class="muted small">s. 84–85.</p></details>
      <details><summary>Bölümdeki bütün açı yorumları (${KY.ASP.length} metin)</summary>${groups}</details>
    </section>`;
  }
  /* Yoğunlaşmalar: stelyum (aynı burçta/evde 3+ gezegen), boş burçlar, yükselen ve MC */
  const EMP_BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  function emphasis(ch, nowMs) {
    const ps = ch.planets.filter(p => EMP_BODIES.includes(p.id));
    const sg = lon => Math.floor((((lon % 360) + 360) % 360) / 30);
    const bySign = {}, byHouse = {};
    ps.forEach(p => { (bySign[sg(p.lon)] = bySign[sg(p.lon)] || []).push(p.id); (byHouse[p.house] = byHouse[p.house] || []).push(p.id); });
    const signSt = Object.entries(bySign).filter(([, v]) => v.length >= 3).map(([k, v]) => ({ sign: +k, ids: v })).sort((a, b) => b.ids.length - a.ids.length);
    const houseSt = Object.entries(byHouse).filter(([, v]) => v.length >= 3).map(([k, v]) => ({ house: +k, ids: v })).sort((a, b) => b.ids.length - a.ids.length);
    const empty = D.SIGNS.map((x, i) => i).filter(i => !bySign[i]);
    const now = new Date(nowMs || Date.now());
    const slow = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].map(id => ({ id, sign: sg(C.lonOf(id, now)) }));
    signSt.forEach(st => {
      st.ruler = D.SIGNS[st.sign].ruler;
      const rp = ch.planets.find(p => p.id === st.ruler); st.rulerSign = rp ? sg(rp.lon) : null; st.rulerHouse = rp ? rp.house : null;
      st.transitIn = slow.filter(x => x.sign === st.sign).map(x => x.id);
      st.transitHard = slow.filter(x => [3, 6, 9].includes((x.sign - st.sign + 12) % 12)).map(x => ({ id: x.id, rel: (x.sign - st.sign + 12) % 12 === 6 ? 'karşı burçtan' : 'kare burçtan' }));
    });
    return { signSt, houseSt, empty, used: Object.keys(bySign).length, asc: sg(ch.asc), mc: sg(ch.mc) };
  }
  function emphasisSection(ch) {
    const E = emphasis(ch), PNm = id => D.PLANETS[id].tr, list = ids => ids.map(id => `${G(id)} ${PNm(id)}`).join(', ');
    const HA = h => (D.HOUSES[h - 1] || {}).area || '';
    const sBlk = E.signSt.map(st => { const S = D.SIGNS[st.sign]; return `<div class="item"><h3>${S.g} ${S.tr} stelyumu — ${st.ids.length} gezegen</h3>
      <p><b>${list(st.ids)}</b> aynı burçta. Bu gezegenlerin hepsi ${S.tr} burcunun tarzıyla çalışır; bu yüzden yalnızca yükselen burca bakmak yetmez, ${S.tr} burcunun nitelikleri de karakterde belirgin olur. ${esc(S.core)}</p>
      <p>Bu burcun efendisi ${G(st.ruler)} ${PNm(st.ruler)}${st.rulerSign != null ? `, haritada ${D.SIGNS[st.rulerSign].tr} burcunda ve ${st.rulerHouse}. evde` : ''}; stelyumun nasıl işlediği büyük ölçüde onun durumuna bağlıdır.</p>
      <p><b>Transitlerde:</b> ${S.tr} burcundan ya da onun karşısındaki ve kare burçlarından geçen yavaş gezegenler bu gezegenlerin hepsine birden dokunur; o dönemler hayatta daha hissedilir geçer.${st.transitIn.length ? ` <b>Şu an ${st.transitIn.map(PNm).join(' ve ')} bu burçtan geçiyor.</b>` : ''}${st.transitHard.length ? ` Şu an ${st.transitHard.map(x => `${PNm(x.id)} ${x.rel}`).join(', ')} bu gruba gergin açı yapıyor.` : ''} Ayrıntılı tarihler "Takvim" ve "Bugünkü Gökyüzü" sekmelerinde.</p></div>`; }).join('');
    const hBlk = E.houseSt.map(st => `<p><b>${st.house}. evde ${st.ids.length} gezegen</b> (${list(st.ids)}): hayatın ${HA(st.house)} alanı öne çıkar.</p>`).join('');
    return `<section class="card avoid" id="natEmp"><h2>Haritanın Yoğunlaştığı Yerler</h2>
      ${E.signSt.length ? sBlk : '<p>Bu haritada aynı burçta üç ya da daha fazla gezegen (stelyum) yok; gezegenler burçlara dağılmış.</p>'}
      ${hBlk}
      <p>Gezegenler 12 burcun <b>${E.used}</b> tanesinde. ${E.empty.length ? `Gezegen bulunmayan burçlar: ${E.empty.map(i => D.SIGNS[i].tr).join(', ')}. Bu, o burçların konularının hayatta olmadığı anlamına gelmez; yalnızca o burçlarda doğum anında gezegen yoktu.` : ''}</p>
      <p>Bunlara ek olarak <b>Yükselen ${D.SIGNS[E.asc].g} ${D.SIGNS[E.asc].tr}</b> (dışa dönük yüz, beden, hayata yaklaşım) ve <b>MC ${D.SIGNS[E.mc].g} ${D.SIGNS[E.mc].tr}</b> (haritanın tepe noktası: meslek, toplumdaki yer) burçları da haritanın tonunu belirler.</p>
      <p class="muted small">"Stelyum" modern astrolojinin terimidir (genelde aynı burçta ya da evde 3 ve üzeri gezegen; burada Güneş'ten Plüton'a 10 gezegen sayıldı, Ay düğümleri ve asteroitler hariç). Klasik gelenekte ayrı bir adı yoktur, ama bir burçta toplanan gezegenler o burcun ve efendisinin önemini artırır.</p>
    </section>`;
  }
  function patternSection(W) {
    const P = W.pats || [], T = A.PAT_TR;
    return `<section class="card avoid" id="natPat"><h2>Açı Desenleri ve Karşılıklı Ağırlamalar</h2>
      ${P.length ? P.map(x => `<div class="item"><h3>${esc(T[x.type])} <span class="muted small">${x.ids.map(id => G(id) + ' ' + D.PLANETS[id].tr).join(' · ')}</span></h3><p>${esc(x.text)}</p></div>`).join('') : '<p>Bu haritada T-kare, büyük üçgen, büyük kare, yod, uçurtma gibi belirgin bir açı deseni ya da karşılıklı ağırlama yok.</p>'}
      <p class="muted small">Desenler yukarıdaki açı ayarlarına göre (aynı toleranslarla) Güneş'ten Plüton'a 10 gezegen arasında aranır. Karşılıklı ağırlamada klasik burç yöneticileri kullanılır (ör. Kova'nın yöneticisi Satürn).</p></section>`;
  }
  /* Natal gezegen açıları: tek bakışta liste + tablo (ayrıntılı yorumlar sayfanın aşağısında) */
  function natalAspects(W) {
    const PNm = id => id === 'asc' ? 'Yükselen' : id === 'mc' ? 'MC' : D.PLANETS[id].tr;
    const lab = id => id === 'asc' ? 'AS' : id === 'mc' ? 'MC' : G(id);
    const nmc = id => id === 'asc' || id === 'mc' ? PNm(id) : `${G(id)} ${PNm(id)}`;
    const row = a => { const as = D.ASPECTS.find(x => x.id === a.type); return `<tr><td>${nmc(a.a)}</td><td style="color:${as.color}"><b>${as.g}</b> ${esc(as.tr.replace(/ \(.*\)/, ''))}</td><td>${nmc(a.b)}</td><td class="num">${a.orb.toFixed(1)}°${a.applying === true ? '<br><small class="muted">yaklaşan</small>' : a.applying === false ? '<br><small class="muted">ayrılan</small>' : ''}${a.oos ? '<br><small class="rmark">burç dışı</small>' : ''}</td><td><a href="#asp-${a.a}-${a.b}-${a.type}" aria-label="yorum">›</a></td></tr>`; };
    const maj = W.aspTexts.filter(a => a.major), min = W.aspTexts.filter(a => !a.major);
    const RENK = `<p class="muted small">Renkler: <span style="color:#2f7a5a">yeşil/mavi</span> uyumlu, <span style="color:#b23b3b">kırmızı/mor</span> gergin, <span style="color:#8a6d1f">altın</span> kavuşum, <span style="color:#7a6aa8">eflatun</span> yaratıcı (beşlik) açılar. Tablodaki sayı, tam açıdan kaç derece saptığını (tolerans) gösterir; küçük sayı daha güçlü açı demektir. Hangi açıların ve hangi toleransın gösterileceği aşağıdaki "Açı Ayarları"ndan değiştirilir.</p>`;
    return `<section class="card avoid" id="natAsp"><h2>Natal Gezegen Açıları</h2>
      <p class="muted small">Doğum anında gezegenlerin birbirleriyle yaptığı açılar (${W.aspects.length} açı, en fazla ${W.opts.maxOrb}° tolerans). Satır sonundaki › işareti, o açının ayrıntılı yorumuna (Leo ve Ptolemaios dahil) götürür.</p>
      <table class="t natasp"><thead><tr><th>Gezegen</th><th>Açı</th><th>Gezegen</th><th>Orb</th><th></th></tr></thead><tbody>
        ${maj.map(row).join('') || '<tr><td colspan="5">Majör açı yok.</td></tr>'}
        ${min.length ? `<tr><td colspan="5" class="muted small" style="padding-top:10px">Minör açılar</td></tr>${min.map(row).join('')}` : ''}
      </tbody></table>
      <h3>Açı tablosu</h3>${aspectGrid(W)}${RENK}
    </section>`;
  }
  function aspectGrid(W) {
    const ids = W.pos.filter(p => !['snode', 'node'].includes(p.id)).map(p => p.id).concat(['asc', 'mc']);
    const lab = id => id === 'asc' ? 'AS' : id === 'mc' ? 'MC' : G(id);
    const find = (a, b) => W.aspects.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a));
    let h = '<div class="gridwrap"><table class="agrid"><tbody>';
    ids.forEach((r, i) => {
      h += `<tr><th>${lab(r)}</th>`;
      for (let j = 0; j < i; j++) { const x = find(r, ids[j]); if (x) { const as = D.ASPECTS.find(y => y.id === x.type); h += `<td title="${esc(as.tr)} ${x.orb.toFixed(1)}°" style="color:${as.color}"><b>${as.g}</b><small>${x.orb.toFixed(0)}</small></td>`; } else h += '<td></td>'; }
      h += `<td class="diag">${lab(r)}</td></tr>`;
    });
    return h + '</tbody></table></div>';
  }
  function bindAspectControls() {
    const upd = () => {
      const types = [...document.querySelectorAll('[data-asp]')].filter(x => x.checked).map(x => x.dataset.asp);
      const o = Object.assign({}, A.DEFAULT_OPTS, { types, maxOrb: +$('#aspOrb').value, lumExtra: +$('#aspLum').value, nodes: $('#aspNodes').checked });
      saveAspOpts(o); rerenderWestern();
    };
    document.querySelectorAll('[data-asp]').forEach(x => x.addEventListener('change', upd));
    const sel = $('#aspOrb'); if (sel) sel.addEventListener('change', upd); ['#aspLum', '#aspNodes'].forEach(q => { const x = $(q); if (x) x.addEventListener('change', upd); });
    const rs = $('#aspReset'); if (rs) rs.addEventListener('click', () => { saveAspOpts(Object.assign({}, A.DEFAULT_OPTS)); rerenderWestern(); });
  }
  function rerenderWestern() {
    if (!LAST) return; const y = window.scrollY, q = $('#starQ') ? $('#starQ').value : '', sl = $('#starList') ? $('#starList').scrollTop : 0;
    renderWestern(LAST.ch, A.western(LAST.ch, aspOpts())); window.scrollTo(0, y);
    if (q && $('#starQ')) { $('#starQ').value = q; $('#starQ').dispatchEvent(new Event('input')); }
    if ($('#starList')) $('#starList').scrollTop = sl;
  }
  function starSection(ch, W) {
    const hits = W.starHits;
    const nm = id => id === 'asc' ? 'Yükselen' : id === 'mc' ? 'Tepe noktası (MC)' : D.PLANETS[id].tr;
    return `<section class="card"><h2>Sabit Yıldızlar</h2>
      <p class="muted small">Sabit yıldızlar gökyüzünde yerleri değişmiyormuş gibi görünen parlak yıldızlardır; aslında presesyon nedeniyle yaklaşık 72 yılda 1° kayarlar. Hem Batı hem klasik Doğu geleneğinde yalnızca sıkı kavuşumlar dikkate alınır: Güneş, Ay, Yükselen ve MC için en fazla ${String(W.opts.starOrb * 1.5).replace('.', ',')}°, diğer gezegenler için ${String(W.opts.starOrb).replace('.', ',')}°. Hangi yıldızlara bakılacağını "Noktalar ve Sabit Yıldızlar" bölümünden seçebilirsin (${W.stars.length} yıldız seçili).</p>
      ${hits.length ? hits.map(h => `<div class="item avoid"><h3>${['asc', 'mc'].includes(h.p) ? '' : G(h.p)} ${nm(h.p)} ☌ ${esc(h.star.name)}${h.star.ot !== '—' ? ' / ' + esc(h.star.ot) : ''} <span class="muted small">(${h.orb.toFixed(2)}°)</span>${h.star.royal ? ' <span class="tag pos">hükümdar yıldızı</span>' : ''}</h3><p>${h.star.text ? esc(h.star.text) + ' ' : ''}${h.star.text ? 'Bu yıldızın teması' : (h.star.mag === null ? 'Bu noktanın teması' : 'Kadir ' + h.star.mag + '. Bu yıldızın teması')}, haritanda ${nm(h.p)} ${D.PLANETS[h.p] ? `(${D.PLANETS[h.p].short})` : ''} üzerinden çalışır.</p></div>`).join('')
        : '<p>Haritanda önemli sabit yıldızlardan biriyle sıkı kavuşum yok. Bu, geleneksel olarak ne iyi ne kötü sayılır; yıldız etkisi öne çıkmayan, gezegenlerle okunan bir haritadır.</p>'}
      <details class="small" style="margin-top:8px"><summary>Doğum anındaki yıldız konumları</summary>
        <table class="t"><thead><tr><th>Yıldız</th><th>Arapça/Osmanlıca</th><th>Konum</th></tr></thead><tbody>
        ${W.stars.map(st => `<tr><td>${esc(st.name)}${st.royal ? ' ♔' : ''}</td><td>${esc(st.ot)}</td><td>${SG(A.signIdx(st.lon))} ${A.fmtDeg(st.lon)}</td></tr>`).join('')}
        </tbody></table></details>
    </section>`;
  }

  /* Etiket yerleşimi: yakın gezegenleri gruplayıp eşit aralıkla dağıtır (çember üzerinde) */
  function spreadLabels(ps, sep) {
    const n = ps.length; if (n < 2) return;
    if (n * sep > 340) sep = 340 / n;
    // en büyük boşluktan başlayarak çemberi aç
    let bi = 0, bg = -1; for (let i = 0; i < n; i++) { const g = C.norm(ps[(i + 1) % n].lon - ps[i].lon); if (g > bg) { bg = g; bi = i; } }
    const start = ps[(bi + 1) % n].lon, arr = []; for (let k = 0; k < n; k++) { const p = ps[(bi + 1 + k) % n]; arr.push({ p, x: C.norm(p.lon - start) }); }
    let groups = arr.map(a => ({ items: [a], c: a.x }));
    const lay = g => { const w = (g.items.length - 1) * sep, m = g.items.reduce((s, a) => s + a.x, 0) / g.items.length; g.c = m; g.a = m - w / 2; g.b = m + w / 2; };
    groups.forEach(lay);
    for (let it = 0; it < 200; it++) {
      let merged = false;
      for (let i = 0; i + 1 < groups.length; i++) { if (groups[i + 1].a - groups[i].b < sep) { groups[i].items = groups[i].items.concat(groups[i + 1].items); groups.splice(i + 1, 1); lay(groups[i]); merged = true; break; } }
      if (!merged) break;
    }
    groups.forEach(g => g.items.forEach((a, k) => { a.p.d = C.norm(start + g.a + k * sep); }));
  }
  function wheel(ch, W) {
    const S = 520, c = S / 2, R1 = 250, R2 = 212, R3 = 176, R4 = 110;
    const ang = lon => (180 + (lon - ch.asc)) * Math.PI / 180;
    const xy = (lon, r) => [c + r * Math.cos(ang(lon)), c - r * Math.sin(ang(lon))];
    let s = `<svg viewBox="0 0 ${S} ${S}" class="wheel" role="img" aria-label="Doğum haritası çarkı">`;
    s += `<circle cx="${c}" cy="${c}" r="${R1}" class="ring"/><circle cx="${c}" cy="${c}" r="${R2}" class="ring"/><circle cx="${c}" cy="${c}" r="${R3}" class="ring2"/><circle cx="${c}" cy="${c}" r="${R4}" class="ring2"/>`;
    const elCol = { ates: '#f4e2d4', toprak: '#e7ead3', hava: '#e6eef3', su: '#e0e6f2' };
    for (let i = 0; i < 12; i++) {
      const a0 = i * 30, a1 = a0 + 30; const [x0, y0] = xy(a0, R1), [x1, y1] = xy(a1, R1), [x2, y2] = xy(a1, R2), [x3, y3] = xy(a0, R2);
      s += `<path d="M${x0},${y0} A${R1},${R1} 0 0 0 ${x1},${y1} L${x2},${y2} A${R2},${R2} 0 0 1 ${x3},${y3}Z" fill="${elCol[D.SIGNS[i].el]}" stroke="#b9a984" stroke-width=".6"/>`;
      const [gx, gy] = xy(a0 + 15, (R1 + R2) / 2); s += `<text x="${gx}" y="${gy}" class="sg">${SG(i)}</text>`;
      for (let d = 0; d < 30; d += 5) { const [ax, ay] = xy(a0 + d, R2), [bx, by] = xy(a0 + d, R2 - (d % 10 ? 4 : 7)); s += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#9c8c66" stroke-width=".6"/>`; }
    }
    ch.cusps.forEach((cu, i) => {
      const ax = [0, 3, 6, 9].includes(i);
      const [x0, y0] = xy(cu, R2), [x1, y1] = xy(cu, ax ? 0 : R4);
      s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${ax ? '#2a3557' : '#a89c80'}" stroke-width="${ax ? 1.6 : .7}"/>`;
      const mid = cu + C.norm(ch.cusps[(i + 1) % 12] - cu) / 2; const [tx, ty] = xy(mid, R4 + 12); s += `<text x="${tx}" y="${ty}" class="hn">${i + 1}</text>`;
    });
    [['ASC', ch.asc], ['MC', ch.mc]].forEach(([t, l]) => { const [x, y] = xy(l, R4 - 14); s += `<text x="${x}" y="${y}" class="ax">${t}</text>`; });
    // açılar
    const pl = Object.fromEntries(W.pos.map(p => [p.id, p.lon]));
    W.aspects.filter(a => a.type !== 'conj' && pl[a.a] !== undefined && pl[a.b] !== undefined).forEach(a => {
      const as = D.ASPECTS.find(x => x.id === a.type); const [x0, y0] = xy(pl[a.a], R4), [x1, y1] = xy(pl[a.b], R4);
      s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${as.color}" stroke-width="${!as.major ? .6 : a.orb < 2 ? 1.3 : .7}" ${as.major ? '' : 'stroke-dasharray="3 3"'} opacity=".8"/>`;
    });
    // gezegenler (çakışma önleme)
    const ps = W.pos.filter(p => p.id !== 'snode').map(p => ({ id: p.id, lon: p.lon, d: p.lon })).sort((a, b) => a.lon - b.lon);
    spreadLabels(ps, ps.length > 22 ? 5.2 : ps.length > 16 ? 6 : 7);
    ps.forEach(p => {
      const [x, y] = xy(p.d, (R2 + R3) / 2 - 2), [lx, ly] = xy(p.lon, R2), [kx, ky] = xy(p.d, R3 + 4);
      s += `<line x1="${lx}" y1="${ly}" x2="${kx}" y2="${ky}" stroke="#7d6f52" stroke-width=".5"/>`;
      s += `<text x="${x}" y="${y}" class="pg${['sun', 'moon'].includes(p.id) ? ' lum' : ''}${D.PLANETS[p.id].ast ? ' ast' : ''}${D.PLANETS[p.id].g.length > 1 && !/[\u2600-\u26ff]/.test(D.PLANETS[p.id].g) ? ' lbl' : ''}">${G(p.id)}</text>`;
    });
    return s + '</svg>';
  }

  /* ---------- Zâyiçe ---------- */
  function squareChart(ch, Z) {
    // Ortaçağ kare zâyiçe: 1. beyt solda, 10. beyt üstte
    const S = 480, u = S / 3; let s = `<svg viewBox="0 0 ${S} ${S}" class="sq" role="img" aria-label="Kare zâyiçe">`;
    s += `<rect x="1" y="1" width="${S - 2}" height="${S - 2}" class="sqo"/><rect x="${u}" y="${u}" width="${u}" height="${u}" class="sqi"/>`;
    [[0, 0, u, u], [2 * u, 0, S, u], [0, 2 * u, u, S], [2 * u, 2 * u, S, S]].forEach(([x0, y0, x1, y1], k) => {
      const diag = k === 0 || k === 3 ? [x0, y0, x1, y1] : [x1, y0, x0, y1];
      s += `<line x1="${diag[0]}" y1="${diag[1]}" x2="${diag[2]}" y2="${diag[3]}" class="sql"/>`;
    });
    [[u, 0, u, S], [2 * u, 0, 2 * u, S], [0, u, S, u], [0, 2 * u, S, 2 * u]].forEach(([a, b, c2, d]) => { s += `<line x1="${a}" y1="${b}" x2="${c2}" y2="${d}" class="sql"/>`; });
    // her beytin içerik merkezi
    const cen = { 1: [u / 2, 1.5 * u], 2: [u * .33, u * 2.36], 3: [u * .67, u * 2.7], 4: [1.5 * u, 2.5 * u], 5: [u * 2.33, u * 2.7], 6: [u * 2.67, u * 2.36],
      7: [2.5 * u, 1.5 * u], 8: [u * 2.67, u * .7], 9: [u * 2.33, u * .36], 10: [1.5 * u, u / 2], 11: [u * .67, u * .36], 12: [u * .33, u * .7] };
    const byH = {}; ch.planets.forEach(p => { if (D.CLASSICAL.includes(p.id) || p.id === 'node' || p.id === 'snode') (byH[p.house] = byH[p.house] || []).push(p); });
    for (let h = 1; h <= 12; h++) {
      const [x, y] = cen[h]; const cu = ch.cusps[h - 1]; const small = ![1, 4, 7, 10].includes(h);
      s += `<text x="${x}" y="${y - (small ? 24 : 30)}" class="sqh">${h}</text>`;
      s += `<text x="${x}" y="${y - (small ? 11 : 14)}" class="sqc">${SG(A.signIdx(cu))} ${A.fmtDeg(cu, false)}</text>`;
      const toks = (byH[h] || []).map(p => `${G(p.id)}${Math.floor(A.inSign(p.lon))}°`);
      const per = small ? 2 : 3;
      for (let k = 0; k * per < toks.length; k++) {
        s += `<text x="${x}" y="${y + (small ? 4 : 8) + k * (small ? 13 : 16)}" class="sqp${small ? ' s' : ''}">${toks.slice(k * per, k * per + per).join('  ')}</text>`;
      }
    }
    const i = ch.input;
    s += `<text x="${S / 2}" y="${u + 34}" class="sqt">ZÂYİÇE</text><text x="${S / 2}" y="${u + 60}" class="sqs">${esc(i.name || '')}</text>`;
    s += `<text x="${S / 2}" y="${u + 82}" class="sqs">${String(i.day).padStart(2, '0')}.${String(i.month).padStart(2, '0')}.${i.year}  ${String(i.hour).padStart(2, '0')}:${String(i.minute).padStart(2, '0')}</text>`;
    s += `<text x="${S / 2}" y="${u + 104}" class="sqs">${esc(i.city || '')}</text>`;
    s += `<text x="${S / 2}" y="${u + 130}" class="sqs">${Z.isDay ? 'Nehârî (gündüz)' : 'Leylî (gece)'} doğum</text>`;
    return s + '</svg>';
  }

  function renderZayice(ch, W, Z) {
    const dname = { dom: 'Hâne', exalt: 'Şeref', trip: 'Müselles', term: 'Hadd', face: 'Vech', det: 'Vebâl', fall: 'Hubût', peregrine: 'Garîb' };
    const rows = Z.planets.map(p => `<tr><td>${G(p.id)} ${D.PLANETS[p.id].ot}<br><small class="muted">${D.PLANETS[p.id].tr}</small></td>
      <td>${D.SIGNS[A.signIdx(p.lon)].ot} ${A.fmtDeg(p.lon, false)}</td><td>${p.house}</td>
      <td>${p.states.map(s => `<span class="tag ${['det', 'fall'].includes(s) ? 'neg' : s === 'peregrine' ? '' : 'pos'}">${dname[s]}</span>`).join(' ')}</td>
      <td class="num ${p.dg.score > 0 ? 'pos' : p.dg.score < 0 ? 'neg' : ''}">${p.dg.score > 0 ? '+' : ''}${p.dg.score}</td>
      <td><small>${D.NATURE[p.id].k}${p.combust ? '<br>' + p.combust : ''}${p.retro ? '<br>rücû' : ''}</small></td></tr>`).join('');
    const m = D.MANSIONS[Z.mansion];
    const lordP = Z.planets.find(p => p.id === Z.lord);
    const fard = Z.fardar.map(f => {
      const cur = Z.curF === f;
      return `<tr class="${cur ? 'cur' : ''}"><td>${G(f.id)} ${D.PLANETS[f.id].ot}</td><td>${f.yrs} yıl</td><td>${fmtDate(f.start)} – ${fmtDate(f.end)}</td><td>${cur ? 'Şu anki dönem' : ''}</td></tr>` +
        (cur && f.subs.length ? `<tr class="cur"><td colspan="4"><small>Alt dönemler: ${f.subs.map(s => `${Z.curSub === s ? '<b>' : ''}${D.PLANETS[s.id].ot} (${new Date(s.start).getFullYear()}–${new Date(s.end).getFullYear()})${Z.curSub === s ? '</b>' : ''}`).join(' · ')}</small></td></tr>` : '');
    }).join('');
    const ageNow = ((Date.now() - ch.utc.getTime()) / (365.2422 * 86400000));
    $('#p-zayice').innerHTML = `
      <section class="card"><h2>Zâyiçe — Klasik Doğu Haritası</h2>
        <p class="muted small">Osmanlı müneccimlerinin ve onların dayandığı Arapça/Farsça kaynakların (Bîrûnî, Ebû Ma'şer vb.) kullandığı kavramlarla hazırlanmıştır. Yalnızca çıplak gözle görülen yedi seyyâre kullanılır.</p>
        <div class="two"><div>${squareChart(ch, Z)}</div>
        <div><table class="t"><thead><tr><th>Seyyâre</th><th>Burç</th><th>Beyt</th><th>Makam</th><th>Puan</th><th>Hâl</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="muted small">Makam puanı (klasik usul): Hâne +5, Şeref +4, Müselles +3, Hadd +2, Vech +1, Vebâl −5, Hubût −4.</p></div></div>
      </section>
      ${(() => { try { return ptolemySection(ch, Z); } catch (e) { console.error(e); return ''; } })()}
      <section class="card avoid"><h2>Hayyiz: Gündüz mü Gece mi?</h2>
        <p>Doğum <b>${Z.isDay ? 'nehârî (gündüz)' : 'leylî (gece)'}</b>. Klasik gelenekte gezegenler gündüz ve gece "takımlarına" ayrılır. Bu haritada en faydalı sayılan gezegen <b>${D.PLANETS[Z.sectBenefic].ot}</b> (${D.PLANETS[Z.sectBenefic].tr}), en zorlayıcı sayılan gezegen <b>${D.PLANETS[Z.contraryMalefic].ot}</b> (${D.PLANETS[Z.contraryMalefic].tr}) olur. Takımına uygun düşen uğursuz gezegen ${D.PLANETS[Z.sectMalefic].ot} ise daha ölçülü tesir eder.</p>
      </section>
      <section class="card avoid"><h2>Tâli' ve Sâhib-i Tâli'</h2>
        <p>Tâli' (doğu ufkundan yükselen burç): <b>${D.SIGNS[W.ascSign].ot}</b> (${D.SIGNS[W.ascSign].tr}) ${A.fmtDeg(ch.asc, false)}. Bu burcun sahibi <b>${D.PLANETS[Z.lord].ot}</b>, haritanın "sâhib-i tâli'"sidir; kişinin genel hâli ve gidişatı onun durumundan okunurdu.</p>
        <p>${D.PLANETS[Z.lord].ot} bu haritada ${D.SIGNS[A.signIdx(lordP.lon)].ot} burcunda, ${lordP.house}. beytte ve makam puanı <b>${lordP.dg.score > 0 ? '+' : ''}${lordP.dg.score}</b>. ${lordP.dg.score >= 4 ? 'Güçlü bir sâhib-i tâli\': klasik okumada işlerin genel olarak kolay ve sağlam yürüdüğüne işaret sayılır.' : lordP.dg.score <= -4 ? 'Zayıf düşmüş bir sâhib-i tâli\': klasik okumada hayatın emekle ve dolambaçlı yollarla ilerlediğine işaret sayılır.' : 'Orta hâlde bir sâhib-i tâli\': kuvveti büyük ölçüde bulunduğu beyt ve aldığı nazarlarla belirlenir.'}</p>
      </section>
      <section class="card"><h2>Seyyârelerin Hâlleri</h2>
        ${Z.ptexts.map(t => `<div class="item avoid"><h3>${G(t.id)} ${esc(t.title)}</h3><p>${esc(t.body)}</p></div>`).join('')}
      </section>
      <section class="card"><h2>Sehimler (Arap Noktaları)</h2>
        <p class="muted small">Sehim (çoğulu sihâm), iki gök noktası arasındaki mesafenin Tâli'den itibaren ölçülmesiyle bulunan hesaplanmış noktalardır. Bîrûnî et-Tefhîm'de bunlardan çok sayıda sayar. Aşağıdakiler Helenistik "Hermetik sehimler" ile Arap geleneğinden ölüm sehmidir. ${Z.isDay ? 'Gündüz doğumu olduğu için formüller gündüz usulüyle' : 'Gece doğumu olduğu için formüller gece usulüyle (ters çevrilerek)'} hesaplandı.</p>
        <table class="t"><thead><tr><th>Sehim</th><th>Konum</th><th>Beyt</th></tr></thead><tbody>
        ${D.LOTS.map(l => { const v = Z.lots[l.id]; const h = C.houseOf(v, ch.cusps); return `<tr><td><b>${l.tr}</b><br><small class="muted">${l.en}</small></td><td>${SG(A.signIdx(v))} ${A.fmtDeg(v)}</td><td>${h}</td></tr>`; }).join('')}
        </tbody></table>
        ${D.LOTS.map(l => { const v = Z.lots[l.id]; const h = C.houseOf(v, ch.cusps); const lord = D.SIGNS[A.signIdx(v)].ruler; return `<div class="item avoid"><h3>${l.tr} — ${l.en}</h3><p>${l.text} Bu haritada ${D.SIGNS[A.signIdx(v)].ot} (${D.SIGNS[A.signIdx(v)].tr}) burcunda, ${h}. beytte; ${D.HOUSES[h - 1].area} konularıyla ilişkili. Burcun sahibi ${D.PLANETS[lord].ot} (${D.PLANETS[lord].tr}); onun durumu bu sehmin nasıl çalıştığını gösterir.</p></div>`; }).join('')}
      </section>
      <section class="card avoid"><h2>Menâzil-i Kamer: Ay'ın Konağı</h2>
        <p>Ay doğum anında 28 konaktan <b>${Z.mansion + 1}. menzil olan ${m[0]}</b>'da bulunuyordu (anlamı: ${m[1]}). Eski Arap gökbiliminde Ay her gece bu konaklardan birine "konar"; menziller hem takvim hem de ihtiyârât (uygun vakit seçimi) için kullanılırdı.</p>
      </section>
      <section class="card avoid"><h2>Gezegen Günü ve Saati</h2>
        ${Z.planetDay ? `<p>Gezegen saatleri hesabında gün, güneşin doğuşuyla başlar. ${Z.planetDay.beforeSunrise ? `Doğum takvimde <b>${Z.planetDay.calWeekday}</b> günü, ama güneş doğmadan önce olduğu için ${Z.planetDay.weekday} gününün gece saatlerine düşer; bu yüzden gezegen günü <b>${D.PLANETS[Z.planetDay.ruler].ot}</b> günüdür. (Halk dilinde ve hicrî takvimde gün akşam ezanıyla başladığından bu saatlere "${Z.planetDay.calWeekday} gecesi" de denir; ikisi aynı ânı anlatır.)` : `Doğum, <b>${Z.planetDay.weekday}</b> gününe, yani <b>${D.PLANETS[Z.planetDay.ruler].ot}</b> gününe düşer`}${Z.planetHour ? `; gün ve gece on ikişer eşit saate bölündüğünde doğum <b>${Z.hourNo > 12 ? 'gecenin ' + (Z.hourNo - 12) : 'gündüzün ' + Z.hourNo}. saatine</b> rastlar. Bu saatin sahibi <b>${D.PLANETS[Z.planetHour].ot}</b>'dir.` : '.'} Osmanlı saatnâmelerinde ve "eşref saat" anlayışında bu gezegen saatleri esas alınırdı.</p>` : '<p>Bu enlemde güneşin doğuş ve batışı hesaplanamadı.</p>'}
      </section>
      <section class="card avoid"><h2>Fardâr: Hayatın Gezegen Dönemleri</h2>
        <p class="muted small">İran kökenli bu usulde hayat, ${Z.isDay ? 'gündüz doğumunda Şems\'ten' : 'gece doğumunda Kamer\'den'} başlayarak sırayla gezegenlerin yönettiği dönemlere ayrılır (toplam 75 yıl). Her gezegen dönemi yedi alt döneme bölünür. Şu an yaklaşık ${Math.floor(ageNow)} yaşındasın.</p>
        <table class="t"><thead><tr><th>Dönem sahibi</th><th>Süre</th><th>Tarihler</th><th></th></tr></thead><tbody>${fard}</tbody></table>
        ${Z.curF ? `<p>Şu an <b>${D.PLANETS[Z.curF.id].ot}</b> fardârındasın${Z.curSub ? `, alt dönem <b>${D.PLANETS[Z.curSub.id].ot}</b>` : ''}. Klasik okumada bu dönemde ${D.PLANETS[Z.curF.id].short} konuları öne çıkar${Z.curSub && Z.curSub.id !== Z.curF.id ? `; alt dönem ${D.PLANETS[Z.curSub.id].short} temasını ekler` : ''}.</p>` : ''}
      </section>`;
  }

  /* ---------- Ptolemaios: Ruhun Niteliği ---------- */
  function ptolemySection(ch, Z) {
    const PT = window.AstroPtolemy, R = window.AstroPtolCalc.compute(ch, Z);
    const nm = id => `${D.PLANETS[id].ot} (${D.PLANETS[id].tr})`;
    const nGood = R.hon.filter(h => h.good).length, mixed = nGood > 0 && nGood < R.hon.length, good = nGood === R.hon.length;
    const block = (txt, active, label) => `<div class="ptq ${active || mixed ? 'on' : 'off'}"><div class="ptl">${label}${mixed ? ' — <b>kısmen uyuyor</b> (yöneticilerden biri onurlu, diğeri değil; Ptolemaios bu durumda etkilerin karışarak birlikte çalıştığını söyler)' : active ? ' — <b>bu haritaya uyan</b>' : ''}</div>${esc(txt)}</div>`;
    let main = '';
    if (R.pairKey && PT.PAIR[R.pairKey]) {
      const [g, b] = PT.PAIR[R.pairKey];
      main = block(g, good, 'İtibarlı (onurlu) konumda') + block(b, !good, 'Karşıt (itibarsız) konumda');
    } else {
      const [g, b] = PT.SINGLE[R.govs[0]];
      main = block(g, good, 'İtibarlı (onurlu) konumda') + block(b, !good, 'Karşıt (itibarsız) konumda');
    }
    const ST = { oncu: 'oncu', sabit: 'sabit', degisken: 'degisken' };
    const mSt = D.SIGNS[R.mercSign].mod, lSt = D.SIGNS[R.moonSign].mod;
    const rowsT = R.rows.map(r => `<tr class="${R.govs.includes(r.id) ? 'cur' : ''}"><td>${G(r.id)} ${nm(r.id)}</td><td class="num">${r.atMerc}</td><td class="num">${r.atMoon}</td><td>${r.cfgMerc ? '✓' : ''}</td><td>${r.cfgMoon ? '✓' : ''}</td><td>${r.moonSep ? 'ayrılış' : ''}${r.moonSep && r.moonApp ? ', ' : ''}${r.moonApp ? 'yaklaşma' : ''}</td><td class="num"><b>${r.score}</b></td></tr>`).join('');
    const ang = a => ({ 0: 'kavuşum', 60: 'altmışlık', 90: 'kare', 120: 'üçgen', 180: 'karşıt' }[a]);
    return `<section class="card"><h2>Ruhun Niteliği — Ptolemaios'a Göre</h2>
      <p class="muted small">Kaynak: ${esc(PT.REF)}. Robbins'in İngilizce çevirisinden Türkçeye tam çeviridir; ifadeler kaynakta olduğu gibidir, yumuşatılmamıştır.</p>
      <p>Ptolemaios ruhun niteliğini her gezegenden ayrı ayrı okumaz: Akıl ve zihin <b>Merkür</b>'den, duyusal ve akıl dışı yan <b>Ay</b>'dan ve Ay'ın ayrıldığı ve yaklaştığı gezegenlerden okunur. Bu ikisine <b>hâkim olan</b> gezegen (ya da gezegenler) "ruhun yöneticisi" olur ve karakteri o belirler.</p>
      <h3>Bu haritada ruhun yöneticisi: ${R.govs.map(nm).join(' ve ')}</h3>
      ${main}
      <div class="ptwhy"><b>Neden bu gezegen?</b> Doğum anında Ay ${R.sa.sep ? `${R.sa.sep.h} saat önce ${nm(R.sa.sep.id)} ile ${ang(R.sa.sep.ang)} görünüşünden ayrılmıştı` : 'yakın zamanda bir gezegenden ayrılmamıştı'} ve ${R.sa.app ? `${R.sa.app.h} saat sonra ${nm(R.sa.app.id)} ile ${ang(R.sa.app.ang)} görünüşüne yaklaşacaktı` : 'yakın zamanda bir gezegene yaklaşmıyordu'}. Merkür ${D.SIGNS[R.mercSign].ot} (${D.SIGNS[R.mercSign].tr}), Ay ${D.SIGNS[R.moonSign].ot} (${D.SIGNS[R.moonSign].tr}) burcunda.
        <table class="t" style="margin-top:6px"><thead><tr><th>Aday</th><th>Merkür'ün yerinde makam</th><th>Ay'ın yerinde makam</th><th>Merkür'le görünüş</th><th>Ay'la görünüş</th><th>Ay'ın ayrılış/yaklaşması</th><th>Toplam</th></tr></thead><tbody>${rowsT}</tbody></table>
        <p class="muted small">Ptolemaios hâkimiyetin hangi ölçütlerle tartılacağını sayar (makam sahipliği, Merkür'le görünüş, Ay'ın ayrılış ve yaklaşmasını tutmak) ama sayısal bir puanlama vermez. Buradaki puanlar uygulamanın tartımıdır: makam (hâne 5, şeref 4, müselles 3, hadd 2), Merkür'le görünüş 3, Ay'la görünüş 2, Ay'ın ayrılışı/yaklaşması 3'er. Görünüşler Ptolemaios'taki gibi burçtan burca sayılmıştır. İkinci aday birincinin en az dörtte üçü kadar puan aldıysa ikisi birlikte "birleşmiş" sayılır.</p>
        <p class="muted small"><b>Onurlu mu?</b> ${R.hon.map(h => `${nm(h.id)}: ${h.reasons.join(', ')} → ${h.good ? 'onurlu (itibarlı)' : 'onursuz (itibarsız)'}`).join('; ')}. (Ptolemaios "evrene ve köşelere göre itibarlı konum" der; burada makam, hayyiz, köşe beyt ve yanma birlikte tartılmıştır.)</p>
      </div>
      <h3>Burçların katkısı</h3>
      <p><b>Merkür'ün burcu (${D.SIGNS[R.mercSign].tr}, ${D.MODES[mSt].tr.toLocaleLowerCase('tr')}):</b> ${esc(PT.SIGN_TYPES[ST[mSt]])}</p>
      ${lSt !== mSt ? `<p><b>Ay'ın burcu (${D.SIGNS[R.moonSign].tr}, ${D.MODES[lSt].tr.toLocaleLowerCase('tr')}):</b> ${esc(PT.SIGN_TYPES[ST[lSt]])}</p>` : `<p class="muted small">Ay da aynı türden bir burçta (${D.SIGNS[R.moonSign].tr}).</p>`}
      <h3>Ay'ın ve Güneş'in katkısı</h3>
      <p>Ptolemaios'a göre Ay'ın kendi hâli de karaktere katkıda bulunur. Bu haritada: ${R.moonCond.map(i => `<b>${esc(i === 0 ? 'kuzey ya da güney sınırının dönemecinde: daha fazla çok yönlülük, çaresi tükenmezlik ve değişme yeteneği' : i === 1 ? 'düğümlerde: daha fazla keskinlik, faaliyet ve heyecanlılık' : i === 2 ? 'ışığı artarken: daha büyük doğal yetenekler, ün, sağlamlık ve açık sözlülük' : 'ışığı azalırken: daha fazla uyuşukluk ve donukluk, daha az amaç kararlılığı, daha fazla temkin, daha az ün')}</b>`).join('; ')}. <span class="muted small">(Bu haritada Ay'ın enlemi ${R.moonLat.toFixed(1)}°, ${R.phase < 180 ? 'ışığı artıyor' : 'ışığı azalıyor'}.)</span></p>
      <p>${R.sunFam ? `Güneş ruhun yöneticisiyle görünüş içinde. Ptolemaios'a göre ${mixed ? 'yönetici onurlu konumdaysa' : ''} ${esc((good || mixed ? PT.SUN[0] : PT.SUN[1]).replace(/^ama /, '').replace(/,$/, '.'))}${mixed ? ' Yönetici ters konumdaysa ise ' + esc(PT.SUN[1].replace(/^ama /, '')) : ''}` : 'Güneş ruhun yöneticisiyle görünüş içinde değil; Ptolemaios\'un Güneş paragrafı bu haritaya uygulanmaz.'}</p>
      <details style="margin-top:10px"><summary>Ptolemaios'un yöntem bölümünün tam çevirisi</summary>${PT.METHOD.map(p => `<p>${esc(p)}</p>`).join('')}<p>${esc(PT.MOON.join(' '))}</p><p>${esc(PT.SUN.join(' '))}</p></details>
      <details><summary>Bölümdeki bütün tekil ve çift yorumlar (15 metin)</summary>
        ${Object.entries(PT.SINGLE).map(([k, [g, b]]) => `<div class="item"><h3>${nm(k)} tek başına</h3><p><b>İtibarlı:</b> ${esc(g)}</p><p><b>Karşıt:</b> ${esc(b)}</p></div>`).join('')}
        ${Object.entries(PT.PAIR).map(([k, [g, b]]) => `<div class="item"><h3>${k.split('+').map(nm).join(' + ')}</h3><p><b>İtibarlı:</b> ${esc(g)}</p><p><b>Karşıt:</b> ${esc(b)}</p></div>`).join('')}
      </details>
    </section>`;
  }

  /* ---------- Karşılaştırma ---------- */
  function renderCompare(ch, W, Z, K, X) {
    $('#p-karsilastirma').innerHTML = `
      <section class="card avoid"><h2>İki Gelenek Yan Yana</h2>
        <table class="t cmp"><thead><tr><th></th><th>Batı (modern)</th><th>Zâyiçe (klasik Doğu)</th><th></th></tr></thead><tbody>
        ${K.rows.map(r => `<tr><td><b>${r.k}</b></td><td>${esc(r.w)}</td><td>${esc(r.z)}</td><td>${r.same === true ? '<span class="tag pos">örtüşüyor</span>' : r.same === false ? '<span class="tag neg">ayrışıyor</span>' : ''}</td></tr>`).join('')}
        </tbody></table>
      </section>
      <section class="card avoid"><h2>Değerlendirme</h2>${K.notes.map(n => `<p>${esc(n)}</p>`).join('')}
        </section>${X ? yearCompare(ch, Z, X) : ''}
      <section class="card avoid"><p class="muted small">Sonraki aşamalarda bu tabloya Hint geleneği (Jyotish) ve yıldızname de eklenecek.</p></section>`;
  }
  function yearCompare(ch, Z, X) {
    const now = Date.now();
    const act = X.tr.filter(e => e.active).sort((a, b) => b.weight - a.weight)[0];
    const PN = id => id === 'asc' ? 'Yükselen' : id === 'mc' ? 'MC' : D.PLANETS[id].tr;
    const srAsc = A.signIdx(X.sr.chart.asc);
    return `<section class="card avoid"><h2>Bu Yılın Göstergeleri</h2>
      <p class="muted small">Doğum haritası sabittir; aşağıdakiler ise bu yıla özgü zaman teknikleridir. Her gelenek "bu yıl neyin öne çıktığı" sorusuna kendi yöntemiyle cevap verir.</p>
      <table class="t cmp"><thead><tr><th>Yöntem</th><th>Gelenek</th><th>Bu yıl öne çıkan</th></tr></thead><tbody>
      <tr><td><b>En güçlü aktif transit</b></td><td>Batı</td><td>${act ? `${D.PLANETS[act.t].tr} ${D.ASPECTS.find(x => x.id === act.type).g} doğum ${PN(act.n)} → ${D.PLANETS[act.n] ? D.PLANETS[act.n].short : (act.n === 'asc' ? 'kişilik ve beden' : 'kariyer ve konum')}` : 'belirgin transit yok'}</td></tr>
      <tr><td><b>Tahvîl-i sâl tâli'i</b></td><td>Klasik Doğu</td><td>${D.SIGNS[srAsc].ot} (${D.SIGNS[srAsc].tr}) → doğum haritanın ${C.houseOf(X.sr.chart.asc, ch.cusps)}. evi: ${D.HOUSES[C.houseOf(X.sr.chart.asc, ch.cusps) - 1].area}</td></tr>
      <tr><td><b>İntihâ ve yılın sahibi</b></td><td>Klasik Doğu</td><td>${X.prof.house}. beyt (${D.HOUSES[X.prof.house - 1].area}); sâhib-i sâl ${D.PLANETS[X.prof.lord].ot}</td></tr>
      ${X.prog ? `<tr><td><b>İlerletilmiş Ay</b></td><td>Batı (progresyon)</td><td>${D.SIGNS[A.signIdx(X.prog.pc.planets[1].lon)].tr} burcunda, doğum haritanın ${X.prog.pc.planets[1].natalHouse}. evinde → ${D.HOUSES[X.prog.pc.planets[1].natalHouse - 1].area}; ${window.AstroProg.PHASES[X.prog.pc.phase][0].toLocaleLowerCase('tr')}</td></tr>` : ''}
      <tr><td><b>Fardâr dönemi</b></td><td>Klasik Doğu (İran)</td><td>${Z.curF ? D.PLANETS[Z.curF.id].ot + (Z.curSub ? ' / ' + D.PLANETS[Z.curSub.id].ot : '') + ' → ' + D.PLANETS[Z.curF.id].short : '—'}</td></tr>
      </tbody></table>
      ${(() => { const ids = [act && act.t, act && act.n, X.prof.lord, Z.curF && Z.curF.id, Z.curSub && Z.curSub.id].filter(Boolean); const cnt = {}; ids.forEach(i => cnt[i] = (cnt[i] || 0) + 1); const top = Object.entries(cnt).filter(([, v]) => v > 1).map(([k]) => k); return top.length ? `<p>Birden fazla yöntemde aynı gezegen öne çıkıyor: <b>${top.map(i => D.PLANETS[i] ? D.PLANETS[i].tr : PN(i)).join(', ')}</b>. Farklı tekniklerin aynı gezegende buluşması, geleneksel okumada o gezegenin temalarının bu yıl özellikle belirgin olacağına işaret sayılır.</p>` : '<p>Bu yıl farklı yöntemler farklı gezegenleri öne çıkarıyor; ortak bir vurgu yok.</p>'; })()}
    </section>`;
  }

  window.AstroApp = Object.assign(window.AstroApp || {}, { keyHouseReading, emphasis, wheel });
  document.addEventListener('DOMContentLoaded', initForm);
})();
