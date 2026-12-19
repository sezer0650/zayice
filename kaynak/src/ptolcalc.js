/* Ptolemaios'un "ruhun hâkimi" yönteminin hesaplanması (Tetrabiblos III.13). Global: AstroPtolCalc */
(function (root) {
  const C = root.AstroCore || require('./core.js');
  const D = root.AstroData || require('./data.js');
  const A = root.AstroAnalysis || require('./analysis.js');
  const { norm, angDiff, lonOf } = C;
  const CAND = ['saturn', 'jupiter', 'mars', 'venus', 'mercury'];
  const PT_ASPECTS = [0, 60, 90, 120, 180];
  const signIdx = l => Math.floor(norm(l) / 30);
  // Ptolemaios'un "görünüş" anlayışı burçtan burca: aynı burç, 2, 3, 4, 6 burç ara
  const signConfig = (a, b) => [0, 2, 3, 4, 6].includes(Math.min((signIdx(a) - signIdx(b) + 12) % 12, (signIdx(b) - signIdx(a) + 12) % 12));

  /* Ay'ın son ayrıldığı ve ilk yaklaşacağı gezegen (tam Ptolemaik açıyla) */
  function moonSepApp(natal) {
    const t0 = natal.utc.getTime(), H = 3600000;
    const find = dir => {
      let best = null;
      CAND.forEach(id => {
        PT_ASPECTS.forEach(ang => {
          const offs = ang === 0 || ang === 180 ? [ang] : [ang, -ang];
          offs.forEach(o => {
            const f = t => angDiff(lonOf('moon', new Date(t)), norm(lonOf(id, new Date(t)) + o));
            let prev = f(t0);
            for (let k = 1; k <= 72; k++) { // 3 gün
              const t = t0 + dir * k * H, cur = f(t);
              if ((prev <= 0) !== (cur <= 0) && Math.abs(prev - cur) < 20) {
                if (!best || k < best.h) best = { id, ang, h: k, t };
                break;
              }
              prev = cur;
            }
          });
        });
      });
      return best;
    };
    return { sep: find(-1), app: find(+1) };
  }

  function dignityPts(id, lon, isDay) {
    const d = A.dignities(id, lon, isDay);
    return { pts: (d.dom ? 5 : 0) + (d.exalt ? 4 : 0) + (d.trip ? 3 : 0) + (d.term ? 2 : 0), d };
  }

  function compute(natal, Z) {
    const isDay = natal.isDay;
    const by = Object.fromEntries(natal.planets.map(p => [p.id, p]));
    const merc = by.mercury, moon = by.moon;
    const sa = moonSepApp(natal);
    const rows = CAND.map(id => {
      const p = by[id];
      const atMerc = dignityPts(id, merc.lon, isDay), atMoon = dignityPts(id, moon.lon, isDay);
      const cfgMerc = id === 'mercury' ? true : signConfig(p.lon, merc.lon);
      const cfgMoon = signConfig(p.lon, moon.lon);
      const moonLink = (sa.sep && sa.sep.id === id ? 1 : 0) + (sa.app && sa.app.id === id ? 1 : 0);
      const score = atMerc.pts + atMoon.pts + (cfgMerc ? 3 : 0) + (cfgMoon ? 2 : 0) + moonLink * 3;
      return { id, atMerc: atMerc.pts, atMoon: atMoon.pts, cfgMerc, cfgMoon, moonSep: !!(sa.sep && sa.sep.id === id), moonApp: !!(sa.app && sa.app.id === id), score };
    }).sort((a, b) => b.score - a.score);
    const top = rows[0], second = rows[1];
    const govs = [top.id];
    if (second && second.score > 0 && second.score >= 0.75 * top.score) govs.push(second.id);
    const honour = id => honourOf(Z, id);
    const hon = govs.map(honour);
    const pairKey = govs.length === 2 ? (CAND.indexOf(govs[0]) < CAND.indexOf(govs[1]) ? govs[0] + '+' + govs[1] : govs[1] + '+' + govs[0]) : null;
    // Ay'ın hâli
    const phase = Ax().MoonPhase(Ax().MakeTime(natal.utc));
    const moonCond = [];
    if (Math.abs(moon.lat) >= 4.3) moonCond.push(0); else if (Math.abs(moon.lat) <= 1) moonCond.push(1);
    moonCond.push(phase < 180 ? 2 : 3);
    // Güneş'in yönetici(ler)le yakınlığı (burçtan burca görünüş)
    const sunFam = govs.some(id => signConfig(by[id].lon, by.sun.lon));
    return { rows, govs, pairKey, hon, sa, mercSign: signIdx(merc.lon), moonSign: signIdx(moon.lon), moonCond, moonLat: moon.lat, phase, sunFam };
  }
  function Ax() { return root.Astronomy || require('astronomy-engine'); }

  // İtibar (onurlu konum): makam, hayyiz, köşe, yanma
  function honourOf(Z, id) {
      const zp = Z.planets.find(x => x.id === id);
      const reasons = []; let s = 0;
      if (zp.dg.dom || zp.dg.exalt || zp.dg.trip) { s += 1; reasons.push('kendi makamında (hâne/şeref/müselles)'); }
      if (zp.dg.det || zp.dg.fall) { s -= 1; reasons.push('vebâl ya da hubûtta'); }
      if (zp.inSect) { s += 1; reasons.push('doğumun hayyizine uygun'); } else { s -= 1; reasons.push('hayyize aykırı'); }
      if ([1, 4, 7, 10].includes(zp.house)) { s += 1; reasons.push(`köşe beytte (${zp.house}.)`); }
      else if ([3, 6, 9, 12].includes(zp.house)) { s -= 1; reasons.push(`düşen beytte (${zp.house}.)`); }
      if (zp.combust === 'muhterik') { s -= 1; reasons.push('Güneş altında yanık'); }
      return { id, score: s, good: s >= 1, reasons };
  }
  root.AstroPtolCalc = { compute, moonSepApp, honourOf };
  if (typeof module !== 'undefined') module.exports = root.AstroPtolCalc;
})(typeof window !== 'undefined' ? window : globalThis);
