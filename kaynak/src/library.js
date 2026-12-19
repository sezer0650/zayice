/* Kitaplığım: kullanıcının KENDİ PDF kitapları. Global: AstroLib
   Kitaplar uygulamaya gömülü DEĞİLDİR. Kullanıcı kendi dosyalarını bir kez seçer; dosyalar yalnızca bu cihazın tarayıcı
   deposunda (IndexedDB) kalır, hiçbir yere gönderilmez. Uygulamada yalnızca hangi konunun hangi sayfada olduğu (AstroLibIdx)
   bulunur; sayfa, gömülü pdf.js görüntüleyicisiyle telefonda da açılır. */
(function (root) {
  const IDX = root.AstroLibIdx || [];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SHORT = { celik1994: 'Çelik', ilhan2004: 'İlhan', tompkins: 'Tompkins', arroyo: 'Arroyo', marks: 'T. Marks', soysal: 'Soysal', forrest: 'Forrest', kirkoglu: 'Kırkoğlu', tanrisal: 'Tanrısal Düzen', yildiz: 'Sabit Yıldızlar', solarfire: 'Solar Fire', kavram: 'Anahtar Kavramlar' };
  const DB = 'zayice_kitaplik', ST = 'pdf';
  let HAVE = new Set(), READY = null;
  const byId = id => IDX.find(b => b.id === id);

  function idb() { return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async function tx(mode, fn) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(ST, mode), s = t.objectStore(ST); let out; const q = fn(s); if (q) q.onsuccess = () => { out = q.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); }
  const getBlob = id => tx('readonly', s => s.get(id));
  const putBlob = (id, b) => tx('readwrite', s => s.put(b, id));
  const delBlob = id => tx('readwrite', s => s.delete(id));
  const allKeys = () => tx('readonly', s => s.getAllKeys());
  async function refresh() { try { HAVE = new Set(await allKeys()); } catch (e) { HAVE = new Set(); } return HAVE; }
  function ready() { if (!READY) READY = root.indexedDB ? refresh() : Promise.resolve(HAVE); return READY; }

  /* ---------- Sayfa görüntüleyici (pdf.js) ---------- */
  let V = null, DOCS = {};
  function lib() {
    const L = root.pdfjsLib; if (!L) return null;
    if (!L.GlobalWorkerOptions.workerSrc) {
      const src = document.getElementById('pdfWorkerSrc');
      if (src) L.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([src.textContent], { type: 'text/javascript' }));
    }
    return L;
  }
  function viewer() {
    if (V) return V;
    const el = document.createElement('div'); el.id = 'pdfView'; el.hidden = true;
    el.innerHTML = `<div class="pvbar"><button type="button" class="pvx" aria-label="Kapat">✕</button><b class="pvt"></b>
      <span class="pvnav"><button type="button" class="pvp" aria-label="Önceki sayfa">‹</button><span class="pvn"></span><button type="button" class="pvq" aria-label="Sonraki sayfa">›</button></span>
      <button type="button" class="pvz" aria-label="Yakınlaştır">＋</button></div><div class="pvbody"><canvas></canvas><p class="pvmsg muted small"></p></div>`;
    document.body.appendChild(el);
    V = { el, id: null, page: 1, zoom: 1, n: 0 };
    el.querySelector('.pvx').onclick = () => { if (history.state && history.state.pdfView) history.back(); else close(); };
    el.querySelector('.pvp').onclick = () => go(V.page - 1);
    el.querySelector('.pvq').onclick = () => go(V.page + 1);
    el.querySelector('.pvz').onclick = () => { V.zoom = V.zoom >= 2 ? 1 : V.zoom + 0.5; el.querySelector('.pvz').textContent = V.zoom >= 2 ? '－' : '＋'; draw(); };
    let sx = 0, sy = 0, t0 = 0;
    const body = el.querySelector('.pvbody');
    body.addEventListener('touchstart', e => { if (e.touches.length !== 1) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; t0 = Date.now(); }, { passive: true });
    body.addEventListener('touchend', e => {
      if (V.zoom > 1) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Date.now() - t0 < 800 && Math.abs(dx) > 70 && Math.abs(dx) > 1.8 * Math.abs(dy)) go(V.page + (dx < 0 ? 1 : -1));
    }, { passive: true });
    return V;
  }
  function close() { if (V) { V.el.hidden = true; document.documentElement.classList.remove('pvopen'); } }
  async function doc(id) {
    if (DOCS[id]) return DOCS[id];
    const L = lib(); if (!L) throw new Error('PDF görüntüleyici yüklenemedi');
    const b = await getBlob(id); if (!b) throw new Error('Bu kitabın PDF dosyası bu cihazda yok. Kitaplık sekmesinden ekle.');
    const data = new Uint8Array(await b.arrayBuffer());
    DOCS[id] = await L.getDocument({ data, isEvalSupported: false }).promise;
    return DOCS[id];
  }
  let drawing = Promise.resolve();
  function draw() {
    drawing = drawing.then(async () => {
      const msg = V.el.querySelector('.pvmsg'), cv = V.el.querySelector('canvas');
      try {
        const d = await doc(V.id); V.n = d.numPages; V.page = Math.max(1, Math.min(V.n, V.page));
        V.el.querySelector('.pvn').textContent = `${V.page} / ${V.n}`;
        const pg = await d.getPage(V.page), w = Math.min(V.el.clientWidth || 400, 900) - 8;
        const vp1 = pg.getViewport({ scale: 1 }), sc = (w / vp1.width) * V.zoom, dpr = Math.min(root.devicePixelRatio || 1, 2.5);
        const vp = pg.getViewport({ scale: sc * dpr });
        cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height); cv.style.width = Math.floor(vp.width / dpr) + 'px'; cv.style.height = Math.floor(vp.height / dpr) + 'px';
        await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        msg.textContent = '';
      } catch (e) { msg.textContent = e.message; }
    });
    return drawing;
  }
  function go(p) { if (!V || p < 1 || (V.n && p > V.n)) return; V.page = p; V.el.querySelector('.pvbody').scrollTop = 0; draw(); }
  function open(id, page) {
    const v = viewer(), b = byId(id);
    v.id = id; v.page = +page || 1; v.zoom = 1; v.el.querySelector('.pvz').textContent = '＋';
    v.el.querySelector('.pvt').textContent = b ? (SHORT[id] || b.title) : id;
    v.el.hidden = false; document.documentElement.classList.add('pvopen');
    try { history.pushState(Object.assign({}, history.state || {}, { pdfView: 1 }), ''); } catch (e) { }
    return draw();
  }
  root.addEventListener('popstate', e => { if (V && !V.el.hidden) { close(); e.stopImmediatePropagation(); } });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-libbook]'); if (!b) return;
    e.preventDefault(); open(b.dataset.libbook, b.dataset.libpage);
  });

  /* ---------- Bağlantılar ---------- */
  function btn(id, p, why, apx) { return `<button type="button" class="libbtn" data-libbook="${id}" data-libpage="${p}" title="${esc((byId(id) || {}).title || '')}${why ? ' — ' + esc(why) : ''}">${esc(SHORT[id] || id)} s.${apx ? '≈' : ''}${p}${why ? ` <small>${esc(why)}</small>` : ''}</button>`; }
  // keys: [[anahtar, kısa açıklama], ...] — her yüklü kitap için ilk eşleşen anahtar
  function refs(keys, all) {
    const out = [];
    IDX.forEach(b => {
      if (!all && !HAVE.has(b.id)) return;
      const seen = new Set();
      keys.forEach(([k, why]) => { const p = b.e[k]; if (p && !seen.has(p)) { seen.add(p); out.push(btn(b.id, p, why, (b.approx || []).includes(k))); } });
    });
    return out.join(' ');
  }
  const pair = (a, b) => [a, b].sort().join('-');

  function natalRows(ch, W) {
    const D = root.AstroData, sg = l => Math.floor((((l % 360) + 360) % 360) / 30), P = id => D.PLANETS[id].tr, G = id => D.PLANETS[id].g + '︎';
    const rows = [], add = (grp, label, keys) => rows.push({ grp, label, keys });
    const pl = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
    const asc = sg(ch.asc);
    add('Yükselen ve burçlar', `Yükselen ${D.SIGNS[asc].tr}`, [[`ri:${asc}`, 'yükselen'], [`sg:${asc}`, 'burç']]);
    pl.forEach(id => {
      const p = ch.planets.find(x => x.id === id); if (!p) return; const s = sg(p.lon);
      add('Gezegenler burçlarda', `${G(id)} ${P(id)} ${D.SIGNS[s].tr} burcunda`, [[`ps:${id}:${s}`, ''], ...(id === 'sun' || id === 'moon' ? [[`sg:${s}`, 'burç bölümü']] : [])]);
      add('Gezegenler evlerde', `${G(id)} ${P(id)} ${p.house}. evde`, [[`ph:${id}:${p.house}`, '']]);
      add('Gezegenlerin genel anlamı', `${G(id)} ${P(id)}`, [[`pl:${id}`, ''], [`pla:${id}`, 'açıları'], [`plh:${id}`, 'evlerde'], [`ang:${id}`, 'köşelerde'], [`plt:${id}`, 'transitleri']]);
    });
    ch.cusps.forEach((c, i) => add('Ev başları', `${i + 1}. ev ${D.SIGNS[sg(c)].tr} burcunda başlıyor`, [[`sh:${sg(c)}:${i + 1}`, ''], [`hs:${i + 1}`, 'ev']]));
    (W.aspects || []).filter(a => pl.includes(a.a) && pl.includes(a.b)).forEach(a => {
      const as = D.ASPECTS.find(x => x.id === a.type) || { tr: a.type, g: '' };
      add('Açılar', `${G(a.a)} ${P(a.a)} ${as.g} ${P(a.b)} — ${as.tr.replace(/ \(.*\)/, '')} (${a.orb.toFixed(1)}°)`, [[`as:${pair(a.a, a.b)}:${a.type}`, ''], [`ap:${pair(a.a, a.b)}`, 'bu iki gezegen'], [`at:${a.type}`, 'açı türü']]);
    });
    const nn = ch.planets.find(x => x.id === 'node');
    if (nn) add('Ay Düğümleri', `Kuzey Ay Düğümü ${D.SIGNS[sg(nn.lon)].tr} burcunda, ${C_house(ch, nn.lon)}. evde`, [[`ns:${sg(nn.lon)}`, 'burçta'], [`nh:${C_house(ch, nn.lon)}`, 'evde'], ['f:nodes', 'genel']]);
    (W.starHits || []).forEach(h => { const nm = h.star.name || h.star[0]; add('Sabit yıldızlar', `${P(h.p) || h.p} ile ${nm} kavuşumu (${h.orb.toFixed(1)}°)`, [[`st:${nm}`, '']]); });
    const E = root.AstroApp && root.AstroApp.emphasis ? root.AstroApp.emphasis(ch) : null;
    const f = [['f:synth', 'harita sentezi'], ['f:element', 'element dengesi'], ['f:pattern', 'gezegen dağılımı'], ['f:sunmoon', 'Güneş–Ay ilişkisi'], ['f:ascmc', 'Yükselen/MC']];
    if (E && E.signSt.length) f.push(['f:stellium', 'stelyum (yığılım)']);
    if (ch.planets.some(p => pl.includes(p.id) && p.retro)) f.push(['f:retro', 'geri giden gezegenler']);
    f.push(['f:station', 'durağan gezegen'], ['f:dignity', 'kendi burcundaki gezegen'], ['f:reception', 'karşılıklı ağırlama'], ['f:unaspected', 'açı yapmayan gezegen']);
    add('Haritayı bütün olarak okuma', 'Yorum yöntemi (bu haritaya uyan başlıklar)', f);
    return rows;
  }
  function C_house(ch, lon) { return root.AstroCore.houseOf(lon, ch.cusps); }

  function natalSection(ch, W) {
    const el = document.getElementById('libNat'); if (!el) return;
    ready().then(() => {
      if (!HAVE.size) {
        el.innerHTML = `<section class="card avoid"><h2>Kitaplığım</h2><p>Kendi astroloji kitaplarının PDF dosyalarını uygulamaya bir kez eklersen, bu haritadaki her konum ve açı için kitaplarda ilgili sayfa burada listelenir; dokununca kitap o sayfada açılır. Dosyalar yalnızca bu cihazda kalır.</p><p><button type="button" class="btn sec" data-gotab="kitaplik">Kitaplık sekmesine git</button></p></section>`;
        return;
      }
      const rows = natalRows(ch, W).map(r => ({ ...r, html: refs(r.keys) })).filter(r => r.html);
      const grps = [...new Set(rows.map(r => r.grp))];
      el.innerHTML = `<section class="card" id="natLib"><h2>Kitaplığımda Bu Harita</h2>
        <p class="muted small">Eklediğin kitaplarda bu haritanın konumlarına ve açılarına ait sayfalar. Dokununca kitap o sayfada açılır (sayfalar arasında kaydırarak gezebilirsin). "≈" işaretli sayfalar yaklaşıktır; konu o sayfada ya da bir sonrakinde başlar.</p>
        ${grps.map(g => `<details ${g === 'Gezegenler burçlarda' || g === 'Gezegenler evlerde' ? 'open' : ''}><summary><b>${esc(g)}</b> <span class="muted small">(${rows.filter(r => r.grp === g).length})</span></summary>
          <table class="t libt"><tbody>${rows.filter(r => r.grp === g).map(r => `<tr><td>${r.label}</td><td>${r.html}</td></tr>`).join('')}</tbody></table></details>`).join('')}
      </section>`;
    });
  }

  /* ---------- Kitaplık sekmesi ---------- */
  function fold(s) { return String(s).toLocaleLowerCase('tr').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]/g, ''); }
  function match(file) {
    let b = IDX.find(x => x.size === file.size); if (b) return b;
    const f = fold(file.name);
    return IDX.find(x => (x.author && fold(x.author.split(' ').pop()).length > 3 && f.includes(fold(x.author.split(' ').pop()))) || f.includes(fold(x.title)));
  }
  async function addFiles(files) {
    const ok = [], bad = [];
    for (const f of files) {
      const b = match(f);
      if (!b) { bad.push(f.name); continue; }
      try { await putBlob(b.id, f); delete DOCS[b.id]; ok.push(SHORT[b.id] || b.title); } catch (e) { bad.push(f.name + ' (kaydedilemedi: ' + e.message + ')'); }
    }
    await refresh(); renderTab();
    const msg = document.getElementById('libMsg');
    if (msg) msg.textContent = (ok.length ? `Eklendi: ${ok.join(', ')}. ` : '') + (bad.length ? `Tanınmayan dosyalar: ${bad.join(', ')}.` : '');
    if (root.AstroLib._last) natalSection(...root.AstroLib._last);
  }
  function renderTab() {
    const el = document.getElementById('p-kitaplik'); if (!el) return;
    const n = IDX.filter(b => HAVE.has(b.id)).length;
    el.innerHTML = `<section class="card"><h2>Kitaplığım</h2>
      <p>Kendi PDF kitaplarını buraya bir kez ekle. Dosyalar <b>yalnızca bu cihazın tarayıcı deposunda</b> saklanır; hiçbir yere gönderilmez, uygulamanın kendisinde kitapların metni yoktur. Uygulama yalnızca hangi konunun hangi sayfada olduğunu bilir ve haritandaki her konum için seni o sayfaya götürür.</p>
      <p><label class="btn">PDF dosyalarını seç (hepsini birden seçebilirsin)<input type="file" id="libFiles" accept="application/pdf,.pdf" multiple hidden></label></p>
      <p id="libMsg" class="small"></p>
      <p class="muted small">Dosyalar boyutlarına göre tanınır; adlarının bir önemi yok. Bu cihazda ${n} / ${IDX.length} kitap ekli. Her cihazda (telefon, bilgisayar) ayrı ayrı eklemek gerekir.</p>
      <table class="t libbooks"><tbody>${IDX.map(b => {
        const has = HAVE.has(b.id), keys = Object.keys(b.e).length;
        return `<tr><td><b>${esc(b.title)}</b>${b.author ? `<br><span class="muted small">${esc(b.author)}${b.year ? ', ' + b.year : ''}</span>` : ''}
          <br><span class="small muted">${b.pages} sayfa · ${keys ? keys + ' konu dizinlendi' : 'yalnızca içindekiler'}</span>
          ${b.toc && b.toc.length ? `<details><summary class="small">İçindekiler</summary><div class="libtoc">${b.toc.map(([t, p]) => has ? `<button type="button" class="linkbtn" data-libbook="${b.id}" data-libpage="${p}">${esc(t)}</button> <span class="muted small">s.${p}</span>` : `${esc(t)} <span class="muted small">s.${p}</span>`).join('<br>')}</div></details>` : ''}</td>
          <td style="white-space:nowrap">${has ? `<span class="tag pos">ekli</span><br><button type="button" class="linkbtn" data-libbook="${b.id}" data-libpage="1">aç</button> · <button type="button" class="linkbtn" data-libdel="${b.id}">kaldır</button>` : '<span class="tag">yok</span>'}</td></tr>`;
      }).join('')}</tbody></table>
      <p class="muted small">Sayfa dizini kitapların başlıklarından ve içindekiler bölümlerinden otomatik çıkarıldı, örneklerle kontrol edildi. Taranmış eski baskılarda bir iki sayfa kayma olabilir. PDF görüntüleyici: pdf.js (Mozilla, Apache 2.0 lisansı).</p></section>`;
    el.querySelector('#libFiles').addEventListener('change', e => addFiles([...e.target.files]));
    el.querySelectorAll('[data-libdel]').forEach(x => x.addEventListener('click', async () => { await delBlob(x.dataset.libdel); delete DOCS[x.dataset.libdel]; await refresh(); renderTab(); if (root.AstroLib._last) natalSection(...root.AstroLib._last); }));
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-gotab]'); if (b) { const t = document.querySelector(`.tab[data-tab="${b.dataset.gotab}"]`); if (t) t.click(); } });
  document.addEventListener('DOMContentLoaded', () => { ready().then(renderTab); });

  root.AstroLib = { open, refs, natalRows, natalSection: (ch, W) => { root.AstroLib._last = [ch, W]; natalSection(ch, W); }, ready, renderTab, _last: null, IDX };
})(window);
