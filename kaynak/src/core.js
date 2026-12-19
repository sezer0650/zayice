/* Hesap çekirdeği — gezegenler, evler, saat dilimi. Global: AstroCore. Gerekli: Astronomy (astronomy-engine). */
(function (root) {
  const A = root.Astronomy || (typeof require !== 'undefined' ? require('astronomy-engine') : null);
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const norm = x => ((x % 360) + 360) % 360;
  const sind = x => Math.sin(x * D2R), cosd = x => Math.cos(x * D2R), tand = x => Math.tan(x * D2R);
  const atan2d = (y, x) => Math.atan2(y, x) * R2D;

  const PLANETS = [
    { id: 'sun', body: 'Sun' }, { id: 'moon', body: 'Moon' }, { id: 'mercury', body: 'Mercury' },
    { id: 'venus', body: 'Venus' }, { id: 'mars', body: 'Mars' }, { id: 'jupiter', body: 'Jupiter' },
    { id: 'saturn', body: 'Saturn' }, { id: 'uranus', body: 'Uranus' }, { id: 'neptune', body: 'Neptune' },
    { id: 'pluto', body: 'Pluto' }
  ];

  /* Belirli bir saat diliminde, verilen anlık zamanın UTC farkı (dakika) */
  function tzOffsetMinutes(tz, utcMs) {
    const f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
    const p = {}; f.formatToParts(new Date(utcMs)).forEach(x => { p[x.type] = x.value; });
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return Math.round((asUtc - utcMs) / 60000);
  }

  /* Yerel saat -> UTC. manualOffset (saat) verilirse saat dilimi veritabanı yerine o kullanılır. */
  function localToUtc(y, mo, d, h, mi, tz, manualOffset) {
    const naive = Date.UTC(y, mo - 1, d, h, mi, 0);
    if (manualOffset !== null && manualOffset !== undefined && manualOffset !== '' && !isNaN(manualOffset)) {
      return { utc: new Date(naive - manualOffset * 3600000), offsetMin: Math.round(manualOffset * 60), source: 'manual' };
    }
    let off = tzOffsetMinutes(tz, naive);
    let utc = naive - off * 60000;
    const off2 = tzOffsetMinutes(tz, utc);
    if (off2 !== off) { utc = naive - off2 * 60000; off = off2; }
    return { utc: new Date(utc), offsetMin: off, source: 'tz' };
  }

  function julianCenturies(t) { return t.tt / 36525; }

  function trueObliquity(t) {
    const T = julianCenturies(t);
    const eps0 = 23.439291111 - (46.8150 * T + 0.00059 * T * T - 0.001813 * T * T * T) / 3600;
    const om = 125.04452 - 1934.136261 * T;
    const Ls = 280.4665 + 36000.7698 * T, Lm = 218.3165 + 481267.8813 * T;
    const deps = (9.20 * cosd(om) + 0.57 * cosd(2 * Ls) + 0.10 * cosd(2 * Lm) - 0.09 * cosd(2 * om)) / 3600;
    return eps0 + deps;
  }

  function meanNode(t) {
    const T = julianCenturies(t);
    return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T * T * T / 467441 - T * T * T * T / 60616000);
  }

  function bodyLon(body, t) {
    if (body === 'Sun') return A.SunPosition(t).elon;
    if (body === 'Moon') return A.EclipticGeoMoon(t).lon;
    return A.Ecliptic(A.GeoVector(A.Body[body], t, true)).elon;
  }
  function bodyLat(body, t) {
    if (body === 'Sun') return A.SunPosition(t).elat;
    if (body === 'Moon') return A.EclipticGeoMoon(t).lat;
    return A.Ecliptic(A.GeoVector(A.Body[body], t, true)).elat;
  }
  function angDiff(a, b) { let d = norm(a - b); if (d > 180) d -= 360; return d; } // a-b, -180..180

  function eclFromRA(ra, eps) { return norm(atan2d(sind(ra), cosd(ra) * cosd(eps))); }

  function angles(ramc, eps, lat) {
    const mc = norm(atan2d(sind(ramc), cosd(ramc) * cosd(eps)));
    const asc = norm(atan2d(cosd(ramc), -(sind(ramc) * cosd(eps) + tand(lat) * sind(eps))));
    return { asc, mc };
  }

  function placidus(ramc, eps, lat, asc, mc) {
    const cusp = (F, below) => {
      let lam = norm(mc + (below ? 180 : 0) + (below ? -1 : 1) * 30), ra = 0;
      for (let i = 0; i < 50; i++) {
        const dec = Math.asin(sind(eps) * sind(lam)) * R2D;
        const x = tand(lat) * tand(dec);
        if (Math.abs(x) >= 1) return NaN;
        const ad = Math.asin(x) * R2D;
        ra = below ? ramc + 180 - F * (90 - ad) : ramc + F * (90 + ad);
        const nl = eclFromRA(norm(ra), eps);
        if (Math.abs(angDiff(nl, lam)) < 1e-7) { lam = nl; break; }
        lam = nl;
      }
      return lam;
    };
    const c = new Array(12);
    c[0] = asc; c[9] = mc;
    c[10] = cusp(1 / 3, false); c[11] = cusp(2 / 3, false);
    c[1] = cusp(2 / 3, true); c[2] = cusp(1 / 3, true);
    if (c.some((v, i) => [0, 9, 10, 11, 1, 2].includes(i) && isNaN(v))) return null;
    c[3] = norm(mc + 180); c[4] = norm(c[10] + 180); c[5] = norm(c[11] + 180);
    c[6] = norm(asc + 180); c[7] = norm(c[1] + 180); c[8] = norm(c[2] + 180);
    return c;
  }
  // Regiomontanus: gök ekvatoru MC'den 30°'lik eşit yaylara bölünür, kutup yüksekliği tan P = tan φ · sin H (Lilly'nin kullandığı sistem)
  function regiomontanus(ramc, eps, lat, asc, mc) {
    const c = new Array(12); c[0] = asc; c[9] = mc;
    [[10, 30], [11, 60], [1, 120], [2, 150]].forEach(([i, H]) => {
      const R = ramc + H, tP = tand(lat) * sind(H);
      c[i] = norm(atan2d(sind(R), cosd(R) * cosd(eps) - tP * sind(eps)));
    });
    [1, 2, 10, 11].forEach(i => { c[(i + 6) % 12] = norm(c[i] + 180); }); c[3] = norm(mc + 180); c[6] = norm(asc + 180);
    return c;
  }
  function porphyry(asc, mc) {
    const c = new Array(12); const ic = norm(mc + 180);
    const q1 = norm(ic - asc); // asc -> ic (ev 1-3)
    const q2 = norm(asc + 180 - ic); // ic -> dsc
    c[0] = asc; c[1] = norm(asc + q1 / 3); c[2] = norm(asc + 2 * q1 / 3); c[3] = ic;
    c[4] = norm(ic + q2 / 3); c[5] = norm(ic + 2 * q2 / 3);
    for (let i = 6; i < 12; i++) c[i] = norm(c[i - 6] + 180);
    return c;
  }
  function equal(asc) { return Array.from({ length: 12 }, (_, i) => norm(asc + 30 * i)); }
  function wholeSign(asc) { const s = Math.floor(asc / 30) * 30; return Array.from({ length: 12 }, (_, i) => norm(s + 30 * i)); }

  function houseOf(lon, cusps) {
    for (let i = 0; i < 12; i++) {
      const a = cusps[i], b = cusps[(i + 1) % 12];
      const span = norm(b - a), off = norm(lon - a);
      if (off < span) return i + 1;
    }
    return 1;
  }

  /* Ana hesap */
  function computeChart(inp) {
    const conv = localToUtc(inp.year, inp.month, inp.day, inp.hour, inp.minute, inp.tz, inp.manualOffset);
    const r = computeChartUtc(conv.utc, inp.lat, inp.lon, inp.houseSystem, inp.points);
    return Object.assign(r, { input: inp, utc: conv.utc, offsetMin: conv.offsetMin, offsetSource: conv.source });
  }

  /* RAMC'den evler (kompozit harita için) */
  function housesFromRamc(ramc, eps, lat, hsys) {
    const { asc, mc } = angles(ramc, eps, lat); let cusps = null, h = hsys || 'placidus';
    if (h === 'placidus') { cusps = placidus(ramc, eps, lat, asc, mc); if (!cusps) h = 'porphyry'; }
    if (h === 'porphyry') cusps = porphyry(asc, mc); if (h === 'equal') cusps = equal(asc); if (h === 'whole') cusps = wholeSign(asc);
    if (h === 'regiomontanus') cusps = regiomontanus(ramc, eps, lat, asc, mc);
    return { asc, mc, cusps, houseSystem: h };
  }
  function ascFor(ramc, eps, lat) { return norm(atan2d(cosd(ramc), -(sind(ramc) * cosd(eps) + tand(lat) * sind(eps)))); }
  const TABLE_PTS = ['chiron', 'pholus', 'ceres', 'pallas', 'juno', 'vesta', 'truenode', 'lilith', 'selena', 'cupido', 'hades', 'zeus', 'kronos', 'apollon', 'admetos', 'vulkanus', 'poseidon', 'transpluto'];
  const DEF_PTS = ['chiron', 'ceres', 'pallas', 'juno', 'vesta'];
  function computeChartUtc(utcDate, lat, lon, houseSystem, points) {
    const want = new Set(points || DEF_PTS);
    const inp = { lat, lon, houseSystem };
    const conv = { utc: utcDate };
    const t = A.MakeTime(conv.utc);
    const eps = trueObliquity(t);
    const gast = A.SiderealTime(t) * 15;
    const ramc = norm(gast + inp.lon);
    const { asc, mc } = angles(ramc, eps, inp.lat);
    const tPrev = t.AddDays(-0.5), tNext = t.AddDays(0.5);

    const planets = PLANETS.map(p => {
      const lon = norm(bodyLon(p.body, t));
      const speed = angDiff(bodyLon(p.body, tNext), bodyLon(p.body, tPrev)); // derece/gün
      return { id: p.id, lon, lat: bodyLat(p.body, t), speed, retro: speed < 0 };
    });
    const AST = root.AstroAst || (typeof require !== 'undefined' ? (() => { try { const m = require('./ast.js'); if (!m._loaded) { m.load(require('./ast.json')); m._loaded = true; } return m; } catch (e) { return null; } })() : null);
    const jd = t.ut + 2451545.0;
    if (AST && AST.inRange(jd)) {
      TABLE_PTS.filter(id => want.has(id) && AST.has(id)).forEach(id => {
        const lon = AST.lon(id, jd), sp = angDiff(AST.lon(id, jd + 0.5), AST.lon(id, jd - 0.5));
        planets.push({ id, lon, lat: 0, speed: sp, retro: sp < 0, ast: true });
      });
    }
    // adı konmuş diğer asteroitler (Minor Planet Center; sayısal tümlev)
    const MPC = root.AstroMPC || (typeof require !== 'undefined' ? (() => { try { return require('./mpc.js'); } catch (e) { return null; } })() : null);
    if (MPC && MPC.inRange(t)) [...want].filter(id => /^mp\d+$/.test(id)).forEach(id => {
      try { const r = MPC.lonLatSpeed(+id.slice(2), t); if (r) { MPC.register(id); planets.push({ id, lon: norm(r.lon), lat: r.lat, speed: r.speed, retro: r.speed < 0, ast: true }); } } catch (e) { }
    });
    // sanal noktalar (açılardan hesaplananlar)
    if (want.has('vertex') || want.has('antivertex')) {
      let vx = ascFor(norm(ramc + 180), eps, 90 - inp.lat);
      if (norm(vx - mc) < 180) vx = norm(vx + 180);
      if (want.has('vertex')) planets.push({ id: 'vertex', lon: vx, lat: 0, speed: 0, retro: false, ast: true });
      if (want.has('antivertex')) planets.push({ id: 'antivertex', lon: norm(vx + 180), lat: 0, speed: 0, retro: false, ast: true });
    }
    if (want.has('eastpoint')) planets.push({ id: 'eastpoint', lon: ascFor(ramc, eps, 0), lat: 0, speed: 0, retro: false, ast: true });
    const nn = meanNode(t);
    planets.push({ id: 'node', lon: nn, lat: 0, speed: -0.053, retro: true });
    planets.push({ id: 'snode', lon: norm(nn + 180), lat: 0, speed: -0.053, retro: true });

    let hsys = inp.houseSystem || 'placidus', cusps = null;
    if (hsys === 'placidus') { cusps = placidus(ramc, eps, inp.lat, asc, mc); if (!cusps) hsys = 'porphyry'; }
    if (hsys === 'porphyry') cusps = porphyry(asc, mc);
    if (hsys === 'equal') cusps = equal(asc);
    if (hsys === 'whole') cusps = wholeSign(asc);
    if (hsys === 'regiomontanus') cusps = regiomontanus(ramc, eps, inp.lat, asc, mc);
    planets.forEach(p => { p.house = houseOf(p.lon, cusps); });

    // Güneşin ufka göre yüksekliği (gündüz / gece doğumu)
    const obs = new A.Observer(inp.lat, inp.lon, 0);
    const sunEq = A.Equator(A.Body.Sun, t, obs, true, true);
    const sunAlt = A.Horizon(t, obs, sunEq.ra, sunEq.dec, 'normal').altitude;

    // Gün doğumu/batımı (gezegen saati için)
    let rise = null, set = null, nextRise = null, prevSet = null;
    try {
      const dayStart = A.MakeTime(new Date(conv.utc.getTime() - 36 * 3600000));
      const r0 = A.SearchRiseSet(A.Body.Sun, obs, +1, dayStart, 3);
      // doğumdan önceki son gün doğumunu bul
      let r = r0, lastRise = null;
      while (r && r.ut <= t.ut) { lastRise = r; r = A.SearchRiseSet(A.Body.Sun, obs, +1, r.AddDays(0.01), 2); }
      rise = lastRise; nextRise = r;
      if (rise) set = A.SearchRiseSet(A.Body.Sun, obs, -1, rise, 1.1);
      if (rise) prevSet = A.SearchRiseSet(A.Body.Sun, obs, -1, rise.AddDays(-1.1), 1.1);
    } catch (e) { /* kutup bölgeleri */ }

    if (want.has('fortune')) {
      const S0 = planets.find(p => p.id === 'sun').lon, M0 = planets.find(p => p.id === 'moon').lon, day = sunAlt > -0.833;
      const f = norm(day ? asc + M0 - S0 : asc + S0 - M0);
      planets.push({ id: 'fortune', lon: f, lat: 0, speed: 0, retro: false, ast: true, house: houseOf(f, cusps) });
    }
    return {
      utc: conv.utc,
      jdUt: t.ut + 2451545.0, eps, ramc, asc, mc, houseSystem: hsys, cusps, planets,
      sunAlt, isDay: sunAlt > -0.833,
      sun: { rise: rise && rise.date, set: set && set.date, nextRise: nextRise && nextRise.date, prevSet: prevSet && prevSet.date }
    };
  }

  function chartForDate(dateUtc, lat, lon) {
    const t = A.MakeTime(dateUtc);
    return PLANETS.map(p => ({ id: p.id, lon: norm(bodyLon(p.body, t)) }));
  }

  const BODY = Object.fromEntries(PLANETS.map(p => [p.id, p.body]));
  function latOf(id, date) {
    const t = date.ut !== undefined ? date : A.MakeTime(date);
    if (id === 'node') return 0;
    return bodyLat(BODY[id], t);
  }
  function lonOf(id, date) {
    const t = date.ut !== undefined ? date : A.MakeTime(date);
    if (id === 'node') return meanNode(t);
    return norm(bodyLon(BODY[id], t));
  }
  function speedOf(id, date) {
    const t = date.ut !== undefined ? date : A.MakeTime(date);
    return angDiff(bodyLon(BODY[id], t.AddDays(0.5)), bodyLon(BODY[id], t.AddDays(-0.5)));
  }

  root.AstroCore = { housesFromRamc, computeChart, computeChartUtc, lonOf, latOf, speedOf, chartForDate, localToUtc, tzOffsetMinutes, norm, angDiff, houseOf, PLANETS };
  if (typeof module !== 'undefined') module.exports = root.AstroCore;
})(typeof window !== 'undefined' ? window : globalThis);
