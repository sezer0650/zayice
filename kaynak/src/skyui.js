/* Göksel olaylar arayüzü: Gökyüzü, Takvim, Yıllık Dönem sekmeleri. Global: AstroSkyUI */
(function () {
  const C = window.AstroCore, D = window.AstroData, A = window.AstroAnalysis, S = window.AstroSky;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const G = id => (D.PLANETS[id] ? D.PLANETS[id].g : '') + '︎';
  const SG = i => D.SIGNS[i].g + '︎';
  const PN = id => id === 'asc' ? 'Yükselen' : id === 'mc' ? 'Tepe noktası (MC)' : D.PLANETS[id].tr;
  const PGEN = id => id === 'asc' ? "Yükselen'e" : id === 'mc' ? "MC'ye" : D.PLANETS[id].tr;

  const T_MEAN = {
    mars: 'hareket, enerji ve sürtüşme getirir; kısa ve yoğun bir etkidir',
    jupiter: 'genişleme, fırsat ve iyimserlik getirir',
    saturn: 'sınav, sorumluluk ve yeniden yapılanma getirir; yavaş ama kalıcı sonuçlar doğurur',
    uranus: 'ani değişim, özgürleşme isteği ve beklenmedik gelişmeler getirir',
    neptune: 'belirsizlik, hayal gücü ve hassasiyet getirir; sınırlar bulanıklaşabilir',
    pluto: 'derin dönüşüm ve güç meseleleri getirir; uzun süren, köklü bir etkidir'
  };
  const N_MEAN = { asc: 'kişiliğin, bedenin ve dünyaya bakışın', mc: 'kariyerin, hedeflerin ve toplumsal konumun' };
  const ASP_Q = {
    conj: 'Bu temayı doğrudan ve yoğun biçimde hayatına sokar.',
    sext: 'Bunu, değerlendirirsen işe yarayacak bir fırsat olarak sunar.',
    square: 'Bunu zorlayarak, seni harekete geçmeye iterek yaşatır.',
    trine: 'Bunu kolay ve akışkan biçimde, kendiliğinden yaşatır.',
    opp: 'Bunu çoğu zaman başka insanlar ya da dış koşullar üzerinden karşına çıkarır.'
  };
  const ECL = { total: 'tam', annular: 'halkalı', partial: 'parçalı', hybrid: 'hibrit', penumbral: 'yarı gölge' };

  let TZ = 'Europe/Istanbul';
  const fD = ms => new Date(ms).toLocaleDateString('tr-TR', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' });
  const fDT = ms => new Date(ms).toLocaleString('tr-TR', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const fT = ms => new Date(ms).toLocaleTimeString('tr-TR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
  const fShort = ms => new Date(ms).toLocaleDateString('tr-TR', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' });

  function residence(inp) {
    const v = ($('#city2') && $('#city2').value.trim()) || '';
    const c = v && D.CITIES.find(x => x[0].toLocaleLowerCase('tr') === v.toLocaleLowerCase('tr'));
    if (c) return { name: c[0], lat: c[1], lon: c[2], tz: c[3] || 'Europe/Istanbul' };
    return { name: (inp.city || 'doğum yeri'), lat: inp.lat, lon: inp.lon, tz: inp.tz };
  }

  function transitText(e) {
    const as = D.ASPECTS.find(x => x.id === e.type);
    const nm = N_MEAN[e.n] || D.PLANETS[e.n].short;
    return `Gökteki ${D.PLANETS[e.t].tr}, doğum haritandaki ${PN(e.n)} noktasına ${as.tr.toLocaleLowerCase('tr')} açısı yapıyor. ${D.PLANETS[e.t].tr} ${T_MEAN[e.t]}; bu etki ${nm} konusuna yönelir. ${ASP_Q[e.type]}`;
  }
  function dates(e) {
    const ex = e.exacts.length ? `tam isabet: ${e.exacts.map(fShort).join(', ')}` : 'tam isabete ulaşmıyor';
    return `${e.openStart ? 'daha önce başladı' : fShort(e.start)} → ${e.openEnd ? 'sonrasına uzanıyor' : fShort(e.end)} · ${ex}`;
  }

  function render(ch, W, Z, nowMs) {
    const inp = ch.input, res = residence(inp); TZ = res.tz;
    const sky = S.currentSky(nowMs, ch);
    const tr = S.transits(ch, nowMs);
    const cal = S.calendar(ch, nowMs, res.lat, res.lon);
    const retro = S.retroPeriods(nowMs);
    const ph = S.planetaryHours(nowMs, res.lat, res.lon, res.tz);
    const sr = S.solarReturn(ch, nowMs, res.lat, res.lon, inp.houseSystem);
    const prof = S.profection(ch, sr.age);
    const satR = S.returns(ch, 'saturn'), jupR = S.returns(ch, 'jupiter');
    const kir = S.kirans(1800, 2101);
    renderSky(ch, sky, tr, ph, res, nowMs);
    renderCalendar(ch, cal, retro, tr, res, nowMs);
    renderYear(ch, W, Z, sr, prof, satR, jupR, kir, tr, res, nowMs);
    return { tr, sr, prof };
  }

  /* ---------- Gökyüzü (bugün) ---------- */
  function renderSky(ch, sky, tr, ph, res, nowMs) {
    const rows = sky.planets.map(p => `<tr><td>${G(p.id)} ${D.PLANETS[p.id].tr}</td><td>${SG(A.signIdx(p.lon))} ${A.fmtDeg(p.lon)}</td><td>${p.retro ? '<span class="tag neg">retro</span>' : ''}</td><td>${p.natalHouse}. ev</td></tr>`).join('');
    const active = tr.filter(e => e.active).sort((a, b) => b.weight - a.weight || a.nowOrb - b.nowOrb);
    const m = D.MANSIONS[sky.mansion];
    const curH = ph && ph.hours.find(h => h.now);
    $('#p-gokyuzu').innerHTML = `
      <section class="card avoid"><h2>Bugünkü Gökyüzü</h2>
        <p class="muted small">${fDT(nowMs)} itibarıyla, ${esc(res.name)} için. "Ev" sütunu, gökteki gezegenin senin doğum haritanın hangi evinden geçtiğini gösterir.</p>
        <div class="two"><div><table class="t"><thead><tr><th>Gezegen</th><th>Konum</th><th></th><th>Senin haritanda</th></tr></thead><tbody>${rows}</tbody></table></div>
        <div>
          <div class="moonbox"><div class="moonimg">${moonSvg(sky.phaseAngle)}</div><div><b>${sky.phaseName}</b><br>Aydınlık: %${Math.round(sky.illum * 100)}<br>Ay ${D.SIGNS[A.signIdx(sky.planets[1].lon)].tr} burcunda<br>Menzil: <b>${m[0]}</b> <span class="muted small">(${m[1]})</span></div></div>
          ${ph ? `<p style="margin-top:12px">${ph.calWeekday !== ph.weekday ? `Takvimde ${ph.calWeekday} olsa da güneş henüz doğmadığı için klasik usulde hâlâ <b>${ph.weekday}</b> gecesi sayılır; yani` : `Bugün <b>${ph.weekday}</b>, yani`} <b>${D.PLANETS[ph.dayRuler].ot}</b> (${D.PLANETS[ph.dayRuler].tr}) günü. ${curH ? `Şu an ${curH.night ? 'gecenin' : 'gündüzün'} ${curH.night ? curH.no - 12 : curH.no}. saati; saatin sahibi <b>${D.PLANETS[curH.ruler].ot}</b> (${D.PLANETS[curH.ruler].tr}), ${fT(curH.end)}'e kadar.` : ''}</p>` : ''}
        </div></div>
      </section>
      <section class="card"><h2>Şu An Etkili Olan Transitler</h2>
        <p class="muted small">Yavaş gezegenlerin (Mars'tan Plüton'a) doğum haritandaki noktalarla yaptığı açılar. Hızlı gezegenler (Ay, Merkür, Venüs) günlük değiştiği için dahil edilmedi. Önem sırasına göre dizildi.</p>
        ${active.length ? active.map(e => `<div class="item avoid"><h3>${G(e.t)} ${D.PLANETS[e.t].tr} ${D.ASPECTS.find(x => x.id === e.type).g} doğum ${PN(e.n)} — ${D.ASPECTS.find(x => x.id === e.type).tr} <span class="muted small">(şu an ${e.nowOrb.toFixed(1)}° uzakta)</span></h3><p>${esc(transitText(e))}</p><p class="muted small">${dates(e)}</p></div>`).join('') : '<p>Şu an yavaş gezegenlerden belirgin bir transit yok; sakin bir dönem sayılır.</p>'}
      </section>
      ${ph ? `<section class="card avoid"><h2>Bugünün Gezegen Saatleri</h2>
        <p class="muted small">Klasik usulde gündüz (güneş doğuşundan batışına) ve gece on ikişer eşit "saate" bölünür; her saatin sahibi Keldânî sırasıyla değişir. Osmanlı saatnâmelerindeki ve "eşref saat" anlayışındaki hesap budur. Güneş doğuşu ${fT(ph.rise)}, batışı ${fT(ph.set)}.</p>
        <div class="hours">${ph.hours.map(h => `<div class="hr${h.now ? ' now' : ''}${h.night ? ' nt' : ''}"><small>${h.night ? 'Gece ' + (h.no - 12) : 'Gündüz ' + h.no}</small><b>${G(h.ruler)} ${D.PLANETS[h.ruler].ot}</b><small>${fT(h.start)}–${fT(h.end)}</small></div>`).join('')}</div>
      </section>` : ''}
      ${window.AstroBook ? window.AstroBook.section(ph) : ''}`;
  }
  function moonSvg(phase) {
    // phase: 0 yeni, 180 dolunay
    const r = 26, k = Math.cos(phase * Math.PI / 180); const waxing = phase < 180;
    const lit = waxing ? 1 : -1; // sağ taraf aydınlık (kuzey yarımküre, büyüyen)
    const rx = Math.abs(k) * r;
    const sweepOuter = waxing ? 1 : 0;
    const sweepInner = (k > 0) === waxing ? 0 : 1;
    const d = `M30,${30 - r} A${r},${r} 0 0 ${sweepOuter} 30,${30 + r} A${rx},${r} 0 0 ${sweepInner} 30,${30 - r}Z`;
    return `<svg viewBox="0 0 60 60" width="60" height="60"><circle cx="30" cy="30" r="${r}" fill="#3a3f55"/><path d="${d}" fill="#f3e3b0"/></svg>`;
  }

  /* ---------- Takvim (12 ay) ---------- */
  function renderCalendar(ch, cal, retro, tr, res, nowMs) {
    const nat = id => PN(id);
    const lines = cal.map(e => {
      let icon = '', title = '', body = '', cls = '';
      if (e.kind === 'solarEclipse' || e.kind === 'lunarEclipse') {
        const sol = e.kind === 'solarEclipse'; cls = 'ecl';
        icon = sol ? '●' : '◐';
        title = `${sol ? 'Güneş' : 'Ay'} tutulması (${ECL[e.sub] || e.sub}) — ${D.SIGNS[A.signIdx(e.lon)].tr} ${A.fmtDeg(e.lon, false)}`;
        body = (e.local ? (sol ? `${esc(res.name)}'dan parçalı olarak görülebilir (Güneş'in yaklaşık %${Math.round((e.local.obsc || 0) * 100)}'i örtülür).` : `${esc(res.name)}'dan görülebilir.`) : `${esc(res.name)}'dan görülmez.`) +
          ` Haritanda ${C.houseOf(e.lon, ch.cusps)}. eve düşüyor (${D.HOUSES[C.houseOf(e.lon, ch.cusps) - 1].area}).` +
          (e.hits.length ? ` <b>Doğum ${e.hits.map(nat).join(', ')} noktasına 3°'den yakın</b>: klasik gelenekte tutulmanın kişisel olarak en çok hissedildiği durum budur.` : '');
      } else if (e.kind === 'newMoon' || e.kind === 'fullMoon') {
        const nm = e.kind === 'newMoon'; icon = nm ? '○' : '◯'; cls = 'lun';
        title = `${nm ? 'Yeni Ay' : 'Dolunay'} — ${D.SIGNS[A.signIdx(e.lon)].tr} ${A.fmtDeg(e.lon, false)}`;
        body = `Haritanın ${e.house}. evinde: ${nm ? 'yeni başlangıçlar ve niyetler' : 'sonuçlanma, olgunlaşma ve farkına varma'} ${D.HOUSES[e.house - 1].area} alanında öne çıkar.` +
          (e.hits.length ? ` Doğum ${e.hits.map(nat).join(', ')} noktana denk geliyor.` : '');
      } else if (e.kind === 'ingress') {
        icon = G(e.id); cls = 'ing';
        title = `${D.PLANETS[e.id].tr} ${D.SIGNS[e.sign].tr} burcuna geçiyor${e.retro ? ' (geri harekette)' : ''}`;
        const fast = ['sun', 'mercury', 'venus', 'mars'].includes(e.id);
        body = fast ? `Senin haritanda ${C.houseOf(e.sign * 30 + 0.01, ch.cusps)}. eve giriyor.` :
          `${D.PLANETS[e.id].theme} bir süre ${D.SIGNS[e.sign].style} ifade bulur; senin haritanda ${C.houseOf(e.sign * 30 + 0.01, ch.cusps)}. eve giriyor. Yavaş bir gezegen olduğu için bu geçiş uzun süreli bir iklim değişikliği sayılır.`;
        if (fast) cls += ' fast';
      } else if (e.kind === 'stationR' || e.kind === 'stationD') {
        icon = G(e.id); cls = 'sta';
        title = e.kind === 'stationR' ? `${D.PLANETS[e.id].tr} geri harekete başlıyor (retro)` : `${D.PLANETS[e.id].tr} düz harekete dönüyor`;
        body = e.kind === 'stationR' ? `${D.SIGNS[A.signIdx(e.lon)].tr} ${A.fmtDeg(e.lon, false)}'de duruyor. Geleneksel yorumda ${D.PLANETS[e.id].short} konularında gözden geçirme, gecikme ve yeniden ele alma dönemi.` : `${D.SIGNS[A.signIdx(e.lon)].tr} ${A.fmtDeg(e.lon, false)}'de duruyor. Ertelenen ${D.PLANETS[e.id].short} konuları yeniden ileri gitmeye başlar.`;
      }
      return `<div class="ev ${cls} avoid"><div class="evd">${fShort(e.ms)}<br><small>${fT(e.ms)}</small></div><div class="evi">${icon}</div><div><b>${title}</b><br><span class="small">${body}</span></div></div>`;
    }).join('');
    const upcoming = tr.filter(e => e.start > nowMs && e.start < nowMs + 365 * S.DAY).sort((a, b) => b.weight - a.weight).slice(0, 12).sort((a, b) => a.start - b.start);
    $('#p-takvim').innerHTML = `
      <section class="card avoid"><h2>Retro Dönemleri</h2>
        <table class="t"><thead><tr><th>Gezegen</th><th>Başlangıç</th><th>Bitiş</th><th></th></tr></thead><tbody>
        ${retro.map(r => `<tr class="${(r.start === null || r.start <= nowMs) && (r.end === null || r.end > nowMs) ? 'cur' : ''}"><td>${G(r.id)} ${D.PLANETS[r.id].tr}</td><td>${r.start ? fD(r.start) : '—'}</td><td>${r.end ? fD(r.end) : '(bir yıldan sonra)'}</td><td>${(r.start === null || r.start <= nowMs) && (r.end === null || r.end > nowMs) ? 'şu an sürüyor' : ''}</td></tr>`).join('')}
        </tbody></table>
      </section>
      <section class="card"><h2>Yaklaşan Önemli Transitler (12 ay)</h2>
        ${upcoming.length ? upcoming.map(e => `<div class="item avoid"><h3>${G(e.t)} ${D.PLANETS[e.t].tr} ${D.ASPECTS.find(x => x.id === e.type).g} doğum ${PN(e.n)} — ${D.ASPECTS.find(x => x.id === e.type).tr}</h3><p>${esc(transitText(e))}</p><p class="muted small">${dates(e)}</p></div>`).join('') : '<p>Önümüzdeki 12 ayda yeni başlayan önemli bir transit yok.</p>'}
      </section>
      <section class="card"><h2>12 Aylık Gökyüzü Takvimi</h2>
        <p class="muted small">Saatler ${esc(res.name)} yerel saatine göredir. Tutulma görünürlüğü ${esc(res.name)} için hesaplanmıştır.</p>
        <div class="cal">${lines}</div>
      </section>`;
  }

  /* ---------- Yıllık dönem ---------- */
  function renderYear(ch, W, Z, sr, prof, satR, jupR, kir, tr, res, nowMs) {
    const src = sr.chart;
    const srAsc = A.signIdx(src.asc), srAscInNatal = C.houseOf(src.asc, ch.cusps);
    const ang = src.planets.filter(p => D.CLASSICAL.includes(p.id) && [1, 4, 7, 10].includes(p.house));
    const lordZ = Z.planets.find(p => p.id === prof.lord);
    const lordTr = tr.filter(e => e.t === prof.lord && e.end > nowMs && e.start < sr.next);
    const lordTo = tr.filter(e => e.n === prof.lord && e.end > nowMs && e.start < sr.next);
    const birthMs = ch.utc.getTime();
    const before = kir.filter(k => k.ms <= birthMs).slice(-1)[0], cur = kir.filter(k => k.ms <= nowMs).slice(-1)[0], next = kir.find(k => k.ms > nowMs);
    const EL = { ates: 'ateş', toprak: 'toprak', hava: 'hava', su: 'su' };
    const retRow = (r, nm) => `<tr class="${r.first <= nowMs && r.last + 200 * S.DAY >= nowMs ? 'cur' : ''}"><td>${nm}</td><td>${r.age.toFixed(1)}</td><td>${r.hits.map(fShort).join(', ')}</td><td>${r.first > nowMs ? 'gelecek' : r.last + 200 * S.DAY >= nowMs ? 'şu an' : 'geçti'}</td></tr>`;
    $('#p-yil').innerHTML = `
      <section class="card avoid"><h2>Tahvîl-i Sâl: Bu Yılın Haritası</h2>
        <p>Osmanlı müneccimleri her doğum gününde, Güneş'in doğum anındaki derecesine tam olarak döndüğü anın haritasını çıkarır, buna <b>tahvîl-i sâl</b> (yılın dönüşümü) derlerdi. Batı'da "solar return" denir. Senin bu yılki tahvîlin <b>${fDT(sr.ms)}</b> anında gerçekleşti (${esc(res.name)} için). Bir sonraki: ${fDT(sr.next)}.</p>
        <div class="two"><div>${miniWheel(src)}</div><div>
          <p>Yılın tâli'i (yükseleni): <b>${D.SIGNS[srAsc].ot}</b> (${D.SIGNS[srAsc].tr}) ${A.fmtDeg(src.asc, false)}. Bu derece doğum haritanın <b>${srAscInNatal}. evine</b> düşüyor: bu yıl ${D.HOUSES[srAscInNatal - 1].area} konularının belirgin olduğuna işaret sayılır.</p>
          <p>Tahvîl Güneş'i ${src.planets[0].house}. beytte: yılın asıl enerjisi ${D.HOUSES[src.planets[0].house - 1].area} alanına yönelir.</p>
          ${ang.length ? `<p>Köşe beytlerde (1, 4, 7, 10) bulunan seyyâreler yılın en etkili gezegenleri sayılır: ${ang.map(p => `<b>${D.PLANETS[p.id].ot}</b> (${p.house}. beyt)`).join(', ')}.</p>` : '<p>Köşe beytlerde seyyâre yok; yıl daha sakin ve iç odaklı geçebilir.</p>'}
        </div></div>
      </section>
      <section class="card avoid"><h2>İntihâ: Yılın Sahibi</h2>
        <p>İntihâ usulünde tâli' her yaşta bir burç ilerler. ${prof.age} yaşını tamamladığın bu yılda intihâ <b>${prof.house}. beyte</b>, <b>${D.SIGNS[prof.sign].ot}</b> (${D.SIGNS[prof.sign].tr}) burcuna ulaştı. Bu burcun sahibi <b>${D.PLANETS[prof.lord].ot}</b> (${D.PLANETS[prof.lord].tr}) bu yılın "sâhib-i sâl"idir, yani yılın sahibi.</p>
        <p>Klasik okumaya göre bu yıl ${D.HOUSES[prof.house - 1].area} konuları öne çıkar. ${D.PLANETS[prof.lord].ot} doğum haritanda ${lordZ.house}. beytte ve makam puanı ${lordZ.dg.score > 0 ? '+' : ''}${lordZ.dg.score}: ${lordZ.dg.score >= 4 ? 'güçlü bir yıl sahibi, işlerin desteklendiğine işaret sayılır' : lordZ.dg.score <= -4 ? 'zayıf düşmüş bir yıl sahibi, emek isteyen bir yıla işaret sayılır' : 'orta hâlde bir yıl sahibi'}.</p>
        ${lordTr.length || lordTo.length ? `<p>Yılın sahibinin bu yılki transitleri özellikle önemli sayılır: ${[...lordTr, ...lordTo].slice(0, 6).map(e => `${D.PLANETS[e.t].tr} ${D.ASPECTS.find(x => x.id === e.type).g} ${PN(e.n)} (${e.exacts.length ? fShort(e.exacts[0]) : fShort(e.start)})`).join('; ')}.</p>` : ''}
        <p class="muted small">Fardâr usulüne göre ise şu an ${Z.curF ? `<b>${D.PLANETS[Z.curF.id].ot}</b> dönemindesin${Z.curSub ? ` (alt dönem ${D.PLANETS[Z.curSub.id].ot})` : ''}` : 'fardâr süresi (75 yıl) dışındasın'}.</p>
      </section>
      <section class="card avoid"><h2>Hayatın Büyük Döngüleri</h2>
        <p class="muted small">Satürn yaklaşık 29,5 yılda, Jüpiter yaklaşık 12 yılda doğum haritandaki yerine döner. Satürn dönüşü olgunlaşma ve hayatın yapısını gözden geçirme, Jüpiter dönüşü yeni bir büyüme döngüsünün başlangıcı olarak yorumlanır. Retro nedeniyle bazı dönüşler birkaç kez isabet eder.</p>
        <table class="t"><thead><tr><th>Döngü</th><th>Yaş</th><th>Tam isabet tarihleri</th><th></th></tr></thead><tbody>
        ${satR.filter(r => r.age < 92).map(r => retRow(r, `${G('saturn')} Satürn dönüşü`)).join('')}
        ${jupR.filter(r => r.age < 92).map(r => retRow(r, `${G('jupiter')} Jüpiter dönüşü`)).join('')}
        </tbody></table>
      </section>
      <section class="card avoid"><h2>Kırânlar: Çağın Saati</h2>
        <p>Müşterî (Jüpiter) ile Zühal'in (Satürn) yaklaşık 20 yılda bir gerçekleşen kavuşumuna <b>kırân</b> denir. Ebû Ma'şer'den Osmanlı müneccimlerine kadar bu gelenekte kırânlar, hükümdarlıkların, dinlerin ve büyük dönemlerin işareti olarak yorumlanırdı. Kırânlar yaklaşık 200–240 yıl aynı elementin (müselles) burçlarında kalır, sonra bir sonraki elemente geçer.</p>
        <ul>
          ${before ? `<li>Doğumundan önceki son kırân: <b>${fD(before.ms)}</b>, ${D.SIGNS[before.sign].ot} (${D.SIGNS[before.sign].tr}), ${EL[before.el]} müsellesi. Senin kuşağının "çağı" bu kırânla başlamış sayılır.</li>` : ''}
          ${cur ? `<li>İçinde bulunduğumuz kırân: <b>${fD(cur.ms)}</b>, ${D.SIGNS[cur.sign].ot} (${D.SIGNS[cur.sign].tr}), ${EL[cur.el]} müsellesi.${cur.el === 'hava' && new Date(cur.ms).getUTCFullYear() === 2020 ? ' 2020 kırânıyla birlikte uzun bir hava müsellesi dönemi başladı (1980\'deki Terazi kırânı bunun ilk habercisiydi). Geleneksel yorumda hava, fikir, iletişim ve ağlarla ilişkilendirilir.' : ''}</li>` : ''}
          ${next ? `<li>Bir sonraki kırân: <b>${fD(next.ms)}</b>, ${D.SIGNS[next.sign].ot} (${D.SIGNS[next.sign].tr}).</li>` : ''}
        </ul>
        <table class="t"><thead><tr><th>Tarih</th><th>Burç</th><th>Müselles</th></tr></thead><tbody>
        ${kir.filter(k => k.ms > Date.UTC(1900, 0, 1)).map(k => `<tr class="${k === cur ? 'cur' : ''}"><td>${fD(k.ms)}${k.count > 1 ? ` <small class="muted">(${k.count} kez)</small>` : ''}</td><td>${SG(k.sign)} ${D.SIGNS[k.sign].ot} / ${D.SIGNS[k.sign].tr}</td><td>${EL[k.el]}</td></tr>`).join('')}
        </tbody></table>
      </section>`;
  }
  function miniWheel(chart) {
    const S2 = 300, c = 150, R1 = 140, R2 = 112, R3 = 70;
    const ang = l => (180 + (l - chart.asc)) * Math.PI / 180, xy = (l, r) => [c + r * Math.cos(ang(l)), c - r * Math.sin(ang(l))];
    let s = `<svg viewBox="0 0 ${S2} ${S2}" class="wheel" style="max-width:300px"><circle cx="${c}" cy="${c}" r="${R1}" class="ring"/><circle cx="${c}" cy="${c}" r="${R2}" class="ring2"/><circle cx="${c}" cy="${c}" r="${R3}" class="ring2"/>`;
    for (let i = 0; i < 12; i++) { const [x0, y0] = xy(i * 30, R1), [x1, y1] = xy(i * 30, R2); s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#b9a984"/>`; const [gx, gy] = xy(i * 30 + 15, (R1 + R2) / 2); s += `<text x="${gx}" y="${gy}" class="sg" style="font-size:13px">${SG(i)}</text>`; }
    chart.cusps.forEach((cu, i) => { const ax = [0, 3, 6, 9].includes(i); const [x0, y0] = xy(cu, R2), [x1, y1] = xy(cu, ax ? 0 : R3); s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${ax ? '#2a3557' : '#cbbf9f'}" stroke-width="${ax ? 1.3 : .6}"/>`; });
    const ps = chart.planets.filter(p => D.CLASSICAL.includes(p.id)).map(p => ({ id: p.id, lon: p.lon, d: p.lon })).sort((a, b) => a.lon - b.lon);
    for (let it = 0; it < 30; it++) for (let i = 0; i < ps.length; i++) { const a = ps[i], b = ps[(i + 1) % ps.length], g = C.norm(b.d - a.d); if (g < 10) { a.d = C.norm(a.d - (10 - g) / 2); b.d = C.norm(b.d + (10 - g) / 2); } }
    ps.forEach(p => { const [x, y] = xy(p.d, (R2 + R3) / 2); s += `<text x="${x}" y="${y}" class="pg" style="font-size:14px">${G(p.id)}</text>`; });
    return s + '</svg>';
  }

  window.AstroSkyUI = { render, residence };
})();
