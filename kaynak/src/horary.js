/* Soru haritası (horary, ilm-i nücûmda "mesâil"): sorunun sorulduğu anın haritası.
   Yöntem: William Lilly, Christian Astrology (Londra, 1647), II. Kitap — telifsiz. Kurallar burada kendi sözlerimizle özetlenmiştir.
   Ev sistemi Regiomontanus (Lilly'nin kullandığı), yalnızca yedi klasik gezegen, Ptolemaios açıları (kavuşum, altmışlık, kare, üçgen, karşıt).
   Global: AstroHorary */
(function (root) {
  const C = root.AstroCore || (typeof require !== 'undefined' ? require('./core.js') : null);
  const D = root.AstroData || (typeof require !== 'undefined' ? require('./data.js') : null);
  const A = root.AstroAnalysis || (typeof require !== 'undefined' ? require('./analysis.js') : null);
  const S = root.AstroSky || (typeof require !== 'undefined' ? (() => { try { return require('./sky.js'); } catch (e) { return null; } })() : null);
  const SEVEN = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
  const RULER = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter']; // klasik hâne sahipleri
  const MEAN = { sun: 0.9856, moon: 13.176, mercury: 0.9856, venus: 0.9856, mars: 0.524, jupiter: 0.083, saturn: 0.034 }; // ortalama günlük hız
  const ASP = [[0, 'conj', 'kavuşum'], [60, 'sext', 'altmışlık'], [90, 'square', 'kare'], [120, 'trine', 'üçgen'], [180, 'opp', 'karşıt']];
  const NATURE = { saturn: 'soğuk-kuru', jupiter: 'sıcak-nemli', mars: 'sıcak-kuru', sun: 'sıcak-kuru', venus: 'soğuk-nemli', mercury: 'değişken', moon: 'soğuk-nemli' };
  const DAY = 86400000;
  const LILLY_TRIP = { ates: ['sun', 'jupiter'], toprak: ['venus', 'moon'], hava: ['saturn', 'mercury'], su: ['mars'] }; // Lilly'nin (Ptolemaios) müselles sahipleri
  const norm = x => ((x % 360) + 360) % 360, sgn = l => Math.floor(norm(l) / 30), inS = l => norm(l) % 30;
  const angDiff = (a, b) => { let d = norm(a - b); if (d > 180) d -= 360; return d; };

  // Sorunun konusu → radix ev (Lilly'nin ev anlamları)
  const TOPICS = [
    ['self', 1, 'Kendim: sağlığım, durumum, hayatımın gidişi'],
    ['money', 2, 'Para, kazanç, maaş, borç alacak, benim bir eşyam'],
    ['lost', 2, 'Kayıp eşya (bulunur mu, nerede?)'],
    ['sibling', 3, 'Kardeş, komşu, kısa yolculuk, haber, mesaj, belge, söylenti'],
    ['home', 4, 'Ev, arsa, mülk, taşınma, baba, bir işin sonucu'],
    ['child', 5, 'Çocuk, hamilelik, eğlence, haber gelir mi'],
    ['illness', 6, 'Hastalık, çalışan, küçük hayvan, gündelik iş'],
    ['partner', 7, 'Evlilik, sevgili, eş, ortaklık, rakip, dava karşı tarafı, hırsız'],
    ['death', 8, 'Miras, ortağın parası, kredi, sigorta, korku'],
    ['travel', 9, 'Uzun yolculuk, yurt dışı, eğitim, sınav, din, hukuk ve mahkeme'],
    ['career', 10, 'İş, kariyer, terfi, işe alınır mıyım, otorite, anne'],
    ['friend', 11, 'Arkadaş, umut ve dilek, destek'],
    ['enemy', 12, 'Gizli düşman, hastane, hapis, gizli işler, büyük hayvan']
  ];
  // Soru başkası hakkındaysa o kişinin evi (sayım ondan başlar: "evleri döndürmek")
  const PERSONS = [[1, 'Kendim'], [3, 'Kardeşim'], [4, 'Babam'], [5, 'Çocuğum'], [7, 'Eşim / sevgilim / ortağım'], [10, 'Annem'], [11, 'Arkadaşım']];

  const lon = (id, ms) => C.lonOf(id, new Date(ms));
  const spd = (id, ms) => id === 'sun' ? 0.9856 : C.speedOf(id, new Date(ms));
  const P = id => D.PLANETS[id].tr;
  const ACC = { sun: "Güneş'i", moon: "Ay'ı", mercury: "Merkür'ü", venus: "Venüs'ü", mars: "Mars'ı", jupiter: "Jüpiter'i", saturn: "Satürn'ü" };
  const ABL = { sun: "Güneş'ten", moon: "Ay'dan", mercury: "Merkür'den", venus: "Venüs'ten", mars: "Mars'tan", jupiter: "Jüpiter'den", saturn: "Satürn'den" };
  const DAT = { sun: "Güneş'e", moon: "Ay'a", mercury: "Merkür'e", venus: "Venüs'e", mars: "Mars'a", jupiter: "Jüpiter'e", saturn: "Satürn'e" };

  /* İki gezegenin bir sonraki tam Ptolemaios açısı (ileri ya da geri zamanda).
     keepA / keepB: o gezegen burcundan çıkmadan gerçekleşmeli mi. */
  function findAspect(a, b, t0, dir, opt) {
    opt = opt || {};
    const fast = a === 'moon' || b === 'moon', step = (fast ? 0.04 : (a === 'mercury' || b === 'mercury' || a === 'venus' || b === 'venus' || a === 'sun' || b === 'sun') ? 0.25 : 1) * DAY;
    const maxMs = (opt.maxDays || (fast ? 3.5 : 800)) * DAY;
    const sa = sgn(lon(a, t0)), sb = sgn(lon(b, t0));
    const keepA = opt.keepA !== false, keepB = opt.keepB !== false;
    const sep = t => angDiff(lon(b, t), lon(a, t));
    let tPrev = t0, sPrev = sep(t0), stA = false, stB = false;
    let vA = spd(a, t0), vB = spd(b, t0);
    for (let k = 1; k * step <= maxMs; k++) {
      const t = t0 + dir * k * step, s = sep(t);
      // burçtan çıktı mı?
      const outA = sgn(lon(a, t)) !== sa, outB = sgn(lon(b, t)) !== sb;
      // tam açı arama: |ayrım| - açı işaret değiştirdi mi
      for (const [ang, id, tr] of ASP) {
        let f0, f1;
        if (ang === 0) { if (Math.abs(sPrev) > 30 || Math.abs(s) > 30) continue; f0 = sPrev; f1 = s; }
        else if (ang === 180) { if (Math.abs(sPrev) < 150 || Math.abs(s) < 150) continue; f0 = norm(sPrev) - 180; f1 = norm(s) - 180; }
        else { f0 = Math.abs(sPrev) - ang; f1 = Math.abs(s) - ang; }
        if (f0 === 0 || (f0 < 0) !== (f1 < 0)) {
          // ikiye bölerek tam anı bul
          let lo = tPrev, hi = t, flo = f0;
          for (let it = 0; it < 40; it++) {
            const m = (lo + hi) / 2, sm = sep(m);
            const fm = ang === 0 ? sm : ang === 180 ? norm(sm) - 180 : Math.abs(sm) - ang;
            if ((fm < 0) === (flo < 0)) { lo = m; flo = fm; } else hi = m;
          }
          const te = (lo + hi) / 2;
          const inA = sgn(lon(a, te)) === sa, inB = sgn(lon(b, te)) === sb;
          if ((!keepA || inA) && (!keepB || inB)) {
            return { a, b, type: id, angle: ang, tr, ms: te, days: Math.abs(te - t0) / DAY, stationA: stA, stationB: stB, degA: Math.abs(angDiff(lon(a, te), lon(a, t0))), degB: Math.abs(angDiff(lon(b, te), lon(b, t0))) };
          }
        }
      }
      if ((keepA && outA) || (keepB && outB)) return null;
      const nA = spd(a, t), nB = spd(b, t);
      if ((nA < 0) !== (vA < 0)) stA = true; if ((nB < 0) !== (vB < 0)) stB = true; vA = nA; vB = nB;
      tPrev = t; sPrev = s;
    }
    return null;
  }

  // Bir gezegenin, başka birinin makamlarında (kabul) bulunması: host, guest'i kabul eder

  /* Ay boşta (void of course) dönemleri: Ay'ın burcundan çıkmadan önceki son tam Ptolemaios açısından burç değiştirdiği ana kadar.
     modern=false: yalnızca yedi klasik gezegen (Lilly); modern=true: Uranüs, Neptün, Plüton da sayılır. */
  function moonIngresses(fromMs, toMs) {
    const out = []; let t = fromMs, s = sgn(lon('moon', t));
    for (t = fromMs + 3600000; t <= toMs + 3600000; t += 3600000) {
      const s2 = sgn(lon('moon', t));
      if (s2 !== s) {
        let lo = t - 3600000, hi = t;
        for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (sgn(lon('moon', m)) === s) lo = m; else hi = m; }
        out.push({ ms: hi, sign: s2 }); s = s2;
      }
    }
    return out;
  }
  function vocPeriods(fromMs, days, modern) {
    const PL = SEVEN.filter(x => x !== 'moon').concat(modern ? ['uranus', 'neptune', 'pluto'] : []);
    const ing = moonIngresses(fromMs - 3 * DAY, fromMs + days * DAY), res = [];
    for (let i = 1; i < ing.length; i++) {
      const start = ing[i - 1].ms, end = ing[i].ms, sign = ing[i - 1].sign;
      const probe = end - 60000; // burçtan çıkmadan bir dakika önce
      let last = null;
      PL.forEach(x => { const f = findAspect('moon', x, probe, -1, { keepB: false }); if (f && f.ms >= start - 1000 && (!last || f.ms > last.ms)) last = f; });
      const vStart = last ? last.ms : start;
      if (end >= fromMs - DAY) res.push({ start: vStart, end, sign, next: ing[i].sign, last, hours: (end - vStart) / 3600000 });
    }
    return res;
  }
  function receptionOf(host, guestLon, isDay) {
    const si = sgn(guestLon), d = inS(guestLon), out = [];
    if (RULER[si] === host) out.push('hâne');
    if (D.EXALT[host] && D.EXALT[host][0] === si) out.push('şeref');
    const el = D.SIGNS[si].el, tr = D.TRIPLICITY[el]; if ((isDay ? tr[0] : tr[1]) === host) out.push('müselles');
    if (D.TERMS[si].find(t => d < t[1])[0] === host) out.push('had');
    if (D.CHALDEAN[(si * 3 + Math.floor(d / 10) + 2) % 7] === host) out.push('vech');
    return out;
  }

  function condition(ch, id, ms) {
    const p = ch.planets.find(x => x.id === id), dg = A.dignities(id, p.lon, ch.isDay);
    const sun = ch.planets.find(x => x.id === 'sun'), dSun = Math.abs(angDiff(p.lon, sun.lon));
    const ess = []; if (dg.dom) ess.push('hânesinde'); if (dg.exalt) ess.push('şerefinde'); if (dg.trip) ess.push('müsellesinde'); if (dg.term) ess.push('haddinde'); if (dg.face) ess.push('vechinde');
    if (dg.det) ess.push('vebâlinde'); if (dg.fall) ess.push('hubûtunda'); if (dg.peregrine) ess.push('garîb (hiçbir makamı yok)');
    const ang = [1, 4, 7, 10].includes(p.house) ? 'köşe evde (güçlü)' : [2, 5, 8, 11].includes(p.house) ? 'ardıl evde (orta)' : 'düşen evde (zayıf)';
    const acc = [ang];
    if (id !== 'sun' && id !== 'moon' && p.speed < 0) acc.push('geri harekette (rücû): işler geri döner, sözünden döner');
    if (id !== 'sun') {
      if (dSun <= 17 / 60) acc.push('kalbü\'ş-şems (cazimi): Güneş\'in kalbinde, çok güçlü');
      else if (dSun <= 8.5) acc.push('yanık (muhterik): çok zayıf, gizli ya da korkmuş');
      else if (dSun <= 17) acc.push('Güneş ışınları altında: zayıf');
    }
    const r = Math.abs(p.speed) / MEAN[id];
    acc.push(r > 1.1 ? 'ortalamadan hızlı' : r < 0.9 ? 'ortalamadan yavaş' : 'ortalama hızda');
    if (id === 'moon') { const el = norm(p.lon - sun.lon); acc.push(el < 180 ? 'ışığı artıyor (büyüyen Ay)' : 'ışığı azalıyor (küçülen Ay)'); }
    let score = dg.score + ([1, 4, 7, 10].includes(p.house) ? 4 : [2, 5, 8, 11].includes(p.house) ? 2 : -2) + (p.speed < 0 && id !== 'sun' && id !== 'moon' ? -5 : 0) + (id !== 'sun' ? (dSun <= 17 / 60 ? 5 : dSun <= 8.5 ? -5 : dSun <= 17 ? -4 : 0) : 0);
    return { id, lon: p.lon, sign: sgn(p.lon), deg: inS(p.lon), house: p.house, retro: p.speed < 0 && id !== 'sun' && id !== 'moon', speed: p.speed, ess, acc, dg, score };
  }

  function judge(inp) {
    // inp: { ms, lat, lon, tz, topic, person, house (isteğe bağlı) }
    const ms = inp.ms, ch = C.computeChartUtc(new Date(ms), inp.lat, inp.lon, 'regiomontanus', ['fortune']);
    const topic = TOPICS.find(t => t[0] === inp.topic) || TOPICS[0];
    const person = +(inp.person || 1);
    const qHouse = inp.house ? +inp.house : ((person - 1) + (topic[1] - 1)) % 12 + 1;
    const ascSign = sgn(ch.asc), qSign = sgn(ch.cusps[qHouse - 1]), pSign = sgn(ch.cusps[person - 1]);
    const querent = person === 1 ? RULER[ascSign] : RULER[pSign];
    let quesited = RULER[qSign];
    const notes = [], warns = [];
    let coSig = 'moon';
    if (quesited === querent) notes.push(`Sorana ve sorulan işe aynı gezegen (${P(querent)}) işaret ediyor. Lilly bu durumda sorulan iş için Ay'a ya da o evdeki gezegene bakmayı önerir; bu yüzden aşağıda Ay da sorulan işin ikinci göstergesi olarak tartılıyor.`);
    // Yargıdan önce dikkat edilecekler (Lilly, CA II)
    const ascDeg = inS(ch.asc), moon = ch.planets.find(p => p.id === 'moon'), sat = ch.planets.find(p => p.id === 'saturn');
    if (ascDeg < 3) warns.push(`Yükselen derece çok erken (${ascDeg.toFixed(1)}°): soru için henüz erken, durum olgunlaşmamış ya da soran işin başında. (Kısa doğuşlu burçlarda bu uyarı yumuşar.)`);
    if (ascDeg > 27) warns.push(`Yükselen derece çok geç (${ascDeg.toFixed(1)}°): iş büyük ölçüde olup bitmiş, artık soruyla değiştirilecek pek bir şey kalmamış ya da soran sonucu zaten biliyor.`);
    // Ay boşta mı?
    const moonNext = SEVEN.filter(x => x !== 'moon').map(x => findAspect('moon', x, ms, 1, { keepB: false })).filter(Boolean).sort((a, b) => a.ms - b.ms);
    const moonLast = SEVEN.filter(x => x !== 'moon').map(x => findAspect('moon', x, ms, -1, { keepB: false })).filter(Boolean).sort((a, b) => b.ms - a.ms);
    const voc = moonNext.length === 0;
    const vocEnd = voc ? (moonIngresses(ms, ms + 3 * DAY)[0] || null) : null;
    if (voc) { const fT = ms2 => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(ms2)); warns.push(`Ay boşta (seyrü'l-hâlî, void of course; başlangıç: ${moonLast[0] ? fT(moonLast[0].ms) : 'Ay burcuna girdiğinden beri'}${vocEnd ? ` · bitiş: ${fT(vocEnd.ms)}, Ay ${D.SIGNS[vocEnd.sign].tr} burcuna geçince` : ''}): burcundan çıkmadan hiçbir gezegenle tam açı yapmıyor. Lilly'ye göre "hiçbir şey olmaz", iş olduğu gibi kalır ya da boşa çıkar.${[1, 3, 8, 11].includes(sgn(moon.lon)) ? ` Ancak Ay ${D.SIGNS[sgn(moon.lon)].tr} burcunda; Lilly bu burçlarda (Boğa, Yengeç, Yay, Balık) Ay boşta olsa da işin bir ölçüde yürüyebileceğini söyler.` : ''}`); }
    const mL = norm(moon.lon); if (mL >= 195 && mL <= 225) warns.push('Ay "yanık yol"da (via combusta, Terazi 15° – Akrep 15°): işler karışık, beklenmedik engeller; Lilly bu bölgeyi uğursuz sayar.');
    if (sat.house === 1) warns.push('Satürn 1. evde: Lilly\'ye göre sorunun sonucu soranın istediği gibi olmaz ya da iş ağır yürür.');
    if (sat.house === 7) warns.push('Satürn 7. evde: Lilly\'ye göre yorumcunun (müneccimin) yargısı yanılabilir; dikkatli olunmalı.');
    // gezegen saati ile radikallik
    let hour = null, radical = null;
    try {
      if (S) { const ph = S.planetaryHours(ms, inp.lat, inp.lon, inp.tz || 'Europe/Istanbul'); hour = ph && ph.hours.find(h => h.now); if (hour) hour.dayRuler = ph.dayRuler; }
      if (hour) {
        const ascLord = RULER[ascSign], el = D.SIGNS[ascSign].el, tr = LILLY_TRIP[el];
        const ok = hour.ruler === ascLord || tr.includes(hour.ruler) || (NATURE[hour.ruler] === NATURE[ascLord] && NATURE[ascLord] !== 'değişken');
        radical = { ok, hourLord: hour.ruler, ascLord };
        if (!ok) warns.push(`Saat sahibi (${P(hour.ruler)}) ile yükselenin sahibi (${P(ascLord)}) aynı gezegen değil, aynı müselles ya da aynı tabiatta değil: Lilly'ye göre harita tam "radikal" sayılmaz; soru acele, ciddiyetsiz ya da yanlış anda sorulmuş olabilir.`);
      }
    } catch (e) { }
    // göstergeler
    const sigs = { querent: condition(ch, querent, ms), moon: condition(ch, 'moon', ms), quesited: condition(ch, quesited, ms) };
    const inQ = ch.planets.filter(p => SEVEN.includes(p.id) && p.house === qHouse).map(p => p.id);
    const in1 = ch.planets.filter(p => SEVEN.includes(p.id) && p.house === (person === 1 ? 1 : person)).map(p => p.id);
    // kavuşma (perfection)
    const pairs = [[querent, quesited, 'Soranın göstergesi ile sorulan işin göstergesi']];
    if (quesited !== 'moon' && querent !== 'moon') pairs.push(['moon', quesited, 'Ay (soranın ikinci göstergesi) ile sorulan işin göstergesi']);
    const perf = [];
    pairs.forEach(([a, b, label]) => {
      if (a === b) return;
      const f = findAspect(a, b, ms, 1, {});
      perf.push({ a, b, label, f });
    });
    const main = perf[0] && perf[0].f;
    // araya girme (men, prohibition): ana kavuşmadan önce başka bir gezegen göstergelerden birine tam açı yapıyor
    const prohib = [];
    if (main) SEVEN.filter(x => x !== querent && x !== quesited).forEach(x => {
      [querent, quesited].forEach(s => { const f = findAspect(x, s, ms, 1, { maxDays: Math.min(main.days + 0.01, x === 'moon' || s === 'moon' ? 3.5 : 800) }); if (f && f.ms < main.ms) prohib.push(f); });
    });
    // ışık nakli (translation) ve ışık toplama (collection)
    const trans = [], coll = [];
    if (querent !== quesited) SEVEN.filter(x => x !== querent && x !== quesited).forEach(x => {
      [[querent, quesited], [quesited, querent]].forEach(([s1, s2]) => {
        if (MEAN[x] <= Math.max(MEAN[s1], MEAN[s2]) && x !== 'moon') return;
        const last = findAspect(x, s1, ms, -1, { keepB: false }), next = findAspect(x, s2, ms, 1, { keepB: false });
        if (last && next) {
          // x'in s1'den ayrıldıktan sonraki ilk teması s2 olmalı
          const firstNext = SEVEN.filter(y => y !== x).map(y => findAspect(x, y, ms, 1, { keepB: false, maxDays: next.days + 0.01 })).filter(Boolean).sort((p, q) => p.ms - q.ms)[0];
          if (firstNext && firstNext.b === s2) trans.push({ x, from: s1, to: s2, last, next });
        }
      });
      if (MEAN[x] < Math.min(MEAN[querent], MEAN[quesited])) {
        const f1 = findAspect(querent, x, ms, 1, {}), f2 = findAspect(quesited, x, ms, 1, {});
        if (f1 && f2) coll.push({ x, f1, f2 });
      }
    });
    // kabul (reception)
    const rec = { qOfQ: receptionOf(quesited, sigs.querent.lon, ch.isDay), QofQ: receptionOf(querent, sigs.quesited.lon, ch.isDay) };
    // zamanlama (Lilly'nin kaba ölçüsü): uygulayan gezegenin aldığı derece; burç niteliğine göre birim
    let timing = null;
    if (main) {
      const ap = Math.abs(spd(main.a, ms)) >= Math.abs(spd(main.b, ms)) ? main.a : main.b, c = ap === main.a ? sigs.querent : (ap === 'moon' ? sigs.moon : sigs.quesited);
      const deg = ap === main.a ? main.degA : main.degB, q = D.SIGNS[c.sign].q || D.SIGNS[c.sign].mod;
      const unit = q === 'oncu' || q === 'öncü' || q === 'cardinal' ? 'gün' : q === 'sabit' || q === 'fixed' ? 'ay' : 'hafta';
      const angUnit = [1, 4, 7, 10].includes(c.house) ? 'kısa (gün/hafta)' : [2, 5, 8, 11].includes(c.house) ? 'orta (hafta/ay)' : 'uzun (ay/yıl)';
      timing = { ap, deg, unit, angUnit, date: main.ms };
    }
    const fortune = ch.planets.find(p => p.id === 'fortune');
    const verdict = summarize({ voc, main, prohib, trans, coll, rec, sigs, querent, quesited, warns, radical });
    return { inp, ch, ms, topic, person, qHouse, querent, quesited, sigs, inQ, in1, perf, main, prohib, trans, coll, rec, timing, moonNext, moonLast, voc, warns, notes, hour, radical, fortune, verdict };
  }

  function summarize(r) {
    const out = [];
    const A = r.main;
    if (A) {
      const kind = { conj: 'kavuşumla', sext: 'altmışlıkla (kolaylıkla)', trine: 'üçgenle (kolaylıkla ve iyi biçimde)', square: 'kareyle (emek, gecikme ve sıkıntıyla)', opp: 'karşıtlıkla (olur ama pişmanlık, kavga ya da ayrılıkla biter)' }[A.type];
      out.push(`Göstergeler burçlarından çıkmadan ${kind} kavuşuyor: Lilly'ye göre iş gerçekleşir.`);
      if (A.stationA || A.stationB) out.push('Ancak kavuşmadan önce göstergelerden biri duraklıyor (yön değiştiriyor): "refranation" riski; iş son anda ertelenebilir ya da taraflardan biri vazgeçebilir.');
      if (r.prohib.length) out.push(`Fakat önce ${r.prohib.map(f => P(f.a)).filter((v, i, a) => a.indexOf(v) === i).join(', ')} araya giriyor (men, prohibition): bu kişi ya da durum işi engelleyebilir ya da geciktirebilir.`);
    } else {
      out.push('Göstergeler burçlarından çıkmadan birbirine tam açı yapmıyor: doğrudan bir kavuşma yok.');
      if (r.trans.length) out.push(`Ama ${r.trans.map(t => P(t.x)).join(', ')} ışığı birinden alıp öbürüne taşıyor (nakl-i nûr, translation): iş bir aracı kişi sayesinde olabilir.`);
      if (r.coll.length) out.push(`Ayrıca ${r.coll.map(t => P(t.x)).join(', ')} iki göstergenin ışığını topluyor (cem'-i nûr, collection): daha güçlü bir üçüncü kişi işi bağlayabilir.`);
      if (!r.trans.length && !r.coll.length) out.push('Ne ışık nakli ne de ışık toplama var: Lilly\'nin kurallarına göre iş büyük olasılıkla gerçekleşmez.');
    }
    if (r.voc) out.push('Ay boşta: genel kural "hiçbir şey olmaz"; yukarıdaki olumlu işaretler bile zayıflar.');
    const q = r.sigs.quesited, me = r.sigs.querent;
    out.push(`Soranın göstergesi ${P(r.querent)} ${me.score >= 4 ? 'güçlü' : me.score >= 0 ? 'orta güçte' : 'zayıf'}; sorulan işin göstergesi ${P(r.quesited)} ${q.score >= 4 ? 'güçlü' : q.score >= 0 ? 'orta güçte' : 'zayıf'} durumda.`);
    if (r.querent !== r.quesited) {
      const strong = x => x.filter(k => k === 'hâne' || k === 'şeref'), s1 = strong(r.rec.qOfQ), s2 = strong(r.rec.QofQ);
      if (s1.length && s2.length) out.push(`Karşılıklı kabul (mutual reception) var: ${P(r.querent)} ile ${P(r.quesited)} birbirinin ${s1.concat(s2).filter((v, i, a) => a.indexOf(v) === i).join('/')} makamında. Lilly'ye göre taraflar birbirine isteklidir; kare ya da karşıtlık olsa bile iş kolaylaşır, hatta açı olmasa da iş bağlanabilir.`);
      else if (s1.length) out.push(`${P(r.quesited)}, ${ACC[r.querent]} ${s1.join('/')} ile kabul ediyor: sorulan taraf (iş, kişi) soranı istiyor ya da ona açık.`);
      else if (s2.length) out.push(`${P(r.querent)}, ${ACC[r.quesited]} ${s2.join('/')} ile kabul ediyor: soran işi çok istiyor; karşı tarafın isteği ayrıca aranmalı.`);
      const weak = r.rec.qOfQ.concat(r.rec.QofQ).filter(k => k !== 'hâne' && k !== 'şeref');
      if (!s1.length && !s2.length && weak.length) out.push(`Yalnızca zayıf bir kabul var (${weak.join(', ')}): ilgi var ama belirleyici değil.`);
    }
    if (r.warns.length) out.push(`Dikkat: ${r.warns.length} uyarı var (aşağıda). Lilly bu durumlarda yargıda temkinli olmayı ya da soruyu sonra yeniden sormayı önerir.`);
    return out;
  }

  /* Yapay zekâya sorulacak metin */
  function promptText(r, q) {
    const f = ms => new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(ms));
    const dg = l => `${Math.floor(inS(l))}°${String(Math.floor((inS(l) % 1) * 60)).padStart(2, '0')}′ ${D.SIGNS[sgn(l)].tr}`;
    const L = [];
    L.push('Aşağıda bir SORU HARİTASI (horary) var. William Lilly\'nin Christian Astrology (1647) yöntemine göre yorumla: Regiomontanus evleri, yedi klasik gezegen, Ptolemaios açıları; önce "yargıdan önce dikkat edilecekler"i, sonra göstergelerin durumunu, kavuşma (perfection), araya girme, ışık nakli/toplama, kabul ve zamanlamayı değerlendir. Veride olmayan konum uydurma. Cevabı Türkçe ver.');
    L.push('', '## SORU', q || '(soru yazılmadı)');
    L.push('', `Sorulduğu an: ${f(r.ms)} · Yer: ${r.inp.place || ''} (${(+r.inp.lat).toFixed(2)}°, ${(+r.inp.lon).toFixed(2)}°)`);
    L.push(`Konu: ${r.topic[2]} · Soru kimin hakkında: ${(PERSONS.find(p => p[0] === r.person) || [0, r.person + '. ev'])[1]} · Sorulan işin evi: ${r.qHouse}. ev`);
    L.push('', '## HARİTA (Regiomontanus)');
    L.push('Ev başları: ' + r.ch.cusps.map((c, i) => `${i + 1}. ${dg(c)}`).join(' · '));
    r.ch.planets.filter(p => SEVEN.includes(p.id) || p.id === 'node' || p.id === 'fortune').forEach(p => L.push(`- ${P(p.id)}: ${dg(p.lon)}, ${p.house}. ev${p.speed < 0 && SEVEN.includes(p.id) && p.id !== 'sun' && p.id !== 'moon' ? ', geri' : ''}`));
    L.push(`Doğum: ${r.ch.isDay ? 'gündüz' : 'gece'} haritası.${r.hour ? ` Gün sahibi ${P(r.hour.dayRuler)}, saat sahibi ${P(r.hour.ruler)}.` : ''}`);
    L.push('', '## UYGULAMANIN HESAPLADIKLARI');
    L.push(`Soranın göstergesi: ${P(r.querent)} (+ Ay). Sorulan işin göstergesi: ${P(r.quesited)} (${r.qHouse}. evin sahibi).`);
    ['querent', 'moon', 'quesited'].forEach(k => { const c = r.sigs[k]; L.push(`- ${P(c.id)}: ${dg(c.lon)}, ${c.house}. ev; ${c.ess.join(', ')}; ${c.acc.join(', ')}`); });
    L.push(r.main ? `Kavuşma: ${P(r.main.a)} ile ${P(r.main.b)} ${r.main.tr} açısı, ${f(r.main.ms)} tarihinde tam (burç değiştirmeden).` : 'Kavuşma: göstergeler burç değiştirmeden tam açı yapmıyor.');
    if (r.prohib.length) L.push('Araya giren temaslar: ' + r.prohib.map(x => `${P(x.a)}–${P(x.b)} ${x.tr} (${f(x.ms)})`).join('; '));
    if (r.trans.length) L.push('Işık nakli: ' + r.trans.map(t => `${P(t.x)}, ${ABL[t.from]} ayrılıp ${DAT[t.to]} gidiyor`).join('; '));
    if (r.coll.length) L.push('Işık toplama: ' + r.coll.map(t => P(t.x)).join(', '));
    L.push(`Ay'ın son teması: ${r.moonLast[0] ? `${P(r.moonLast[0].b)} ile ${r.moonLast[0].tr}` : 'yok (burcuna girdiğinden beri)'}; sıradaki teması: ${r.moonNext[0] ? `${P(r.moonNext[0].b)} ile ${r.moonNext[0].tr}` : 'yok (Ay boşta)'}.`);
    if (r.warns.length) { L.push('Uyarılar:'); r.warns.forEach(w => L.push('- ' + w)); }
    L.push('', '## METİN SONU');
    return L.join('\n');
  }

  root.AstroHorary = { judge, findAspect, receptionOf, promptText, vocPeriods, moonIngresses, TOPICS, PERSONS, RULER, SEVEN };

  /* ---------------- Arayüz (yalnızca tarayıcıda) ---------------- */
  if (typeof document !== 'undefined') {
    const LS = 'zayice-horary', $ = q => document.querySelector(q);
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const G = id => (D.PLANETS[id].g || '') + '︎';
    const dg = l => `${Math.floor(inS(l))}°${String(Math.floor((inS(l) % 1) * 60)).padStart(2, '0')}′ ${D.SIGNS[sgn(l)].g}︎ ${D.SIGNS[sgn(l)].tr}`;
    const fDT = ms => new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(ms));
    const pad = n => String(n).padStart(2, '0');
    const hist = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } };
    const saveHist = a => { try { localStorage.setItem(LS, JSON.stringify(a.slice(0, 30))); } catch (e) { } };
    let LAST = null;
    function defaultPlace() {
      const v = ($('#city2') && $('#city2').value.trim()) || ($('#city') && $('#city').value.trim()) || 'Ankara';
      const c = D.CITIES.find(x => x[0].toLocaleLowerCase('tr') === v.toLocaleLowerCase('tr')) || D.CITIES.find(x => x[0] === 'Ankara');
      return c;
    }
    function nowParts() { const d = new Date(); return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }; }
    function render() {
      const el = $('#p-horary'); if (!el || el.dataset.ready) return; el.dataset.ready = '1';
      const np = nowParts(), pl = defaultPlace();
      el.innerHTML = `<section class="card"><h2>Soru Haritası (Horary)</h2>
        <p>Aklındaki soruyu sorduğun anın haritası kurulur ve William Lilly'nin <i>Christian Astrology</i> (1647) kurallarıyla değerlendirilir. Doğum haritana ihtiyaç yoktur. Gelenek, sorunun içten ve gerçekten merak edilerek sorulmasını, aynı sorunun tekrar tekrar sorulmamasını ister.</p>
        <div class="hrform">
          <label class="wide">Sorun<textarea id="hrQ" rows="2" placeholder="ör. Başvurduğum işe alınacak mıyım?"></textarea></label>
          <label>Konu<select id="hrTopic">${TOPICS.map(t => `<option value="${t[0]}">${t[1]}. ev — ${esc(t[2])}</option>`).join('')}</select></label>
          <label>Soru kimin hakkında?<select id="hrPerson">${PERSONS.map(p => `<option value="${p[0]}">${esc(p[1])}${p[0] > 1 ? ` (${p[0]}. ev)` : ''}</option>`).join('')}</select></label>
          <label>Tarih<input id="hrDate" type="date" value="${np.date}"></label>
          <label>Saat<input id="hrTime" type="time" value="${np.time}"></label>
          <label>Yer (şehir)<input id="hrCity" list="cityList" value="${esc(pl[0])}"></label>
          <label>Enlem<input id="hrLat" inputmode="decimal" value="${pl[1]}"></label>
          <label>Boylam<input id="hrLon" inputmode="decimal" value="${pl[2]}"></label>
        </div>
        <div class="btns" style="margin-top:10px"><button type="button" class="btn" id="hrGo">Soru haritasını kur</button><button type="button" class="btn sec" id="hrNow">Saati şimdiye al</button><button type="button" class="btn sec" id="hrGeo">Konumumu kullan</button></div>
        <p class="muted small">Saat, bu cihazın saat dilimine göre okunur. Ev sistemi Regiomontanus'tur (Lilly'nin kullandığı); yalnızca yedi klasik gezegen ve Ptolemaios açıları kullanılır.</p>
        <div id="hrHist"></div></section>
        <div id="hrOut"></div>
        <section class="card" id="hrVocCard"><h2>Ay Boşta Tarihleri (void of course)</h2>
          <p class="small">Ay, bulunduğu burçtan çıkmadan önce son tam açısını yaptıktan sonra burç değiştirene kadar "boşta" (seyrü'l-hâlî) sayılır. Gelenekte bu saatlerde başlanan işlerin sonuç vermediği, soru haritasında da "hiçbir şey olmaz" dendiği kabul edilir.</p>
          <div class="btns"><label class="cb small"><input type="radio" name="hrVocM" value="0" checked> Geleneksel (yedi gezegen, Lilly)</label><label class="cb small"><input type="radio" name="hrVocM" value="1"> Modern (Uranüs, Neptün, Plüton dahil)</label>
          <label class="small">Süre <select id="hrVocDays"><option value="14">2 hafta</option><option value="30" selected>1 ay</option><option value="90">3 ay</option></select></label></div>
          <div id="hrVoc"><p class="muted small">Hesaplanıyor…</p></div></section>`;
      $('#hrNow').onclick = () => { const n = nowParts(); $('#hrDate').value = n.date; $('#hrTime').value = n.time; };
      $('#hrCity').addEventListener('change', () => { const c = D.CITIES.find(x => x[0].toLocaleLowerCase('tr') === $('#hrCity').value.trim().toLocaleLowerCase('tr')); if (c) { $('#hrLat').value = c[1]; $('#hrLon').value = c[2]; } });
      $('#hrGeo').onclick = () => {
        if (!navigator.geolocation) { alertMsg('Bu cihaz konum vermiyor.'); return; }
        navigator.geolocation.getCurrentPosition(p => { $('#hrLat').value = p.coords.latitude.toFixed(3); $('#hrLon').value = p.coords.longitude.toFixed(3); $('#hrCity').value = 'Bulunduğum yer'; }, () => alertMsg('Konum alınamadı; şehri elle seç.'), { timeout: 10000 });
      };
      $('#hrGo').onclick = () => go(true);
      showHist();
      document.querySelectorAll('input[name=hrVocM]').forEach(x => x.addEventListener('change', showVoc)); $('#hrVocDays').addEventListener('change', showVoc);
      setTimeout(showVoc, 50);
    }
    function showVoc() {
      const el = $('#hrVoc'); if (!el) return;
      const modern = (document.querySelector('input[name=hrVocM]:checked') || {}).value === '1', days = +$('#hrVocDays').value;
      el.innerHTML = '<p class="muted small">Hesaplanıyor…</p>';
      setTimeout(() => {
        let v; try { v = vocPeriods(Date.now(), days, modern); } catch (e) { el.innerHTML = '<p class="err">Hesaplanamadı.</p>'; console.error(e); return; }
        const now = Date.now(), fD = ms => new Intl.DateTimeFormat('tr-TR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
        const cur = v.find(x => x.start <= now && x.end > now), nx = v.find(x => x.start > now);
        const dur = h => h >= 24 ? `${Math.floor(h / 24)} gün ${Math.round(h % 24)} sa` : h >= 1 ? `${Math.floor(h)} sa ${Math.round((h % 1) * 60)} dk` : `${Math.round(h * 60)} dk`;
        el.innerHTML = `<p>${cur ? `<b class="rmark">Şu an Ay boşta</b>: ${fD(cur.start)} – ${fD(cur.end)} (Ay ${D.SIGNS[cur.next].tr} burcuna geçince biter).` : `Şu an Ay boşta değil.${nx ? ` Sıradaki boşta dönemi: <b>${fD(nx.start)} – ${fD(nx.end)}</b>.` : ''}`}</p>
          <table class="t small vocT"><thead><tr><th>Ay boşta</th><th>Ayrıntı</th></tr></thead><tbody>
          ${v.filter(x => x.end > now).map(x => { const sameDay = new Date(x.start).toDateString() === new Date(x.end).toDateString(); const hm = ms => new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' }).format(new Date(ms)); return `<tr${x === cur ? ' class="hl"' : ''}><td><b>${fD(x.start)}</b><br>→ ${sameDay ? hm(x.end) : fD(x.end)}</td><td>${dur(x.hours)} · ${D.SIGNS[x.sign].g}︎ ${D.SIGNS[x.sign].tr} → ${D.SIGNS[x.next].tr}<br><span class="muted">son açı: ${x.last ? `${esc(P(x.last.b))} ile ${esc(x.last.tr)}` : 'burcunda hiç açı yok'}</span></td></tr>`; }).join('')}</tbody></table>
          <p class="muted small">Saatler bu cihazın saat dilimine göredir. Açılar derece derece tam anlarına göre hesaplanır (tolerans kullanılmaz). Swiss Ephemeris ile karşılaştırıldı; fark bir dakikanın altında.</p>`;
      }, 20);
    }
    function alertMsg(m) { const o = $('#hrOut'); if (o) o.innerHTML = `<section class="card"><p class="err">${esc(m)}</p></section>`; }
    function showHist() {
      const h = hist(), el = $('#hrHist'); if (!el) return;
      el.innerHTML = h.length ? `<details><summary class="small"><b>Önceki sorularım</b> (${h.length})</summary><div class="hrhist">${h.map((x, i) => `<div><button type="button" class="linkbtn" data-hr="${i}">${esc(x.q || '(sorusuz)')}</button> <span class="muted small">${fDT(x.ms)} · ${esc(x.place)}</span> <button type="button" class="x" data-hrdel="${i}" aria-label="Sil">×</button></div>`).join('')}</div></details>` : '';
      el.querySelectorAll('[data-hr]').forEach(b => b.onclick = () => { const x = hist()[+b.dataset.hr]; const d = new Date(x.ms); $('#hrQ').value = x.q; $('#hrTopic').value = x.topic; $('#hrPerson').value = x.person; $('#hrDate').value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; $('#hrTime').value = `${pad(d.getHours())}:${pad(d.getMinutes())}`; $('#hrCity').value = x.place; $('#hrLat').value = x.lat; $('#hrLon').value = x.lon; go(false); });
      el.querySelectorAll('[data-hrdel]').forEach(b => b.onclick = () => { const a = hist(); a.splice(+b.dataset.hrdel, 1); saveHist(a); showHist(); });
    }
    function go(save) {
      const lat = parseFloat(String($('#hrLat').value).replace(',', '.')), lon = parseFloat(String($('#hrLon').value).replace(',', '.'));
      const dt = $('#hrDate').value, tm = $('#hrTime').value;
      if (!dt || !tm || !isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 66) { alertMsg('Tarih, saat ve yeri kontrol et (enlem 66°\'den küçük olmalı).'); return; }
      const ms = new Date(`${dt}T${tm}:00`).getTime(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul';
      const inp = { ms, lat, lon, tz, topic: $('#hrTopic').value, person: +$('#hrPerson').value, place: $('#hrCity').value.trim(), q: $('#hrQ').value.trim() };
      $('#hrOut').innerHTML = '<section class="card"><p class="muted">Hesaplanıyor…</p></section>';
      setTimeout(() => {
        let r; try { r = judge(inp); } catch (e) { console.error(e); alertMsg('Hesaplanamadı: ' + e.message); return; }
        LAST = r; show(r);
        if (save) { const a = hist().filter(x => !(x.ms === ms && x.q === inp.q)); a.unshift({ q: inp.q, ms, topic: inp.topic, person: inp.person, place: inp.place, lat, lon }); saveHist(a); showHist(); }
      }, 20);
    }
    function sigRow(c, role) {
      return `<tr><td><b>${G(c.id)} ${esc(P(c.id))}</b><br><span class="muted small">${esc(role)}</span></td><td>${dg(c.lon)}<br><span class="small">${c.house}. ev${c.retro ? ' · <b class="rmark">R</b>' : ''}</span></td><td class="small">${esc(c.ess.join(', '))}<br>${esc(c.acc.join(', '))}</td><td class="num">${c.score > 0 ? '+' : ''}${c.score}</td></tr>`;
    }
    function show(r) {
      const W = A.western(r.ch, Object.assign({}, A.DEFAULT_OPTS, { types: ['conj', 'sext', 'square', 'trine', 'opp'], nodes: false }));
      const wh = root.AstroApp && root.AstroApp.wheel ? root.AstroApp.wheel(r.ch, W) : '';
      const pn = (PERSONS.find(p => p[0] === r.person) || [0, r.person + '. ev'])[1];
      const aspLine = f => f ? `${G(f.a)} ${esc(P(f.a))} – ${G(f.b)} ${esc(P(f.b))} <b>${esc(f.tr)}</b>, ${fDT(f.ms)}${f.days < 3 ? ` (${(f.days * 24).toFixed(1)} saat ${f.ms < r.ms ? 'önce' : 'sonra'})` : ` (${f.days.toFixed(1)} gün ${f.ms < r.ms ? 'önce' : 'sonra'})`}${f.stationA || f.stationB ? ' · <span class="rmark">arada yön değiştirme var</span>' : ''}` : '';
      const ascLord = RULER[sgn(r.ch.asc)];
      $('#hrOut').innerHTML = `
      <section class="card"><h2>Yargı özeti</h2>
        ${r.inp.q ? `<p><b>Soru:</b> ${esc(r.inp.q)}</p>` : ''}
        <p class="muted small">${fDT(r.ms)} · ${esc(r.inp.place || '')} (${r.inp.lat.toFixed(2)}°, ${r.inp.lon.toFixed(2)}°) · ${r.ch.isDay ? 'gündüz' : 'gece'} haritası${r.hour ? ` · gün sahibi ${esc(P(r.hour.dayRuler))}, saat sahibi ${esc(P(r.hour.ruler))}` : ''}</p>
        <ul class="hrv">${r.verdict.map(v => `<li>${esc(v)}</li>`).join('')}</ul>
        <p class="muted small">Bu özet Lilly'nin kurallarının mekanik bir uygulamasıdır; gelenekte yargıyı müneccim bütün tanıklıkları tartarak verir. Sağlık, hukuk ve para gibi konularda karar için tek dayanak yapılmamalıdır.</p>
      </section>
      <section class="card"><h2>Yargıdan önce dikkat edilecekler</h2>
        ${r.warns.length ? `<ul>${r.warns.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p>Lilly\'nin uyarılarından hiçbiri yok: harita yargıya uygun.</p>'}
        ${r.radical ? `<p class="small">Saat sahibi ${esc(P(r.radical.hourLord))}, yükselenin sahibi ${esc(P(r.radical.ascLord))}: ${r.radical.ok ? 'uyumlu, harita radikal sayılır.' : 'uyumsuz.'}</p>` : ''}
        ${r.notes.map(n => `<p class="small">${esc(n)}</p>`).join('')}
      </section>
      <section class="card"><h2>Göstergeler</h2>
        <p>Soran (${esc(pn)}): ${r.person === 1 ? 'yükselen' : r.person + '. ev'} ${D.SIGNS[sgn(r.person === 1 ? r.ch.asc : r.ch.cusps[r.person - 1])].tr} → sahibi <b>${esc(P(r.querent))}</b>, ayrıca Ay. Sorulan iş: ${r.qHouse}. ev ${D.SIGNS[sgn(r.ch.cusps[r.qHouse - 1])].tr} → sahibi <b>${esc(P(r.quesited))}</b>${r.inQ.length ? `; bu evde ${r.inQ.map(P).join(', ')} de var (o da işi anlatır)` : ''}.</p>
        <table class="t"><tbody>${sigRow(r.sigs.querent, 'soranın göstergesi')}${r.querent !== 'moon' ? sigRow(r.sigs.moon, 'Ay, ikinci gösterge') : ''}${r.quesited !== r.querent && r.quesited !== 'moon' ? sigRow(r.sigs.quesited, 'sorulan işin göstergesi') : ''}</tbody></table>
        <p class="muted small">Puan: hâne +5, şeref +4, müselles +3, had +2, vech +1, vebal −5, hubût −4; köşe ev +4, ardıl +2, düşen −2; geri hareket −5; yanık −5, ışınlar altında −4, cazimi +5 (Lilly'nin güç tablosunun sadeleştirilmiş hâli).</p>
      </section>
      <section class="card"><h2>Kavuşma ve diğer temaslar</h2>
        ${r.perf.map(p => `<p><b>${esc(p.label)}:</b> ${p.f ? aspLine(p.f) : 'burç değiştirmeden tam açı yok.'}</p>`).join('')}
        ${r.prohib.length ? `<p><b>Araya giren temaslar (men):</b><br>${r.prohib.map(aspLine).join('<br>')}</p>` : ''}
        ${r.trans.length ? `<p><b>Işık nakli:</b><br>${r.trans.map(t => `${esc(P(t.x))}: ${esc(P(t.from))} ile ${esc(t.last.tr)} açısından ayrılıyor, ${esc(P(t.to))} ile ${esc(t.next.tr)} açısına gidiyor (${fDT(t.next.ms)}).`).join('<br>')}</p>` : ''}
        ${r.coll.length ? `<p><b>Işık toplama:</b><br>${r.coll.map(c => `${esc(P(c.x))}: ${aspLine(c.f1)} · ${aspLine(c.f2)}`).join('<br>')}</p>` : ''}
        <p><b>Ay'ın seyri:</b> son teması ${r.moonLast[0] ? aspLine(r.moonLast[0]) : 'yok'}; sıradaki teması ${r.moonNext[0] ? aspLine(r.moonNext[0]) : '<b>yok — Ay boşta</b>'}${r.moonNext.length > 1 ? `; ardından ${r.moonNext.slice(1, 4).map(f => `${esc(P(f.b))} (${esc(f.tr)})`).join(', ')}` : ''}.</p>
        ${r.timing ? `<p><b>Zamanlama:</b> kavuşmaya ${esc(P(r.timing.ap))} ${r.timing.deg.toFixed(1)}° yol alıyor. Lilly'nin kaba ölçüsüyle bu ${r.timing.deg.toFixed(0)} ${r.timing.unit} kadar bir süreye işaret eder (öncü burç gün, değişken burç hafta, sabit burç ay; gezegenin evi ${esc(r.timing.angUnit)} süre gösterir). Gökyüzünde açının tamlaştığı tarih: ${fDT(r.timing.date)}.</p>` : ''}
      </section>
      <section class="card"><h2>Harita</h2><div class="wheelwrap">${wh}</div>
        <table class="t small"><tbody>${r.ch.cusps.map((c, i) => `<tr><td>${i + 1}. ev</td><td>${dg(c)}</td><td>sahibi ${esc(P(RULER[sgn(c)]))}</td><td>${r.ch.planets.filter(p => (SEVEN.includes(p.id) || p.id === 'node' || p.id === 'fortune') && p.house === i + 1).map(p => `${G(p.id)} ${esc(P(p.id))} ${dg(p.lon)}${p.speed < 0 && SEVEN.includes(p.id) && p.id !== 'sun' && p.id !== 'moon' ? ' R' : ''}`).join('<br>')}</td></tr>`).join('')}</tbody></table>
      </section>
      <section class="card"><h2>Yapay zekâya sor</h2><p class="small">Bu soru haritasının bütün verileri ve Lilly yöntemiyle yorumlama talimatı. Kopyalayıp kendi yapay zekâ uygulamana yapıştırabilirsin.</p>
        <textarea id="hrPrompt" rows="8" readonly>${esc(promptText(r, r.inp.q))}</textarea>
        <div class="btns"><button type="button" class="btn sec" id="hrCopy">Metni kopyala</button><span id="hrCopyMsg" class="muted small"></span></div>
        <p class="muted small">Kaynak: William Lilly, <i>Christian Astrology</i> (Londra, 1647), II. Kitap: yargıdan önce dikkat edilecekler, kavuşma, araya girme, ışık nakli ve toplama, kabul, zamanlama. Kurallar Türkçeye kendi sözlerimizle aktarıldı.</p></section>`;
      $('#hrCopy').onclick = async () => { const t = $('#hrPrompt').value; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = $('#hrPrompt'); a.select(); try { ok = document.execCommand('copy'); } catch (x) { } } $('#hrCopyMsg').textContent = ok ? 'Kopyalandı.' : 'Kopyalanamadı; metni elle seç.'; };
      $('#hrOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    document.addEventListener('click', e => { const t = e.target.closest('.tab[data-tab="horary"], #horaryBtn'); if (t) setTimeout(render, 0); });
    root.AstroHorary.render = render; root.AstroHorary.show = show;
  }
  if (typeof module !== 'undefined') module.exports = root.AstroHorary;
})(typeof window !== 'undefined' ? window : globalThis);
