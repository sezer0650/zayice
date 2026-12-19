/* Adı konmuş tüm numaralı asteroitler (Minor Planet Center MPCORB, 26.519 cisim, yörünge dönemi 2026-06-09 TT).
   Konum: yörünge öğelerinden başlayıp Güneş + 7 gezegenin (Venüs–Neptün) çekimiyle RK4 sayısal tümlevle bulunur.
   Ceres, Pallas, Juno, Vesta, Chiron, Pholus ile sınandı: 1950–2099 arası hata ≈ 1 yay dakikası, 1900'lerin başında < 3 yay dakikası.
   Global: AstroMPC.  Nokta kimliği: 'mp' + numara (ör. Karma = mp3811). */
(function (root) {
  const A = root.Astronomy || (typeof require !== 'undefined' ? require('astronomy-engine') : null);
  const EPOCH = 2461200.5 - 2451545.0;            // TT gün, J2000'den
  const K2 = 0.01720209895 * 0.01720209895, D2R = Math.PI / 180, EPS = 23.4392911 * D2R, H = 8, CK = 50 * H;
  const PL = [['Jupiter', 1 / 1047.3486], ['Saturn', 1 / 3497.898], ['Uranus', 1 / 22902.98], ['Neptune', 1 / 19412.24], ['Earth', 1 / 328900.56], ['Mars', 1 / 3098708], ['Venus', 1 / 408523.71]];
  let ROWS = null, BYNUM = null;
  function data() {
    if (ROWS) return ROWS;
    let txt = '';
    if (typeof document !== 'undefined') { const el = document.getElementById('mpcData'); if (el) txt = el.textContent; }
    else if (typeof require !== 'undefined') { try { txt = require('fs').readFileSync(require('path').join(__dirname, 'mpcdata.txt'), 'utf8'); } catch (e) { } }
    ROWS = []; BYNUM = new Map();
    txt.split('\n').forEach(l => { const p = l.split('\t'); if (p.length < 8) return; const r = { num: +p[0], name: p[1], el: p.slice(2, 8).map(Number), key: fold(p[1]) }; ROWS.push(r); BYNUM.set(r.num, r); });
    return ROWS;
  }
  function fold(s) { return String(s).toLocaleLowerCase('tr').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i'); }
  function count() { return data().length; }
  function byNum(n) { data(); return BYNUM.get(+n) || null; }
  function search(q, lim) {
    q = String(q || '').trim(); if (!q) return [];
    const rs = data(), out = [];
    if (/^\d+$/.test(q)) { const r = byNum(q); if (r) out.push(r); rs.forEach(x => { if (out.length < (lim || 30) && x !== r && String(x.num).startsWith(q)) out.push(x); }); return out; }
    const f = fold(q), pre = [], inn = [];
    rs.forEach(x => { if (x.key.startsWith(f)) pre.push(x); else if (x.key.includes(f)) inn.push(x); });
    return pre.concat(inn).slice(0, lim || 30);
  }
  /* --- tümlev --- */
  const pcache = new Map();
  function plAt(day) {
    let c = pcache.get(day); if (c) return c;
    const t = A.MakeTime(new Date((day + 2451545.0 - 2440587.5) * 86400000 - 69.2e3)); // TT→UT (yaklaşık ΔT)
    c = PL.map(([b, m]) => { const v = A.HelioVector(A.Body[b], t); return [v.x, v.y, v.z, m * K2]; });
    if (pcache.size > 60000) pcache.clear();
    pcache.set(day, c); return c;
  }
  function f(s, day) {
    const x = s[0], y = s[1], z = s[2], r3 = Math.pow(x * x + y * y + z * z, 1.5);
    let ax = -K2 * x / r3, ay = -K2 * y / r3, az = -K2 * z / r3;
    for (const [px, py, pz, gm] of plAt(day)) {
      const dx = px - x, dy = py - y, dz = pz - z, d3 = Math.pow(dx * dx + dy * dy + dz * dz, 1.5), p3 = Math.pow(px * px + py * py + pz * pz, 1.5);
      ax += gm * (dx / d3 - px / p3); ay += gm * (dy / d3 - py / p3); az += gm * (dz / d3 - pz / p3);
    }
    return [s[3], s[4], s[5], ax, ay, az];
  }
  function rk4(s, day, h) {
    const k1 = f(s, day), s2 = s.map((v, i) => v + h / 2 * k1[i]), k2 = f(s2, day + h / 2), s3 = s.map((v, i) => v + h / 2 * k2[i]), k3 = f(s3, day + h / 2), s4 = s.map((v, i) => v + h * k3[i]), k4 = f(s4, day + h);
    return s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }
  function state0(el) {
    const [Md, wd, Od, id, e, a] = el, M = Md * D2R, w = wd * D2R, O = Od * D2R, i = id * D2R;
    let E = e < 0.8 ? M : Math.PI; for (let k = 0; k < 100; k++) { const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= dE; if (Math.abs(dE) < 1e-14) break; }
    const n = Math.sqrt(K2) / Math.pow(a, 1.5), den = 1 - e * Math.cos(E), q = Math.sqrt(1 - e * e);
    const xv = a * (Math.cos(E) - e), yv = a * q * Math.sin(E), vx = -a * n * Math.sin(E) / den, vy = a * n * q * Math.cos(E) / den;
    const cO = Math.cos(O), sO = Math.sin(O), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i);
    const rot = (x, y) => { const X = (cO * cw - sO * sw * ci) * x + (-cO * sw - sO * cw * ci) * y, Y = (sO * cw + cO * sw * ci) * x + (-sO * sw + cO * cw * ci) * y, Z = (sw * si) * x + (cw * si) * y; return [X, Y * Math.cos(EPS) - Z * Math.sin(EPS), Y * Math.sin(EPS) + Z * Math.cos(EPS)]; };
    return [...rot(xv, yv), ...rot(vx, vy)];
  }
  // her cisim için 400 günde bir ara durum saklanır; böylece aynı dönemdeki tekrar hesaplar hızlı olur
  const ck = new Map();
  function stateAt(num, day) {
    const r = byNum(num); if (!r) return null;
    let c = ck.get(num); if (!c) { c = new Map([[0, state0(r.el)]]); ck.set(num, c); }
    const kt = Math.round((day - EPOCH) / CK), dir = kt < 0 ? -1 : 1;
    let k = 0; while (k !== kt && c.has(k + dir)) k += dir;
    let s = c.get(k);
    while (k !== kt) { let t = EPOCH + k * CK; for (let j = 0; j < 50; j++) { s = rk4(s, t, dir * H); t += dir * H; } k += dir; c.set(k, s); }
    let t = EPOCH + k * CK; const left = day - t, n = Math.ceil(Math.abs(left) / H);
    if (n) { const h = left / n; for (let j = 0; j < n; j++) { s = rk4(s, t, h); t += h; } }
    return s;
  }
  function geo(num, time) {
    const s = stateAt(num, time.tt); if (!s) return null;
    const e = A.HelioVector(A.Body.Earth, time);
    let gx = s[0] - e.x, gy = s[1] - e.y, gz = s[2] - e.z; const lt = Math.hypot(gx, gy, gz) / 173.1446327;
    gx -= s[3] * lt; gy -= s[4] * lt; gz -= s[5] * lt;
    return A.Ecliptic(new A.Vector(gx, gy, gz, time));
  }
  function inRange(time) { return time.tt > -40000 && time.tt < 40000; } // ~1890–2110
  function lonLatSpeed(num, time) {
    const g = geo(num, time); if (!g) return null;
    const a = geo(num, time.AddDays(-0.5)), b = geo(num, time.AddDays(0.5));
    let sp = ((b.elon - a.elon) % 360 + 540) % 360 - 180;
    return { lon: g.elon, lat: g.elat, speed: sp };
  }
  /* --- uygulama kayıt defteri: seçilen asteroit D.PLANETS içine eklenir --- */
  function register(id, D) {
    D = D || root.AstroData; const m = /^mp(\d+)$/.exec(id); if (!m || !D) return false;
    if (D.PLANETS[id]) return true;
    const r = byNum(m[1]); if (!r) return false;
    D.PLANETS[id] = { tr: r.name, gen: r.name, ot: '—', g: '⊙︎'.replace('⊙', '◦'), theme: `${r.name} asteroidi (${r.num})`, short: r.name, ast: true, kind: 'ast', mpc: r.num };
    return true;
  }
  root.AstroMPC = { count, search, byNum, lonLatSpeed, inRange, register, _stateAt: stateAt, EPOCH };
  if (typeof module !== 'undefined') module.exports = root.AstroMPC;
})(typeof window !== 'undefined' ? window : globalThis);
