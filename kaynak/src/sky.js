/* Göksel olaylar ve zaman teknikleri. Global: AstroSky */
(function (root) {
  const Ax = root.Astronomy || require('astronomy-engine');
  const C = root.AstroCore || require('./core.js');
  const D = root.AstroData || require('./data.js');
  const { norm, angDiff, lonOf, speedOf } = C;
  const DAY = 86400000, YEAR = 365.2422 * DAY;
  const signIdx = l => Math.floor(norm(l) / 30);

  function bisect(f, a, b, it = 40) { // f(a), f(b) zıt işaretli; ms cinsinden
    let fa = f(a);
    for (let i = 0; i < it && b - a > 30000; i++) {
      const m = (a + b) / 2, fm = f(m);
      if ((fm < 0) === (fa < 0)) { a = m; fa = fm; } else b = m;
    }
    return (a + b) / 2;
  }
  const lonMs = (id, ms) => lonOf(id, new Date(ms));

  /* ---------- Şu anki gökyüzü ---------- */
  const SKY_IDS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'node'];
  function currentSky(nowMs, natal) {
    const d = new Date(nowMs);
    const planets = SKY_IDS.map(id => {
      const lon = lonOf(id, d);
      const sp = id === 'node' ? -0.053 : speedOf(id, d);
      return { id, lon, retro: id !== 'node' && sp < 0, natalHouse: C.houseOf(lon, natal.cusps) };
    });
    const t = Ax.MakeTime(d);
    const phaseAngle = Ax.MoonPhase(t);
    const illum = Ax.Illumination(Ax.Body.Moon, t).phase_fraction;
    const moon = planets.find(p => p.id === 'moon');
    const phaseName = phaseAngle < 22.5 || phaseAngle >= 337.5 ? 'Yeni Ay' : phaseAngle < 67.5 ? 'Hilal (büyüyen)' : phaseAngle < 112.5 ? 'İlk dördün' :
      phaseAngle < 157.5 ? 'Şişkin Ay (büyüyen)' : phaseAngle < 202.5 ? 'Dolunay' : phaseAngle < 247.5 ? 'Şişkin Ay (küçülen)' : phaseAngle < 292.5 ? 'Son dördün' : 'Hilal (küçülen)';
    return { planets, phaseAngle, illum, phaseName, mansion: Math.floor(moon.lon / (360 / 28)) };
  }

  /* ---------- Transitler ---------- */
  const T_IDS = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  const T_ORB = { mars: 1, jupiter: 2, saturn: 2, uranus: 1.5, neptune: 1.5, pluto: 1.5 };
  const N_IDS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'asc', 'mc'];
  function transits(natal, nowMs, back = 400, fwd = 400) {
    const nat = Object.fromEntries(natal.planets.map(p => [p.id, p.lon])); nat.asc = natal.asc; nat.mc = natal.mc;
    const t0 = nowMs - back * DAY, n = back + fwd;
    const out = [];
    T_IDS.forEach(tid => {
      const lons = []; for (let i = 0; i <= n; i++) lons.push(lonMs(tid, t0 + i * DAY));
      N_IDS.forEach(nid => {
        D.ASPECTS.forEach(as => {
          if (!as.major) return;
          const targets = as.angle === 0 ? [0] : as.angle === 180 ? [180] : [as.angle, -as.angle];
          targets.forEach(off => {
            const pt = norm(nat[nid] + off);
            const dev = i => angDiff(lons[i], pt);
            let i = 0;
            while (i <= n) {
              if (Math.abs(dev(i)) < T_ORB[tid]) {
                let j = i; while (j + 1 <= n && Math.abs(dev(j + 1)) < T_ORB[tid]) j++;
                const exacts = [];
                for (let k = Math.max(0, i - 1); k < Math.min(n, j + 1); k++) {
                  const a = dev(k), b = dev(k + 1);
                  if ((a <= 0) !== (b <= 0) && Math.abs(a - b) < 10) {
                    exacts.push(bisect(ms => angDiff(lonMs(tid, ms), pt), t0 + k * DAY, t0 + (k + 1) * DAY));
                  }
                }
                const start = t0 + i * DAY, end = t0 + j * DAY;
                if (exacts.length || (i > 0 && j < n)) // en az bir tam isabet ya da pencere içinde tam bir yaklaşma
                  out.push({ t: tid, n: nid, type: as.id, start, end, exacts, openStart: i === 0, openEnd: j === n,
                    active: nowMs >= start && nowMs <= end, nowOrb: Math.abs(angDiff(lonMs(tid, nowMs), pt)) });
                i = j + 1;
              } else i++;
            }
          });
        });
      });
    });
    const W = { pluto: 6, neptune: 5, uranus: 5, saturn: 4, jupiter: 3, mars: 1 };
    const NW = { sun: 3, moon: 3, asc: 3, mc: 3, mercury: 1, venus: 1, mars: 1, jupiter: 1, saturn: 1 };
    out.forEach(e => { e.weight = W[e.t] + NW[e.n] + (['conj', 'opp', 'square'].includes(e.type) ? 1 : 0); });
    return out.sort((a, b) => a.start - b.start);
  }

  /* ---------- 12 aylık takvim ---------- */
  function calendar(natal, nowMs, obsLat, obsLon, days = 365) {
    const end = nowMs + days * DAY, ev = [];
    const nat = Object.fromEntries(natal.planets.map(p => [p.id, p.lon])); nat.asc = natal.asc; nat.mc = natal.mc;
    const hits = lon => ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'asc', 'mc', 'node'].filter(id => Math.abs(angDiff(lon, nat[id])) <= 3);
    const obs = new Ax.Observer(obsLat, obsLon, 0);
    const t0 = Ax.MakeTime(new Date(nowMs));

    // Güneş tutulmaları
    try {
      let e = Ax.SearchGlobalSolarEclipse(t0);
      while (e.peak.date.getTime() < end) {
        const lon = lonOf('sun', e.peak.date);
        let local = null;
        try {
          const le = Ax.SearchLocalSolarEclipse(e.peak.AddDays(-1.5), obs);
          if (Math.abs(le.peak.time.ut - e.peak.ut) < 1.5 && le.peak.altitude > 0) local = { kind: le.kind, obsc: le.obscuration };
        } catch (x) { }
        ev.push({ kind: 'solarEclipse', ms: e.peak.date.getTime(), sub: e.kind, lon, hits: hits(lon), local });
        e = Ax.NextGlobalSolarEclipse(e.peak);
      }
    } catch (x) { }
    // Ay tutulmaları
    try {
      let e = Ax.SearchLunarEclipse(t0);
      while (e.peak.date.getTime() < end) {
        const lon = lonOf('moon', e.peak.date);
        const eq = Ax.Equator(Ax.Body.Moon, e.peak, obs, true, true);
        const alt = Ax.Horizon(e.peak, obs, eq.ra, eq.dec, 'normal').altitude;
        ev.push({ kind: 'lunarEclipse', ms: e.peak.date.getTime(), sub: e.kind, lon, hits: hits(lon), local: alt > 0 ? { kind: e.kind } : null });
        e = Ax.NextLunarEclipse(e.peak);
      }
    } catch (x) { }
    // Yeni Ay / Dolunay
    [[0, 'newMoon'], [180, 'fullMoon']].forEach(([ang, kind]) => {
      let t = t0;
      for (let k = 0; k < 15; k++) {
        const r = Ax.SearchMoonPhase(ang, t, 40); if (!r || r.date.getTime() > end) break;
        const lon = lonOf('moon', r.date);
        if (!ev.some(x => x.kind.endsWith('Eclipse') && Math.abs(x.ms - r.date.getTime()) < DAY))
          ev.push({ kind, ms: r.date.getTime(), lon, house: C.houseOf(lon, natal.cusps), hits: hits(lon) });
        t = r.AddDays(1);
      }
    });
    // Burç değişimleri ve duraklamalar (retro başlangıç/bitiş)
    ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].forEach(id => {
      let prevL = lonMs(id, nowMs), prevS = id === 'sun' ? 1 : speedOf(id, new Date(nowMs));
      for (let ms = nowMs + DAY; ms <= end; ms += DAY) {
        const L = lonMs(id, ms);
        if (signIdx(L) !== signIdx(prevL)) {
          const bnd = signIdx(L) === (signIdx(prevL) + 1) % 12 ? signIdx(L) * 30 : signIdx(prevL) * 30;
          const tt = bisect(m => angDiff(lonMs(id, m), bnd), ms - DAY, ms);
          ev.push({ kind: 'ingress', id, ms: tt, sign: signIdx(lonMs(id, tt + 60000)), retro: id !== 'sun' && speedOf(id, new Date(tt)) < 0 });
        }
        if (id !== 'sun') {
          const S = speedOf(id, new Date(ms));
          if ((S < 0) !== (prevS < 0)) {
            const tt = bisect(m => speedOf(id, new Date(m)), ms - DAY, ms);
            ev.push({ kind: S < 0 ? 'stationR' : 'stationD', id, ms: tt, lon: lonMs(id, tt) });
          }
          prevS = S;
        }
        prevL = L;
      }
    });
    return ev.sort((a, b) => a.ms - b.ms);
  }

  /* Geri hareket dönemleri (şu an süren dahil) */
  function retroPeriods(nowMs, days = 365) {
    const res = [];
    ['mercury', 'venus', 'mars', 'jupiter', 'saturn'].forEach(id => {
      const st = nowMs - 160 * DAY, en = nowMs + days * DAY; let prev = speedOf(id, new Date(st)), cur = prev < 0 ? { id, start: null } : null;
      for (let ms = st + DAY; ms <= en; ms += DAY) {
        const S = speedOf(id, new Date(ms));
        if ((S < 0) !== (prev < 0)) {
          const tt = bisect(m => speedOf(id, new Date(m)), ms - DAY, ms);
          if (S < 0) cur = { id, start: tt }; else if (cur) { cur.end = tt; res.push(cur); cur = null; }
        }
        prev = S;
      }
      if (cur) { cur.end = null; res.push(cur); }
    });
    return res.filter(r => (r.end === null || r.end > nowMs) && (r.start === null || r.start < nowMs + days * DAY)).sort((a, b) => (a.start || 0) - (b.start || 0));
  }

  /* ---------- Dönüşler (Jüpiter, Satürn) ---------- */
  function returns(natal, id, years = 95) {
    const target = natal.planets.find(p => p.id === id).lon, b = natal.utc.getTime();
    const step = (id === 'saturn' ? 8 : 5) * DAY, list = [], st0 = b + (id === 'saturn' ? 15 : 6) * YEAR; // yarım tur sonra aramaya başla
    let prev = angDiff(lonMs(id, st0), target);
    for (let ms = st0 + step; ms < b + years * YEAR; ms += step) {
      const cur = angDiff(lonMs(id, ms), target);
      if ((prev <= 0) !== (cur <= 0) && Math.abs(prev - cur) < 10) list.push(bisect(m => angDiff(lonMs(id, m), target), ms - step, ms));
      prev = cur;
    }
    const groups = []; // retro nedeniyle üçlü geçişleri tek dönüşte topla
    list.forEach(t => { const g = groups[groups.length - 1]; if (g && t - g[g.length - 1] < 330 * DAY) g.push(t); else groups.push([t]); });
    return groups.map(g => ({ hits: g, first: g[0], last: g[g.length - 1], age: (g[0] - b) / YEAR }));
  }

  /* ---------- Kırânlar (Jüpiter–Satürn kavuşumları) ---------- */
  function kirans(fromYear = 1800, toYear = 2100) {
    if (root.AstroKirans) return root.AstroKirans.filter(k => k.ms >= Date.UTC(fromYear, 0, 1) && k.ms < Date.UTC(toYear, 0, 1));
    const st = Date.UTC(fromYear, 0, 1), en = Date.UTC(toYear, 0, 1), step = 4 * DAY, list = [];
    let prev = angDiff(lonMs('jupiter', st), lonMs('saturn', st));
    for (let ms = st + step; ms < en; ms += step) {
      const cur = angDiff(lonMs('jupiter', ms), lonMs('saturn', ms));
      if ((prev <= 0) !== (cur <= 0) && Math.abs(prev - cur) < 20) {
        const tt = bisect(m => angDiff(lonMs('jupiter', m), lonMs('saturn', m)), ms - step, ms);
        list.push({ ms: tt, lon: lonMs('jupiter', tt) });
      }
      prev = cur;
    }
    const groups = []; list.forEach(k => { const g = groups[groups.length - 1]; if (g && k.ms - g[g.length - 1].ms < 400 * DAY) g.push(k); else groups.push([k]); });
    return groups.map(g => ({ ms: g[0].ms, lon: g[0].lon, count: g.length, sign: signIdx(g[0].lon), el: D.SIGNS[signIdx(g[0].lon)].el }));
  }

  /* ---------- Tahvîl-i sâl (yıllık harita) ---------- */
  function solarReturn(natal, nowMs, lat, lon, hsys) {
    const target = natal.planets.find(p => p.id === 'sun').lon;
    const b = natal.utc.getTime();
    let years = Math.floor((nowMs - b) / YEAR);
    const find = n => {
      const approx = b + n * YEAR;
      const r = Ax.SearchSunLongitude(target, Ax.MakeTime(new Date(approx - 5 * DAY)), 10);
      return r ? r.date.getTime() : null;
    };
    let ms = find(years);
    if (ms > nowMs) { years -= 1; ms = find(years); }
    let next = find(years + 1);
    const chart = C.computeChartUtc(new Date(ms), lat, lon, hsys);
    return { ms, next, age: years, chart };
  }

  /* ---------- İntihâ (yıllık ilerleme) ---------- */
  function profection(natal, age) {
    const sign = (signIdx(natal.asc) + age) % 12;
    return { age, sign, house: (age % 12) + 1, lord: D.SIGNS[sign].ruler };
  }

  /* ---------- Bugünün gezegen saatleri ---------- */
  function planetaryHours(nowMs, lat, lon, tz) {
    const obs = new Ax.Observer(lat, lon, 0);
    let r = Ax.SearchRiseSet(Ax.Body.Sun, obs, +1, Ax.MakeTime(new Date(nowMs - 30 * 3600000)), 3), lastRise = null;
    while (r && r.date.getTime() <= nowMs) { lastRise = r; r = Ax.SearchRiseSet(Ax.Body.Sun, obs, +1, r.AddDays(0.01), 2); }
    if (!lastRise || !r) return null;
    const set = Ax.SearchRiseSet(Ax.Body.Sun, obs, -1, lastRise, 1.1);
    const rise = lastRise.date.getTime(), sset = set.date.getTime(), nrise = r.date.getTime();
    const wdName = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(new Date(rise));
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wdName);
    const dayRuler = D.DAY_RULERS[wd], st = D.CHALDEAN.indexOf(dayRuler), hours = [];
    for (let k = 0; k < 24; k++) {
      const a = k < 12 ? rise + k * (sset - rise) / 12 : sset + (k - 12) * (nrise - sset) / 12;
      const b = k < 12 ? rise + (k + 1) * (sset - rise) / 12 : sset + (k - 11) * (nrise - sset) / 12;
      hours.push({ no: k + 1, ruler: D.CHALDEAN[(st + k) % 7], start: a, end: b, night: k >= 12, now: nowMs >= a && nowMs < b });
    }
    const calWd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(new Date(nowMs)));
    return { weekday: D.WEEKDAYS[wd], calWeekday: D.WEEKDAYS[calWd], dayRuler, rise, set: sset, nextRise: nrise, hours };
  }

  root.AstroSky = { currentSky, transits, calendar, retroPeriods, returns, kirans, solarReturn, profection, planetaryHours, DAY, YEAR };
  if (typeof module !== 'undefined') module.exports = root.AstroSky;
})(typeof window !== 'undefined' ? window : globalThis);
