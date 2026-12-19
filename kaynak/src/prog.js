/* İkincil progresyon, güneş yayı yönlendirmesi, Ay dönüşü. Global: AstroProg */
(function (root) {
  const Ax = root.Astronomy || require('astronomy-engine');
  const C = root.AstroCore || require('./core.js');
  const D = root.AstroData || require('./data.js');
  const { norm, angDiff, lonOf } = C;
  const DAY = 86400000, YEAR = 365.2422 * DAY;
  const R2D = 180 / Math.PI, D2R = Math.PI / 180;
  const PROG_IDS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

  function bisect(f, a, b) { let fa = f(a); for (let i = 0; i < 50 && b - a > 60000; i++) { const m = (a + b) / 2, fm = f(m); if ((fm < 0) === (fa < 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }

  /* Gerçek zaman t için ilerletilmiş (efemeris) an: doğum + yaş (yıl) kadar gün */
  const progMoment = (natal, t) => natal.utc.getTime() + ((t - natal.utc.getTime()) / YEAR) * DAY;
  const progLon = (natal, id, t) => lonOf(id, new Date(progMoment(natal, t)));
  const solarArc = (natal, t) => norm(progLon(natal, 'sun', t) - natal.planets[0].lon);

  /* İlerletilmiş açılar: MC güneş yayıyla, ASC ilerletilmiş RAMC'den */
  function progAngles(natal, t) {
    const arc = solarArc(natal, t), mc = norm(natal.mc + arc);
    const eps = natal.eps;
    const ramc = norm(Math.atan2(Math.sin(mc * D2R) * Math.cos(eps * D2R), Math.cos(mc * D2R)) * R2D);
    const lat = natal.input.lat;
    const asc = norm(Math.atan2(Math.cos(ramc * D2R), -(Math.sin(ramc * D2R) * Math.cos(eps * D2R) + Math.tan(lat * D2R) * Math.sin(eps * D2R))) * R2D);
    return { mc, asc, arc };
  }

  function progressedChart(natal, t) {
    const pm = new Date(progMoment(natal, t));
    const planets = PROG_IDS.map(id => {
      const lon = lonOf(id, pm), sp = C.speedOf(id, pm);
      return { id, lon, retro: sp < 0, natalHouse: C.houseOf(lon, natal.cusps) };
    });
    const ang = progAngles(natal, t);
    const pSun = planets[0].lon, pMoon = planets[1].lon;
    const phaseAng = norm(pMoon - pSun);
    return { t, pm, planets, ...ang, phaseAng, phase: Math.floor(phaseAng / 45) };
  }

  const PHASES = [
    ['Yeni Ay evresi', 'Yeni Ay evresinde', 'Yeni bir 30 yıllık döngünün tohum evresi. İçgüdüyle hareket edilen, henüz adı konmamış yeni başlangıçlar dönemi.'],
    ['Hilal evresi', 'Hilal evresinde', 'Yeni başlayan şeyin eskinin alışkanlıklarına karşı mücadele ettiği, çaba ve ısrar isteyen dönem.'],
    ['İlk dördün evresi', 'İlk dördün evresinde', 'Eylem krizi: kararlı adımlar atma, yapı kurma ve engelleri aşma dönemi.'],
    ['Şişkin Ay evresi', 'Şişkin Ay evresinde', 'İnceltme ve iyileştirme dönemi; yapılanı mükemmelleştirme, öğrenme ve hazırlık.'],
    ['Dolunay evresi', 'Dolunay evresinde', 'Sonuçlanma ve farkındalık: başlatılanların meyve verdiği, ilişkilerin ve başkalarının aynasının öne çıktığı dönem.'],
    ['Yayılan Ay evresi', 'Yayılan Ay evresinde', 'Öğrenileni paylaşma, öğretme ve topluma aktarma dönemi.'],
    ['Son dördün evresi', 'Son dördün evresinde', 'İnanç krizi ve yön değiştirme: artık işe yaramayanı bırakıp yeni bir anlam arayışı.'],
    ['Balzamik evre', 'Balzamik evrede', 'Kapanış, arınma ve bırakma; bir sonraki döngüye hazırlanan sessiz, içe dönük dönem.']
  ];

  /* Ömür boyu: ilerletilmiş Ay ve Güneş burç değişimleri, evre başlangıçları, gezegen duraklamaları */
  function lifeTimeline(natal, years = 90) {
    const b = natal.utc.getTime(), ev = [];
    const step = 15 * DAY;
    let pM = progLon(natal, 'moon', b), pS = progLon(natal, 'sun', b), pPh = Math.floor(norm(pM - pS) / 45);
    const sp0 = {}; ['mercury', 'venus', 'mars'].forEach(id => { sp0[id] = C.speedOf(id, new Date(progMoment(natal, b))); });
    for (let t = b + step; t < b + years * YEAR; t += step) {
      const M = progLon(natal, 'moon', t), S = progLon(natal, 'sun', t), ph = Math.floor(norm(M - S) / 45);
      if (Math.floor(M / 30) !== Math.floor(pM / 30)) {
        const bnd = Math.floor(M / 30) * 30;
        ev.push({ kind: 'moonSign', t: bisect(x => angDiff(progLon(natal, 'moon', x), bnd), t - step, t), sign: Math.floor(M / 30) });
      }
      if (Math.floor(S / 30) !== Math.floor(pS / 30)) {
        const bnd = Math.floor(S / 30) * 30;
        ev.push({ kind: 'sunSign', t: bisect(x => angDiff(progLon(natal, 'sun', x), bnd), t - step, t), sign: Math.floor(S / 30) });
      }
      if (ph !== pPh) {
        const bnd = ph * 45;
        ev.push({ kind: 'phase', t: bisect(x => angDiff(norm(progLon(natal, 'moon', x) - progLon(natal, 'sun', x)), bnd), t - step, t), phase: ph });
      }
      ['mercury', 'venus', 'mars'].forEach(id => {
        const s = C.speedOf(id, new Date(progMoment(natal, t)));
        if ((s < 0) !== (sp0[id] < 0)) ev.push({ kind: s < 0 ? 'stationR' : 'stationD', id, t: bisect(x => C.speedOf(id, new Date(progMoment(natal, x))), t - step, t) });
        sp0[id] = s;
      });
      pM = M; pS = S; pPh = ph;
    }
    return ev.sort((a, c) => a.t - c.t);
  }

  /* İlerletilmiş/yönlendirilmiş noktaların doğum noktalarına tam açıları */
  const MAJ = () => D.ASPECTS.filter(a => a.major);
  const LEO_MINOR = ['semisext', 'semisq', 'sesqui', 'quincunx'];
  function hits(natal, fromT, toT, kind, opts) {
    opts = opts || {};
    const nat = Object.fromEntries(natal.planets.filter(p => PROG_IDS.includes(p.id)).map(p => [p.id, p.lon])); nat.asc = natal.asc; nat.mc = natal.mc;
    // Güneş ve MC her iki yöntemde aynı yayla ilerlediği için güneş yayında tekrar edilmez
    const movers = kind === 'prog' ? ['sun', 'moon', 'mercury', 'venus', 'mars', 'asc', 'mc'] : ['moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'asc'];
    const targets = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'asc', 'mc'];
    const posAt = (id, t) => {
      if (kind === 'arc') return norm(nat[id] + solarArc(natal, t));
      if (id === 'asc' || id === 'mc') return progAngles(natal, t)[id];
      return progLon(natal, id, t);
    };
    const step = 20 * DAY, out = [];
    movers.filter(m => !opts.movers || opts.movers.includes(m)).forEach(m => {
      const samples = []; for (let t = fromT; t <= toT + step; t += step) samples.push([t, posAt(m, t)]);
      targets.forEach(n => {
        if (kind === 'arc' && m === n) return;
        if (kind === 'prog' && m === n && !['asc', 'mc'].includes(m)) { /* ilerletilmiş X'in doğum X'ine açısı da anlamlı */ }
        const minorsFor = opts.minorsFor || (opts.sunMinors ? ['sun'] : []);
        const asps = MAJ().concat(kind === 'prog' && minorsFor.includes(m) ? D.ASPECTS.filter(a => LEO_MINOR.includes(a.id)) : []);
        asps.forEach(as => {
          const offs = as.angle === 0 ? [0] : as.angle === 180 ? [180] : [as.angle, -as.angle];
          offs.forEach(off => {
            const pt = norm(nat[n] + off);
            for (let i = 0; i + 1 < samples.length; i++) {
              const a = angDiff(samples[i][1], pt), c = angDiff(samples[i + 1][1], pt);
              if ((a <= 0) !== (c <= 0) && Math.abs(a - c) < 20) {
                const te = bisect(t => angDiff(posAt(m, t), pt), samples[i][0], samples[i + 1][0]);
                if (te >= fromT && te <= toT) out.push({ kind, m, n, type: as.id, t: te });
              }
            }
          });
        });
      });
    });
    const parFor = opts.minorsFor || (opts.sunMinors ? ['sun'] : []);
    if (kind === 'prog') parFor.filter(m => !opts.movers || opts.movers.includes(m)).forEach(m => progParallels(natal, fromT, toT, m).forEach(h => out.push(h)));
    return out.sort((a, c) => a.t - c.t);
  }

  /* İlerletilmiş Güneş'in doğum gezegenlerine sapma (deklinasyon) paraleli.
     Eski İngiliz astrologlarının kullanımına uygun olarak aynı derece sapma; kuzey/güney ayrımı yapılmaz. */
  const RAD = Math.PI / 180;
  function decOf(lon, lat, eps) { return Math.asin(Math.sin(lat * RAD) * Math.cos(eps * RAD) + Math.cos(lat * RAD) * Math.sin(eps * RAD) * Math.sin(lon * RAD)) / RAD; }
  function progParallels(natal, fromT, toT, mover) {
    const eps = natal.eps, out = [], step = (mover === 'moon' ? 10 : 20) * DAY;
    const sDec = t => { const pm = new Date(progMoment(natal, t)); return Math.abs(decOf(C.lonOf(mover, pm), mover === 'sun' ? 0 : C.latOf(mover, pm), eps)); };
    natal.planets.filter(p => p.id !== mover && ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].includes(p.id)).forEach(p => {
      const target = Math.abs(decOf(p.lon, p.lat || 0, eps));
      if (mover === 'sun' && target > eps + 0.01) return; // Güneş bu sapmaya hiç ulaşamaz
      let prev = sDec(fromT) - target;
      for (let t = fromT + step; t <= toT + step; t += step) {
        const cur = sDec(t) - target;
        if ((prev <= 0) !== (cur <= 0)) {
          const te = bisect(x => sDec(x) - target, t - step, t);
          if (te >= fromT && te <= toT) out.push({ kind: 'prog', m: mover, n: p.id, type: 'par', t: te, dec: target });
        }
        prev = cur;
      }
    });
    return out;
  }

  /* Ay dönüşleri */
  function lunarReturns(natal, fromT, count, lat, lon, hsys) {
    const target = natal.planets[1].lon, out = [];
    let t = fromT;
    for (let k = 0; k < count; k++) {
      const r = Ax.SearchMoonLongitude ? null : null;
      // Ay'ın hedef boylama ulaştığı anı bul: 1 günlük adımlarla tara
      let prev = angDiff(lonOf('moon', new Date(t)), target), found = null;
      for (let s = t + DAY; s < t + 31 * DAY; s += DAY) {
        const cur = angDiff(lonOf('moon', new Date(s)), target);
        if (prev < 0 && cur >= 0 && Math.abs(prev - cur) < 30) { found = bisect(x => angDiff(lonOf("moon", new Date(x)), target), s - DAY, s); break; }
        prev = cur;
      }
      if (!found) break;
      const ch = C.computeChartUtc(new Date(found), lat, lon, hsys);
      out.push({ t: found, asc: ch.asc, moonHouse: ch.planets[1].house, chart: ch });
      t = found + 20 * DAY;
    }
    return out;
  }
  function lastLunarReturn(natal, nowT, lat, lon, hsys) {
    const r = lunarReturns(natal, nowT - 29 * DAY, 2, lat, lon, hsys);
    const past = r.filter(x => x.t <= nowT);
    return past.length ? past[past.length - 1] : r[0];
  }

  root.AstroProg = { progParallels, sunParallels: (n, a, b) => progParallels(n, a, b, 'sun'), progressedChart, progAngles, solarArc, progLon, lifeTimeline, hits, lunarReturns, lastLunarReturn, PHASES, PROG_IDS, YEAR, DAY };
  if (typeof module !== 'undefined') module.exports = root.AstroProg;
})(typeof window !== 'undefined' ? window : globalThis);
