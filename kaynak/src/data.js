/* Yorum kütüphanesi ve geleneksel tablolar. Global: AstroData */
(function (root) {
  const SIGNS = [
    { tr: 'Koç', ot: 'Hamel', g: '♈', el: 'ates', mod: 'oncu', ruler: 'mars', modern: 'mars',
      core: 'Kimliğini harekete geçerek bulursun. Bir işe ilk adımı atmak, risk almak ve kendi yolunu açmak sana canlılık verir. Sabırsızlık ve düşünmeden atılmak bu enerjinin gölge yüzüdür.',
      emo: 'Duyguların hızlı parlar, hızlı söner. Kızgınlığını ya da heyecanını saklamakta zorlanırsın; içinde birikeni hemen eyleme dökmek istersin. Rahatlamak için hareket, spor ya da yeni bir uğraş iyi gelir.',
      mask: 'İnsanlar seni ilk anda enerjik, doğrudan ve girişken biri olarak görür. Ortama hızlı girer, sözünü esirgemezsin.',
      style: 'doğrudan, hızlı ve cesur biçimde' },
    { tr: 'Boğa', ot: 'Sevr', g: '♉', el: 'toprak', mod: 'sabit', ruler: 'venus', modern: 'venus',
      core: 'Kimliğin sağlamlık, süreklilik ve somut sonuçlar üzerine kurulur. Güzel, kaliteli ve kalıcı şeylere değer verirsin. Değişime direnmek ve inatçılık gölge yüzüdür.',
      emo: 'Duygusal güveni düzen, beden rahatlığı ve tanıdık şeylerde bulursun. Yavaş ısınır ama sadık kalırsın. Ani değişimler seni huzursuz eder.',
      mask: 'Dışarıdan sakin, ağırbaşlı ve güvenilir görünürsün. Acele etmeyen, ne istediğini bilen bir izlenim bırakırsın.',
      style: 'sakin, istikrarlı ve somut biçimde' },
    { tr: 'İkizler', ot: 'Cevzâ', g: '♊', el: 'hava', mod: 'degisken', ruler: 'mercury', modern: 'mercury',
      core: 'Kimliğin merak, iletişim ve çeşitlilikle beslenir. Öğrenmek, bağlantı kurmak ve fikir alışverişi yapmak sana enerji verir. Dağınıklık ve yüzeysellik gölge yüzüdür.',
      emo: 'Duygularını önce düşünerek ve konuşarak işlersin. Hislerini kelimelere dökebildiğinde rahatlarsın. Uzun süre aynı ruh halinde kalmak sana sıkıcı gelir.',
      mask: 'İlk izlenimde konuşkan, meraklı ve hareketli biri olarak algılanırsın. Ortama hızla uyum sağlarsın.',
      style: 'meraklı, çevik ve çok yönlü biçimde' },
    { tr: 'Yengeç', ot: 'Seretân', g: '♋', el: 'su', mod: 'oncu', ruler: 'moon', modern: 'moon',
      core: 'Kimliğin aidiyet, aile ve koruma duygusuyla şekillenir. Sevdiklerine sahip çıkmak ve güvenli bir yuva kurmak senin için temeldir. Alınganlık ve geçmişe takılmak gölge yüzüdür.',
      emo: 'Duygusal dünyan derin ve hafızası güçlüdür. Yakınlarının ruh halini kolayca hissedersin. Kendini güvende hissetmediğinde kabuğuna çekilirsin.',
      mask: 'Dışarıdan sıcak, ilgili ama biraz çekingen görünürsün. İnsanlar yanında korunmuş hisseder.',
      style: 'duygusal, koruyucu ve sezgisel biçimde' },
    { tr: 'Aslan', ot: 'Esed', g: '♌', el: 'ates', mod: 'sabit', ruler: 'sun', modern: 'sun',
      core: 'Kimliğin yaratıcılık, cömertlik ve kendini ifade etme ihtiyacı üzerine kurulur. Görülmek, takdir edilmek ve içtenlikle parlamak istersin. Gurur ve ilgi beklentisi gölge yüzüdür.',
      emo: 'Duyguların büyük ve sıcaktır. Sevildiğini ve değer gördüğünü hissetmek iç huzurun için önemlidir. Kırıldığında bunu gururla saklayabilirsin.',
      mask: 'İlk izlenimde kendinden emin, sıcak ve dikkat çekici biri olarak görülürsün. Girdiğin ortamda fark edilirsin.',
      style: 'cömert, gösterişli ve içten biçimde' },
    { tr: 'Başak', ot: 'Sünbüle', g: '♍', el: 'toprak', mod: 'degisken', ruler: 'mercury', modern: 'mercury',
      core: 'Kimliğin işe yarar olmak, düzen kurmak ve ayrıntıyı doğru yapmakla ilgilidir. Bir şeyi geliştirmek, onarmak ve iyileştirmek seni tatmin eder. Aşırı eleştirellik ve kaygı gölge yüzüdür.',
      emo: 'Duygularını düzen ve faydalı işlerle dengede tutarsın. Kafandaki kaygıyı bir yapılacaklar listesine çevirmek seni rahatlatır. Kendine karşı fazla sert olabilirsin.',
      mask: 'Dışarıdan ölçülü, dikkatli ve yardımsever görünürsün. İnsanlar seni titiz ve güvenilir bulur.',
      style: 'titiz, analitik ve pratik biçimde' },
    { tr: 'Terazi', ot: 'Mîzân', g: '♎', el: 'hava', mod: 'oncu', ruler: 'venus', modern: 'venus',
      core: 'Kimliğin ilişkiler, denge ve adalet duygusu etrafında şekillenir. Uyum, estetik ve karşılıklılık senin için önemlidir. Karar vermekte zorlanmak ve çatışmadan kaçmak gölge yüzüdür.',
      emo: 'Duygusal huzurun etrafındaki ilişkilerin uyumuna bağlıdır. Gerginlik ortamında kendini iyi hissetmezsin; arabulucu olmaya yatkınsın.',
      mask: 'İlk izlenimde nazik, zarif ve sosyal biri olarak görülürsün. İnsanlarla kolay iletişim kurarsın.',
      style: 'dengeli, diplomatik ve zarif biçimde' },
    { tr: 'Akrep', ot: 'Akrep', g: '♏', el: 'su', mod: 'sabit', ruler: 'mars', modern: 'pluto',
      core: 'Kimliğin derinlik, yoğunluk ve dönüşüm üzerine kuruludur. Yüzeyin altını görmek, sırları çözmek ve tam bağlanmak istersin. Kıskançlık ve kontrol ihtiyacı gölge yüzüdür.',
      emo: 'Duyguların çok yoğun ama dışarıya kapalıdır. Kolay güvenmez, güvendiğinde tamamen bağlanırsın. Kırgınlıkları uzun süre taşıyabilirsin.',
      mask: 'Dışarıdan ciddi, gizemli ve etkileyici görünürsün. İnsanlar seni çözmesi zor biri olarak algılar.',
      style: 'derin, yoğun ve kararlı biçimde' },
    { tr: 'Yay', ot: 'Kavs', g: '♐', el: 'ates', mod: 'degisken', ruler: 'jupiter', modern: 'jupiter',
      core: 'Kimliğin anlam arayışı, özgürlük ve ufuk genişletme ihtiyacıyla beslenir. Yolculuk, felsefe ve öğrenme sana yön verir. Abartı ve sorumluluktan kaçmak gölge yüzüdür.',
      emo: 'Duygusal olarak iyimser ve özgürlüğüne düşkünsün. Kısıtlandığını hissettiğinde huzursuzlanırsın; moralini yüksek tutmak için yeni hedeflere ihtiyaç duyarsın.',
      mask: 'İlk izlenimde neşeli, açık sözlü ve maceracı görünürsün. Sohbetin geniş konulara kayar.',
      style: 'iyimser, geniş ufuklu ve özgür biçimde' },
    { tr: 'Oğlak', ot: 'Cedy', g: '♑', el: 'toprak', mod: 'oncu', ruler: 'saturn', modern: 'saturn',
      core: 'Kimliğin sorumluluk, hedef ve kalıcı başarı üzerine kurulur. Zamanla emek vererek bir şey inşa etmek seni tatmin eder. Katılık ve aşırı işkoliklik gölge yüzüdür.',
      emo: 'Duygularını kontrol altında tutar, zayıflık göstermekten kaçınırsın. Güveni sağlam yapılarda, yerine getirilmiş sözlerde bulursun.',
      mask: 'Dışarıdan ciddi, olgun ve sorumluluk sahibi biri olarak görülürsün. Yaşından büyük bir izlenim bırakabilirsin.',
      style: 'disiplinli, temkinli ve hedef odaklı biçimde' },
    { tr: 'Kova', ot: 'Delv', g: '♒', el: 'hava', mod: 'sabit', ruler: 'saturn', modern: 'uranus',
      core: 'Kimliğin bağımsızlık, özgünlük ve topluluk fikriyle şekillenir. Yeni fikirler, sistemler ve geleceğe dönük projeler seni heyecanlandırır. Mesafelilik ve inatla farklı olmak gölge yüzüdür.',
      emo: 'Duygularını biraz mesafeden, akılla incelersin. Yakınlığı severken kendi alanına da ihtiyaç duyarsın. Arkadaşlık senin için duygusal bir dayanaktır.',
      mask: 'İlk izlenimde farklı, özgün ve biraz mesafeli görünürsün. Alışılmışın dışında fikirlerinle dikkat çekersin.',
      style: 'özgün, bağımsız ve yenilikçi biçimde' },
    { tr: 'Balık', ot: 'Hût', g: '♓', el: 'su', mod: 'degisken', ruler: 'jupiter', modern: 'neptune',
      core: 'Kimliğin hayal gücü, şefkat ve görünmeyene duyulan yakınlıkla beslenir. Sanat, maneviyat ve başkalarına yardım etmek sana anlam verir. Sınır koyamamak ve kaçış eğilimi gölge yüzüdür.',
      emo: 'Duygusal olarak çok geçirgensin; çevrendeki ruh halini sünger gibi emersin. Yalnız kalıp dinlenmek ve hayal kurmak sana iyi gelir.',
      mask: 'Dışarıdan yumuşak, hayalperest ve anlayışlı görünürsün. İnsanlar sana kolayca açılır.',
      style: 'sezgisel, yumuşak ve hayal gücüyle' }
  ];

  const PLANETS = {
    sun: { tr: 'Güneş', gen: "Güneş'in", ot: 'Şems', g: '☉', theme: 'Temel kimliğin, yaşam enerjin ve kendini ifade etme biçimin', short: 'kimlik ve irade' },
    moon: { tr: 'Ay', gen: "Ay'ın", ot: 'Kamer', g: '☽', theme: 'Duygusal ihtiyaçların, alışkanlıkların ve iç dünyan', short: 'duygular ve ihtiyaçlar' },
    mercury: { tr: 'Merkür', gen: "Merkür'ün", ot: 'Utârid', g: '☿', theme: 'Düşünme, konuşma ve öğrenme tarzın', short: 'zihin ve iletişim' },
    venus: { tr: 'Venüs', gen: "Venüs'ün", ot: 'Zühre', g: '♀', theme: 'Sevme, beğenme ve ilişki kurma biçimin', short: 'sevgi ve estetik' },
    mars: { tr: 'Mars', gen: "Mars'ın", ot: 'Merîh', g: '♂', theme: 'Eyleme geçme, mücadele etme ve isteklerini kovalama biçimin', short: 'eylem ve mücadele' },
    jupiter: { tr: 'Jüpiter', gen: "Jüpiter'in", ot: 'Müşterî', g: '♃', theme: 'Büyüme, inanç ve fırsatları değerlendirme biçimin', short: 'büyüme ve inanç' },
    saturn: { tr: 'Satürn', gen: "Satürn'ün", ot: 'Zühal', g: '♄', theme: 'Sorumluluk, sınır ve olgunlaşma alanın', short: 'disiplin ve sınırlar' },
    uranus: { tr: 'Uranüs', gen: "Uranüs'ün", ot: '—', g: '♅', theme: 'Değişim, özgürleşme ve sıra dışı olma ihtiyacın', short: 'değişim ve özgürlük' },
    neptune: { tr: 'Neptün', gen: "Neptün'ün", ot: '—', g: '♆', theme: 'Hayal gücün, idealizmin ve maneviyat arayışın', short: 'hayal ve maneviyat' },
    pluto: { tr: 'Plüton', gen: "Plüton'un", ot: '—', g: '♇', theme: 'Derin dönüşüm, güç ve yeniden doğuş temaların', short: 'dönüşüm ve güç' },
    chiron: { tr: 'Kiron', gen: "Kiron'un", ot: '—', g: '⚷', theme: 'En derin yaran ve o yaradan doğan şifa verme gücün', short: 'yara ve şifa', ast: true, kind: 'ast' },
    ceres: { tr: 'Seres', gen: "Seres'in", ot: '—', g: '⚳', theme: 'Besleme, bakım verme ve bakım görme ihtiyacın', short: 'bakım ve besleme', ast: true, kind: 'ast' },
    pallas: { tr: 'Pallas', gen: "Pallas'ın", ot: '—', g: '⚴', theme: 'Strateji kurma, örüntüleri görme ve bilgelik yeteneğin', short: 'bilgelik ve strateji', ast: true, kind: 'ast' },
    juno: { tr: 'Juno', gen: "Juno'nun", ot: '—', g: '⚵', theme: 'Bağlılık, evlilik ve ilişkide eşitlik beklentin', short: 'bağlılık ve evlilik', ast: true, kind: 'ast' },
    vesta: { tr: 'Vesta', gen: "Vesta'nın", ot: '—', g: '⚶', theme: 'Adanmışlığın, odaklanma gücün ve kutsal saydığın şey', short: 'adanmışlık ve odak', ast: true, kind: 'ast' },
    pholus: { tr: 'Pholus', gen: "Pholus'un", ot: '—', g: 'Pho', theme: 'Küçük bir sebepten doğan büyük sonuçlar, kuşaktan kuşağa geçen meseleler', short: 'zincirleme sonuçlar', ast: true, kind: 'ast' },
    truenode: { tr: 'Gerçek Ay Düğümü', gen: "Gerçek Ay Düğümü'nün", ot: 'Re\'s (hakiki)', g: '☊ᵍ', theme: 'Gelişmeye çağrıldığın yön (Ay yörüngesinin anlık, salınımlı düğümü)', short: 'gelişim yönü', ast: true, kind: 'virt' },
    lilith: { tr: 'Lilith (Kara Ay)', gen: "Lilith'in", ot: '—', g: '⚸', theme: 'Bastırılan, kabul görmeyen ve boyun eğmeyen yanın; ham içgüdü ve isyan', short: 'bastırılan güç', ast: true, kind: 'virt' },
    selena: { tr: 'Selena (Beyaz Ay)', gen: "Selena'nın", ot: '—', g: 'Sel', theme: 'Koruyucu, aydınlatan ve iyiliğe yönelten yanın; Lilith\'in karşı kutbu', short: 'koruma ve iyilik', ast: true, kind: 'virt' },
    vertex: { tr: 'Vertex', gen: "Vertex'in", ot: '—', g: 'Vx', theme: 'Kaderle gelen karşılaşmalar ve seçmediğin ama hayatını değiştiren buluşmalar', short: 'kader karşılaşmaları', ast: true, kind: 'virt' },
    antivertex: { tr: 'Anti-Vertex', gen: "Anti-Vertex'in", ot: '—', g: 'AVx', theme: 'Vertex\'in karşı noktası; kendi başına ortaya koyduğun yanın', short: 'kendini ortaya koyma', ast: true, kind: 'virt' },
    eastpoint: { tr: 'Doğu Noktası', gen: "Doğu Noktası'nın", ot: '—', g: 'EP', theme: 'Ekvatoral yükselen: kendiliğinden, düşünmeden ortaya çıkan kişilik', short: 'kendiliğinden kişilik', ast: true, kind: 'virt' },
    fortune: { tr: 'Şans Noktası', gen: "Şans Noktası'nın", ot: 'Sehm-i Saâdet', g: '⊗', theme: 'Bedenin, rızkın ve dünyevi talihin aktığı alan', short: 'talih ve rızık', ast: true, kind: 'virt' },
    cupido: { tr: 'Cupido', gen: "Cupido'nun", ot: '—', g: 'Cup', theme: 'Aile, topluluk, sanat ve birliktelik (Hamburg okulu)', short: 'aile ve topluluk', ast: true, kind: 'ura' },
    hades: { tr: 'Hades', gen: "Hades'in", ot: '—', g: 'Had', theme: 'Gizli, eski, çürümüş ya da ihmal edilmiş olan; derin araştırma (Hamburg okulu)', short: 'gizli ve eski', ast: true, kind: 'ura' },
    zeus: { tr: 'Zeus', gen: "Zeus'un", ot: '—', g: 'Zeu', theme: 'Yönlendirilmiş enerji, yaratıcı ateş, liderlik ve makineler (Hamburg okulu)', short: 'yönlendirilmiş güç', ast: true, kind: 'ura' },
    kronos: { tr: 'Kronos', gen: "Kronos'un", ot: '—', g: 'Kro', theme: 'Otorite, uzmanlık, yükseklik ve üstün konum (Hamburg okulu)', short: 'otorite', ast: true, kind: 'ura' },
    apollon: { tr: 'Apollon', gen: "Apollon'un", ot: '—', g: 'Apo', theme: 'Genişleme, bilim, ticaret ve çokluk (Hamburg okulu)', short: 'genişleme', ast: true, kind: 'ura' },
    admetos: { tr: 'Admetos', gen: "Admetos'un", ot: '—', g: 'Adm', theme: 'Derinlik, yoğunlaşma, durma ve sabitlik (Hamburg okulu)', short: 'yoğunlaşma', ast: true, kind: 'ura' },
    vulkanus: { tr: 'Vulkanus', gen: "Vulkanus'un", ot: '—', g: 'Vul', theme: 'Muazzam güç, şiddet ve kudret (Hamburg okulu)', short: 'kudret', ast: true, kind: 'ura' },
    poseidon: { tr: 'Poseidon', gen: "Poseidon'un", ot: '—', g: 'Pos', theme: 'Ruh, fikir, aydınlanma ve hakikat (Hamburg okulu)', short: 'ruh ve fikir', ast: true, kind: 'ura' },
    transpluto: { tr: 'Transplüton (İsis)', gen: "Transplüton'un", ot: '—', g: 'TP', theme: 'Varsayımsal gezegen; kriz anında beliren güç ve yeniden düzenleme', short: 'kriz gücü', ast: true, kind: 'ura' },
    node: { tr: 'Kuzey Ay Düğümü', gen: "Kuzey Ay Düğümü'nün", ot: 'Re\'s', g: '☊', theme: 'Gelişmeye çağrıldığın yön', short: 'gelişim yönü' },
    snode: { tr: 'Güney Ay Düğümü', gen: "Güney Ay Düğümü'nün", ot: 'Zeneb', g: '☋', theme: 'Alışık olduğun, kolayca geri döndüğün eğilimler', short: 'alışkanlıklar' }
  };

  const HOUSES = [
    { area: 'kişilik, beden ve dünyaya bakış' },
    { area: 'para, kazanç ve sahip olunan değerler' },
    { area: 'kardeşler, yakın çevre, kısa yolculuklar ve iletişim' },
    { area: 'aile, ev, kökler ve hayatın temeli' },
    { area: 'yaratıcılık, aşk, eğlence ve çocuklar' },
    { area: 'günlük iş, düzen, hizmet ve sağlık rutinleri' },
    { area: 'evlilik, ortaklıklar ve karşındaki insanlar' },
    { area: 'ortak kaynaklar, krizler ve derin dönüşümler' },
    { area: 'uzak yolculuklar, yüksek öğrenim, inanç ve felsefe' },
    { area: 'kariyer, toplumsal konum ve hedefler' },
    { area: 'arkadaşlar, topluluklar ve umutlar' },
    { area: 'iç dünya, inziva, gizli konular ve bilinçaltı' }
  ];

  const ASPECTS = [
    { id: 'conj', short: 'iki noktanın enerjisi tek bir güç olarak birleşir.', tr: 'Kavuşum', ot: 'Mukârene', g: '☌', angle: 0, major: true, kind: 'güçlü', color: '#8a6d1f',
      text: 'En güçlü açıdır. İki gezegen aynı noktada birleşir; enerjileri ayrı ayrı değil, tek bir güç olarak çalışır. İyi ya da kötü sonuç vermesi birleşen gezegenlerin doğasına ve kişinin bu gücü nasıl kullandığına bağlıdır: bilinçli yönetildiğinde büyük başarıların, kontrolsüz bırakıldığında büyük hataların kaynağı olabilir.' },
    { id: 'sext', short: 'bir fırsat ve potansiyel; fark edilip değerlendirildiğinde parlak sonuç verir.', tr: 'Altmışlık (sekstil)', ot: 'Tesdîs', g: '⚹', angle: 60, major: true, kind: 'uyumlu', color: '#2f7a5a',
      text: 'Potansiyel ve fırsat açısıdır. Kapıyı aralar ama içeri girmeyi kişiye bırakır. Fırsat fark edilip yakalandığında hızlı ve parlak sonuçlar verir; değerlendirilmezse sessizce kaybolur.' },
    { id: 'square', short: 'gerilim ve kriz; doğru hareket edildiğinde olgunlaşma ve dönüşüm getirir.', tr: 'Kare', ot: 'Terbî\'', g: '□', angle: 90, major: true, kind: 'gergin', color: '#b23b3b',
      text: 'Kriz ve dönüşüm açısıdır. Zorlar, tetikler; "harekete geç, değiş, dönüş" der. Gerilim fark edilip doğru adım atıldığında olgunlaşma ve kalıcı başarı getirir; bu süreçten geçen kişi eskisi gibi kalmaz.' },
    { id: 'trine', short: 'doğal uyum ve akış; yetenek ve şans kendiliğinden gelir.', tr: 'Üçgen (trigon)', ot: 'Teslîs', g: '△', angle: 120, major: true, kind: 'uyumlu', color: '#2f5fa8',
      text: 'Ödül ve akış açısıdır. İki gezegen aynı elementte birbirini destekler; işler kendiliğinden yolunda gider, yetenek doğal gelir, şans kapıyı çalar. Tek riski, kolaylık yüzünden bu potansiyelin tembel bırakılmasıdır.' },
    { id: 'opp', short: 'bir ikilem; taraf seçmek yerine denge kurmayı ister.', tr: 'Karşıt', ot: 'Mukâbele', g: '☍', angle: 180, major: true, kind: 'gergin', color: '#9b3d8a',
      text: 'İkilem ve denge açısıdır. Gezegenler tam karşı karşıyadır; kişi "ya siyah ya beyaz" düşüncesine sıkışabilir. Bu açı taraf seçmeyi değil dengelemeyi ister; çoğu zaman diğer insanlar ve ilişkiler aracılığıyla fark edilir.' },
    { id: 'semisext', tr: 'Yarım altmışlık', g: '⚺', angle: 30, major: false, kind: 'uyumlu', color: '#6f9a84',
      text: 'Hafif bir uyum açısıdır. Komşu burçlar arasında küçük ayarlamalar ve fark edilmesi zor, sessiz bir destek sağlar.' },
    { id: 'semisq', tr: 'Yarım kare', g: '∠', angle: 45, major: false, kind: 'gergin', color: '#c27a7a',
      text: 'Hafif ama sürekli bir sürtünmedir. Küçük rahatsızlıklar birikerek kişiyi harekete geçmeye zorlar.' },
    { id: 'quintile', tr: 'Beşlik (kentil)', g: 'Q', angle: 72, major: false, kind: 'yaratıcı', color: '#7a6aa8',
      text: 'Yaratıcılık ve özel yetenek açısıdır. Kişiye özgü, öğrenilerek geliştirilen bir beceriye işaret eder.' },
    { id: 'sesqui', tr: 'Bir buçuk kare', g: '⚼', angle: 135, major: false, kind: 'gergin', color: '#c27a7a',
      text: 'Ani gerilim ve beklenmedik zorlanma açısıdır. Dışarıdan gelen baskılarla ayar yapma ihtiyacı doğurur.' },
    { id: 'biquintile', tr: 'İkili beşlik', g: 'bQ', angle: 144, major: false, kind: 'yaratıcı', color: '#7a6aa8',
      text: 'Yaratıcı yeteneğin olgunlaşmış, inceltilmiş hâlidir.' },
    { id: 'quincunx', tr: 'Yüz ellilik (kinkunks)', g: '⚻', angle: 150, major: false, kind: 'gergin', color: '#b0895a',
      text: 'Birbirini anlamayan iki alan arasında sürekli ayar yapma açısıdır. "Ne biri ne öteki" duygusu verir; günlük düzende ve bedenle ilgili konularda kendini gösterebilir.' }
  ];
  const ASPECT_FAMILY = {
    uyumlu: 'Uyumlu açılar (harmonik). Klasik Doğu kaynaklarında üçgen ve altmışlık "dostluk nazarı" sayılır.',
    gergin: 'Gergin açılar (uyumsuz). Klasik Doğu kaynaklarında kare ve karşıt "düşmanlık nazarı" sayılır.'
  };
  const EXTRA_IDS = ['chiron', 'pholus', 'ceres', 'pallas', 'juno', 'vesta', 'truenode', 'lilith', 'selena', 'vertex', 'antivertex', 'eastpoint', 'fortune', 'cupido', 'hades', 'zeus', 'kronos', 'apollon', 'admetos', 'vulkanus', 'poseidon', 'transpluto'];
  const DEFAULT_POINTS = ['chiron', 'ceres', 'pallas', 'juno', 'vesta'];
  const BENEFIC = ['jupiter', 'venus'], MALEFIC = ['mars', 'saturn'];

  /* Sabit yıldızlar: [ad, J2000 tropikal boylam, enlem, Osmanlıca/Arapça ad, anlam, hükümdar yıldızı?] */
  const STARS = [
    ['Algol', 56.1682, 22.43, 'Re\'sü\'l-gûl', 'Geleneksel kaynaklarda en sert sayılan yıldız: yoğun tutku, büyük güç, kriz anlarında ortaya çıkan cesaret. Gücün kontrollü kullanılması ve öfkenin yönetilmesi temasını taşır.'],
    ['Alcyone (Ülker)', 59.9929, 4.05, 'Süreyyâ', 'Ülker yıldız kümesinin en parlak yıldızı: sezgi, iç görü, derin duygular ve toplulukla birlikte hareket etme.'],
    ['Aldebaran', 69.7903, -5.47, 'Debarân', 'Dört hükümdar yıldızından biri, "Doğu\'nun bekçisi": dürüstlük, cesaret ve başarı. Geleneğe göre kazanılan başarı ancak dürüstlükle korunur.', true],
    ['Rigel', 76.8319, -31.12, 'Ricl-i Cevzâ', 'Avcı\'nın ayağı: bilgi, öğretme, teknik beceri ve emekle yükselme.'],
    ['Betelgeuse', 88.7566, -16.03, 'Yed-i Cevzâ', 'Avcı\'nın omzu: başarı, şöhret ve kalıcı itibar.'],
    ['Sirius', 104.0853, -39.61, 'Şi\'râ-yı Yemânî', 'Gökyüzünün en parlak yıldızı: şöhret, tutku, yüksek hedefler; "yakıcı" bir parlaklık.'],
    ['Castor', 110.2421, 10.10, '—', 'İkizler\'in başı: zekâ, yazı, anlatım yeteneği.'],
    ['Pollux', 113.2175, 6.68, '—', 'İkizler\'in diğer başı: cesaret, mücadele ve rekabet.'],
    ['Procyon', 115.7875, -16.02, 'Şi\'râ-yı Şâmî', 'Küçük Köpek\'in yıldızı: hızlı yükseliş, ani fırsatlar; kazanılanı korumak için süreklilik gerekir.'],
    ['Regulus', 149.829, 0.46, 'Kalbü\'l-esed', 'Dört hükümdar yıldızından biri, "Kuzey\'in bekçisi", Aslan\'ın kalbi: şeref, liderlik ve yükseliş. Geleneğe göre intikam peşine düşülürse kazanılan kaybedilir.', true],
    ['Spica', 203.8361, -2.05, 'Simâk-ı A\'zel', 'Başak\'ın başağı, en uğurlu sayılan yıldızlardan: yetenek, koruma, ilimde ve sanatta başarı.'],
    ['Arcturus', 204.2282, 30.73, 'Simâk-ı Râmih', 'Çoban yıldızı: yeni yollar açma, öncülük ve refah.'],
    ['Antares', 249.7534, -4.57, 'Kalbü\'l-akreb', 'Dört hükümdar yıldızından biri, "Batı\'nın bekçisi", Akrep\'in kalbi: yoğunluk, cesaret ve tutku; aşırılıklardan sakınmak gerekir.', true],
    ['Vega', 285.3003, 61.73, 'Nesr-i Vâki\'', 'Lir\'in yıldızı: sanat, müzik, karizma ve çekicilik.'],
    ['Altair', 301.7663, 29.30, 'Nesr-i Tâir', 'Uçan kartal: cesaret, atılganlık ve hızlı ilerleme.'],
    ['Deneb Algedi', 323.5344, -2.60, 'Zenebü\'l-cedy', 'Oğlak\'ın kuyruğu: adalet, hukuk ve sorumluluk.'],
    ['Fomalhaut', 333.8527, -21.14, 'Fem-i Hût', 'Dört hükümdar yıldızından biri, "Güney\'in bekçisi", Balık\'ın ağzı: idealizm, sanat ve ruhsal saflık. Geleneğe göre ün, idealler bozulmadıkça sürer.', true]
  ];

  /* Sehimler (Hermetik sehimler + Arap geleneğinden ölüm sehmi). f: [gündüz formülü] — gece ters çevrilir (rev=true ise) */
  const LOTS = [
    { id: 'fortune', tr: 'Sehm-i Saâdet', en: 'Şans / talih noktası', text: 'Beden, rızık ve dünyevi talihin noktası. Maddi imkânların ve şansın en çok hangi alanda aktığını gösterir.' },
    { id: 'spirit', tr: 'Sehm-i Gayb', en: 'Ruh noktası', text: 'Akıl, niyet ve iradenin noktası. Kişinin kendi seçimleriyle yönlendirdiği işleri, mesleği ve ruhsal yönelimi gösterir.' },
    { id: 'eros', tr: 'Sehm-i Aşk', en: 'Aşk ve arzu noktası', text: 'Arzu, sevgi ve tutkunun noktası. Kişinin neyi ve kimi gönülden istediğini anlatır.' },
    { id: 'necessity', tr: 'Sehm-i Zaruret', en: 'Zorunluluk noktası', text: 'Kısıtlamalar, mecburiyetler ve kaçınılmaz mücadeleler. Kişinin "yapmak zorunda" hissettiği alan.' },
    { id: 'courage', tr: 'Sehm-i Cesaret', en: 'Cesaret noktası', text: 'Cesaret, atılganlık ve gözü karalık. Kişinin risk alma ve mücadele etme biçimi.' },
    { id: 'victory', tr: 'Sehm-i Zafer', en: 'Zafer noktası', text: 'Başarı, kazanç ve inancın meyvesi. Kişinin en kolay hangi alanda başarıya ve tanınmaya ulaştığını gösterir.' },
    { id: 'nemesis', tr: 'Sehm-i Nemesis', en: 'Sınav noktası', text: 'Gizli engeller, sınavlar ve hesaplaşmalar. Kişinin sabırla yüzleşmesi gereken alan.' },
    { id: 'death', tr: 'Sehm-i Mevt', en: 'Ölüm noktası', text: 'Klasik kaynaklarda hayatın sonu ve büyük kayıplarla ilgili konuların okunduğu nokta. Ölümün zamanı ya da şekli hakkında bir şey söylemez; bu uygulama böyle bir tahmin yapmaz. Bugünkü yorumda bitişler, kapanan dönemler ve köklü dönüşüm temasıyla ilişkilendirilir.' }
  ];

  const ELEMENTS = {
    ates: { tr: 'Ateş', text: 'Ateş ağırlığı coşku, cesaret ve girişkenlik getirir. Harekete geçmek kolaydır; sabır ve süreklilik ise üzerinde çalışılması gereken taraftır.' },
    toprak: { tr: 'Toprak', text: 'Toprak ağırlığı pratiklik, sabır ve somut sonuç arayışı getirir. Güvenilirsin; değişime açılmak ve risk almak zorlayabilir.' },
    hava: { tr: 'Hava', text: 'Hava ağırlığı düşünce, iletişim ve sosyal bağlantıları öne çıkarır. Fikir üretmek kolaydır; duygularla temas ve uygulamaya geçmek geri planda kalabilir.' },
    su: { tr: 'Su', text: 'Su ağırlığı duygusal derinlik, sezgi ve empati getirir. İnsanları iyi hissedersin; sınır koymak ve nesnel kalmak zorlayabilir.' }
  };
  const MODES = {
    oncu: { tr: 'Öncü', text: 'Öncü burçların ağırlığı, bir şeyi başlatma ve inisiyatif alma eğilimi gösterir.' },
    sabit: { tr: 'Sabit', text: 'Sabit burçların ağırlığı, kararlılık, süreklilik ve bir şeyi sonuna kadar götürme eğilimi gösterir.' },
    degisken: { tr: 'Değişken', text: 'Değişken burçların ağırlığı, uyum sağlama, esneklik ve çok yönlülük eğilimi gösterir.' }
  };

  /* ---------- Klasik Doğu (Zâyiçe) tabloları ---------- */
  const CLASSICAL = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
  const CHALDEAN = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
  const EXALT = { sun: [0, 19], moon: [1, 3], mercury: [5, 15], venus: [11, 27], mars: [9, 28], jupiter: [3, 15], saturn: [6, 21] };
  const TRIPLICITY = { // [gündüz, gece, ortak]
    ates: ['sun', 'jupiter', 'saturn'], toprak: ['venus', 'moon', 'mars'],
    hava: ['saturn', 'mercury', 'jupiter'], su: ['venus', 'mars', 'moon']
  };
  const TERMS = [ // Mısır hudûdu: [gezegen, bitiş derecesi]
    [['jupiter', 6], ['venus', 12], ['mercury', 20], ['mars', 25], ['saturn', 30]],
    [['venus', 8], ['mercury', 14], ['jupiter', 22], ['saturn', 27], ['mars', 30]],
    [['mercury', 6], ['jupiter', 12], ['venus', 17], ['mars', 24], ['saturn', 30]],
    [['mars', 7], ['venus', 13], ['mercury', 19], ['jupiter', 26], ['saturn', 30]],
    [['jupiter', 6], ['venus', 11], ['saturn', 18], ['mercury', 24], ['mars', 30]],
    [['mercury', 7], ['venus', 17], ['jupiter', 21], ['mars', 28], ['saturn', 30]],
    [['saturn', 6], ['mercury', 14], ['jupiter', 21], ['venus', 28], ['mars', 30]],
    [['mars', 7], ['venus', 11], ['mercury', 19], ['jupiter', 24], ['saturn', 30]],
    [['jupiter', 12], ['venus', 17], ['mercury', 21], ['saturn', 26], ['mars', 30]],
    [['mercury', 7], ['jupiter', 14], ['venus', 22], ['saturn', 26], ['mars', 30]],
    [['mercury', 7], ['venus', 13], ['jupiter', 20], ['mars', 25], ['saturn', 30]],
    [['venus', 12], ['jupiter', 16], ['mercury', 19], ['mars', 28], ['saturn', 30]]
  ];
  const NATURE = {
    sun: { k: 'Nayyir (ışık)', t: 'Gündüzün ışığı; şeref, otorite ve hayat kuvveti.' },
    moon: { k: 'Nayyir (ışık)', t: 'Gecenin ışığı; beden, halk, değişim ve gündelik hayat.' },
    mercury: { k: 'Mümtezic (karışık)', t: 'Yanındaki gezegenin tabiatını alır; ilim, yazı, hesap ve ticaret.' },
    venus: { k: 'Sa\'d-ı asgar (küçük uğurlu)', t: 'Gönül, ahenk, süs ve sevgi; yumuşatan ve kolaylaştıran kuvvet.' },
    mars: { k: 'Nahs-ı asgar (küçük uğursuz)', t: 'Ateş, kılıç, cesaret ve kavga; kızdıran ve kesen kuvvet.' },
    jupiter: { k: 'Sa\'d-ı ekber (büyük uğurlu)', t: 'Adalet, ilim, din ve bolluk; genişleten ve koruyan kuvvet.' },
    saturn: { k: 'Nahs-ı ekber (büyük uğursuz)', t: 'Zaman, ağırlık, sabır ve yokluk; daraltan fakat kalıcı kılan kuvvet.' }
  };
  const SECT = { sun: 'day', jupiter: 'day', saturn: 'day', moon: 'night', venus: 'night', mars: 'night', mercury: 'both' };
  const DAY_RULERS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn']; // Pazar..Cumartesi
  const WEEKDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

  const FARDAR_DAY = [['sun', 10], ['venus', 8], ['mercury', 13], ['moon', 9], ['saturn', 11], ['jupiter', 12], ['mars', 7], ['node', 3], ['snode', 2]];
  const FARDAR_NIGHT = [['moon', 9], ['saturn', 11], ['jupiter', 12], ['mars', 7], ['sun', 10], ['venus', 8], ['mercury', 13], ['node', 3], ['snode', 2]];

  const MANSIONS = [
    ['Şeratân', 'iki alâmet — Koç takımyıldızının boynuzları'], ['Butayn', 'küçük karın'], ['Süreyyâ', 'Ülker yıldız kümesi'],
    ['Debarân', 'izleyen — Ülker\'in ardından doğan parlak yıldız'], ['Hak\'a', 'beyaz leke — Avcı\'nın başı'], ['Hen\'a', 'nişan, damga — İkizler\'in ayakları'],
    ['Zirâ\'', 'kol — İkizler\'in iki parlak yıldızı'], ['Nesre', 'burun ucu — Yengeç\'teki bulutsu küme'], ['Tarf', 'bakış — Aslan\'ın gözü'],
    ['Cebhe', 'alın — Aslan\'ın kalbi ve alnı'], ['Zübre', 'yele — Aslan\'ın sırtı'], ['Sarfe', 'dönüş — Aslan\'ın kuyruğu'],
    ['Avvâ', 'havlayan — Başak\'ın kanatları'], ['Simâk', 'yüksek olan — Başak\'ın parlak yıldızı'], ['Gafr', 'örtü'],
    ['Zübânâ', 'kıskaçlar — Akrep\'in kolları'], ['İklîl', 'taç — Akrep\'in alnı'], ['Kalb', 'yürek — Akrep\'in kırmızı yıldızı'],
    ['Şevle', 'kuyruk iğnesi — Akrep\'in kuyruğu'], ['Neâim', 'devekuşları — Yay\'daki yıldızlar'], ['Belde', 'ıssız yer — yıldızsız alan'],
    ['Sa\'dü\'z-Zâbih', 'kurban kesenin talihi'], ['Sa\'d-ı Bula\'', 'yutanın talihi'], ['Sa\'dü\'s-Suûd', 'talihlerin talihi'],
    ['Sa\'dü\'l-Ahbiye', 'çadırların talihi'], ['Fergu\'l-Mukaddem', 'kovanın ön ağzı'], ['Fergu\'l-Muahhar', 'kovanın arka ağzı'],
    ['Batnü\'l-Hût', 'balığın karnı (Reşâ, ip)']
  ];

  /* Türkiye il merkezleri + birkaç yabancı şehir: [ad, enlem, boylam, saat dilimi] */
  const CITIES = [
    ['Adana', 37.00, 35.32], ['Adıyaman', 37.76, 38.28], ['Afyonkarahisar', 38.76, 30.54], ['Ağrı', 39.72, 43.05], ['Aksaray', 38.37, 34.03],
    ['Amasya', 40.65, 35.83], ['Ankara', 39.93, 32.86], ['Antalya', 36.89, 30.71], ['Ardahan', 41.11, 42.70], ['Artvin', 41.18, 41.82],
    ['Aydın', 37.85, 27.85], ['Balıkesir', 39.65, 27.88], ['Bartın', 41.64, 32.34], ['Batman', 37.88, 41.13], ['Bayburt', 40.26, 40.23],
    ['Bilecik', 40.14, 29.98], ['Bingöl', 38.88, 40.50], ['Bitlis', 38.40, 42.11], ['Bolu', 40.74, 31.61], ['Burdur', 37.72, 30.29],
    ['Bursa', 40.19, 29.06], ['Çanakkale', 40.15, 26.41], ['Çankırı', 40.60, 33.62], ['Çorum', 40.55, 34.95], ['Denizli', 37.78, 29.09],
    ['Diyarbakır', 37.91, 40.24], ['Düzce', 40.84, 31.16], ['Edirne', 41.68, 26.56], ['Elazığ', 38.68, 39.22], ['Erzincan', 39.75, 39.49],
    ['Erzurum', 39.90, 41.27], ['Eskişehir', 39.78, 30.52], ['Gaziantep', 37.07, 37.38], ['Giresun', 40.91, 38.39], ['Gümüşhane', 40.46, 39.48],
    ['Hakkâri', 37.58, 43.74], ['Hatay (Antakya)', 36.20, 36.16], ['Iğdır', 39.92, 44.04], ['Isparta', 37.76, 30.55], ['İstanbul', 41.01, 28.98],
    ['İzmir', 38.42, 27.14], ['Kahramanmaraş', 37.58, 36.94], ['Karabük', 41.20, 32.62], ['Karaman', 37.18, 33.22], ['Kars', 40.60, 43.10],
    ['Kastamonu', 41.38, 33.78], ['Kayseri', 38.73, 35.48], ['Kilis', 36.72, 37.12], ['Kırıkkale', 39.85, 33.51], ['Kırklareli', 41.73, 27.22],
    ['Kırşehir', 39.15, 34.16], ['Kocaeli (İzmit)', 40.77, 29.92], ['Konya', 37.87, 32.48], ['Kütahya', 39.42, 29.98], ['Malatya', 38.35, 38.31],
    ['Manisa', 38.61, 27.43], ['Mardin', 37.31, 40.74], ['Mersin', 36.80, 34.63], ['Muğla', 37.22, 28.36], ['Muş', 38.75, 41.49],
    ['Nevşehir', 38.62, 34.71], ['Niğde', 37.97, 34.68], ['Ordu', 40.98, 37.88], ['Osmaniye', 37.07, 36.25], ['Rize', 41.03, 40.52],
    ['Sakarya (Adapazarı)', 40.78, 30.40], ['Samsun', 41.29, 36.33], ['Siirt', 37.93, 41.94], ['Sinop', 42.03, 35.15], ['Sivas', 39.75, 37.02],
    ['Şanlıurfa', 37.16, 38.79], ['Şırnak', 37.52, 42.46], ['Tekirdağ', 40.98, 27.51], ['Tokat', 40.31, 36.55], ['Trabzon', 41.00, 39.72],
    ['Tunceli', 39.11, 39.55], ['Uşak', 38.68, 29.41], ['Van', 38.49, 43.38], ['Yalova', 40.65, 29.27], ['Yozgat', 39.82, 34.81],
    ['Zonguldak', 41.45, 31.79],
    ['Lefkoşa', 35.19, 33.36, 'Asia/Nicosia'], ['Bakü', 40.41, 49.87, 'Asia/Baku'], ['Berlin', 52.52, 13.40, 'Europe/Berlin'],
    ['Köln', 50.94, 6.96, 'Europe/Berlin'], ['Münih', 48.14, 11.58, 'Europe/Berlin'], ['Amsterdam', 52.37, 4.90, 'Europe/Amsterdam'],
    ['Brüksel', 50.85, 4.35, 'Europe/Brussels'], ['Paris', 48.86, 2.35, 'Europe/Paris'], ['Viyana', 48.21, 16.37, 'Europe/Vienna'],
    ['Londra', 51.51, -0.13, 'Europe/London'], ['Üsküp', 42.00, 21.43, 'Europe/Skopje'], ['Saraybosna', 43.86, 18.41, 'Europe/Sarajevo'],
    ['Sofya', 42.70, 23.32, 'Europe/Sofia'], ['Tiflis', 41.72, 44.79, 'Asia/Tbilisi'], ['New York', 40.71, -74.01, 'America/New_York']
  ];

  root.AstroData = { SIGNS, PLANETS, HOUSES, ASPECTS, ASPECT_FAMILY, BENEFIC, MALEFIC, STARS, LOTS, ELEMENTS, MODES, CLASSICAL, CHALDEAN, EXALT, TRIPLICITY, TERMS, NATURE, SECT,
    DAY_RULERS, WEEKDAYS, EXTRA_IDS, DEFAULT_POINTS, FARDAR_DAY, FARDAR_NIGHT, MANSIONS, CITIES };
  if (typeof module !== 'undefined') module.exports = root.AstroData;
})(typeof window !== 'undefined' ? window : globalThis);
