/* İlerletim sekmesi. Global: AstroProgUI */
(function () {
  const C = window.AstroCore, D = window.AstroData, A = window.AstroAnalysis, P = window.AstroProg, L = window.AstroLeo;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const G = id => id === 'asc' || id === 'mc' ? '' : (D.PLANETS[id] ? D.PLANETS[id].g : '') + '︎';
  const SG = i => D.SIGNS[i].g + '︎';
  const PN = id => id === 'asc' ? 'Yükselen' : id === 'mc' ? 'MC' : D.PLANETS[id].tr;
  let TZ = 'Europe/Istanbul';
  const fD = ms => new Date(ms).toLocaleDateString('tr-TR', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' });
  const fM = ms => new Date(ms).toLocaleDateString('tr-TR', { timeZone: TZ, month: 'long', year: 'numeric' });
  const fDT = ms => new Date(ms).toLocaleString('tr-TR', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const MOVER = {
    sun: 'temel yönelimin ve kimliğin', moon: 'duygusal iklimin ve gündelik ihtiyaçların', mercury: 'düşünce ve iletişim tarzın', venus: 'ilişki ve değer anlayışın',
    mars: 'eylem gücün ve hedeflerin', jupiter: 'büyüme alanın', saturn: 'sorumluluk ve yapı alanın', uranus: 'değişim isteğin', neptune: 'ideallerin ve hayallerin', pluto: 'dönüşüm gücün',
    asc: 'kişiliğin ve dünyaya bakışın', mc: 'kariyer yönün ve toplumsal hedeflerin'
  };
  const TARGET = { asc: 'kişilik ve beden', mc: 'kariyer ve toplumsal konum' };

  function hitText(h) {
    const as = D.ASPECTS.find(x => x.id === h.type);
    const tgt = TARGET[h.n] || D.PLANETS[h.n].short;
    const dur = h.kind === 'prog' && h.m === 'moon' ? 'İlerletilmiş Ay hızlı olduğu için etkisi birkaç ay sürer.' : 'Bu tür ilerletim açıları yavaş oluşur; etkisi tam tarih etrafında yaklaşık bir yıl hissedilir.';
    return `${h.kind === 'arc' ? 'Güneş yayıyla yönlendirilmiş' : 'İlerletilmiş'} ${PN(h.m)}, doğum ${PN(h.n)} noktana ${as.tr.replace(/ \(.*\)/, '').toLocaleLowerCase('tr')} yapıyor: ${MOVER[h.m]}, ${tgt} konusuyla buluşur; ${as.short} ${dur}`;
  }

  const ASP_TR = { par: 'Paralel (aynı sapma)', conj: 'Kavuşum', semisext: 'Yarım altmışlık', semisq: 'Yarım kare', sext: 'Altmışlık', square: 'Kare', trine: 'Üçgen', sesqui: 'Bir buçuk kare', quincunx: 'Yüz ellilik', opp: 'Karşıt' };
  const ASP_G = id => id === 'par' ? '∥' : D.ASPECTS.find(x => x.id === id).g;
  const ASP_C = id => id === 'par' ? '#6b5a2e' : D.ASPECTS.find(x => x.id === id).color;
  const leoSrc = e => `Kaynak: ${L.REF}, s. ${e.p}${e.t === 'neptune' ? ' — Neptün yorumları Leo\'nun ifadesiyle "Neptün\'ü özel olarak incelemiş bir abonenin kaleminden"dir' : ''}.`;
  const leoBlock = e => `<p>${esc(e.tr)}</p>${e.note ? `<p class="muted small">Leo\'nun dipnotu: ${esc(e.note)}</p>` : ''}<p class="muted small">${esc(leoSrc(e))}</p>`;

  function leoSection(natal, nowMs) {
    if (!L) return '';
    const born = natal.utc.getTime();
    const all = P.hits(natal, born, born + 90 * P.YEAR, 'prog', { sunMinors: true, movers: ['sun'] })
      .filter(h => L.solarFor(h.n, h.type));
    const ageOf = t => ((t - born) / P.YEAR).toFixed(1).replace('.', ',');
    const near = all.filter(h => Math.abs(h.t - nowMs) < 1.5 * P.YEAR);
    const row = h => {
      const e = L.solarFor(h.n, h.type), cur = Math.abs(h.t - nowMs) < 1.5 * P.YEAR, past = h.t < nowMs;
      return `<details class="leo${cur ? ' cur' : ''}"${cur ? ' open' : ''}><summary><span class="num">${fM(h.t)}</span> · ${ageOf(h.t)} yaş · <span style="color:${ASP_C(h.type)}">${G('sun')} İlr. Güneş ${ASP_G(h.type)} doğum ${G(h.n)} ${PN(h.n)}</span> — ${ASP_TR[h.type]}${cur ? ' <b>(şu an etkili)</b>' : past ? '' : ''}</summary>${leoBlock(e)}</details>`;
    };
    const full = L.SOLAR.map(e => `<div class="avoid"><h3>Güneş ${e.a.map(a => ASP_TR[a]).join(', ')} ${PN(e.t)}</h3>${leoBlock(e)}</div>`);
    const nepIdx = L.SOLAR.findIndex(e => e.t === 'neptune');
    full.splice(nepIdx, 0, `<p class="muted small">${esc(L.NEPTUNE_NOTE)}</p>`);
    return `<section class="card"><h2>Klasik Kaynak: Alan Leo'ya Göre İlerletilmiş Güneş Açıları</h2>
      <p class="muted small">Alan Leo'nun 1906 tarihli <i>The Progressed Horoscope</i> kitabının "Güneş Açıları" bölümünün tam Türkçe çevirisi. Metin olduğu gibi çevrildi; dönemin dili ve sert ifadeleri (ölüm, hastalık, felaket gibi) değiştirilmedi. Leo'ya göre bir Güneş açısı en az üç yıl işler: tamamlanırken bir yıl, tam olduğunda bir yıl, geçip giderken bir yıl. Olayın zamanını ise o sırada Ay'ın yaptığı açılar belirler. Leo bu yorumları ilerletilmiş Güneş'in <b>doğum</b> gezegenlerine yaptığı açılar için yazmıştır; Plüton'u kapsamaz (henüz keşfedilmemişti). Paralel, sapma (deklinasyon) eşitliğidir; kuzey/güney ayrımı yapılmadan hesaplandı.</p>
      ${near.length ? `<h3>Şu an etkili olanlar (±1,5 yıl)</h3>${near.map(row).join('')}` : '<p>Şu anda ±1,5 yıl içinde tam olan bir Leo Güneş açısı yok. Leo\'ya göre böyle yıllar "o kadar önemli ya da olaylı olmaz".</p>'}
      <details style="margin-top:10px"><summary>Ömür boyu bütün ilerletilmiş Güneş açıları (doğumdan 90 yaşa, ${all.length} açı)</summary>${all.map(row).join('')}</details>
      <details><summary>Leo'nun bölüm girişi ve ön notları (tam çeviri)</summary>${L.INTRO.map(p => `<p>${esc(p)}</p>`).join('')}<p class="muted small">Kaynak: ${esc(L.REF)}, s. 69–70.</p></details>
      <details><summary>Bölümdeki bütün Güneş açısı yorumları (${L.SOLAR.length} metin)</summary>${full.join('')}</details>
    </section>`;
  }

  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const lunarFor = (t, a) => (L.LUNAR || []).find(e => e.t === t && e.a.includes(a)) || null;
  const lunarSrc = e => `Kaynak: ${L.REF.replace('Bölüm X "Güneş Açıları"', 'Bölüm XI "Ay Konumları ve Açıları"')}, s. ${e.p}.`;
  const lunarBlock = e => `<p>${esc(e.tr)}</p>${e.note ? `<p class="muted small">Leo\'nun dipnotu: ${esc(e.note)}</p>` : ''}<p class="muted small">${esc(lunarSrc(e))}</p>`;

  function leoMoonSection(natal, nowMs, pmHouse) {
    if (!L || !L.LUNAR) return '';
    const born = natal.utc.getTime();
    const list = P.hits(natal, nowMs - P.YEAR, nowMs + 3 * P.YEAR, 'prog', { minorsFor: ['moon'], movers: ['moon'] }).filter(h => lunarFor(h.n, h.type));
    const ageOf = t => ((t - born) / P.YEAR).toFixed(1).replace('.', ',');
    const isCur = h => Math.abs(h.t - nowMs) < 45 * P.DAY;
    const near = list.filter(isCur);
    const row = h => {
      const e = lunarFor(h.n, h.type), cur = isCur(h);
      return `<details class="leo${cur ? ' cur' : ''}"${cur ? ' open' : ''}><summary><span class="num">${fD(h.t)}</span> · ${ageOf(h.t)} yaş · <span style="color:${ASP_C(h.type)}">${G('moon')} İlr. Ay ${ASP_G(h.type)} doğum ${G(h.n)} ${PN(h.n)}</span> — ${ASP_TR[h.type]}${cur ? ' <b>(şu an etkili)</b>' : ''}</summary>${lunarBlock(e)}</details>`;
    };
    const hs = L.LUNAR_HOUSES.find(x => x.n === pmHouse);
    const order = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
    const full = order.map(t => `<h3>Ay ile ${PN(t)}</h3>` + L.LUNAR.filter(e => e.t === t).map(e => `<div class="avoid"><h4>${ASP_TR[e.a[0]]}</h4>${lunarBlock(e)}</div>`).join('')).join('');
    return `<section class="card"><h2>Klasik Kaynak: Alan Leo'ya Göre İlerletilmiş Ay</h2>
      <p class="muted small">Leo'nun aynı kitabının "Ay Konumları ve Açıları" bölümünün tam Türkçe çevirisi; metin olduğu gibi bırakıldı. Leo'ya göre Ay açıları ancak Güneş ve gezegenler arası (karşılıklı) açılarla örtüştüğünde hayati önem taşır; tek başlarına "olası olayların göstergesi"dir. Ay açısı genellikle bir iki ay sürer. Ay'ın bir evden geçişi ise yaklaşık iki üç yıl sürer.</p>
      ${hs ? `<h3>İlerletilmiş Ay doğum haritanın ${ROMAN[pmHouse]}. evinden geçiyor</h3><p>${esc(hs.tr)}</p>${hs.note ? `<p class="muted small">Leo'nun dipnotu: ${esc(hs.note)}</p>` : ''}<p class="muted small">${esc(lunarSrc(hs))}</p>` : ''}
      ${near.length ? `<h3>Şu an etkili Ay açıları (±45 gün)</h3>${near.map(row).join('')}` : '<p>Şu anda ±45 gün içinde tam olan bir Leo Ay açısı yok.</p>'}
      <details style="margin-top:10px"><summary>Geçen yıldan önümüzdeki üç yıla bütün ilerletilmiş Ay açıları (${list.length} açı)</summary>${list.map(row).join('')}</details>
      <details><summary>Leo'nun bölüm girişi ve Ay açılarına ilişkin önemli not (tam çeviri)</summary>${L.LUNAR_INTRO.map(p => `<p>${esc(p)}</p>`).join('')}<p class="muted small">Kaynak: Leo (1906), s. 94–95.</p></details>
      <details><summary>Ay'ın on iki evden geçişi (12 metin)</summary>${L.LUNAR_HOUSES.map(x => `<div class="avoid"><h4>${ROMAN[x.n]}. ev</h4><p>${esc(x.tr)}</p>${x.note ? `<p class="muted small">Leo'nun dipnotu: ${esc(x.note)}</p>` : ''}<p class="muted small">s. ${x.p}</p></div>`).join('')}</details>
      <details><summary>Bölümdeki bütün Ay açısı yorumları (${L.LUNAR.length} metin)</summary>${full}</details>
    </section>`;
  }

  const MUT_MOVERS = ['mercury', 'venus', 'mars'];
  const MUT_T = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
  const mutualFor = (a, b, asp) => (L.MUTUAL || []).find(e => ((e.a === a && e.b === b) || (e.a === b && e.b === a)) && e.asp.includes(asp)) || null;
  const mutBlock = e => `<p>${esc(e.tr)}</p>${e.note ? `<p class="muted small">Not: ${esc(e.note)}</p>` : ''}<p class="muted small">Kaynak: Alan Leo, <i>The Progressed Horoscope</i> (1906), Bölüm XII "Karşılıklı Açılar", s. ${e.p}.</p>`;

  function leoMutualSection(natal, nowMs) {
    if (!L || !L.MUTUAL) return '';
    const born = natal.utc.getTime();
    const list = P.hits(natal, born, born + 90 * P.YEAR, 'prog', { minorsFor: MUT_MOVERS, movers: MUT_MOVERS })
      .filter(h => h.m !== h.n && MUT_T.includes(h.n) && mutualFor(h.m, h.n, h.type));
    const ageOf = t => ((t - born) / P.YEAR).toFixed(1).replace('.', ',');
    const isCur = h => Math.abs(h.t - nowMs) < 1.5 * P.YEAR;
    const near = list.filter(isCur);
    const row = h => {
      const e = mutualFor(h.m, h.n, h.type), cur = isCur(h);
      return `<details class="leo${cur ? ' cur' : ''}"${cur ? ' open' : ''}><summary><span class="num">${fM(h.t)}</span> · ${ageOf(h.t)} yaş · <span style="color:${ASP_C(h.type)}">${G(h.m)} İlr. ${PN(h.m)} ${ASP_G(h.type)} doğum ${G(h.n)} ${PN(h.n)}</span> — ${ASP_TR[h.type]}${cur ? ' <b>(şu an etkili)</b>' : ''}</summary>${mutBlock(e)}</details>`;
    };
    const pairs = [];
    L.MUTUAL.forEach(e => { const k = e.a + '|' + e.b; if (!pairs.includes(k)) pairs.push(k); });
    const full = pairs.map(k => { const [a, b] = k.split('|'); return `<h3>${PN(a)} ile ${PN(b)}</h3>` + L.MUTUAL.filter(e => e.a === a && e.b === b).map(e => `<div class="avoid"><h4>${e.asp.map(x => ASP_TR[x]).join(', ')}</h4>${mutBlock(e)}</div>`).join(''); }).join('');
    return `<section class="card"><h2>Klasik Kaynak: Alan Leo'ya Göre Karşılıklı (Gezegenler Arası) İlerletim Açıları</h2>
      <p class="muted small">Leo'nun aynı kitabının "Karşılıklı Açılar" bölümünün tam Türkçe çevirisi; metin olduğu gibi bırakıldı. Burada ilerletilmiş Merkür, Venüs ve Mars'ın doğum gezegenlerine yaptığı açılar listelenir (Güneş ve Ay açıları yukarıdaki bölümlerde). Leo'ya göre bu açılar birkaç yıl yürürlükte kalır, ama ancak Ay onlara bir açı yaptığında tam olarak "tamamlanır". Jüpiter, Satürn, Uranüs ve Neptün çok yavaş olduğundan Leo bunların açılarını ayrıca yorumlamaz; Mars–Neptün metinleri Leo'nun belirttiğine göre Neptün'ü inceleyen bir abonenin kalemindendir. Plüton kapsam dışıdır.</p>
      ${near.length ? `<h3>Şu an etkili olanlar (±1,5 yıl)</h3>${near.map(row).join('')}` : '<p>Şu anda ±1,5 yıl içinde tam olan bir Leo karşılıklı açısı yok.</p>'}
      <details style="margin-top:10px"><summary>Ömür boyu bütün karşılıklı ilerletim açıları (doğumdan 90 yaşa, ${list.length} açı)</summary>${list.map(row).join('')}</details>
      <details><summary>Leo'nun bölüm girişi (tam çeviri)</summary>${L.MUTUAL_INTRO.map(p => `<p>${esc(p)}</p>`).join('')}</details>
      <details><summary>Bölümdeki bütün karşılıklı açı yorumları (${L.MUTUAL.length} metin)</summary>${full}</details>
      ${L.MUTUAL_OUTRO ? `<details><summary>Leo'nun bölüm sonu notu: ev yöneticileri, doğum–ilerletim dengesi, yıllık rapor yazma yöntemi</summary>${L.MUTUAL_OUTRO.map(p => `<p>${esc(p)}</p>`).join('')}<p class="muted small">Kaynak: Leo (1906), s. 188–190.</p></details>` : ''}
    </section>`;
  }

  function biwheel(natal, pc) {
    const S = 520, c = S / 2, R1 = 250, R2 = 222, R3 = 196, R4 = 160, R5 = 104;
    const ang = l => (180 + (l - natal.asc)) * Math.PI / 180, xy = (l, r) => [c + r * Math.cos(ang(l)), c - r * Math.sin(ang(l))];
    let s = `<svg viewBox="0 0 ${S} ${S}" class="wheel" role="img" aria-label="Çift çark: içte doğum, dışta ilerletilmiş">`;
    s += `<circle cx="${c}" cy="${c}" r="${R1}" class="ring"/><circle cx="${c}" cy="${c}" r="${R2}" class="ring"/><circle cx="${c}" cy="${c}" r="${R3}" fill="#f1ecf7" stroke="#b9a984"/><circle cx="${c}" cy="${c}" r="${R4}" class="ring2"/><circle cx="${c}" cy="${c}" r="${R5}" class="ring2"/>`;
    for (let i = 0; i < 12; i++) {
      const [x0, y0] = xy(i * 30, R1), [x1, y1] = xy(i * 30, R2); s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#b9a984"/>`;
      const [gx, gy] = xy(i * 30 + 15, (R1 + R2) / 2); s += `<text x="${gx}" y="${gy}" class="sg" style="font-size:14px">${SG(i)}</text>`;
    }
    natal.cusps.forEach((cu, i) => { const ax = [0, 3, 6, 9].includes(i); const [x0, y0] = xy(cu, R4), [x1, y1] = xy(cu, ax ? 0 : R5); s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${ax ? '#2a3557' : '#cbbf9f'}" stroke-width="${ax ? 1.4 : .6}"/>`; });
    const place = (arr, rMid, cls, minGap) => {
      const ps = arr.map(p => ({ ...p, d: p.lon })).sort((a, b) => a.lon - b.lon);
      for (let it = 0; it < 30; it++) for (let i = 0; i < ps.length; i++) { const a = ps[i], b = ps[(i + 1) % ps.length], g = C.norm(b.d - a.d); if (g < minGap) { a.d = C.norm(a.d - (minGap - g) / 2); b.d = C.norm(b.d + (minGap - g) / 2); } }
      ps.forEach(p => { const [x, y] = xy(p.d, rMid); s += `<text x="${x}" y="${y}" class="${cls}">${G(p.id)}</text>`; });
    };
    place(natal.planets.filter(p => P.PROG_IDS.includes(p.id)), (R4 + R5) / 2, 'pg', 8);
    place(pc.planets, (R2 + R3) / 2, 'pg prg', 8);
    [['AS', pc.asc], ['MC', pc.mc]].forEach(([t, l]) => { const [x, y] = xy(l, (R2 + R3) / 2); s += `<text x="${x}" y="${y}" class="ax" style="fill:#6a3d9a">${t}</text>`; });
    const [ax, ay] = xy(natal.asc, R5 - 14); s += `<text x="${ax}" y="${ay}" class="ax">ASC</text>`;
    return s + '</svg>';
  }

  function render(natal, nowMs, res) {
    TZ = res.tz;
    const pc = P.progressedChart(natal, nowMs);
    const tl = P.lifeTimeline(natal);
    const hits = P.hits(natal, nowMs - 2 * P.YEAR, nowMs + 5 * P.YEAR, 'prog').concat(P.hits(natal, nowMs - 2 * P.YEAR, nowMs + 5 * P.YEAR, 'arc')).sort((a, b) => a.t - b.t);
    const lrs = P.lunarReturns(natal, nowMs - 28 * P.DAY, 14, res.lat, res.lon, natal.input.houseSystem);
    const lastLR = lrs.filter(x => x.t <= nowMs).slice(-1)[0], nextLRs = lrs.filter(x => x.t > nowMs).slice(0, 12);
    const age = (nowMs - natal.utc.getTime()) / P.YEAR;
    const pm = pc.planets[1], pmSign = A.signIdx(pm.lon), pmHouse = pm.natalHouse;
    const nextMoonSign = tl.find(e => e.kind === 'moonSign' && e.t > nowMs), prevMoonSign = tl.filter(e => e.kind === 'moonSign' && e.t <= nowMs).slice(-1)[0];
    const prevPhase = tl.filter(e => e.kind === 'phase' && e.t <= nowMs).slice(-1)[0], nextPhase = tl.find(e => e.kind === 'phase' && e.t > nowMs);
    const nextNew = tl.find(e => e.kind === 'phase' && e.phase === 0 && e.t > nowMs);
    const ps = pc.planets[0], psSign = A.signIdx(ps.lon);
    const sunChanges = tl.filter(e => e.kind === 'sunSign');
    const active = hits.filter(h => Math.abs(h.t - nowMs) < (h.kind === 'prog' && h.m === 'moon' ? 45 : 365) * P.DAY);
    const rows = pc.planets.map(p => {
      const n = natal.planets.find(x => x.id === p.id); const mv = C.norm(p.lon - n.lon);
      return `<tr><td>${G(p.id)} ${D.PLANETS[p.id].tr}</td><td>${SG(A.signIdx(p.lon))} ${A.fmtDeg(p.lon)}${p.retro ? ' <span class="tag neg">R</span>' : ''}</td><td>${p.natalHouse}. ev</td><td class="num">${mv > 180 ? '-' + (360 - mv).toFixed(1) : '+' + mv.toFixed(1)}°</td></tr>`;
    }).join('');
    const tlRows = tl.filter(e => e.kind !== 'moonSign' || true).map(e => {
      let t = '';
      if (e.kind === 'moonSign') t = `İlerletilmiş Ay ${D.SIGNS[e.sign].tr} burcuna geçiyor`;
      if (e.kind === 'sunSign') t = `<b>İlerletilmiş Güneş ${D.SIGNS[e.sign].tr} burcuna geçiyor</b>`;
      if (e.kind === 'phase') t = `${P.PHASES[e.phase][0]} başlıyor${e.phase === 0 ? ' <b>(yeni 30 yıllık döngü)</b>' : ''}`;
      if (e.kind === 'stationR') t = `İlerletilmiş ${D.PLANETS[e.id].tr} geri harekete dönüyor (yıllarca sürer)`;
      if (e.kind === 'stationD') t = `İlerletilmiş ${D.PLANETS[e.id].tr} düz harekete dönüyor`;
      const ageAt = ((e.t - natal.utc.getTime()) / P.YEAR).toFixed(1);
      return `<tr class="${e.t <= nowMs && (!tl[tl.indexOf(e) + 1] || tl[tl.indexOf(e) + 1].t > nowMs) ? 'cur' : ''}${e.kind === 'moonSign' ? ' msign' : ''}"><td>${fM(e.t)}</td><td class="num">${ageAt}</td><td>${t}</td></tr>`;
    }).join('');

    $('#p-ilerletim').innerHTML = `
      <section class="card avoid"><h2>İlerletilmiş Harita (İkincil Progresyon)</h2>
        <p>Bu teknikte <b>doğumdan sonraki her gün, hayatın bir yılına</b> karşılık gelir. ${age.toFixed(1)} yaşındasın, yani doğumundan ${Math.floor(age)} gün sonraki gökyüzü bugünkü iç gelişimini temsil eder. Transitler dışarıdan gelen olayları, ilerletimler ise kişinin içten içe olgunlaşmasını anlatır. 17. yüzyılda yaygınlaşmış modern bir tekniktir; klasik Doğu geleneğindeki karşılığı tahvîl-i sâl, intihâ ve tasyîrdir.</p>
        <div class="two"><div>${biwheel(natal, pc)}<p class="muted small" style="text-align:center">İç halka: doğum haritası · <span style="color:#6a3d9a">dış halka (mor): ilerletilmiş gezegenler bugün</span></p></div>
        <div><table class="t"><thead><tr><th>İlerletilmiş</th><th>Konum</th><th>Doğum evin</th><th>Doğumdan beri</th></tr></thead><tbody>${rows}
          <tr><td>AS İlerletilmiş Yükselen</td><td>${SG(A.signIdx(pc.asc))} ${A.fmtDeg(pc.asc)}</td><td></td><td></td></tr>
          <tr><td>MC İlerletilmiş MC</td><td>${SG(A.signIdx(pc.mc))} ${A.fmtDeg(pc.mc)}</td><td></td><td></td></tr></tbody></table>
          <p class="muted small">Güneş yayı (solar arc) şu an ${pc.arc.toFixed(2)}°: bütün doğum noktaları güneş yayı yönlendirmesinde bu kadar ilerletilir.</p></div></div>
      </section>
      <section class="card avoid"><h2>İlerletilmiş Ay</h2>
        <p>İlerletilmiş Ay yaklaşık 2,5 yılda bir burç, 27–28 yılda bir tur tamamlar; bu yüzden hayatın <b>duygusal mevsimlerini</b> gösteren en çok kullanılan göstergedir.</p>
        <p>Şu an <b>${D.SIGNS[pmSign].tr}</b> burcunda (${A.fmtDeg(pm.lon, false)}) ve doğum haritanın <b>${pmHouse}. evinden</b> geçiyor${prevMoonSign ? ` (bu burca ${fM(prevMoonSign.t)}'de girdi)` : ''}${nextMoonSign ? `; ${fM(nextMoonSign.t)}'de ${D.SIGNS[nextMoonSign.sign].tr} burcuna geçecek` : ''}.</p>
        <p>${D.SIGNS[pmSign].emo} Bu dönemde duygusal odak ${D.HOUSES[pmHouse - 1].area} alanına yönelir.</p>
      </section>
      <section class="card avoid"><h2>İlerletilmiş Ay Evresi: 30 Yıllık Döngü</h2>
        <p>İlerletilmiş Güneş ile Ay arasındaki açı, yaklaşık 30 yılda bir tamamlanan ve sekiz evreden oluşan bir hayat döngüsü çizer. Bu yaklaşımı 20. yüzyılda astrolog Dane Rudhyar geliştirdi.</p>
        <p>Şu an <b>${P.PHASES[pc.phase][1]}</b>sin (Güneş–Ay arası ${pc.phaseAng.toFixed(0)}°)${prevPhase ? `; bu evre ${fM(prevPhase.t)}'de başladı` : ''}${nextPhase ? `, ${fM(nextPhase.t)}'de ${P.PHASES[nextPhase.phase][0].toLocaleLowerCase('tr')} başlayacak` : ''}.</p>
        <p>${P.PHASES[pc.phase][2]}</p>
        ${nextNew ? `<p class="muted small">Bir sonraki ilerletilmiş Yeni Ay, yani yeni 30 yıllık döngünün başlangıcı: ${fM(nextNew.t)}.</p>` : ''}
      </section>
      <section class="card avoid"><h2>İlerletilmiş Güneş</h2>
        <p>İlerletilmiş Güneş yılda yaklaşık 1° ilerler ve 30 yılda bir burç değiştirir. Doğum Güneş'in ${D.SIGNS[A.signIdx(natal.planets[0].lon)].tr} burcundaydı; ilerletilmiş Güneş şu an <b>${D.SIGNS[psSign].tr}</b> burcunda ${A.fmtDeg(ps.lon, false)}'de ve doğum haritanın ${ps.natalHouse}. evinde.</p>
        ${sunChanges.length ? `<p>Burç değişimleri: ${sunChanges.map(e => `${fM(e.t)} → ${D.SIGNS[e.sign].tr} (${((e.t - natal.utc.getTime()) / P.YEAR).toFixed(0)} yaşında)`).join('; ')}. Bu geçişler kimliğin tonunun değiştiği, yeni bir ifade tarzının öne çıktığı dönemler olarak yorumlanır.</p>` : ''}
        <p>${D.SIGNS[psSign].core}</p>
      </section>
      <section class="card"><h2>Şu An Etkili İlerletim ve Yönlendirme Açıları</h2>
        <p class="muted small">"İlerletilmiş" açılar ikincil progresyondan, "yönlendirilmiş" açılar güneş yayı yönteminden gelir. Yalnızca majör açılar ve tam isabetler listelenir; tolerans 1°.</p>
        ${active.length ? active.map(h => `<div class="item avoid"><h3>${G(h.m)} ${h.kind === 'arc' ? 'Yön.' : 'İlr.'} ${PN(h.m)} ${D.ASPECTS.find(x => x.id === h.type).g} doğum ${PN(h.n)} <span class="muted small">— tam isabet ${fD(h.t)}</span></h3><p>${esc(hitText(h))}</p></div>`).join('') : '<p>Şu an tam isabete yakın bir ilerletim açısı yok.</p>'}
      </section>
      ${leoSection(natal, nowMs)}
      ${leoMoonSection(natal, nowMs, pmHouse)}
      ${leoMutualSection(natal, nowMs)}
      <section class="card avoid"><h2>Zaman Çizelgesi: Önceki 2, Sonraki 5 Yıl</h2>
        <table class="t"><thead><tr><th>Tarih</th><th>Yöntem</th><th>Açı</th></tr></thead><tbody>
        ${hits.map(h => `<tr class="${Math.abs(h.t - nowMs) < 180 * P.DAY ? 'cur' : ''}"><td>${fD(h.t)}</td><td>${h.kind === 'arc' ? 'Güneş yayı' : ['sun', 'mc'].includes(h.m) ? 'Progresyon ve güneş yayı' : 'Progresyon'}</td><td><span style="color:${D.ASPECTS.find(x => x.id === h.type).color}">${G(h.m)} ${PN(h.m)} ${D.ASPECTS.find(x => x.id === h.type).g} ${PN(h.n)}</span></td></tr>`).join('')}
        </tbody></table>
      </section>
      <section class="card avoid"><h2>Ay Dönüşü: Aylık Harita</h2>
        <p>Ay, yaklaşık her 27,3 günde bir doğum anındaki yerine döner. O anın haritası (Ay dönüşü) o ayın genel havasını verir; tahvîl-i sâlin aylık karşılığı gibi düşünülebilir. Harita ${esc(res.name)} için hesaplandı.</p>
        ${lastLR ? `<p>Son Ay dönüşün <b>${fDT(lastLR.t)}</b>. O anın yükseleni ${D.SIGNS[A.signIdx(lastLR.asc)].tr}, Ay ${lastLR.moonHouse}. evde: bu ay ${D.HOUSES[lastLR.moonHouse - 1].area} konuları duygusal olarak öne çıkar.</p>` : ''}
        <table class="t"><thead><tr><th>Sonraki Ay dönüşleri</th><th>Yükselen</th><th>Ay'ın evi</th></tr></thead><tbody>
        ${nextLRs.map(x => `<tr><td>${fDT(x.t)}</td><td>${SG(A.signIdx(x.asc))} ${D.SIGNS[A.signIdx(x.asc)].tr}</td><td>${x.moonHouse}. ev — <small>${D.HOUSES[x.moonHouse - 1].area}</small></td></tr>`).join('')}
        </tbody></table>
      </section>
      <section class="card"><h2>Ömür Boyu İlerletim Takvimi</h2>
        <p class="muted small">İlerletilmiş Ay'ın burç değişimleri (soluk satırlar), Güneş'in burç değişimleri, 30 yıllık döngünün evreleri ve ilerletilmiş gezegenlerin yön değiştirmeleri. Vurgulu satır, şu an içinde bulunduğun dönem.</p>
        <table class="t tl"><thead><tr><th>Tarih</th><th>Yaş</th><th>Olay</th></tr></thead><tbody>${tlRows}</tbody></table>
      </section>`;
    return { pc, active };
  }
  window.AstroProgUI = { leoMutualSection, render };
})();
