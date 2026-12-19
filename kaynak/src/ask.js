/* "Soru Sor" sekmesi: hesaplanan verileri yapay zekâya yapıştırılacak düz metne çevirir. Global: AstroAsk
   İnternete hiçbir şey göndermez; yalnızca panoya kopyalar ya da telefonun paylaş menüsünü açar. */
(function (root) {
  const C = root.AstroCore, D = root.AstroData, A = root.AstroAnalysis, S = root.AstroSky, P = root.AstroProg, L = root.AstroLeo, PT = root.AstroPtolemy;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DAY = 86400000, YEAR = 365.2422 * DAY;
  const PN = id => id === 'asc' ? 'Yükselen' : id === 'mc' ? 'MC (Tepe noktası)' : D.PLANETS[id] ? D.PLANETS[id].tr : id;
  const ASP = { par: 'paralel', conj: 'kavuşum', semisext: 'yarım altmışlık', semisq: 'yarım kare', sext: 'altmışlık', square: 'kare', trine: 'üçgen', sesqui: 'bir buçuk kare', quincunx: 'yüz ellilik', opp: 'karşıt' };
  const aspName = id => ASP[id] || (D.ASPECTS.find(a => a.id === id) || { tr: id }).tr.replace(/ \(.*\)/, '').toLocaleLowerCase('tr');
  const DG = { dom: 'kendi burcunda (beyt)', exalt: 'şerefinde', trip: 'müsellesinde', term: 'kendi haddinde', face: 'kendi vechinde', det: 'vebalinde (zarar)', fall: 'hubûtunda (düşüş)', peregrine: 'garîb (itibarsız)' };
  const LOTN = { fortune: 'Sehm-i Saâdet (Şans)', spirit: 'Sehm-i Gayb (Ruh)', eros: 'Aşk', necessity: 'Zaruret', courage: 'Cesaret', victory: 'Zafer', nemesis: 'Nemesis (düşman/sıkıntı)', death: 'Ölüm' };
  const HS = { placidus: 'Placidus', porphyry: 'Porphyry', equal: 'Eşit ev', whole: 'Tam burç', regiomontanus: 'Regiomontanus' };

  /* Yorum tarzları: kullanıcı seçer ya da kendi talimatını yazar; seçim bu tarayıcıda saklanır */
  const LS_STYLE = 'zayice-ask-style';
  const STYLES = {
    sentez: { ad: 'Astrolog sentezi (önerilen)', text: [
      'Klasik (Helenistik ve İslâmî ilm-i nücûm) ile modern astrolojiyi birlikte bilen deneyimli bir astrolog gibi yorumla. Amacın verileri tek tek sıralamak değil, bir insan hayatı hikâyesi gibi birleştirmek (sentez).',
      'Yöntem:',
      '1. Önce haritanın ana çerçevesini kur: gündüz/gece haritası, yükselen ve yükselenin efendisi (bulunduğu ev, burç, itibarı), MC, Güneş ve Ay, gezegenlerin toplandığı burç ve evler (stelyum: yalnızca yükselene bakma, stelyum burcunun ve onun efendisinin konularını da karaktere kat; o burçtan geçen transitleri öne çıkar), en güçlü ve en zayıf gezegenler, açıların genel deseni (uyumlu mu gergin mi, hangi gezegenler öne çıkıyor).',
      '2. Bir yargıya varmak için en az iki ayrı göstergenin aynı yönü işaret etmesini ara (tanıklık ilkesi). Çelişen göstergeleri saklama; ikisini tart ve hangisinin neden ağır bastığını söyle.',
      '3. Yorumu somut hayata bağla: kişinin karakteri, iş ve meslek, para, ilişkiler ve evlilik, aile, sağlığa genel dikkat, iç dünyası. Soyut burç cümleleri yerine "bu kişi gündelik hayatta şöyle davranır, şuna zorlanır, şurada parlar" diye anlat.',
      '4. Zamanlamada katmanları birlikte değerlendir: yıllık intihâ (profeksiyon) ve yılın efendisi, fardar dönemi, ilerletimler, güneş yayı ve transitler. Birden çok katman aynı konuyu aynı dönemde işaret ediyorsa bunu öne çıkar; tek başına bir transiti abartma.',
      '5. Kaderci olma: zor bir göstergeyi "olacak" diye değil, "şu dönemde şu konuda zorlanma eğilimi; şöyle hazırlanılabilir" diye anlat. Sağlık, hukuk ve para konularında kesin hüküm verme; gerekirse uzmana yönlendir.',
      '6. Sonunda pratik öneriler ver: neye dikkat etmeli, hangi dönem neye uygun.',
      'Cevap düzeni: Kısa özet (3–4 cümle) → Haritanın ana teması → Soruyla ilgili göstergeler ve tartılmaları → Zamanlama (tarihlerle) → Pratik öneriler → Belirsiz kalan noktalar.'
    ].join('\n') },
    sade: { ad: 'Kısa ve sade', text: 'Astroloji terimlerini en aza indirerek, sade ve anlaşılır bir dille yorumla. Önce soruya doğrudan cevap ver (birkaç cümle), sonra bu cevabın dayandığı en önemli 3–5 göstergeyi kısaca açıkla, en sonda önemli tarihleri ve pratik önerileri madde madde yaz. Kaderci olma; sağlık, hukuk ve para konularında kesin hüküm verme.' },
    klasik: { ad: 'Geleneksel (ilm-i nücûm)', text: 'Yalnızca geleneksel (Helenistik, Arap-İslâm ve Ortaçağ) astroloji yöntemleriyle yorumla: yedi gezegen, itibarlar (beyt, şeref, müselles, had, vech), gündüz/gece mezhebi, sehimler, intihâ, fardar ve güneş dönüşü. Uranüs, Neptün ve Plüton\'u ancak yardımcı bilgi olarak an. Klasik yazarların (Ptolemaios, Dorotheos, Ebu Ma\'şer, Bîrûnî, Bonatti, Lilly) yaklaşımına göre değerlendir ve hangi kurala dayandığını belirt. Kaderci hükümleri bugünün diline uygun biçimde eğilim olarak anlat.' }
  };
  function styleState() { let o = null; try { o = JSON.parse(localStorage.getItem(LS_STYLE) || 'null'); } catch (e) { } return o && o.mode ? o : { mode: 'sentez', custom: '' }; }
  function saveStyle(o) { try { localStorage.setItem(LS_STYLE, JSON.stringify(o)); } catch (e) { } }
  function instrText(st) { return st.mode === 'ozel' ? (st.custom || '') : STYLES[st.mode] ? STYLES[st.mode].text : STYLES.sentez.text; }
  let TZ = 'Europe/Istanbul', DATA = null;
  const fD = ms => new Date(ms).toLocaleDateString('tr-TR', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' });
  const deg = lon => A.fmtDeg(lon);
  const hOf = (lon, ch) => C.houseOf(lon, ch.cusps);

  function natalBlock(ch, W, withTexts) {
    const KY = root.AstroKey, KC = { conj: 'conj', trine: 'ben', sext: 'ben', semisext: 'ben', square: 'adv', opp: 'adv', semisq: 'adv', sesqui: 'adv' };
    const keyFor = a => KY && KY.ASP && KC[a.type] ? KY.ASP.find(x => ((x.a === a.a && x.b === a.b) || (x.a === a.b && x.b === a.a)) && x.k === KC[a.type]) : null;
    const out = ['## DOĞUM HARİTASI', `Zodyak: tropikal. Ev sistemi: ${HS[ch.houseSystem] || ch.houseSystem}. Harita ${ch.isDay ? 'gündüz' : 'gece'} haritası.`,
      `Yükselen: ${deg(ch.asc)} · MC: ${deg(ch.mc)}`, '', 'Gezegenler (konum, ev, R = geri hareket):'];
    ch.planets.forEach(p => { if (D.PLANETS[p.id]) out.push(`- ${PN(p.id)}: ${deg(p.lon)}, ${p.house}. ev${p.retro ? ', R' : ''}`); });
    out.push('', 'Ev başları: ' + ch.cusps.map((c, i) => `${i + 1}. ${deg(c)}`).join(' · '));
    const EM = root.AstroApp && root.AstroApp.emphasis && root.AstroApp.emphasis(ch);
    if (EM) {
      out.push('', 'Yoğunlaşmalar:');
      EM.signSt.forEach(st => out.push(`- ${D.SIGNS[st.sign].tr} stelyumu (${st.ids.length} gezegen: ${st.ids.map(PN).join(', ')}); burcun efendisi ${PN(st.ruler)}${st.transitIn.length ? `; şu an ${st.transitIn.map(PN).join(' ve ')} bu burçtan geçiyor` : ''}`));
      EM.houseSt.forEach(st => out.push(`- ${st.house}. evde ${st.ids.length} gezegen: ${st.ids.map(PN).join(', ')}`));
      if (!EM.signSt.length) out.push('- Aynı burçta üç ya da daha fazla gezegen yok.');
      out.push(`- Gezegenler 12 burcun ${EM.used} tanesinde; boş burçlar: ${EM.empty.map(i => D.SIGNS[i].tr).join(', ') || 'yok'}.`);
    }
    if (withTexts && KY && KY.RISE) {
      const si = Math.floor(((ch.asc % 360) + 360) % 360 / 30), rid = D.SIGNS[si].ruler, rp = ch.planets.find(p => p.id === rid);
      out.push('', 'Alan Leo, The Key to Your Own Nativity — yükselen ve yönetici gezegen:', `- ${D.SIGNS[si].tr} yükselen (paragraf ${KY.RISE[si].n}): "${KY.RISE[si].tr}"`);
      if (KY.RULER[rid]) out.push(`- Yönetici gezegen ${PN(rid)} (paragraf ${KY.RULER[rid].n}): "${KY.RULER[rid].tr}"`);
      if (rp && KY.RHOUSE[rp.house]) out.push(`- Yönetici ${rp.house}. evde (paragraf ${KY.RHOUSE[rp.house].n}): "${KY.RHOUSE[rp.house].tr}"`);
      const rs = rp && KY.RSIGN && KY.RSIGN[rid] && KY.RSIGN[rid][Math.floor(rp.lon / 30)];
      if (rs) out.push(`- Yönetici ${D.SIGNS[Math.floor(rp.lon / 30)].tr} burcunda (paragraf ${rs.n}): "${rs.tr}"`);
      const pp = id => ch.planets.find(p => p.id === id), sg = p => Math.floor(p.lon / 30);
      const su = pp('sun'), mo = pp('moon'), me = pp('mercury');
      if (KY.INDIV) out.push(`- Bireysellik, Güneş ${D.SIGNS[sg(su)].tr} (paragraf ${KY.INDIV[sg(su)].n}): "${KY.INDIV[sg(su)].tr}"`);
      if (KY.PERS) out.push(`- Kişilik, Ay ${D.SIGNS[sg(mo)].tr} (paragraf ${KY.PERS[sg(mo)].n}): "${KY.PERS[sg(mo)].tr}"`);
      if (KY.POLAR && KY.POLAR[sg(su)]) { const e = KY.POLAR[sg(su)][sg(mo)]; out.push(`- Kutupluluk, Güneş ${D.SIGNS[sg(su)].tr} – Ay ${D.SIGNS[sg(mo)].tr} (paragraf ${e.n}): "${e.tr}"`); }
      if (KY.PHOUSE && KY.PHOUSE.moon) out.push(`- Ay ${mo.house}. evde (paragraf ${KY.PHOUSE.moon[mo.house].n}): "${KY.PHOUSE.moon[mo.house].tr}"`);
      if (KY.MENTAL) out.push(`- Zihin, Merkür ${D.SIGNS[sg(me)].tr} (paragraf ${KY.MENTAL[sg(me)].n}): "${KY.MENTAL[sg(me)].tr}"`);
      if (KY.PHOUSE && KY.PHOUSE.mercury) out.push(`- Merkür ${me.house}. evde (paragraf ${KY.PHOUSE.mercury[me.house].n}): "${KY.PHOUSE.mercury[me.house].tr}"`);
      const KH = root.AstroApp && root.AstroApp.keyHouseReading;
      if (KH) [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].forEach(h => { const r = KH(ch, h); if (r) r.out.forEach(x => out.push(`- ${h}. ev, ${r.H.title} — ${x.why} (paragraf ${x.e.n}): "${x.e.tr}"`)); });
    }
    out.push('', `Açılar (en fazla ${W.opts.maxOrb}° tolerans${W.opts.lumExtra ? `, Güneş ve Ay'ın majör açılarında +${W.opts.lumExtra}°` : ''}${W.opts.nodes ? '; Ay Düğümlerine kavuşum ve kareler dahil' : ''}; "yaklaşan" henüz tamlaşmamış, "ayrılan" geçmiş demek; "burç dışı" açının olağan burç ilişkisinde olmadığı demek):`);
    W.aspects.forEach(a => { const e = withTexts ? keyFor(a) : null; out.push(`- ${PN(a.a)} ${aspName(a.type)} ${PN(a.b)} (tolerans ${a.orb.toFixed(1)}°${a.applying === true ? ', yaklaşan' : a.applying === false ? ', ayrılan' : ''}${a.oos ? ', burç dışı' : ''}${a.major ? '' : ', minör'})` + (e ? `\n  Alan Leo, The Key to Your Own Nativity (paragraf ${e.n}, s. ${e.p}): "${e.tr}"` : '')); });
    const PT = root.AstroAnalysis.PAT_TR;
    out.push('', 'Açı desenleri ve karşılıklı ağırlamalar (uygulamanın hesapladığı):');
    out.push((W.pats || []).length ? W.pats.map(x => `- ${PT[x.type]}: ${x.ids.map(PN).join(', ')}${x.apex ? ` (odak: ${PN(x.apex)})` : ''}${x.sign !== undefined ? ` (${D.SIGNS[x.sign].tr})` : ''}`).join('\n') : '- Belirgin bir desen yok.');
    if (W.starHits && W.starHits.length) {
      out.push('', 'Sabit yıldız kavuşumları:');
      W.starHits.forEach(h => out.push(`- ${PN(h.p)} ile ${h.star.name || h.star[0]} (tolerans ${h.orb.toFixed(1)}°)`));
    }
    return out.join('\n');
  }

  function classicalBlock(ch, Z) {
    const out = ['## KLASİK (ZÂYİÇE) BİLGİLERİ', `Sâhib-i tâli' (yükselenin efendisi): ${PN(Z.lord)}. Haritanın mezhebi (sect): ${Z.isDay ? 'gündüz' : 'gece'}.`, '', 'Gezegenlerin itibarı (dignity):'];
    Z.planets.forEach(p => {
      const st = p.states.map(k => DG[k]).filter(Boolean);
      out.push(`- ${PN(p.id)}: ${st.length ? st.join(', ') : 'özel bir itibarı yok'}; puan ${p.dg.score}${p.combust ? '; Güneş ile: ' + p.combust : ''}${p.retro ? '; geri harekette' : ''}`);
    });
    out.push('', 'Hermetik noktalar (sehimler):');
    Object.entries(Z.lots).forEach(([k, v]) => out.push(`- ${LOTN[k] || k}: ${deg(v)}, ${hOf(v, ch)}. ev`));
    if (Z.curF) out.push('', `Fardar (fîrdâr) dönemi: ana yönetici ${PN(Z.curF.id)} (${fD(Z.curF.start)} – ${fD(Z.curF.end)})${Z.curSub ? `, alt yönetici ${PN(Z.curSub.id)} (${fD(Z.curSub.start)} – ${fD(Z.curSub.end)})` : ''}.`);
    return out.join('\n');
  }

  function transitBlock(ch, nowMs, months) {
    const out = ['## TRANSİTLER (GÖKYÜZÜNDEKİ GEZEGENLERİN DOĞUM HARİTASINA ETKİSİ)', `Bugün ${fD(nowMs)} itibarıyla gökyüzündeki konumlar (yanında doğum haritasında düştükleri ev):`];
    ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'node'].forEach(id => {
      const d = new Date(nowMs), lon = C.lonOf(id, d), r = id !== 'node' && C.speedOf(id, d) < 0;
      out.push(`- ${PN(id)}: ${deg(lon)}, doğum haritasının ${hOf(lon, ch)}. evinde${r ? ', R' : ''}`);
    });
    const tr = S.transits(ch, nowMs, 60, Math.round(months * 30.5)).filter(e => e.end >= nowMs - 30 * DAY);
    const act = tr.filter(e => e.active).sort((a, b) => b.weight - a.weight), next = tr.filter(e => !e.active && e.start > nowMs);
    const line = e => `- Transit ${PN(e.t)} ${aspName(e.type)} doğum ${PN(e.n)}: etki penceresi ${fD(e.start)}${e.openStart ? ' (daha önce başladı)' : ''} – ${fD(e.end)}${e.openEnd ? ' (sonra da sürüyor)' : ''}${e.exacts.length ? '; tam isabet: ' + e.exacts.map(fD).join(', ') : ''}${e.active ? `; şu anki tolerans ${e.nowOrb.toFixed(1)}°` : ''}`;
    out.push('', 'Şu an etkili transitler (Mars, Jüpiter, Satürn, Uranüs, Neptün, Plüton; majör açılar):');
    out.push(act.length ? act.map(line).join('\n') : '- yok');
    out.push('', `Önümüzdeki ${months} ay içinde başlayacak transitler:`);
    out.push(next.length ? next.map(line).join('\n') : '- yok');
    try {
      const ev = S.calendar(ch, nowMs, ch.input.lat, ch.input.lon, Math.round(months * 30.5)).filter(e => ['solarEclipse', 'lunarEclipse', 'stationR', 'stationD'].includes(e.kind));
      const KN = { solarEclipse: 'Güneş tutulması', lunarEclipse: 'Ay tutulması', stationR: 'durağan, geri harekete geçiyor', stationD: 'durağan, ileri harekete dönüyor' };
      const SUB = { total: 'tam', partial: 'parçalı', annular: 'halkalı', penumbral: 'yarıgölge' };
      out.push('', `Önümüzdeki ${months} ayın tutulmaları ve gezegen duraklamaları (yanında doğum haritasında düştükleri ev; 3° içindeki doğum gezegenleri):`);
      out.push(ev.length ? ev.map(e => e.kind.endsWith('Eclipse')
        ? `- ${fD(e.ms)}: ${KN[e.kind]}${e.sub ? ' (' + (SUB[e.sub] || e.sub) + ')' : ''}, ${deg(e.lon)}, doğum haritasının ${hOf(e.lon, ch)}. evinde${e.hits && e.hits.length ? '; değdiği doğum noktaları: ' + e.hits.map(h => h === 'asc' ? 'Yükselen' : h === 'mc' ? 'MC' : PN(h)).join(', ') : ''}`
        : `- ${fD(e.ms)}: ${PN(e.id)} ${KN[e.kind]}, ${deg(e.lon)}, doğum haritasının ${hOf(e.lon, ch)}. evinde`).join('\n') : '- yok');
    } catch (e) { }
    return out.join('\n');
  }

  function progBlock(ch, nowMs, withTexts) {
    const pc = P.progressedChart(ch, nowMs), out = ['## İKİNCİL İLERLETİM (PROGRESYON) VE GÜNEŞ YAYI', 'İlerletilmiş konumlar (doğum haritasındaki evleriyle):'];
    pc.planets.forEach(p => out.push(`- İlerletilmiş ${PN(p.id)}: ${deg(p.lon)}, doğum haritasının ${p.natalHouse}. evinde${p.retro ? ', R' : ''}`));
    out.push(`- İlerletilmiş Yükselen: ${deg(pc.asc)} · İlerletilmiş MC: ${deg(pc.mc)}`);
    out.push(`İlerletilmiş Ay evresi: ${P.PHASES[pc.phase][0]} (Güneş–Ay arası ${pc.phaseAng.toFixed(0)}°).`);
    const hits = P.hits(ch, nowMs - YEAR, nowMs + 2 * YEAR, 'prog').concat(P.hits(ch, nowMs - YEAR, nowMs + 2 * YEAR, 'arc')).sort((a, b) => a.t - b.t);
    out.push('', 'İlerletim ve güneş yayı açıları, geçen yıldan önümüzdeki iki yıla (tam isabet tarihleriyle; majör açılar):');
    out.push(hits.length ? hits.map(h => `- ${fD(h.t)}: ${h.kind === 'arc' ? 'güneş yayıyla yönlendirilmiş' : 'ilerletilmiş'} ${PN(h.m)} ${aspName(h.type)} doğum ${PN(h.n)}`).join('\n') : '- yok');
    if (L) {
      const born = ch.utc.getTime();
      const sun = P.hits(ch, nowMs - 1.5 * YEAR, nowMs + 1.5 * YEAR, 'prog', { sunMinors: true, movers: ['sun'] }).filter(h => L.solarFor(h.n, h.type));
      const moonFor = (t, a) => (L.LUNAR || []).find(e => e.t === t && e.a.includes(a));
      const moon = P.hits(ch, nowMs - 60 * DAY, nowMs + 120 * DAY, 'prog', { minorsFor: ['moon'], movers: ['moon'] }).filter(h => moonFor(h.n, h.type));
      const mh = (L.LUNAR_HOUSES || []).find(x => x.n === pc.planets[1].natalHouse);
      out.push('', 'Alan Leo\'nun (The Progressed Horoscope, 1906) yorumladığı açılar. Leo\'ya göre Güneş açısı en az üç yıl, Ay açısı bir iki ay işler; Ay açıları ancak Güneş açılarıyla örtüşünce önem kazanır:');
      sun.forEach(h => {
        const e = L.solarFor(h.n, h.type);
        out.push(`- İlerletilmiş Güneş ${aspName(h.type)} doğum ${PN(h.n)}, tam: ${fD(h.t)} (${((h.t - born) / YEAR).toFixed(1)} yaş)` + (withTexts ? `\n  Leo (s. ${e.p})${e.t === 'neptune' ? ', bir abonenin kaleminden' : ''}: "${e.tr}"` : ''));
      });
      moon.forEach(h => {
        const e = moonFor(h.n, h.type);
        out.push(`- İlerletilmiş Ay ${aspName(h.type)} doğum ${PN(h.n)}, tam: ${fD(h.t)}` + (withTexts ? `\n  Leo (s. ${e.p}): "${e.tr}"` : ''));
      });
      const MM = ['mercury', 'venus', 'mars'], MT = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
      const mutFor = (a, b, x) => (L.MUTUAL || []).find(e => ((e.a === a && e.b === b) || (e.a === b && e.b === a)) && e.asp.includes(x));
      const mut = P.hits(ch, nowMs - 1.5 * YEAR, nowMs + 1.5 * YEAR, 'prog', { minorsFor: MM, movers: MM }).filter(h => h.m !== h.n && MT.includes(h.n) && mutFor(h.m, h.n, h.type));
      mut.forEach(h => {
        const e = mutFor(h.m, h.n, h.type);
        out.push(`- İlerletilmiş ${PN(h.m)} ${aspName(h.type)} doğum ${PN(h.n)}, tam: ${fD(h.t)}` + (withTexts ? `\n  Leo (s. ${e.p})${h.m === 'mars' && h.n === 'neptune' || h.n === 'mars' && h.m === 'neptune' ? ', bir abonenin kaleminden' : ''}: "${e.tr}"` : ''));
      });
      if (!sun.length && !moon.length && !mut.length) out.push('- Bu aralıkta Leo\'nun yorumladığı bir açı yok.');
      if (mh) out.push(`- İlerletilmiş Ay doğum haritasının ${mh.n}. evinden geçiyor` + (withTexts ? `\n  Leo (s. ${mh.p}): "${mh.tr}"` : ''));
    }
    return out.join('\n');
  }

  function yearBlock(ch, nowMs) {
    const res = root.AstroSkyUI.residence(ch.input);
    const sr = S.solarReturn(ch, nowMs, res.lat, res.lon, ch.input.houseSystem), prof = S.profection(ch, sr.age);
    const out = ['## YILLIK DÖNEM', `Yaş: ${sr.age}. Son güneş dönüşü (tahvîl-i sâl): ${fD(sr.ms)}, ${res.name} için hesaplandı; o haritada yükselen ${deg(sr.chart.asc)}, Ay ${deg(sr.chart.planets[1].lon)} ve ${sr.chart.planets[1].house}. evde. Sonraki güneş dönüşü: ${fD(sr.next)}.`,
      `Yıllık intihâ (profeksiyon): bu yıl ${prof.house}. ev aktif, burç ${D.SIGNS[prof.sign].tr}, yılın efendisi ${PN(prof.lord)}.`];
    return out.join('\n');
  }

  function build(o) {
    const { ch, W, Z } = DATA, nowMs = Date.now(), i = ch.input;
    const parts = [
      'Aşağıda kendi doğum haritamın, "Zâyiçe" adlı astroloji uygulamasının hesapladığı verileri var. Konumlar hassas efemeris hesabıdır (Swiss Ephemeris ile karşılaştırılıp doğrulanmıştır); lütfen konumları yeniden hesaplamaya çalışma, bu değerleri kullan.',
      '## NASIL YORUMLAMALISIN\n' + (o.instr && o.instr.trim() ? o.instr.trim() : STYLES.sentez.text),
      'Değişmez kurallar: (1) hangi verilere dayandığını açıkça belirt; (2) aşağıda klasik kaynaklardan alıntı (Alan Leo vb.) varsa, kaynağın söylediği ile senin yorumunu ayrı tut; (3) veride olmayan bir konumu ya da açıyı uydurma; (4) emin olmadığın yerde bunu söyle. Cevabı Türkçe ver.',
      `Bugünün tarihi: ${fD(nowMs)}.`
    ];
    if (o.personal) parts.push(`Doğum bilgisi: ${String(i.day).padStart(2, '0')}.${String(i.month).padStart(2, '0')}.${i.year} saat ${String(i.hour).padStart(2, '0')}:${String(i.minute).padStart(2, '0')} (yerel saat), ${i.city || ''} (${i.lat.toFixed(2)}°, ${i.lon.toFixed(2)}°).`);
    parts.push(natalBlock(ch, W, o.texts));
    if (o.classical) parts.push(classicalBlock(ch, Z));
    if (o.transits) parts.push(transitBlock(ch, nowMs, o.months));
    if (o.prog) parts.push(progBlock(ch, nowMs, o.texts));
    if (o.year) parts.push(yearBlock(ch, nowMs));
    parts.push('## SORUM', o.q && o.q.trim() ? o.q.trim() : '(Sorunu buraya yaz.)');
    parts.push('## METİN SONU (bu satır görünüyorsa metnin tamamı ulaşmıştır)');
    return parts.join('\n\n');
  }

  function opts() {
    return { instr: $('#askInstr').value, q: $('#askQ').value, personal: $('#askPersonal').checked, classical: $('#askClassical').checked, transits: $('#askTransits').checked,
      prog: $('#askProg').checked, year: $('#askYear').checked, texts: $('#askTexts').checked, months: +$('#askMonths').value };
  }
  function refresh() {
    if (!DATA) return;
    let t; try { t = build(opts()); } catch (e) { console.error(e); t = 'Metin hazırlanırken hata: ' + e.message; }
    $('#askOut').value = t;
    $('#askCount').textContent = `${t.length.toLocaleString('tr-TR')} karakter`;
    const pc = chunks(t).length, w = $('#askWarn');
    if (w) w.innerHTML = t.length > LIMIT ? `Metin uzun (${t.length.toLocaleString('tr-TR')} karakter). Bazı yapay zekâ uygulamaları uzun yapıştırmayı keser ya da ikiye böler; yapay zekâ metnin sonundaki "METİN SONU" satırını görmüyorsa metin kesilmiş demektir. Böyle olursa <b>Parça parça kopyala</b> düğmesini kullan (${pc} parça) ya da "Leo'nun yorum metinlerini ekle" seçeneğini kapat.` : '';
    PART = 0; const pb = $('#askParts'); if (pb) { pb.hidden = t.length <= LIMIT; pb.textContent = `Parça parça kopyala (1/${pc})`; }
  }
  async function copy() {
    refresh(); const t = $('#askOut').value; let ok = false;
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(t); ok = true; } } catch (e) { }
    if (!ok) { const ta = $('#askOut'); ta.focus(); ta.select(); try { ok = document.execCommand('copy'); } catch (e) { } ta.setSelectionRange(0, 0); }
    $('#askMsg').textContent = ok ? 'Kopyalandı. Şimdi yapay zekâ uygulamanı açıp mesaj kutusuna yapıştır.' : 'Otomatik kopyalanamadı. Aşağıdaki kutudaki metni seçip elle kopyala.';
  }
  const LIMIT = 14000; let PART = 0;
  function chunks(t) {
    const secs = t.split(/\n\n(?=## )/), out = []; let cur = '';
    secs.forEach(sec => {
      const pieces = []; if (sec.length <= LIMIT) pieces.push(sec); else { let buf = ''; sec.split('\n').forEach(l => { if ((buf + '\n' + l).length > LIMIT && buf) { pieces.push(buf); buf = l; } else buf = buf ? buf + '\n' + l : l; }); if (buf) pieces.push(buf); }
      pieces.forEach(pc => { if ((cur + '\n\n' + pc).length > LIMIT && cur) { out.push(cur); cur = pc; } else cur = cur ? cur + '\n\n' + pc : pc; });
    });
    if (cur) out.push(cur);
    return out;
  }
  async function writeClip(t) {
    let ok = false;
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(t); ok = true; } } catch (e) { }
    if (!ok) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (e) { } ta.remove(); }
    return ok;
  }
  async function copyPart() {
    const t = $('#askOut').value, cs = chunks(t), n = cs.length, i = PART % n;
    const head = i < n - 1 ? `[PARÇA ${i + 1}/${n}] Bu, bir doğum haritası metninin parçasıdır. Tüm parçalar gelene kadar yorum yapma, yalnızca "Parça ${i + 1} alındı" yaz.\n\n` : `[PARÇA ${n}/${n} — SON PARÇA] Şimdi önceki parçalarla birlikte bütün metni değerlendir ve "SORUM" bölümündeki soruyu cevapla.\n\n`;
    const ok = await writeClip(head + cs[i]);
    $('#askMsg').textContent = ok ? `Parça ${i + 1}/${n} kopyalandı. Yapay zekâya yapıştır, gönder; sonra bu düğmeye yeniden basıp sıradaki parçayı al.` : 'Kopyalanamadı.';
    PART = (i + 1) % n; $('#askParts').textContent = PART ? `Sıradaki parçayı kopyala (${PART + 1}/${n})` : `Parça parça kopyala (1/${n})`;
  }
  async function share() {
    refresh(); const t = $('#askOut').value;
    try { await navigator.share({ title: 'Doğum haritası verileri', text: t }); $('#askMsg').textContent = ''; }
    catch (e) { if (e && e.name !== 'AbortError') $('#askMsg').textContent = 'Paylaşım açılamadı; "Kopyala" düğmesini kullan.'; }
  }

  function render(ch, W, Z) {
    TZ = (root.AstroSkyUI && root.AstroSkyUI.residence(ch.input).tz) || ch.input.tz || TZ;
    DATA = { ch, W, Z };
    const el = $('#p-soru');
    if (!el.dataset.built) {
      el.dataset.built = '1';
      el.innerHTML = `<section class="card"><h2>Yapay Zekâya Soru Sor</h2>
        <p>Bu sekme hiçbir yere bağlanmaz. Haritanın hesaplanmış verilerini tek bir metin hâline getirir; sen bu metni kullandığın yapay zekâya (Claude, ChatGPT, Gemini…) yapıştırıp sorunu sorarsın. Metnin başında yapay zekâya konumları yeniden hesaplamaması, veride olmayanı uydurmaması ve kaynak alıntısıyla kendi yorumunu ayırması söylenir.</p>
        <label for="askQ"><b>Sorun</b></label>
        <textarea id="askQ" rows="3" placeholder="Örnek: Önümüzdeki 6 ay iş değiştirmek için nasıl görünüyor? Hangi tarihler öne çıkıyor?"></textarea>
        <div class="askstyle"><label for="askStyle"><b>Yorum tarzı</b></label>
          <select id="askStyle">${Object.entries(STYLES).map(([k, v]) => `<option value="${k}">${esc(v.ad)}</option>`).join('')}<option value="ozel">Kendi talimatım</option></select>
          <details id="askInstrBox"><summary>Yapay zekâya verilen talimatı göster / değiştir</summary>
            <textarea id="askInstr" rows="12"></textarea>
            <p class="muted small">Bu metni istediğin gibi değiştirebilirsin; değiştirdiğin anda "Kendi talimatım" seçilir ve bu cihazda saklanır. Uydurmama ve kaynak ile yorumu ayırma kuralları her durumda metne ayrıca eklenir.</p>
            <button type="button" id="askReset" class="btn sec">Önerilen talimata dön</button>
          </details></div>
        <div class="askopts">
          <label><input type="checkbox" id="askClassical" checked><span>Klasik (zâyiçe) bilgileri</span></label>
          <label><input type="checkbox" id="askTransits" checked><span>Transitler</span></label>
          <label><span>Transit süresi</span> <select id="askMonths"><option value="3">3 ay</option><option value="6" selected>6 ay</option><option value="12">12 ay</option></select></label>
          <label><input type="checkbox" id="askProg" checked><span>İlerletimler</span></label>
          <label><input type="checkbox" id="askTexts" checked><span>Leo'nun yorum metinlerini ekle</span></label>
          <label><input type="checkbox" id="askYear" checked><span>Yıllık dönem</span></label>
          <label><input type="checkbox" id="askPersonal"><span>Doğum tarihi, saati ve yerini de ekle</span></label>
        </div>
        <p class="muted small">Doğum tarihi ve yeri varsayılan olarak metne eklenmez; gezegen konumları yorum için yeterlidir. Ad hiçbir zaman eklenmez.</p>
        <div class="askbtns"><button type="button" id="askCopy" class="btn">Kopyala</button>${navigator.share ? '<button type="button" id="askShare" class="btn sec">Paylaş (telefonda doğrudan uygulamaya gönder)</button>' : ''}<button type="button" id="askParts" class="btn sec" hidden>Parça parça kopyala</button><span id="askCount" class="muted small"></span></div>
        <p id="askWarn" class="small muted"></p>
        <p id="askMsg" class="small"></p>
        <details><summary>Kopyalanacak metni göster</summary><textarea id="askOut" rows="16" readonly></textarea></details>
        <p class="muted small">İpucu: Aynı sohbette yeni sorular sormaya devam edebilirsin; verileri tekrar yapıştırmana gerek yok. Başka bir kişi ya da başka bir gün için yeni bir sohbet açıp metni yeniden kopyala.</p>
      </section>`;
      const st = styleState(); $('#askStyle').value = st.mode; $('#askInstr').value = instrText(st);
      $('#askStyle').addEventListener('change', () => { const o = styleState(); o.mode = $('#askStyle').value; $('#askInstr').value = instrText(o); saveStyle(o); });
      $('#askInstr').addEventListener('input', () => { const o = { mode: 'ozel', custom: $('#askInstr').value }; $('#askStyle').value = 'ozel'; saveStyle(o); });
      $('#askReset').addEventListener('click', () => { saveStyle({ mode: 'sentez', custom: styleState().custom }); $('#askStyle').value = 'sentez'; $('#askInstr').value = STYLES.sentez.text; refresh(); });
      el.addEventListener('input', refresh); el.addEventListener('change', refresh);
      $('#askCopy').addEventListener('click', copy);
      $('#askParts').addEventListener('click', copyPart);
      if ($('#askShare')) $('#askShare').addEventListener('click', share);
    }
    refresh();
  }
  root.AstroAsk = { render, build, STYLES, chunks };
})(window);
