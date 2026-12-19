/* Batı ve Zâyiçe değerlendirmeleri + karşılaştırma. Global: AstroAnalysis */
(function (root) {
  const C = root.AstroCore || require('./core.js');
  const D = root.AstroData || require('./data.js');
  const { norm, angDiff } = C;

  const signIdx = lon => Math.floor(norm(lon) / 30);
  const inSign = lon => norm(lon) % 30;
  function fmtDeg(lon, withSign = true) {
    const d = inSign(lon); let deg = Math.floor(d), min = Math.round((d - deg) * 60);
    if (min === 60) { min = 0; deg += 1; }
    return `${deg}°${String(min).padStart(2, '0')}′` + (withSign ? ' ' + D.SIGNS[signIdx(lon)].tr : '');
  }
  const P = id => D.PLANETS[id];

  /* ================= BATI ================= */
  const DEFAULT_OPTS = { maxOrb: 3, minorOrb: 1.5, lumExtra: 2, nodes: true, types: ['conj', 'sext', 'square', 'trine', 'opp', 'semisext', 'semisq', 'quintile', 'sesqui', 'biquintile', 'quincunx'] };
  function findAspects(pts, opts) {
    const res = [];
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j];
      const angle = x => ['asc', 'mc'].includes(x.id);
      if (angle(a) && angle(b)) continue;
      const astPair = (D.PLANETS[a.id] && D.PLANETS[a.id].ast) || (D.PLANETS[b.id] && D.PLANETS[b.id].ast);
      const nodePair = a.id === 'node' || b.id === 'node';
      if (nodePair && (angle(a) || angle(b))) continue;
      const lum = ['sun', 'moon'].includes(a.id) || ['sun', 'moon'].includes(b.id);
      const sep = Math.abs(angDiff(a.lon, b.lon));
      for (const as of D.ASPECTS) {
        if (!opts.types.includes(as.id)) continue;
        if (astPair && !as.major) continue;
        if (nodePair && !['conj', 'opp', 'square'].includes(as.id)) continue;
        let orb = as.major ? opts.maxOrb : Math.min(opts.minorOrb, opts.maxOrb);
        if (lum && as.major && !nodePair) orb += (opts.lumExtra || 0);   // ışıklar (Güneş, Ay) için geleneksel olarak daha geniş tolerans
        if (astPair) orb = Math.min(orb, 2);
        if (nodePair) orb = Math.min(orb, 3);
        const o = Math.abs(sep - as.angle);
        if (o <= orb) {
          // yaklaşan mı ayrılan mı: kısa bir süre (~15 dk) sonra tolerans küçülüyorsa yaklaşan.
          // (Bir günlük adım Ay gibi hızlı gezegenlerde tam açıyı aşıp yanlış sonuç verir.)
          let applying = null; const DT = 0.01;
          if (a.speed !== undefined && b.speed !== undefined) {
            const sep2 = Math.abs(angDiff(a.lon + a.speed * DT, b.lon + b.speed * DT));
            applying = Math.abs(sep2 - as.angle) < o;
          } else if (a.speed !== undefined || b.speed !== undefined) {
            const mv = a.speed !== undefined ? a : b, fx = mv === a ? b : a;
            const sep2 = Math.abs(angDiff(mv.lon + mv.speed * DT, fx.lon));
            applying = Math.abs(sep2 - as.angle) < o;
          }
          // burç dışı (dissociate) açı: burç farkı açının olağan burç farkına uymuyor
          const SD = { conj: 0, semisext: 1, sext: 2, square: 3, trine: 4, quincunx: 5, opp: 6 };
          let sd = Math.abs(signIdx(a.lon) - signIdx(b.lon)); sd = Math.min(sd, 12 - sd);
          const oos = SD[as.id] !== undefined && sd !== SD[as.id];
          let A = a.id, B = b.id, T = as.id;
          if (nodePair && as.id === 'opp') { T = 'conj'; if (A === 'node') A = 'snode'; else B = 'snode'; }   // Kuzey Düğüme karşıt = Güney Düğüme kavuşum
          res.push({ a: A, b: B, type: T, major: as.major, orb: o, exact: o < 1, applying, oos, node: nodePair || undefined });
          break;
        }
      }
    }
    return res.sort((x, y) => (y.major - x.major) || (x.orb - y.orb));
  }
  const CAT = (typeof window !== 'undefined' && window.AstroStarCat) || (typeof require !== 'undefined' ? (() => { try { return require('./stars.json'); } catch (e) { return []; } })() : []);
  const META = {}; D.STARS.forEach(([name, lon, lat, ot, text, royal]) => { META[name.replace(/ \(.*\)/, '')] = { label: name, ot, text, royal: !!royal }; });
  const DEFAULT_STARS = D.STARS.map(s => s[0].replace(/ \(.*\)/, ''));
  // Katalog satırı: [ad, kod, [diğer adlar], J2000 boylam, 100 yıllık değişim, enlem, parlaklık]
  function starsAt(jd, names) {
    const want = new Set(names || DEFAULT_STARS), cent = (jd - 2451545.0) / 36525;
    return CAT.filter(r => want.has(r[0])).map(([name, code, al, lon, d100, lat, mag]) => {
      const m = META[name] || {};
      return { name: m.label || name, key: name, code, lon: norm(lon + d100 * cent), lat, mag, ot: m.ot || '—', text: m.text || '', royal: !!m.royal };
    });
  }
  function aspectText(a) {
    const as = D.ASPECTS.find(x => x.id === a.type);
    const nm = id => id === 'asc' ? 'Yükselen (kişilik ve dünyaya bakış)' : id === 'mc' ? 'Tepe noktası (kariyer ve toplumsal konum)' : `${P(id).tr} (${P(id).short})`;
    let t = `${nm(a.a)} ile ${nm(a.b)}: ${as.short || as.text.charAt(0).toLocaleLowerCase('tr') + as.text.slice(1)}`;
    if (a.type === 'conj') {
      const ids = [a.a, a.b], ben = ids.some(x => D.BENEFIC.includes(x)), mal = ids.some(x => D.MALEFIC.includes(x));
      if (ben && mal) t += ' Bu kavuşumda hem uğurlu hem zorlu bir gezegen bir arada: güç büyük, yönü kişinin elinde.';
      else if (ben) t += ' Uğurlu (benefik) bir gezegen içerdiği için bu güç daha kolay olumlu yöne akar.';
      else if (mal) t += ' Zorlu (malefik) bir gezegen içerdiği için bu gücün bilinçli yönetilmesi daha da önemlidir.';
    }
    if ((a.a === 'node' || a.b === 'node') && a.type === 'square') t += ' Gezegen Ay Düğümleri eksenine kare yapıyor: modern astrolojide "atlanmış adım" denir; bu gezegenin konuları, alışılmış eğilimlerle (Güney Düğüm) gelişim yönü (Kuzey Düğüm) arasında bilinçli bir denge kurmayı ister.';
    else if (a.a === 'snode' || a.b === 'snode') t += ' Güney Düğüm üzerindeki gezegen, kişinin kolayca başvurduğu, hazır bildiği bir yetenek ya da alışkanlık gibi okunur; aşırıya kaçınca insanı geride tutabilir. Klasik gelenekte Güney Düğüm (Zeneb) dokunduğu gezegeni zayıflatıcı sayılır.';
    else if (a.a === 'node' || a.b === 'node') t += ' Kuzey Düğüm üzerindeki gezegen, kişinin geliştirmeye çağrıldığı yönü vurgular; klasik gelenekte Kuzey Düğüm (Re\'s) dokunduğu gezegeni büyütücü sayılır.';
    if (a.oos) t += ' Bu açı burç dışıdır (dissociate): dereceler açıyı oluşturuyor ama gezegenler açının olağan burç ilişkisinde değil; etkisi daha örtük ve daha az kendiliğinden işler diye yorumlanır.';
    if (a.applying === true) t += ' Açı yaklaşan (ittisâl) durumda; geleneksel olarak etkisi daha güçlü ve ileriye dönük sayılır.';
    else if (a.applying === false) t += ' Açı ayrılan (infisâl) durumda; etkisi daha çok geçmişten gelen bir birikim gibi yorumlanır.';
    return t;
  }



  const PAT_TR = { tsquare: 'T-kare', gcross: 'Büyük kare', gtrine: 'Büyük üçgen', kite: 'Uçurtma', yod: 'Yod (Tanrı\'nın parmağı)', nodesq: 'Ay Düğümleri eksenine kare', stellium: 'Yığılma (stelyum)', reception: 'Karşılıklı ağırlama' };
  function patternText(x) {
    const n = id => P(id).tr, L = ids => ids.map(n).join(', ');
    switch (x.type) {
      case 'tsquare': return `${L(x.ids.filter(i => i !== x.apex))} karşıt; ikisi de ${n(x.apex)} ile kare. Odak (tepe) gezegen ${n(x.apex)}: gerilim bu gezegenin konularında birikir ve oradan çözüm arar. T-kare harekete geçiren, zorlayıcı ama başarı için güçlü bir yapıdır.`;
      case 'gcross': return `${L(x.ids)} iki karşıt ve dört kare açıyla büyük bir kare kuruyor: dört yönden gelen sürekli bir gerilim; dayanıklılık ve çok yönlü sorumluluk.`;
      case 'gtrine': return `${L(x.ids)} birbirine üçgen: aynı elementte akıcı bir yetenek dairesi. Kolaylık getirir ama tembellik ve "kendi içine kapalı" kalma riski taşır.`;
      case 'kite': return `${L(x.ids.filter(i => i !== x.apex))} büyük üçgenine ${n(x.apex)} karşıt ve iki altmışlıkla bağlanıyor: büyük üçgenin yeteneği ${n(x.apex)} üzerinden dışa ve hedefe yönelir.`;
      case 'yod': return `${L(x.ids.filter(i => i !== x.apex))} altmışlık; ikisi de ${n(x.apex)} ile yüz ellilik. Odak ${n(x.apex)}: sürekli ayar ve uyum gerektiren, "özel bir görev" duygusu veren gergin bir yapı.`;
      case 'nodesq': return `Ay Düğümleri eksenine kare yapan ${x.ids.length > 1 ? 'gezegenler' : 'gezegen'}: ${L(x.ids)}. Eksenle (Kuzey ve Güney Düğüm karşıtlığı) birlikte T-kare benzeri bir yapı kurar; modern astrolojide ${x.ids.length > 1 ? 'bu gezegenlerin' : 'bu gezegenin'} konuları, geçmiş alışkanlıklarla gelişim yönü arasında bilinçli bir denge ister.`;
      case 'stellium': return `${L(x.ids)} ${D.SIGNS[x.sign].tr} burcunda toplanmış: bu burcun nitelikleri ve onun efendisi (${n(D.SIGNS[x.sign].ruler)}) haritada belirgin.`;
      case 'reception': return `${n(x.ids[0])} ile ${n(x.ids[1])} birbirinin burcunda: karşılıklı ağırlama (mutual reception). İki gezegen birbirini destekler, yer değiştirmiş gibi çalışabilir; ikisi de güçlenmiş sayılır.`;
    }
    return '';
  }
  /* Açı desenleri ve karşılıklı ağırlama */
  function patterns(ch, aspects) {
    const PLS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
    const has = (x, y, t) => aspects.some(a => a.type === t && ((a.a === x && a.b === y) || (a.a === y && a.b === x)));
    const ps = PLS.filter(id => ch.planets.some(p => p.id === id)), out = [], key = a => a.slice().sort().join('+');
    const seen = new Set(), push = (o) => { const k = o.type + ':' + key(o.ids); if (!seen.has(k)) { seen.add(k); out.push(o); } };
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) for (let k = 0; k < ps.length; k++) {
      const a = ps[i], b = ps[j], c = ps[k]; if (c === a || c === b) continue;
      if (has(a, b, 'opp') && has(a, c, 'square') && has(b, c, 'square')) push({ type: 'tsquare', ids: [a, b, c], apex: c });
      if (k > j && has(a, b, 'trine') && has(a, c, 'trine') && has(b, c, 'trine')) push({ type: 'gtrine', ids: [a, b, c] });
      if (has(a, b, 'sext') && has(a, c, 'quincunx') && has(b, c, 'quincunx')) push({ type: 'yod', ids: [a, b, c], apex: c });
    }
    out.filter(x => x.type === 'tsquare').forEach(t => {
      const [a, b, c] = t.ids; ps.forEach(d => { if (![a, b, c].includes(d) && has(c, d, 'opp') && has(a, d, 'square') && has(b, d, 'square')) push({ type: 'gcross', ids: [a, b, c, d] }); });
    });
    out.filter(x => x.type === 'gtrine').forEach(g => {
      g.ids.forEach(v => { const o = g.ids.filter(x => x !== v); ps.forEach(d => { if (!g.ids.includes(d) && has(v, d, 'opp') && has(o[0], d, 'sext') && has(o[1], d, 'sext')) push({ type: 'kite', ids: [...g.ids, d], apex: d }); }); });
    });
    // büyük kare varsa içindeki T-kareleri ayrıca gösterme
    const gc = out.filter(x => x.type === 'gcross');
    const res = out.filter(x => !(x.type === 'tsquare' && gc.some(g => x.ids.every(i => g.ids.includes(i)))));
    // Ay Düğümleri eksenine kare yapan gezegenler (eksenle birlikte T-kare benzeri bir yapı)
    const nsq = ps.filter(x => has(x, 'node', 'square'));
    if (nsq.length) res.push({ type: 'nodesq', ids: nsq });
    // yığılma (stelyum): aynı burçta 3+ gezegen
    const bySign = {}; ps.forEach(x => { const s = signIdx(ch.planets.find(p => p.id === x).lon); (bySign[s] = bySign[s] || []).push(x); });
    Object.entries(bySign).forEach(([s, ids]) => { if (ids.length >= 3) res.push({ type: 'stellium', ids, sign: +s }); });
    // karşılıklı ağırlama (hâne/burç yöneticiliğiyle; klasik yöneticiler)
    const sgOf = id => signIdx(ch.planets.find(p => p.id === id).lon);
    const CL = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'].filter(id => ch.planets.some(p => p.id === id));
    for (let i = 0; i < CL.length; i++) for (let j = i + 1; j < CL.length; j++) {
      const a = CL[i], b = CL[j];
      if (D.SIGNS[sgOf(a)].ruler === b && D.SIGNS[sgOf(b)].ruler === a) res.push({ type: 'reception', ids: [a, b] });
    }
    return res;
  }
  function western(ch, opts) {
    opts = Object.assign({}, DEFAULT_OPTS, opts || {});
    const pos = ch.planets.map(p => {
      const s = D.SIGNS[signIdx(p.lon)];
      return { ...p, sign: signIdx(p.lon), signTr: s.tr, deg: fmtDeg(p.lon) };
    });
    const byId = Object.fromEntries(pos.map(p => [p.id, p]));
    const ascSign = signIdx(ch.asc), mcSign = signIdx(ch.mc);

    // Açılar
    const pts = pos.filter(p => p.id !== 'snode' && (p.id !== 'node' || opts.nodes))
      .concat([{ id: 'asc', lon: ch.asc }, { id: 'mc', lon: ch.mc }]);
    const aspects = findAspects(pts, opts);

    // Sabit yıldız kavuşumları
    const stars = starsAt(ch.jdUt, opts.stars);
    const starHits = [], sOrb = opts.starOrb || 1;
    pts.forEach(p => stars.forEach(st => {
      const lim = ['sun', 'moon', 'asc', 'mc'].includes(p.id) ? sOrb * 1.5 : sOrb;
      const o = Math.abs(angDiff(p.lon, st.lon));
      if (o <= lim && !(D.PLANETS[p.id] && D.PLANETS[p.id].ast)) starHits.push({ p: p.id, star: st, orb: o });
    }));
    starHits.sort((x, y) => x.orb - y.orb);

    // Element / nitelik dağılımı
    const weights = { sun: 2, moon: 2, mercury: 1, venus: 1, mars: 1, jupiter: 1, saturn: 1, uranus: 0.5, neptune: 0.5, pluto: 0.5 };
    const el = { ates: 0, toprak: 0, hava: 0, su: 0 }, md = { oncu: 0, sabit: 0, degisken: 0 };
    Object.entries(weights).forEach(([id, w]) => { const s = D.SIGNS[byId[id].sign]; el[s.el] += w; md[s.mod] += w; });
    el[D.SIGNS[ascSign].el] += 2; md[D.SIGNS[ascSign].mod] += 2;
    const domEl = Object.entries(el).sort((a, b) => b[1] - a[1]);
    const domMd = Object.entries(md).sort((a, b) => b[1] - a[1]);

    // En belirgin gezegen
    const ascRulerT = D.SIGNS[ascSign].ruler, ascRulerM = D.SIGNS[ascSign].modern;
    const score = {};
    ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].forEach(id => {
      const p = byId[id]; let s = 0;
      if ([1, 4, 7, 10].includes(p.house)) s += 3; else if ([2, 5, 8, 11].includes(p.house)) s += 1;
      if (Math.abs(angDiff(p.lon, ch.asc)) < 8 || Math.abs(angDiff(p.lon, ch.mc)) < 8) s += 3;
      aspects.forEach(a => { if (a.a === id || a.b === id) s += a.orb < 2 ? 1 : 0.5; });
      if (id === ascRulerM || id === ascRulerT) s += 2;
      if (id === D.SIGNS[byId.sun.sign].ruler) s += 1;
      if (['uranus', 'neptune', 'pluto'].includes(id)) s *= 0.7;
      score[id] = s;
    });
    const ranked = Object.entries(score).sort((a, b) => b[1] - a[1]);

    // Yorumlar
    const texts = [];
    const sunS = D.SIGNS[byId.sun.sign], moonS = D.SIGNS[byId.moon.sign], ascS = D.SIGNS[ascSign];
    texts.push({ key: 'sun', title: `Güneş ${sunS.tr} burcunda, ${byId.sun.house}. evde`, body: `${sunS.core} Bu enerji hayatında en çok ${D.HOUSES[byId.sun.house - 1].area} alanında görünür hale gelir.` });
    texts.push({ key: 'moon', title: `Ay ${moonS.tr} burcunda, ${byId.moon.house}. evde`, body: `${moonS.emo} Duygusal ihtiyaçların özellikle ${D.HOUSES[byId.moon.house - 1].area} konularıyla bağlantılıdır.` });
    texts.push({ key: 'asc', title: `Yükselen ${ascS.tr}`, body: `${ascS.mask} Haritanın yöneticisi ${P(ascRulerT).tr}` + (ascRulerM !== ascRulerT ? ` (modern astrolojide ${P(ascRulerM).tr})` : '') + `; bu gezegenin durumu hayatının genel gidişatında belirleyici sayılır.` });
    ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'node', 'chiron', 'ceres', 'pallas', 'juno', 'vesta'].forEach(id => {
      const p = byId[id]; if (!p) return; const s = D.SIGNS[p.sign];
      let body = `${P(id).theme} ${s.style} işler. Bu konu en çok ${D.HOUSES[p.house - 1].area} alanında kendini gösterir.`;
      if (P(id).ast) body = `${P(id).theme} ${s.style} ifade bulur. Bu tema en çok ${D.HOUSES[p.house - 1].area} alanında belirginleşir.`;
      if (p.retro && id !== 'node') body += ` ${P(id).tr} doğduğun sırada geri hareket görünümündeydi (retro); bu, ilgili konuların daha içe dönük, gözden geçirerek ve kendi zamanlamanla işlediği şeklinde yorumlanır.`;
      if (['uranus', 'neptune', 'pluto'].includes(id)) body += ' (Yavaş gezegenlerin burç konumu aynı yıllarda doğan herkes için ortaktır; kişisel etkisi asıl olarak ev konumu ve açılarıyla anlaşılır.)';
      texts.push({ key: id, ast: !!P(id).ast, title: `${P(id).tr} ${s.tr} burcunda, ${p.house}. evde${p.retro && id !== 'node' ? ' (retro)' : ''}`, body });
    });
    const nmS = id => id === 'asc' ? 'Yükselen' : id === 'mc' ? 'MC' : P(id).tr;
    const aspTexts = aspects.map(a => {
      const as = D.ASPECTS.find(x => x.id === a.type);
      return { a: a.a, b: a.b, type: a.type, major: a.major, orb: a.orb, applying: a.applying,
        title: `${nmS(a.a)} ${as.g} ${nmS(a.b)} — ${as.tr}${as.ot ? ' / ' + as.ot : ''} (${a.orb.toFixed(1)}°${a.applying === true ? ', yaklaşan' : a.applying === false ? ', ayrılan' : ''}${a.oos ? ', burç dışı' : ''})`, oos: a.oos,
        body: aspectText(a) };
    });
    const pats = patterns(ch, aspects);
    pats.forEach(x => { x.text = patternText(x); });
    return { opts, stars, starHits, pos, byId, aspects, aspTexts, pats, el, md, domEl, domMd, ranked, ascRulerT, ascRulerM, texts, ascSign, mcSign };
  }
  const capital = s => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

  /* ================= ZÂYİÇE ================= */
  function dignities(id, lon, isDay) {
    const si = signIdx(lon), d = inSign(lon), s = D.SIGNS[si];
    const r = { dom: s.ruler === id || (id === 'saturn' && si === 10) || (id === 'mars' && si === 7) || (id === 'jupiter' && si === 11) || (id === 'mercury' && si === 5) || (id === 'venus' && si === 6),
      exalt: D.EXALT[id] && D.EXALT[id][0] === si, trip: false, term: false, face: false, det: false, fall: false };
    // vebal: karşı burç kendi hanesi ise
    const opp = (si + 6) % 12, os = D.SIGNS[opp];
    r.det = os.ruler === id || (id === 'saturn' && opp === 10) || (id === 'mars' && opp === 7) || (id === 'jupiter' && opp === 11) || (id === 'mercury' && opp === 5) || (id === 'venus' && opp === 6);
    r.fall = D.EXALT[id] && (D.EXALT[id][0] + 6) % 12 === si;
    const tr = D.TRIPLICITY[s.el]; r.trip = (isDay ? tr[0] : tr[1]) === id;
    r.term = D.TERMS[si].find(t => d < t[1])[0] === id;
    r.face = D.CHALDEAN[(si * 3 + Math.floor(d / 10) + 2) % 7] === id; // Koç 0° Mars'tan başlar
    r.score = (r.dom ? 5 : 0) + (r.exalt ? 4 : 0) + (r.trip ? 3 : 0) + (r.term ? 2 : 0) + (r.face ? 1 : 0) - (r.det ? 5 : 0) - (r.fall ? 4 : 0);
    r.peregrine = !r.dom && !r.exalt && !r.trip && !r.term && !r.face;
    return r;
  }
  function termLord(lon) { const si = signIdx(lon), d = inSign(lon); return D.TERMS[si].find(t => d < t[1])[0]; }
  function faceLord(lon) { const si = signIdx(lon), d = inSign(lon); return D.CHALDEAN[(si * 3 + Math.floor(d / 10) + 2) % 7]; }

  const DIG_TEXT = {
    dom: 'kendi hânesinde (evinde): rahat, kuvvetli ve kendi tabiatına uygun çalışır',
    exalt: 'şerefinde: itibarlı ve yüceltilmiş; etkisi parlak, bazen abartılı',
    trip: 'müselles sahibi: tanıdık bir ortamda, destek bulan bir konumda',
    term: 'kendi haddinde: küçük ama işe yarar bir dayanağı var',
    face: 'kendi vechinde: zayıf bir tanınırlık, "kapıdaki misafir" gibi',
    det: 'vebâlinde: yabancı bir ortamda, işlerini zorlukla yürütür',
    fall: 'hubûtunda: itibarı düşmüş, kendini göstermekte güçlük çeker',
    peregrine: 'garîb (makamsız): bulunduğu yerde hiçbir hakkı yok; yönünü burcun sahibinden alır'
  };

  function zayice(ch, today) {
    const isDay = ch.isDay;
    const byId = Object.fromEntries(ch.planets.map(p => [p.id, p]));
    const sun = byId.sun.lon;
    const planets = D.CLASSICAL.map(id => {
      const p = byId[id]; const dg = dignities(id, p.lon, isDay);
      let sect = D.SECT[id];
      if (id === 'mercury') sect = angDiff(p.lon, sun) < 0 ? 'day' : 'night'; // Güneş'ten önce doğuyorsa gündüzlü
      const inSect = sect === (isDay ? 'day' : 'night');
      let combust = null;
      if (id !== 'sun') {
        const sep = Math.abs(angDiff(p.lon, sun));
        if (sep < 17 / 60) combust = 'cazimi'; else if (sep < 8.5) combust = 'muhterik'; else if (sep < 17) combust = 'taht-ı şuâ';
      }
      const states = [];
      ['dom', 'exalt', 'trip', 'term', 'face', 'det', 'fall'].forEach(k => { if (dg[k]) states.push(k); });
      if (dg.peregrine && !dg.det && !dg.fall) states.push('peregrine');
      return { id, lon: p.lon, house: p.house, retro: p.retro, dg, states, sect, inSect, combust, signLord: D.SIGNS[signIdx(p.lon)].ruler };
    });

    // Takım (hayyiz) iyicilleri / kötücülleri
    const sectBenefic = isDay ? 'jupiter' : 'venus', sectMalefic = isDay ? 'saturn' : 'mars';
    const contraryBenefic = isDay ? 'venus' : 'jupiter', contraryMalefic = isDay ? 'mars' : 'saturn';

    const lord = D.SIGNS[signIdx(ch.asc)].ruler;
    const fortune = norm(isDay ? ch.asc + byId.moon.lon - sun : ch.asc + sun - byId.moon.lon);
    const spirit = norm(isDay ? ch.asc + sun - byId.moon.lon : ch.asc + byId.moon.lon - sun);
    const mIdx = Math.floor(norm(byId.moon.lon) / (360 / 28));
    const rv = (a, b) => isDay ? norm(ch.asc + a - b) : norm(ch.asc + b - a);
    const lots = {
      fortune, spirit,
      eros: rv(byId.venus.lon, spirit), necessity: rv(fortune, byId.mercury.lon), courage: rv(fortune, byId.mars.lon),
      victory: rv(byId.jupiter.lon, spirit), nemesis: rv(fortune, byId.saturn.lon),
      death: norm(ch.asc + ch.cusps[7] - byId.moon.lon)
    };

    // Gezegen günü ve saati
    let planetDay = null, planetHour = null, hourNo = null;
    const birth = ch.utc.getTime();
    if (ch.sun.rise) {
      const rise = ch.sun.rise.getTime(), set = ch.sun.set ? ch.sun.set.getTime() : null, nextRise = ch.sun.nextRise ? ch.sun.nextRise.getTime() : null;
      // gün doğumundaki yerel hafta günü
      const localRise = new Date(rise + ch.offsetMin * 60000);
      const wd = localRise.getUTCDay();
      const cwd = new Date(Date.UTC(ch.input.year, ch.input.month - 1, ch.input.day)).getUTCDay();
      planetDay = { ruler: D.DAY_RULERS[wd], weekday: D.WEEKDAYS[wd], calWeekday: D.WEEKDAYS[cwd], beforeSunrise: wd !== cwd };
      let idx;
      if (set && birth < set) { idx = Math.floor((birth - rise) / ((set - rise) / 12)); }
      else if (set && nextRise) { idx = 12 + Math.floor((birth - set) / ((nextRise - set) / 12)); }
      if (idx !== undefined) {
        const start = D.CHALDEAN.indexOf(planetDay.ruler);
        planetHour = D.CHALDEAN[(start + idx) % 7]; hourNo = idx + 1;
      }
    }

    // Fardâr
    const seq = isDay ? D.FARDAR_DAY : D.FARDAR_NIGHT;
    const yearMs = 365.2422 * 86400000; let t0 = birth; const fardar = [];
    seq.forEach(([id, yrs]) => {
      const start = t0, end = t0 + yrs * yearMs; const subs = [];
      if (!['node', 'snode'].includes(id)) {
        const st = D.CHALDEAN.indexOf(id) >= 0 ? ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'] : null;
        // alt dönemler: ana yöneticiden başlayarak Keldânî sıra
        const order = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
        const s0 = order.indexOf(id);
        for (let k = 0; k < 7; k++) subs.push({ id: order[(s0 + k) % 7], start: start + k * (end - start) / 7, end: start + (k + 1) * (end - start) / 7 });
      }
      fardar.push({ id, yrs, start, end, subs }); t0 = end;
    });
    const now = (today || new Date()).getTime();
    const curF = fardar.find(f => now >= f.start && now < f.end) || null;
    const curSub = curF && curF.subs.find(s => now >= s.start && now < s.end);

    // Yorumlar
    const ptexts = planets.map(p => {
      const nm = `${P(p.id).ot} (${P(p.id).tr})`;
      const parts = [D.NATURE[p.id].t];
      parts.push(`${D.SIGNS[signIdx(p.lon)].ot} burcunda ${p.states.map(s => DIG_TEXT[s]).join('; ')}.`);
      parts.push(`${p.house}. beytte; ${D.HOUSES[p.house - 1].area} konularına tesir eder.`);
      if (p.id !== 'sun' && p.id !== 'moon') parts.push(p.inSect ? 'Doğumun hayyizine (takımına) uygun düşer; tesiri daha ölçülü ve faydalı sayılır.' : 'Doğumun hayyizine aykırı düşer; tesiri daha sert ya da düzensiz sayılır.');
      if (p.combust === 'cazimi') parts.push('Güneş\'in tam kalbinde (cazimi): eski kaynaklarda bu durum, gezegene büyük kuvvet veren nadir bir konum olarak geçer.');
      else if (p.combust === 'muhterik') parts.push('Güneş\'e çok yakın, yani muhterik (yanık): kuvveti Güneş\'in ışığında örtülür, kendini zor gösterir.');
      else if (p.combust === 'taht-ı şuâ') parts.push('Güneş ışınları altında (taht-ı şuâ): etkisi biraz gölgede kalır.');
      if (p.retro) parts.push('Rücû hâlinde (geri gidiyor): işleri gecikmeli, dönüp dolaşarak yürür.');
      return { id: p.id, title: nm, body: parts.join(' ') };
    });

    return { lots, isDay, planets, sectBenefic, sectMalefic, contraryBenefic, contraryMalefic, lord, fortune, spirit, mansion: mIdx,
      planetDay, planetHour, hourNo, fardar, curF, curSub, ptexts, termLord, faceLord };
  }

  /* ================= KARŞILAŞTIRMA ================= */
  function compare(ch, W, Z) {
    const rows = [];
    const zStrong = [...Z.planets].sort((a, b) => b.dg.score - a.dg.score);
    const wStrong = W.ranked.filter(([id]) => D.CLASSICAL.includes(id) || true);
    rows.push({ k: 'Güneş burcu', w: D.SIGNS[W.byId.sun.sign].tr, z: D.SIGNS[W.byId.sun.sign].ot + ' (aynı burç)', same: true });
    rows.push({ k: 'Yükselen (Tâli\')', w: D.SIGNS[W.ascSign].tr, z: D.SIGNS[W.ascSign].ot, same: true });
    const sameRuler = W.ascRulerM === W.ascRulerT;
    rows.push({ k: 'Haritanın yöneticisi', w: P(W.ascRulerM).tr + (sameRuler ? '' : ` (geleneksel: ${P(W.ascRulerT).tr})`), z: P(Z.lord).ot + ' — sâhib-i tâli\'', same: sameRuler });
    rows.push({ k: 'En belirgin gezegen', w: `${P(wStrong[0][0]).tr} (konum ve açı yoğunluğuna göre)`, z: `${P(zStrong[0].id).ot} (makam puanı ${zStrong[0].dg.score})`, same: wStrong[0][0] === zStrong[0].id });
    const zWeak = zStrong[zStrong.length - 1];
    const wWeakCands = W.aspects.filter(a => a.type === 'square' || a.type === 'opp');
    const hardCount = {}; wWeakCands.forEach(a => { [a.a, a.b].forEach(x => { if (D.PLANETS[x]) hardCount[x] = (hardCount[x] || 0) + 1; }); });
    const wWeak = Object.entries(hardCount).sort((a, b) => b[1] - a[1])[0];
    rows.push({ k: 'En çok zorlanan', w: wWeak ? `${P(wWeak[0]).tr} (${wWeak[1]} gergin açı)` : '—', z: `${P(zWeak.id).ot} (makam puanı ${zWeak.dg.score})`, same: wWeak && wWeak[0] === zWeak.id });
    rows.push({ k: 'Baskın element', w: D.ELEMENTS[W.domEl[0][0]].tr, z: `Doğum ${Z.isDay ? 'gündüz' : 'gece'}; müselles sahibi ${P(D.TRIPLICITY[D.SIGNS[W.ascSign].el][Z.isDay ? 0 : 1]).ot}`, same: null });
    rows.push({ k: 'Kullanılan gezegenler', w: '10 gezegen + Ay düğümleri', z: 'Yedi seyyâre + Re\'s/Zeneb', same: false });

    const agree = rows.filter(r => r.same === true).length, differ = rows.filter(r => r.same === false).length;
    const notes = [];
    if (!sameRuler) notes.push(`Yükselen burcunun yöneticisi iki gelenekte farklı: modern astroloji ${P(W.ascRulerM).tr}'i esas alırken klasik gelenek ${P(W.ascRulerT).ot}'i (${P(W.ascRulerT).tr}) esas alır. Bu fark, haritanın "kaptanının" kim olduğu sorusuna iki ayrı cevap verir.`);
    if (wStrong[0][0] !== zStrong[0].id) notes.push(`Batı yaklaşımı en belirgin gezegen olarak ${P(wStrong[0][0]).tr}'i, Zâyiçe ise ${P(zStrong[0].id).ot}'i öne çıkarıyor. Batı gezegenin ne kadar "görünür" olduğuna (köşe evler, açılar), klasik gelenek ise burçtaki "makamına" bakar; ikisi farklı soruları cevaplar.`);
    else notes.push(`İki gelenek de ${P(zStrong[0].id).tr} gezegenini öne çıkarıyor. Farklı ölçütlerle aynı sonuca varılması, bu gezegenin haritadaki ağırlığını pekiştiriyor.`);
    notes.push(Z.isDay
      ? 'Gündüz doğumu: klasik gelenekte Müşteri (Jüpiter) en faydalı, Merîh (Mars) en zorlayıcı gezegen sayılır. Batı astrolojisinde böyle bir gündüz/gece ayrımı yoktur.'
      : 'Gece doğumu: klasik gelenekte Zühre (Venüs) en faydalı, Zühal (Satürn) en zorlayıcı gezegen sayılır. Batı astrolojisinde böyle bir gündüz/gece ayrımı yoktur.');
    return { rows, agree, differ, notes };
  }

  root.AstroAnalysis = { CAT, DEFAULT_STARS, DEFAULT_OPTS, PAT_TR, findAspects, patterns, starsAt, western, zayice, compare, fmtDeg, signIdx, inSign, dignities };
  if (typeof module !== 'undefined') module.exports = root.AstroAnalysis;
})(typeof window !== 'undefined' ? window : globalThis);
