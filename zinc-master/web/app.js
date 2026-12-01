// src/i18n/i18n.ts
var lookup = (d, key) => key.split(".").reduce((o, k) => o && typeof o === "object" ? o[k] : void 0, d);
function createI18n(dicts, initial = "en") {
  let locale = initial;
  const subs = /* @__PURE__ */ new Set();
  const tag = () => locale === "tr" ? "tr-TR" : "en-US";
  const num = (v, digits = 1) => new Intl.NumberFormat(tag(), { maximumFractionDigits: digits }).format(v);
  return {
    get locale() {
      return locale;
    },
    t(key, params) {
      const s = lookup(dicts[locale], key) ?? lookup(dicts.en, key);
      if (typeof s !== "string") return key;
      return s.replace(/\{(\w+)\}/g, (m, k) => {
        const v = params?.[k];
        return v === void 0 ? m : typeof v === "number" ? num(v) : v;
      });
    },
    num,
    pct(v, digits = 1) {
      return locale === "tr" ? "%" + num(v, digits) : num(v, digits) + "%";
    },
    dec(s) {
      return locale === "tr" ? s.replace(/(\d)\.(\d)/g, "$1,$2") : s;
    },
    has(key) {
      return typeof lookup(dicts[locale], key) === "string";
    },
    setLocale(l) {
      if (l !== locale) {
        locale = l;
        subs.forEach((fn) => fn(l));
      }
    },
    onChange(fn) {
      subs.add(fn);
      return () => {
        subs.delete(fn);
      };
    }
  };
}

// locales/en.json
var en_default = {
  app: {
    title: "Zinc Master",
    subtitle: "Hot-Dip Galvanizing Simulator",
    languageLabel: "Language"
  },
  lang: { en: "EN", tr: "TR" },
  states: {
    RAW: "Raw steel",
    PREPPED: "Vented & jigged",
    DEGREASED: "Degreased",
    RINSED_1: "Rinsed",
    PICKLED: "Pickled",
    RINSED_2: "Rinsed",
    FLUXED: "Fluxed",
    DRIED: "Dried",
    GALVANIZED: "Galvanized",
    QUENCHED: "Quenched",
    FETTLED: "Fettled",
    INSPECTED: "Inspected",
    DELIVERED: "Delivered",
    REJECTED: "Rejected",
    STRIPPED: "Stripped for rework",
    BLOWN_OUT: "Blown out \u2013 scrapped"
  },
  stages: {
    receive: { name: "Receiving & Pre-inspection", desc: "Check the drawing and mill certificate. Drill vent and drain holes in hollow sections." },
    degrease: { name: "Caustic Degreasing", desc: "Hot alkaline bath that removes oil, grease and dirt." },
    rinse: { name: "Rinsing", desc: "Clean water stops chemicals being carried into the next tank." },
    pickle: { name: "Acid Pickling", desc: "Hydrochloric or sulphuric acid dissolves mill scale and rust." },
    flux: { name: "Fluxing", desc: "Zinc ammonium chloride film protects the clean steel until it meets the zinc." },
    dry: { name: "Drying Oven", desc: "Evaporates moisture so the steel enters the zinc dry." },
    kettle: { name: "Galvanizing Kettle", desc: "Molten zinc at 445\u2013455 \xB0C reacts with the steel to form the coating." },
    quench: { name: "Quenching & Passivation", desc: "Cools the part, stops the alloy growing and protects against white rust." },
    fettle: { name: "Fettling", desc: "Grind off drips, spikes and loose ash." },
    inspect: { name: "Quality Inspection", desc: "Measure coating thickness and scan for visual defects." }
  },
  hud: {
    temperature: "Temp",
    concentration: "Concentration",
    iron: "Iron (Fe)",
    ph: "pH",
    density: "Density",
    timer: "Immersion timer",
    dwell: "Dwell time",
    recommended: "Recommended",
    boil: "Boiling",
    immersed: "Immersed",
    steelTemp: "Steel temp",
    ash: "Surface ash",
    entrySpeed: "Entry speed",
    entryAngle: "Entry angle",
    withdrawSpeed: "Withdrawal speed",
    vibration: "Jig vibration",
    drainAngle: "Drain angle",
    nickel: "Nickel in bath",
    vents: "Vent holes",
    part: "Part"
  },
  actions: {
    dip: "Lower into tank",
    raise: "Raise",
    skim: "Skim ash",
    withdraw: "Withdraw",
    drill: "Drill vent hole",
    fettle: "Fettle",
    inspect: "Inspect",
    deliver: "Deliver",
    reject: "Reject",
    start: "Start dip",
    reset: "Next part",
    on: "On",
    off: "Off"
  },
  phases: {
    ready: "Ready",
    entering: "Entering the zinc",
    dwelling: "In the bath",
    withdrawing: "Withdrawing",
    done: "Out of the bath",
    blowout: "BLOWOUT!"
  },
  msg: {
    boilStopped: "Boiling has stopped \u2013 the steel is at bath temperature. Skim, then withdraw.",
    stillBoiling: "Still boiling: the steel is colder than the zinc.",
    skimFirst: "Skim the ash before you withdraw.",
    blowout: "Trapped air and moisture expanded in the closed section and threw molten zinc out of the kettle.",
    spatter: "Wet steel hit the zinc: molten zinc spattered.",
    ventsMissing: "This hollow section has no proper vent at both ends."
  },
  parts: {
    ibeam: "I-beam IPE 300",
    tube: "Hollow tube \xD8114",
    reactivePlate: "Si-killed plate",
    fastener: "M20 bolts (centrifuged)",
    guardrail: "Highway guardrail"
  },
  sandelin: {
    hypo: "Low-silicon (non-reactive)",
    peak: "Sandelin peak (reactive)",
    sebisty: "Sebisty range",
    hyper: "High-silicon (reactive)"
  },
  results: {
    alloy: "Alloy layers",
    eta: "Free zinc (\u03B7)",
    total: "Total coating",
    pickup: "Zinc pick-up",
    zincUsed: "Zinc used",
    steel: "Steel class",
    appearance: "Appearance"
  },
  appearance: {
    spangled: "Bright, spangled",
    bright: "Bright silver",
    matte: "Matte grey"
  },
  qc: {
    title: "Quality inspection",
    readings: "Gauge readings",
    mean: "Mean",
    min: "Lowest",
    required: "{standard} {band}: local \u2265 {local} \xB5m, mean \u2265 {mean} \xB5m",
    pass: "PASS",
    fail: "FAIL",
    score: "Quality score",
    noDefects: "No defects. Smooth, continuous coating."
  },
  severity: { minor: "Minor", major: "Major", critical: "Critical" },
  defects: {
    bareSpots: "Bare spots",
    ashInclusion: "Ash inclusion",
    drossPimples: "Dross inclusions",
    runsIcicles: "Runs & icicles",
    dullGrey: "Dull grey coating",
    flaking: "Flaking / delamination",
    whiteRust: "White rust",
    blowout: "Zinc blowout",
    airTrap: "Air trap \u2013 uncoated inside",
    spatter: "Zinc spatter",
    warpage: "Distortion",
    hydrogenEmbrittlement: "Hydrogen embrittlement",
    roughSurface: "Rough surface",
    thinCoating: "Coating below standard"
  },
  causes: {
    degreasing: "Oil left on the surface",
    pickling: "Mill scale or rust not fully removed",
    blasting: "Paint, slag or laser oxide \u2013 needs blasting",
    fluxing: "Poor flux film",
    drying: "Wet or scorched flux",
    aluminium: "Too much aluminium in the bath",
    dross: "Too much bottom dross",
    skimming: "Bath not skimmed before withdrawal",
    withdrawal: "Withdrawal too fast or poor drain angle",
    temperature: "Bath temperature out of range",
    steelChemistry: "Reactive steel (Si + 2.5\xB7P)",
    venting: "Missing or undersized vent holes",
    passivation: "No passivation after quenching",
    overPickling: "Over-pickling without inhibitor",
    dwell: "Withdrawn before the boiling stopped",
    entry: "Entry speed or angle"
  },
  fixes: {
    degreasing: "Raise degreaser concentration or temperature, skim the oil.",
    pickling: "Pickle longer, top up acid, regenerate when iron passes 120 g/L.",
    blasting: "Send the part to shot blasting first.",
    fluxing: "Keep flux at 12\u201318 \xB0B\xE9 and pH 4.2\u20134.8; rinse well after pickling.",
    drying: "Dry at 80\u2013110 \xB0C. Above 130 \xB0C the flux burns.",
    aluminium: "Stop adding aluminium; target 0.002\u20130.005 %.",
    dross: "Remove bottom dross with the drossing grab.",
    skimming: "Always skim right before withdrawal.",
    withdrawal: "Withdraw at 1.5\u20132.5 m/min with a 10\u201315\xB0 drain angle.",
    temperature: "Keep the bath at 445\u2013455 \xB0C.",
    steelChemistry: "Add nickel (0.04\u20130.06 %), keep the bath \u2264 450 \xB0C, shorten the dwell.",
    venting: "Drill a hole at both ends of every closed section.",
    passivation: "Add chromium-free passivation to the quench tank.",
    overPickling: "Dose inhibitor and do not leave parts in the acid.",
    dwell: "Wait until the boiling stops before withdrawing.",
    entry: "Enter faster and at an angle so air and gas can escape."
  },
  events: {
    blowout: "Blowout",
    spatter: "Spatter",
    skim: "Skimmed",
    immersed: "Fully immersed",
    withdrawStart: "Withdrawal started",
    done: "Clear of the bath"
  },
  units: { um: "\xB5m", mpm: "m/min", deg: "\xB0", s: "s", min: "min", kg: "kg", c: "\xB0C" },
  glossary: {
    title: "Industrial Glossary",
    pickling: { term: "Pickling", def: "Dissolving mill scale and rust in acid (usually 10\u201315 % HCl at room temperature). Iron builds up in the bath; above ~120 g/L Fe it stops working." },
    fluxing: { term: "Fluxing", def: "Dipping in zinc ammonium chloride (ZnCl\u2082\xB7NH\u2084Cl) solution. The salt film keeps the steel from re-oxidising and lets the zinc wet the surface." },
    zincAsh: { term: "Zinc ash", def: "Zinc oxide and spent flux floating on the bath. It is skimmed off before withdrawal and sold for recycling." },
    dross: { term: "Dross", def: "Iron\u2013zinc crystals (FeZn\u2081\u2083) that sink to the bottom of the kettle. About 25 kg of zinc is lost for every kilogram of iron that enters the bath." },
    whiteRust: { term: "White rust", def: "White zinc hydroxide deposit that forms when fresh galvanizing is stored wet without airflow. Passivation prevents it." },
    ventingHole: { term: "Venting hole", def: "Hole that lets air out and zinc in and out of hollow sections. Without it, trapped air and moisture expand at 450 \xB0C and the part can explode." },
    coatingThickness: { term: "Coating thickness (microns)", def: "Measured with a magnetic gauge (ISO 2178). ISO 1461 sets local and mean minimums by steel thickness, e.g. 70/85 \xB5m above 6 mm." },
    sandelin: { term: "Sandelin effect", def: "Steels with Si + 2.5\xB7P between 0.03 and 0.12 % react fast with zinc: thick, matte, brittle coatings. Nickel in the bath suppresses it." },
    alloyLayers: { term: "Alloy layers (\u0393, \u03B4, \u03B6, \u03B7)", def: "Gamma, delta and zeta are iron\u2013zinc alloys bonded to the steel; eta is the pure zinc on top that gives the shine." },
    hydrogenEmbrittlement: { term: "Hydrogen embrittlement", def: "High-strength steel (\u2265 1000 MPa) absorbs hydrogen during long pickling and can crack later. Use inhibitor or blasting." },
    iso1461: { term: "ISO 1461", def: "European/international standard for hot-dip galvanized coatings on fabricated iron and steel articles." },
    astmA123: { term: "ASTM A123", def: "US standard for zinc coatings on iron and steel products, with minimum coating grades by material category and thickness." },
    dwellTime: { term: "Dwell time", def: "Time in the zinc. The steel must reach bath temperature \u2013 when the boiling stops \u2013 before withdrawal." },
    fettling: { term: "Fettling", def: "Removing drips, spikes and ash from the finished coating by grinding or filing." }
  }
};

// locales/tr.json
var tr_default = {
  app: {
    title: "\xC7inko Ustas\u0131",
    subtitle: "S\u0131cak Dald\u0131rma Galvaniz Sim\xFClat\xF6r\xFC",
    languageLabel: "Dil"
  },
  lang: { en: "EN", tr: "TR" },
  states: {
    RAW: "Ham \xE7elik",
    PREPPED: "Delikleri a\xE7\u0131ld\u0131, ask\u0131land\u0131",
    DEGREASED: "Ya\u011F\u0131 al\u0131nd\u0131",
    RINSED_1: "Duruland\u0131",
    PICKLED: "Asitle da\u011Fland\u0131",
    RINSED_2: "Duruland\u0131",
    FLUXED: "Flaksland\u0131",
    DRIED: "Kurutuldu",
    GALVANIZED: "Galvanizlendi",
    QUENCHED: "So\u011Futuldu",
    FETTLED: "\xC7apa\u011F\u0131 al\u0131nd\u0131",
    INSPECTED: "Muayene edildi",
    DELIVERED: "Teslim edildi",
    REJECTED: "Reddedildi",
    STRIPPED: "Yeniden i\u015Fleme i\xE7in soyuldu",
    BLOWN_OUT: "Patlad\u0131 \u2013 hurda"
  },
  stages: {
    receive: { name: "Kabul ve \xD6n Muayene", desc: "\xC7izimi ve malzeme sertifikas\u0131n\u0131 kontrol edin. Kapal\u0131 profillere hava tahliye ve drenaj delikleri a\xE7\u0131n." },
    degrease: { name: "Kostik Ya\u011F Alma", desc: "S\u0131cak alkali banyo ya\u011F\u0131, gresi ve kiri s\xF6ker." },
    rinse: { name: "Durulama", desc: "Temiz su, kimyasal\u0131n bir sonraki tanka ta\u015F\u0131nmas\u0131n\u0131 \xF6nler." },
    pickle: { name: "Asitle Da\u011Flama", desc: "Hidroklorik veya s\xFClf\xFCrik asit hadde tufal\u0131n\u0131 ve pas\u0131 \xE7\xF6zer." },
    flux: { name: "Flakslama", desc: "\xC7inko amonyum klor\xFCr filmi, temiz \xE7eli\u011Fi \xE7inkoyla bulu\u015Fana kadar korur." },
    dry: { name: "Kurutma F\u0131r\u0131n\u0131", desc: "Nemi buharla\u015Ft\u0131r\u0131r; \xE7elik \xE7inkoya kuru girer." },
    kettle: { name: "S\u0131cak Dald\u0131rma Kazan\u0131", desc: "445\u2013455 \xB0C\u2019deki erimi\u015F \xE7inko \xE7elikle reaksiyona girip kaplamay\u0131 olu\u015Fturur." },
    quench: { name: "So\u011Futma ve Pasivasyon", desc: "Par\xE7ay\u0131 so\u011Futur, ala\u015F\u0131m b\xFCy\xFCmesini durdurur, beyaz pasa kar\u015F\u0131 korur." },
    fettle: { name: "\xC7apak Temizleme", desc: "Damlalar\u0131, sivrileri ve gev\u015Fek k\xFCl\xFC ta\u015Flayarak al\u0131n." },
    inspect: { name: "Kalite Muayenesi", desc: "Kaplama kal\u0131nl\u0131\u011F\u0131n\u0131 \xF6l\xE7\xFCn, g\xF6rsel kusurlar\u0131 taray\u0131n." }
  },
  hud: {
    temperature: "S\u0131cakl\u0131k",
    concentration: "Konsantrasyon",
    iron: "Demir (Fe)",
    ph: "pH",
    density: "Yo\u011Funluk",
    timer: "Dald\u0131rma s\xFCresi",
    dwell: "Bekleme s\xFCresi",
    recommended: "\xD6nerilen",
    boil: "Kaynama",
    immersed: "Dald\u0131r\u0131lan",
    steelTemp: "\xC7elik s\u0131cakl\u0131\u011F\u0131",
    ash: "Y\xFCzey k\xFCl\xFC",
    entrySpeed: "Giri\u015F h\u0131z\u0131",
    entryAngle: "Giri\u015F a\xE7\u0131s\u0131",
    withdrawSpeed: "\xC7ekme h\u0131z\u0131",
    vibration: "Ask\u0131 titre\u015Fimi",
    drainAngle: "S\xFCz\xFClme a\xE7\u0131s\u0131",
    nickel: "Banyoda nikel",
    vents: "Hava tahliye delikleri",
    part: "Par\xE7a"
  },
  actions: {
    dip: "Tanka indir",
    raise: "Kald\u0131r",
    skim: "K\xFCl\xFC s\u0131y\u0131r",
    withdraw: "\xC7ek",
    drill: "Tahliye deli\u011Fi del",
    fettle: "\xC7apak al",
    inspect: "Muayene et",
    deliver: "Teslim et",
    reject: "Reddet",
    start: "Dald\u0131rmay\u0131 ba\u015Flat",
    reset: "Sonraki par\xE7a",
    on: "A\xE7\u0131k",
    off: "Kapal\u0131"
  },
  phases: {
    ready: "Haz\u0131r",
    entering: "\xC7inkoya giriyor",
    dwelling: "Banyoda",
    withdrawing: "\xC7ekiliyor",
    done: "Banyodan \xE7\u0131kt\u0131",
    blowout: "PATLAMA!"
  },
  msg: {
    boilStopped: "Kaynama durdu \u2013 \xE7elik banyo s\u0131cakl\u0131\u011F\u0131na ula\u015Ft\u0131. K\xFCl\xFC s\u0131y\u0131r\u0131n, sonra \xE7ekin.",
    stillBoiling: "H\xE2l\xE2 kayn\u0131yor: \xE7elik \xE7inkodan daha so\u011Fuk.",
    skimFirst: "\xC7ekmeden \xF6nce k\xFCl\xFC s\u0131y\u0131r\u0131n.",
    blowout: "Kapal\u0131 profilde s\u0131k\u0131\u015Fan hava ve nem genle\u015Fti, erimi\u015F \xE7inkoyu kazandan d\u0131\u015Far\u0131 f\u0131rlatt\u0131.",
    spatter: "Islak \xE7elik \xE7inkoya girdi: erimi\u015F \xE7inko s\u0131\xE7rad\u0131.",
    ventsMissing: "Bu kapal\u0131 profilin iki ucunda da uygun tahliye deli\u011Fi yok."
  },
  parts: {
    ibeam: "I profil IPE 300",
    tube: "Kapal\u0131 boru \xD8114",
    reactivePlate: "Si-yat\u0131\u015Ft\u0131r\u0131lm\u0131\u015F plaka",
    fastener: "M20 c\u0131vata (santrif\xFCj)",
    guardrail: "Otoyol bariyeri"
  },
  sandelin: {
    hypo: "D\xFC\u015F\xFCk silisyumlu (reaktif de\u011Fil)",
    peak: "Sandelin pik b\xF6lgesi (reaktif)",
    sebisty: "Sebisty b\xF6lgesi",
    hyper: "Y\xFCksek silisyumlu (reaktif)"
  },
  results: {
    alloy: "Ala\u015F\u0131m katmanlar\u0131",
    eta: "Saf \xE7inko (\u03B7)",
    total: "Toplam kaplama",
    pickup: "\xC7inko sarfiyat\u0131",
    zincUsed: "Harcanan \xE7inko",
    steel: "\xC7elik s\u0131n\u0131f\u0131",
    appearance: "G\xF6r\xFCn\xFCm"
  },
  appearance: {
    spangled: "Parlak, pullu (spangle)",
    bright: "Parlak g\xFCm\xFC\u015F",
    matte: "Mat gri"
  },
  qc: {
    title: "Kalite muayenesi",
    readings: "\xD6l\xE7\xFCm de\u011Ferleri",
    mean: "Ortalama",
    min: "En d\xFC\u015F\xFCk",
    required: "{standard} {band}: yerel \u2265 {local} \xB5m, ortalama \u2265 {mean} \xB5m",
    pass: "UYGUN",
    fail: "UYGUN DE\u011E\u0130L",
    score: "Kalite puan\u0131",
    noDefects: "Kusur yok. D\xFCzg\xFCn, s\xFCrekli kaplama."
  },
  severity: { minor: "Min\xF6r", major: "Maj\xF6r", critical: "Kritik" },
  defects: {
    bareSpots: "Kaplamas\u0131z alan",
    ashInclusion: "K\xFCl yap\u0131\u015Fmas\u0131",
    drossPimples: "Mat (c\xFCruf) kal\u0131nt\u0131s\u0131 \u2013 p\xFCt\xFCrl\xFC y\xFCzey",
    runsIcicles: "Ak\u0131nt\u0131 ve sark\u0131t",
    dullGrey: "Mat gri kaplama",
    flaking: "Soyulma",
    whiteRust: "Beyaz pas",
    blowout: "\xC7inko patlamas\u0131",
    airTrap: "Hava cebi \u2013 i\xE7 y\xFCzey kaplanmad\u0131",
    spatter: "\xC7inko s\u0131\xE7ramas\u0131",
    warpage: "\xC7arp\u0131lma",
    hydrogenEmbrittlement: "Hidrojen gevrekli\u011Fi",
    roughSurface: "P\xFCr\xFCzl\xFC y\xFCzey",
    thinCoating: "Kaplama standard\u0131n alt\u0131nda"
  },
  causes: {
    degreasing: "Y\xFCzeyde ya\u011F kalm\u0131\u015F",
    pickling: "Hadde tufal\u0131 veya pas tam \xE7\xF6z\xFClmemi\u015F",
    blasting: "Boya, c\xFCruf veya lazer oksidi \u2013 kumlama gerekli",
    fluxing: "Flaks filmi zay\u0131f",
    drying: "Flaks \u0131slak veya yanm\u0131\u015F",
    aluminium: "Banyoda al\xFCminyum fazla",
    dross: "Kazan dibinde c\xFCruf birikmi\u015F",
    skimming: "\xC7ekmeden \xF6nce k\xFCl s\u0131yr\u0131lmam\u0131\u015F",
    withdrawal: "\xC7ekme \xE7ok h\u0131zl\u0131 veya s\xFCz\xFClme a\xE7\u0131s\u0131 yetersiz",
    temperature: "Banyo s\u0131cakl\u0131\u011F\u0131 aral\u0131k d\u0131\u015F\u0131nda",
    steelChemistry: "Reaktif \xE7elik (Si + 2,5\xB7P)",
    venting: "Tahliye deli\u011Fi yok veya k\xFC\xE7\xFCk",
    passivation: "So\u011Futmadan sonra pasivasyon yap\u0131lmam\u0131\u015F",
    overPickling: "\u0130nhibit\xF6rs\xFCz a\u015F\u0131r\u0131 asitle da\u011Flama",
    dwell: "Kaynama durmadan \xE7ekilmi\u015F",
    entry: "Giri\u015F h\u0131z\u0131 veya a\xE7\u0131s\u0131"
  },
  fixes: {
    degreasing: "Ya\u011F alma konsantrasyonunu veya s\u0131cakl\u0131\u011F\u0131n\u0131 art\u0131r\u0131n, ya\u011F\u0131 s\u0131y\u0131r\u0131n.",
    pickling: "Daha uzun da\u011Flay\u0131n, asit takviye edin; demir 120 g/L\u2019yi ge\xE7ince rejenerasyona al\u0131n.",
    blasting: "Par\xE7ay\u0131 \xF6nce kumlamaya g\xF6nderin.",
    fluxing: "Flaks\u0131 12\u201318 \xB0B\xE9 ve pH 4,2\u20134,8\u2019de tutun; da\u011Flamadan sonra iyi durulay\u0131n.",
    drying: "80\u2013110 \xB0C\u2019de kurutun. 130 \xB0C \xFCst\xFCnde flaks yanar.",
    aluminium: "Al\xFCminyum eklemeyi durdurun; hedef %0,002\u20130,005.",
    dross: "C\xFCruf kep\xE7esiyle dip c\xFCrufunu al\u0131n.",
    skimming: "\xC7ekmeden hemen \xF6nce mutlaka s\u0131y\u0131r\u0131n.",
    withdrawal: "1,5\u20132,5 m/dk h\u0131zla, 10\u201315\xB0 s\xFCz\xFClme a\xE7\u0131s\u0131yla \xE7ekin.",
    temperature: "Banyoyu 445\u2013455 \xB0C\u2019de tutun.",
    steelChemistry: "Nikel ekleyin (%0,04\u20130,06), banyoyu 450 \xB0C\u2019yi ge\xE7irmeyin, s\xFCreyi k\u0131salt\u0131n.",
    venting: "Her kapal\u0131 profilin iki ucuna delik delin.",
    passivation: "So\u011Futma tank\u0131na kromsuz pasivasyon ekleyin.",
    overPickling: "\u0130nhibit\xF6r dozlay\u0131n, par\xE7ay\u0131 asitte unutmay\u0131n.",
    dwell: "\xC7ekmeden \xF6nce kaynaman\u0131n durmas\u0131n\u0131 bekleyin.",
    entry: "Hava ve gaz ka\xE7abilsin diye daha h\u0131zl\u0131 ve a\xE7\u0131l\u0131 girin."
  },
  events: {
    blowout: "Patlama",
    spatter: "S\u0131\xE7rama",
    skim: "S\u0131yr\u0131ld\u0131",
    immersed: "Tamamen dald\u0131r\u0131ld\u0131",
    withdrawStart: "\xC7ekme ba\u015Flad\u0131",
    done: "Banyodan \xE7\u0131kt\u0131"
  },
  units: { um: "\xB5m", mpm: "m/dk", deg: "\xB0", s: "sn", min: "dk", kg: "kg", c: "\xB0C" },
  glossary: {
    title: "End\xFCstriyel S\xF6zl\xFCk",
    pickling: { term: "Asitle da\u011Flama", def: "Hadde tufal\u0131 ve pas\u0131n asitte \xE7\xF6z\xFClmesi (genellikle oda s\u0131cakl\u0131\u011F\u0131nda %10\u201315 HCl). Sahada dekapaj veya asitleme de denir. Banyoda demir birikir; ~120 g/L Fe \xFCst\xFCnde etkisini yitirir." },
    fluxing: { term: "Flakslama", def: "\xC7inko amonyum klor\xFCr (ZnCl\u2082\xB7NH\u2084Cl) \xE7\xF6zeltisine dald\u0131rma. Tuz filmi \xE7eli\u011Fin yeniden oksitlenmesini \xF6nler ve \xE7inkonun y\xFCzeyi \u0131slatmas\u0131n\u0131 sa\u011Flar." },
    zincAsh: { term: "\xC7inko k\xFCl\xFC", def: "Banyo y\xFCzeyinde y\xFCzen \xE7inko oksit ve harcanm\u0131\u015F flaks. \xC7ekmeden \xF6nce s\u0131yr\u0131l\u0131r ve geri kazan\u0131ma sat\u0131l\u0131r." },
    dross: { term: "Mat (c\xFCruf)", def: "Kazan\u0131n dibine \xE7\xF6ken demir-\xE7inko kristalleri (FeZn\u2081\u2083). Sahada dross veya sert \xE7inko da denir. Banyoya giren her kilogram demir yakla\u015F\u0131k 25 kg \xE7inko kayb\u0131na yol a\xE7ar." },
    whiteRust: { term: "Beyaz pas", def: "Taze galvanizin \u0131slak ve havas\u0131z istiflenmesiyle olu\u015Fan beyaz \xE7inko hidroksit tabakas\u0131. Pasivasyon \xF6nler." },
    ventingHole: { term: "Hava tahliye deli\u011Fi", def: "Kapal\u0131 profillerde havan\u0131n \xE7\u0131k\u0131p \xE7inkonun girip \xE7\u0131kmas\u0131n\u0131 sa\u011Flayan delik. Yoksa s\u0131k\u0131\u015Fan hava ve nem 450 \xB0C\u2019de genle\u015Fir, par\xE7a patlayabilir." },
    coatingThickness: { term: "Kaplama kal\u0131nl\u0131\u011F\u0131 (mikron)", def: "Manyetik \xF6l\xE7erle \xF6l\xE7\xFCl\xFCr (ISO 2178). ISO 1461 \xE7elik kal\u0131nl\u0131\u011F\u0131na g\xF6re yerel ve ortalama minimumlar\u0131 belirler, \xF6rne\u011Fin 6 mm \xFCst\xFCnde 70/85 \xB5m." },
    sandelin: { term: "Sandelin etkisi", def: "Si + 2,5\xB7P de\u011Feri %0,03\u20130,12 olan \xE7elikler \xE7inkoyla h\u0131zl\u0131 reaksiyona girer: kal\u0131n, mat, k\u0131r\u0131lgan kaplama. Banyodaki nikel bunu bast\u0131r\u0131r." },
    alloyLayers: { term: "Ala\u015F\u0131m katmanlar\u0131 (\u0393, \u03B4, \u03B6, \u03B7)", def: "Gama, delta ve zeta \xE7eli\u011Fe ba\u011Fl\u0131 demir-\xE7inko ala\u015F\u0131mlar\u0131d\u0131r; en \xFCstteki eta, parlakl\u0131\u011F\u0131 veren saf \xE7inkodur." },
    hydrogenEmbrittlement: { term: "Hidrojen gevrekli\u011Fi", def: "Y\xFCksek mukavemetli \xE7elik (\u2265 1000 MPa) uzun asitle da\u011Flamada hidrojen emer ve sonradan \xE7atlayabilir. \u0130nhibit\xF6r veya kumlama kullan\u0131n." },
    iso1461: { term: "ISO 1461", def: "\u0130mal edilmi\u015F demir ve \xE7elik par\xE7alar \xFCzerindeki s\u0131cak dald\u0131rma galvaniz kaplamalar i\xE7in Avrupa/uluslararas\u0131 standart." },
    astmA123: { term: "ASTM A123", def: "Demir ve \xE7elik \xFCr\xFCnlerde \xE7inko kaplama i\xE7in ABD standard\u0131; malzeme kategorisi ve kal\u0131nl\u0131\u011Fa g\xF6re minimum kaplama s\u0131n\u0131flar\u0131 verir." },
    dwellTime: { term: "Bekleme s\xFCresi", def: "\xC7inkoda kalma s\xFCresi. \xC7elik banyo s\u0131cakl\u0131\u011F\u0131na ula\u015Fmal\u0131 \u2013 kaynama durmal\u0131 \u2013 sonra \xE7ekilmelidir." },
    fettling: { term: "\xC7apak temizleme", def: "Bitmi\u015F kaplamadaki damla, sivri ve k\xFCl\xFCn ta\u015Flama veya e\u011Feyle al\u0131nmas\u0131." }
  }
};

// src/i18n/locales.ts
var DICTS = { en: en_default, tr: tr_default };

// src/core/tank.ts
var R = 8.314;
var arrhenius = (tempC, eaKJ, refC) => Math.exp(-(eaKJ * 1e3 / R) * (1 / (tempC + 273.15) - 1 / (refC + 273.15)));
var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function treatmentRate(t2) {
  switch (t2.kind) {
    case "degrease":
      return Math.pow(Math.max(t2.conc, 0) / 40, 0.7) * arrhenius(t2.tempC, 30, 70) * (1 - Math.min(0.8, t2.contaminant / 15));
    case "pickle":
      if (t2.acid === "H2SO4") return Math.pow(Math.max(t2.conc, 0) / 150, 0.8) * arrhenius(t2.tempC, 55, 70) * (t2.contaminant <= 80 ? 1 : Math.max(0.15, 1 - (t2.contaminant - 80) / 50));
      return Math.pow(Math.max(t2.conc, 0) / 120, 0.8) * arrhenius(t2.tempC, 45, 22) * (t2.contaminant <= 120 ? 1 : Math.max(0.15, 1 - (t2.contaminant - 120) / 60));
    case "flux": {
      const be = t2.densityBe ?? 15, ph = t2.pH ?? 4.5;
      const fBe = be < 12 ? 1 - (12 - be) * 0.08 : be > 18 ? 1 - (be - 18) * 0.04 : 1;
      const fPh = ph < 4.2 ? 1 - (4.2 - ph) * 0.4 : ph > 4.8 ? 1 - (ph - 4.8) * 0.25 : 1;
      return clamp(fBe * fPh * arrhenius(t2.tempC, 20, 60), 0.05, 1.3);
    }
    case "dry":
      return Math.max(0, (t2.tempC - 30) / 70);
    default:
      return 1;
  }
}
var DEFAULT_HOIST = { lowerSpeed: 0.15, raiseSpeed: 0.12, drainS: 20 };
var TankDip = class {
  tank;
  heightM;
  hoist;
  rate;
  phase = "idle";
  /** depth of the part's bottom below the liquid surface, m (negative = above) */
  depthM = -0.3;
  elapsedS = 0;
  fullImmersionS = 0;
  doseBottomMin = 0;
  doseTopMin = 0;
  drainLeft = 0;
  constructor(tank, part, hoist = DEFAULT_HOIST) {
    this.tank = tank;
    this.heightM = part.heightM;
    this.hoist = hoist;
    this.rate = treatmentRate(tank);
  }
  get submergedFraction() {
    return clamp(this.depthM / this.heightM, 0, 1);
  }
  /** 0..1 – top dose / bottom dose; low values mean an uneven treatment */
  get uniformity() {
    return this.doseBottomMin > 0 ? this.doseTopMin / this.doseBottomMin : 1;
  }
  start() {
    if (this.phase === "idle") this.phase = "lowering";
  }
  /** Player releases the hoist button / timer runs out. */
  raise() {
    if (this.phase === "lowering" || this.phase === "immersed") this.phase = "raising";
  }
  step(dt) {
    if (this.phase === "idle" || this.phase === "done") return;
    this.elapsedS += dt;
    const target = this.heightM + 0.2;
    if (this.phase === "lowering") {
      this.depthM = Math.min(target, this.depthM + this.hoist.lowerSpeed * dt);
      if (this.depthM >= target) this.phase = "immersed";
    } else if (this.phase === "raising") {
      this.depthM -= this.hoist.raiseSpeed * dt;
      if (this.depthM <= -0.3) {
        this.depthM = -0.3;
        this.phase = "draining";
        this.drainLeft = this.hoist.drainS;
      }
    } else if (this.phase === "draining") {
      this.drainLeft -= dt;
      if (this.drainLeft <= 0) this.phase = "done";
    }
    const k = this.rate * dt / 60;
    if (this.depthM > 0) this.doseBottomMin += k;
    if (this.depthM >= this.heightM) {
      this.doseTopMin += k;
      this.fullImmersionS += dt;
    }
  }
  /** Convenience for tests / auto-cranes: hold fully immersed for holdS seconds. */
  runFor(holdS, dt = 0.5) {
    this.start();
    while (this.phase === "lowering") this.step(dt);
    for (let t2 = 0; t2 < holdS; t2 += dt) this.step(dt);
    this.raise();
    while (this.phase !== "done") this.step(dt);
    return this;
  }
};
var SCALE_TAU = { light: 3, rust: 7, millscale: 10, laserOxide: 30 };
function initialSurface(part) {
  return {
    oil: part.surface.oil,
    scale: part.surface.scale,
    paint: part.surface.paint,
    flux: 0,
    moisture: 0,
    fluxBurn: 0,
    acidCarry: 0,
    fluxFe: 0,
    baseMetalLossUm: 0,
    hydrogenRisk: 0,
    passivated: false,
    blasted: false
  };
}
function applyDip(prev, dip2, part) {
  const s = { ...prev };
  const D = dip2.doseTopMin, t2 = dip2.tank;
  switch (t2.kind) {
    case "degrease":
      s.oil = prev.oil * Math.exp(-D / 3);
      s.moisture = 1;
      break;
    case "rinse":
      s.acidCarry = prev.acidCarry * Math.exp(-D / 0.25);
      s.moisture = 1;
      break;
    case "pickle": {
      const eff = D * (1 - 0.85 * prev.oil);
      const tau = SCALE_TAU[part.surface.scaleType] * (prev.blasted ? 0.3 : 1);
      s.scale = prev.paint ? Math.max(prev.scale, 0.6) : prev.scale * Math.exp(-eff / tau);
      const over = Math.max(0, eff - 3 * tau) / tau;
      const inh = t2.inhibitor ?? 0;
      s.baseMetalLossUm = prev.baseMetalLossUm + over * 6 * (1 - 0.9 * inh);
      const susceptible = part.tensileMPa >= 1e3 ? 1 : 0.05;
      s.hydrogenRisk = clamp(prev.hydrogenRisk + over * 0.08 * (1 - 0.9 * inh) * susceptible, 0, 1);
      s.acidCarry = 1;
      s.moisture = 1;
      break;
    }
    case "flux": {
      s.flux = (1 - Math.exp(-D / 0.4)) * (1 - 0.3 * prev.acidCarry);
      s.fluxFe = t2.contaminant;
      s.moisture = 1;
      break;
    }
    case "dry": {
      const minutes = dip2.fullImmersionS / 60;
      s.moisture = prev.moisture * Math.exp(-D * 1.6);
      if (t2.tempC > 130) s.fluxBurn = clamp(prev.fluxBurn + (t2.tempC - 130) * 0.02 * minutes, 0, 1);
      break;
    }
    case "quench":
      s.passivated = !!t2.passivation;
      break;
  }
  return s;
}

// src/core/standards.ts
function iso1461(thicknessMm, centrifuged = false, threadDiameterMm) {
  const r = (band, localMinUm, meanMinUm) => ({ standard: "ISO 1461", band, localMinUm, meanMinUm });
  if (centrifuged) {
    if (threadDiameterMm !== void 0) {
      if (threadDiameterMm > 20) return r("thread \xD8 > 20 mm", 45, 55);
      if (threadDiameterMm > 6) return r("thread \xD8 6\u201320 mm", 35, 45);
      return r("thread \xD8 < 6 mm", 20, 25);
    }
    return thicknessMm >= 3 ? r("\u2265 3 mm", 45, 55) : r("< 3 mm", 35, 45);
  }
  if (thicknessMm > 6) return r("> 6 mm", 70, 85);
  if (thicknessMm > 3) return r("> 3 \u2013 \u2264 6 mm", 55, 70);
  if (thicknessMm >= 1.5) return r("\u2265 1.5 \u2013 \u2264 3 mm", 45, 55);
  return r("< 1.5 mm", 35, 45);
}
var ASTM_GRADES = [35, 45, 50, 55, 60, 65, 75, 80, 85, 100];
function astmA123(category, thicknessMm) {
  const bands = ["< 1.6 mm", "1.6 \u2013 < 3.2 mm", "3.2 \u2013 4.8 mm", "> 4.8 \u2013 < 6.4 mm", "\u2265 6.4 mm"];
  const grades = category === "structural" ? [45, 65, 75, 85, 100] : [45, 45, 75, 75, 75];
  const t2 = thicknessMm;
  const i = t2 < 1.6 ? 0 : t2 < 3.2 ? 1 : t2 <= 4.8 ? 2 : t2 < 6.4 ? 3 : 4;
  const grade = grades[i];
  const gi = ASTM_GRADES.indexOf(grade);
  return { standard: "ASTM A123", band: bands[i], meanMinUm: grade, localMinUm: ASTM_GRADES[Math.max(0, gi - 1)] };
}
function sandelin(si, p) {
  const siEq = si + 2.5 * p;
  const cls = siEq < 0.03 ? "hypo" : siEq <= 0.12 ? "peak" : siEq <= 0.25 ? "sebisty" : "hyper";
  return { siEq, cls };
}
function requiredVentDiameterMm(outerDiameterMm) {
  if (outerDiameterMm <= 25) return 10;
  if (outerDiameterMm <= 50) return 12;
  if (outerDiameterMm <= 100) return 16;
  if (outerDiameterMm <= 150) return 20;
  if (outerDiameterMm <= 200) return 25;
  return 30;
}
var ZINC = { density: 6570, viscosityPaS: 35e-4, surfaceTensionNm: 0.78, meltingC: 419.5 };
var STEEL = { density: 7850, specificHeat: 600 };

// src/core/kettle.ts
var DEFAULT_CONTROLS = { entrySpeedMpm: 4, entryAngleDeg: 12, withdrawSpeedMpm: 1.8, vibration: 0.3, drainAngleDeg: 12, quenchDelayS: 40 };
var H_EFF = 800;
var PREHEAT_C = 40;
var heatTau = (thicknessMm) => STEEL.density * STEEL.specificHeat * (thicknessMm / 2e3) / H_EFF;
var MIN_REACTION_MIN = 1.5;
function recommendedDwellS(thicknessMm, bathC, startC = PREHEAT_C) {
  const tau = heatTau(thicknessMm);
  const hot = tau * Math.log((bathC - startC) / 5);
  const reacting = tau * Math.log((bathC - startC) / Math.max(1, bathC - 420));
  return Math.max(hot, reacting + MIN_REACTION_MIN * 60);
}
function ventScore(part) {
  if (!part.hollow) return 1;
  const need = Math.PI * (requiredVentDiameterMm(part.hollow.outerDiameterMm) / 2) ** 2;
  const at = (end) => part.hollow.vents.filter((v) => v.end === end).reduce((a, v) => a + Math.PI * (v.diameterMm / 2) ** 2, 0) / need;
  return Math.min(at("top"), at("bottom"), 1.5);
}
var KettleDip = class {
  part;
  surface;
  kettle;
  controls;
  tau;
  recommendedDwellS;
  vents;
  phase = "ready";
  t = 0;
  immersed = 0;
  // fraction of height below the zinc surface
  steelC = PREHEAT_C;
  // mid-height steel temperature
  reactionMin = 0;
  dwellS = 0;
  entryTimeS = 0;
  ashAtWithdraw = 0;
  spatter = false;
  events = [];
  withdrawStartC = PREHEAT_C;
  constructor(part, surface2, kettle, controls = DEFAULT_CONTROLS) {
    this.part = part;
    this.surface = surface2;
    this.kettle = { ...kettle };
    this.controls = controls;
    this.tau = heatTau(part.thicknessMm);
    this.recommendedDwellS = recommendedDwellS(part.thicknessMm, kettle.tempC);
    this.vents = ventScore(part);
  }
  /** 0..1 – flux-gas "boil" on the surface; reaches 0 when the steel is within 5 K of the bath. */
  get boil() {
    if (this.immersed <= 0) return 0;
    const Tb = this.kettle.tempC, thermal = Math.max(0, (Tb - 5 - this.steelC) / (Tb - 5 - PREHEAT_C));
    const reacting = this.reactionMin < MIN_REACTION_MIN ? 0.06 * (1 - this.reactionMin / MIN_REACTION_MIN) : 0;
    return Math.max(thermal, reacting);
  }
  /** The player's withdraw cue: boiling has stopped (hot through AND minimum reaction met). */
  get readyToWithdraw() {
    return this.phase === "dwelling" && this.steelC >= this.kettle.tempC - 5 && this.reactionMin >= MIN_REACTION_MIN;
  }
  /** Dwell timer the HUD shows (counts from full immersion). */
  get dwellTimerS() {
    return this.dwellS;
  }
  start() {
    if (this.phase === "ready") {
      this.phase = "entering";
      if (this.surface.moisture > 0.08) {
        this.spatter = true;
        this.log("spatter");
      }
    }
  }
  /** Skimming tool: clears zinc ash from the surface. */
  skim() {
    this.kettle.ash = 0;
    this.log("skim");
  }
  withdraw() {
    if (this.phase === "dwelling" || this.phase === "entering") {
      this.phase = "withdrawing";
      this.ashAtWithdraw = this.kettle.ash;
      this.withdrawStartC = this.steelC;
      this.log("withdrawStart");
    }
  }
  step(dt) {
    if (this.phase === "ready" || this.phase === "done" || this.phase === "blowout") return;
    this.t += dt;
    const h = this.part.heightM, Tb = this.kettle.tempC;
    if (this.phase === "entering") {
      this.immersed = Math.min(1, this.immersed + this.controls.entrySpeedMpm / 60 / h * dt);
      this.entryTimeS += dt;
      if (this.part.hollow && this.vents < 0.25 && this.immersed >= 0.3) {
        this.phase = "blowout";
        this.log("blowout");
        return;
      }
      if (this.immersed >= 1) {
        this.phase = "dwelling";
        this.log("immersed");
      }
    } else if (this.phase === "dwelling") {
      this.dwellS += dt;
    } else if (this.phase === "withdrawing") {
      this.immersed = Math.max(0, this.immersed - this.controls.withdrawSpeedMpm / 60 / h * dt);
      if (this.immersed <= 0) {
        this.phase = "done";
        this.log("done");
      }
    }
    this.kettle.ash = Math.min(1, this.kettle.ash + dt * 4e-3);
    if (this.immersed >= 0.5) {
      this.steelC = Tb - (Tb - this.steelC) * Math.exp(-dt / this.tau);
      if (this.steelC > 420) this.reactionMin += dt / 60;
    }
  }
  /** Run with a fixed dwell (auto crane / tests). Returns the outcome. */
  runAuto(dwellS, opts = {}, dt = 0.25) {
    this.start();
    while (this.phase === "entering") this.step(dt);
    while (this.phase === "dwelling" && this.dwellS < dwellS) this.step(dt);
    if (opts.skimBeforeWithdraw ?? true) this.skim();
    this.withdraw();
    while (this.phase === "withdrawing") this.step(dt);
    return this.outcome();
  }
  outcome() {
    return {
      part: this.part,
      surface: this.surface,
      bathC: this.kettle.tempC,
      kettle: this.kettle,
      controls: this.controls,
      dwellS: this.dwellS,
      recommendedDwellS: this.recommendedDwellS,
      reactionMin: this.reactionMin,
      steelTempAtWithdrawC: this.withdrawStartC,
      ashAtWithdraw: this.ashAtWithdraw,
      entryTimeS: this.entryTimeS,
      ventScore: this.vents,
      blowout: this.phase === "blowout",
      spatter: this.spatter
    };
  }
  log(code) {
    this.events.push({ atS: this.t, code });
  }
};

// src/core/rng.ts
function createRng(seed2) {
  let a = seed2 >>> 0;
  const next = () => {
    a = a + 1831565813 >>> 0;
    let t2 = a;
    t2 = Math.imul(t2 ^ t2 >>> 15, t2 | 1);
    t2 ^= t2 + Math.imul(t2 ^ t2 >>> 7, t2 | 61);
    return ((t2 ^ t2 >>> 14) >>> 0) / 4294967296;
  };
  const normal = (mean = 0, sd = 1) => {
    const u = Math.max(next(), 1e-12), v = next();
    return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return { next, normal };
}

// src/core/coating.ts
var clamp2 = (v, a, b) => Math.max(a, Math.min(b, v));
function etaFilmUm(vMpm, bathC, biPct) {
  const v = vMpm / 60;
  const mu = ZINC.viscosityPaS * Math.exp((450 - bathC) * 0.012);
  const h = 0.94 * Math.pow(mu * v, 2 / 3) / (Math.pow(ZINC.surfaceTensionNm, 1 / 6) * Math.sqrt(ZINC.density * 9.81));
  const biDrainage = 1 - Math.min(0.15, 1.5 * Math.max(0, biPct));
  return 2 * h * 1e6 * biDrainage;
}
function computeCoating(o, quench = "water") {
  const { part, surface: s, kettle: k, controls: c } = o;
  const sd = sandelin(part.si, part.p);
  const niOk = k.ni >= 0.035;
  const reactive = sd.cls === "peak" && !niOk || sd.cls === "hyper";
  const defects = [];
  const add = (d) => {
    defects.push(d);
  };
  if (o.blowout) {
    add({ code: "blowout", severity: "critical", cause: "venting" });
    return { alloyUm: 0, etaUm: 0, totalUm: 0, phases: { gamma: 0, delta: 0, zeta: 0, eta: 0 }, appearance: "matte", sandelin: sd, reactive, prepScore: 0, defects, zinc: { coatingKg: 0, dripKg: 0, drossKg: 0, ashKg: 0, totalKg: 0, pickupPct: 0 }, scrapped: true };
  }
  const t2 = part.thicknessMm;
  let A = 34 + 2 * Math.min(t2, 25), n = 0.5, tSens = 60;
  if (sd.cls === "peak") {
    if (niOk) {
      A *= 1.1;
      n = 0.55;
    } else {
      A *= 1.6;
      n = 0.9;
      tSens = 18;
    }
  }
  if (sd.cls === "sebisty") {
    A *= 1.1;
    n = 0.55;
  }
  if (sd.cls === "hyper") {
    A *= 1 + (sd.siEq - 0.25) * 3;
    n = 0.8;
    tSens = 18;
  }
  const postMin = (quench === "air" ? 3 : o.controls.quenchDelayS / 60) * Math.min(1, t2 / 15) * 0.5;
  const tr = Math.max(0, o.reactionMin + postMin);
  const alloy = A * Math.exp((o.bathC - 450) / tSens) * Math.pow(tr, n) * (s.blasted ? 1.15 : 1) * (s.baseMetalLossUm > 8 ? 1.08 : 1);
  let eta = etaFilmUm(c.withdrawSpeedMpm, o.bathC, k.bi) * (1 - 0.3 * clamp2(c.vibration, 0, 1));
  if (c.drainAngleDeg < 10) eta *= 1.4;
  if (reactive) eta *= 0.15;
  const airConsume = (quench === "air" ? 3 : c.quenchDelayS / 60) * (t2 / 15) * 4;
  eta = Math.max(0, eta - airConsume);
  const total = alloy + eta;
  const phases = { gamma: alloy * 0.04, delta: alloy * (reactive ? 0.2 : 0.38), zeta: alloy * (reactive ? 0.76 : 0.58), eta };
  const fOil = 1 - s.oil, fScale = 1 - s.scale, fFlux = s.flux, fBurn = 1 - s.fluxBurn, fAl = k.al > 7e-3 ? 0.85 : 1;
  const prep = fOil * fScale * fFlux * fBurn * fAl;
  const bare = Math.max(0, 0.95 - prep) * 60;
  if (bare > 0.01) {
    const factors = [["degreasing", fOil], [s.paint || part.surface.scaleType === "laserOxide" ? "blasting" : "pickling", fScale], ["fluxing", fFlux], ["drying", fBurn], ["aluminium", fAl]];
    const cause = factors.sort((a, b) => a[1] - b[1])[0][0];
    add({ code: "bareSpots", severity: bare > 0.5 ? "critical" : bare > 0.05 ? "major" : "minor", cause, areaPct: +bare.toFixed(2) });
  }
  if (o.spatter) add({ code: "spatter", severity: "major", cause: "drying" });
  if (part.hollow && o.ventScore < 1) add({ code: "airTrap", severity: "major", cause: "venting" });
  else if (part.hollow && c.entryAngleDeg < 5) add({ code: "airTrap", severity: "minor", cause: "entry" });
  if (o.ashAtWithdraw > 0.25) add({ code: "ashInclusion", severity: o.ashAtWithdraw > 0.6 ? "major" : "minor", cause: "skimming" });
  if (k.drossT > k.capacityT * 0.012) add({ code: "drossPimples", severity: "minor", cause: "dross" });
  if (c.withdrawSpeedMpm > 2.5 || c.drainAngleDeg < 10 || o.bathC < 440) add({ code: "runsIcicles", severity: "minor", cause: o.bathC < 440 ? "temperature" : "withdrawal" });
  if (eta < 5) add({ code: "dullGrey", severity: "minor", cause: "steelChemistry" });
  if (total > 250 || reactive && alloy > 200) add({ code: "flaking", severity: "critical", cause: "steelChemistry" });
  if (s.hydrogenRisk > 0.3) add({ code: "hydrogenEmbrittlement", severity: "critical", cause: "overPickling" });
  if (s.baseMetalLossUm > 8) add({ code: "roughSurface", severity: "minor", cause: "overPickling" });
  if (quench === "water" && !s.passivated) add({ code: "whiteRust", severity: "minor", cause: "passivation" });
  if (part.thicknessMm / part.minThicknessMm >= 3 && o.entryTimeS > 30) add({ code: "warpage", severity: "major", cause: "entry" });
  const coatingKg = part.areaM2 * total * 7.14 / 1e3;
  const dripKg = part.areaM2 * eta * 7.14 / 1e3 * (defects.some((d) => d.code === "runsIcicles") ? 0.6 : 0.15);
  const drossKg = part.massKg / 1e3 * (2.2 + s.fluxFe * 1.4 + Math.max(0, o.bathC - 455) * 0.45);
  const ashKg = part.massKg / 1e3 * (6 + o.ashAtWithdraw * 6) * (k.al >= 2e-3 && k.al <= 6e-3 ? 0.8 : 1);
  const totalKg = coatingKg + dripKg + drossKg + ashKg;
  return {
    alloyUm: alloy,
    etaUm: eta,
    totalUm: total,
    phases,
    appearance: eta < 5 ? "matte" : k.bi < 0.02 && eta > 12 ? "spangled" : "bright",
    sandelin: sd,
    reactive,
    prepScore: prep,
    defects,
    zinc: { coatingKg, dripKg, drossKg, ashKg, totalKg, pickupPct: totalKg / part.massKg * 100 },
    scrapped: false
  };
}
function fettle(r) {
  const removable = (d) => d.code === "runsIcicles" || d.code === "ashInclusion" && d.severity === "minor";
  const n = r.defects.filter(removable).length;
  r.defects = r.defects.filter((d) => !removable(d));
  return 4 + n * 6;
}
function inspect(r, part, seed2 = 1) {
  const rng = createRng(seed2);
  const cv2 = r.reactive ? 0.14 : 0.07;
  const bare = r.defects.find((d) => d.code === "bareSpots");
  const bareReadings = bare ? Math.min(3, Math.ceil((bare.areaPct ?? 0) / 4)) : 0;
  const readings = Array.from({ length: 10 }, (_, i) => i < bareReadings ? Math.round(rng.next() * 8) : Math.max(5, Math.round(r.totalUm * (1 + rng.normal(0, cv2)))));
  for (let i = readings.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [readings[i], readings[j]] = [readings[j], readings[i]];
  }
  const meanUm = readings.reduce((a, b) => a + b, 0) / readings.length, minUm = Math.min(...readings);
  const isoReq = iso1461(part.thicknessMm, part.centrifuged, part.threadDiameterMm);
  const iso = { ...isoReq, pass: meanUm >= isoReq.meanMinUm && minUm >= isoReq.localMinUm };
  const astmCat = part.category === "pipe" ? "pipe" : part.category === "structural" || part.category === "frame" || part.category === "guardrail" ? "structural" : null;
  const astm = astmCat ? (() => {
    const q = astmA123(astmCat, part.thicknessMm);
    return { ...q, pass: meanUm >= q.meanMinUm && minUm >= q.localMinUm };
  })() : void 0;
  if (!iso.pass && !r.scrapped && !r.defects.some((d) => d.code === "thinCoating")) r.defects.push({ code: "thinCoating", severity: "critical", cause: meanUm < isoReq.meanMinUm * 0.8 ? "dwell" : "temperature" });
  const crit = r.defects.some((d) => d.severity === "critical");
  const passed = iso.pass && !crit && !r.scrapped;
  const pen = r.defects.reduce((a, d) => a + (d.severity === "critical" ? 40 : d.severity === "major" ? 15 : 5), 0);
  const score = r.scrapped ? 0 : clamp2(100 - pen, 0, 100);
  const stars = !passed ? score >= 40 ? 1 : 0 : score >= 95 ? 3 : score >= 80 ? 2 : 1;
  return { readings, meanUm, minUm, iso, astm, passed, score, stars };
}

// src/core/scenarios.ts
var base = { centrifuged: false, tensileMPa: 510, surface: { oil: 0.3, scale: 1, scaleType: "millscale", paint: false } };
var PARTS = {
  ibeam: { ...base, surface: { ...base.surface }, id: "P-IB", kind: "ibeam", category: "structural", thicknessMm: 10.7, minThicknessMm: 7.1, heightM: 1.4, massKg: 1270, areaM2: 29, si: 0.012, p: 6e-3 },
  tube: { ...base, surface: { ...base.surface, oil: 0.5, scaleType: "rust" }, id: "P-TB", kind: "tube", category: "pipe", thicknessMm: 5, minThicknessMm: 5, heightM: 2, massKg: 410, areaM2: 26, si: 0.015, p: 4e-3, hollow: { outerDiameterMm: 114, vents: [] } },
  reactivePlate: { ...base, surface: { ...base.surface }, id: "P-RP", kind: "reactivePlate", category: "structural", thicknessMm: 20, minThicknessMm: 20, heightM: 1.2, massKg: 1500, areaM2: 19, si: 0.06, p: 0.012 }
};
var LINE = [
  { stage: "DEGREASED", tank: { kind: "degrease", tempC: 70, conc: 40, contaminant: 2 }, holdS: 600 },
  { stage: "RINSED_1", tank: { kind: "rinse", tempC: 20, conc: 0, contaminant: 0 }, holdS: 60 },
  { stage: "PICKLED", tank: { kind: "pickle", tempC: 22, conc: 130, contaminant: 40, inhibitor: 0.8, acid: "HCl" }, holdS: 2400 },
  { stage: "RINSED_2", tank: { kind: "rinse", tempC: 20, conc: 0, contaminant: 0 }, holdS: 60 },
  { stage: "FLUXED", tank: { kind: "flux", tempC: 60, conc: 280, contaminant: 1, densityBe: 15, pH: 4.5 }, holdS: 120 },
  { stage: "DRIED", tank: { kind: "dry", tempC: 100, conc: 0, contaminant: 0 }, holdS: 180 }
];
var KETTLE = { tempC: 450, ni: 0.05, al: 4e-3, bi: 0.07, drossT: 1, capacityT: 350, ash: 0.4 };
function withVents(part, diameterMm) {
  if (!part.hollow) return part;
  return { ...part, hollow: { ...part.hollow, vents: [{ end: "top", diameterMm }, { end: "bottom", diameterMm }] } };
}

// src/web/main.ts
var $ = (s) => document.querySelector(s);
var store = { get: (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}, set: (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
  }
} };
var i18n = createI18n(DICTS, store.get("zm-lang") || (navigator.language.startsWith("tr") ? "tr" : "en"));
var t = i18n.t;
var ui = { part: "ibeam", vent: 0, ni: true, skipDegrease: false, skipDry: false, entry: 4, angle: 12, withdraw: 1.8, vib: 0.3, drain: 12, bath: 450, speed: 6 };
var dip = null;
var surface = null;
var result = null;
var seed = 1;
function currentPart() {
  const p = PARTS[ui.part];
  return p.hollow ? withVents(p, ui.vent) : p;
}
function pretreat(part) {
  let s = initialSurface(part);
  for (const step of LINE) {
    if (ui.skipDegrease && step.stage === "DEGREASED") continue;
    if (ui.skipDry && step.stage === "DRIED") continue;
    s = applyDip(s, new TankDip(step.tank, part).runFor(step.holdS, 2), part);
  }
  return s;
}
function startDip() {
  const part = currentPart();
  surface = pretreat(part);
  result = null;
  dip = new KettleDip(part, surface, { ...KETTLE, tempC: ui.bath, ni: ui.ni ? 0.05 : 0, ash: 0.45 }, { ...DEFAULT_CONTROLS, entrySpeedMpm: ui.entry, entryAngleDeg: ui.angle, withdrawSpeedMpm: ui.withdraw, vibration: ui.vib, drainAngleDeg: ui.drain });
  dip.start();
  render();
}
function finish() {
  if (!dip) return;
  const o = dip.outcome();
  const c = computeCoating({ ...o, surface: { ...o.surface, passivated: true } }, "water");
  if (!c.scrapped) fettle(c);
  result = { coating: c, insp: inspect(c, o.part, seed++), part: o.part };
  render();
}
function controlsHTML() {
  const part = PARTS[ui.part];
  const sl = (k, label, min, max, step, unit) => `<label class="ctl"><span>${label}</span><input type="range" id="c-${k}" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${ui[k]}"><output>${i18n.num(ui[k], step < 1 ? 1 : 0)} ${unit}</output></label>`;
  const busy = !!dip && dip.phase !== "done" && dip.phase !== "blowout";
  return `<fieldset ${busy ? "disabled" : ""}>
    <label class="ctl"><span>${t("hud.part")}</span><select id="c-part" data-k="part">${Object.keys(PARTS).map((k) => `<option value="${k}" ${ui.part === k ? "selected" : ""}>${t("parts." + k)}</option>`).join("")}</select></label>
    ${part.hollow ? `<label class="ctl"><span>${t("hud.vents")}</span><select id="c-vent" data-k="vent">${[0, 8, requiredVentDiameterMm(part.hollow.outerDiameterMm)].map((d) => `<option value="${d}" ${ui.vent === d ? "selected" : ""}>${d ? `\xD8${d} mm \xD7 2` : "\u2014"}</option>`).join("")}</select></label>` : ""}
    <label class="chk"><input type="checkbox" id="c-ni" data-k="ni" ${ui.ni ? "checked" : ""}> ${t("hud.nickel")} 0,05 %</label>
    <label class="chk"><input type="checkbox" id="c-skipDegrease" data-k="skipDegrease" ${ui.skipDegrease ? "checked" : ""}> \u2717 ${t("stages.degrease.name")}</label>
    <label class="chk"><input type="checkbox" id="c-skipDry" data-k="skipDry" ${ui.skipDry ? "checked" : ""}> \u2717 ${t("stages.dry.name")}</label>
    ${sl("bath", t("hud.temperature"), 435, 465, 1, t("units.c"))}
    ${sl("entry", t("hud.entrySpeed"), 1, 8, 0.5, t("units.mpm"))}
    ${sl("angle", t("hud.entryAngle"), 0, 30, 1, t("units.deg"))}
    ${sl("withdraw", t("hud.withdrawSpeed"), 0.8, 5, 0.1, t("units.mpm"))}
    ${sl("vib", t("hud.vibration"), 0, 1, 0.1, "")}
    ${sl("drain", t("hud.drainAngle"), 0, 30, 1, t("units.deg"))}
  </fieldset>`;
}
function hudHTML() {
  if (!dip) return `<p class="hint">${t("stages.kettle.desc")}</p>`;
  const d = dip, boil = d.boil, ready = d.readyToWithdraw;
  const g = (k, v, cls = "") => `<div class="gauge ${cls}"><small>${k}</small><b>${v}</b></div>`;
  const msg = d.phase === "blowout" ? t("msg.blowout") : d.phase === "dwelling" ? ready ? d.kettle.ash > 0.25 ? t("msg.skimFirst") : t("msg.boilStopped") : t("msg.stillBoiling") : d.spatter ? t("msg.spatter") : "";
  return `<div class="gauges">${g(t("hud.dwell"), `${i18n.num(d.dwellTimerS, 0)} ${t("units.s")}`)}${g(t("hud.steelTemp"), `${i18n.num(d.steelC, 0)} ${t("units.c")}`, "hot")}${g(t("hud.boil"), i18n.pct(boil * 100, 0), boil > 0.03 ? "warn" : "ok")}${g(t("hud.ash"), i18n.pct(d.kettle.ash * 100, 0), d.kettle.ash > 0.25 ? "warn" : "ok")}${g(t("hud.immersed"), i18n.pct(d.immersed * 100, 0))}</div>
    <p class="phase ${d.phase === "blowout" ? "crit" : ""}">${t("phases." + d.phase)}${msg ? " \xB7 " + msg : ""}</p>`;
}
function resultHTML() {
  if (!result) return "";
  const { coating: c, insp: q } = result;
  if (c.scrapped) return `<section class="card crit"><h2>${t("defects.blowout")}</h2><p>${t("msg.blowout")}</p><p class="fix">${t("fixes.venting")}</p></section>`;
  const swatch = c.appearance === "matte" ? "#9da3a7" : c.appearance === "spangled" ? "linear-gradient(135deg,#eef2f4,#cfd7db 40%,#f6f8f9 60%,#c5ced3)" : "#dfe5e8";
  const req = [q.iso, q.astm].filter(Boolean).map((r) => `<li>${t("qc.required", { standard: r.standard, band: i18n.dec(r.band), local: r.localMinUm, mean: r.meanMinUm })} \u2192 <b class="${r.pass ? "ok" : "crit"}">${t(r.pass ? "qc.pass" : "qc.fail")}</b></li>`).join("");
  return `<section class="card"><div class="row"><h2>${t("qc.title")}</h2><span class="stars" aria-label="${q.stars}/3">${"\u2605".repeat(q.stars)}<span class="off">${"\u2605".repeat(3 - q.stars)}</span></span></div>
    <div class="row"><span class="swatch" style="background:${swatch}"></span><div><b>${t("appearance." + c.appearance)}</b><br><span class="muted">${t("results.steel")}: ${t("sandelin." + c.sandelin.cls)} (Si+${i18n.num(2.5)}P ${i18n.num(c.sandelin.siEq, 3)})</span></div></div>
    <div class="layers">${["gamma", "delta", "zeta", "eta"].map((k) => `<i class="ly ${k}" style="flex:${Math.max(0.2, c.phases[k])}" title="${k}">${c.phases[k] > c.totalUm * 0.12 ? { gamma: "\u0393", delta: "\u03B4", zeta: "\u03B6", eta: "\u03B7" }[k] : ""}</i>`).join("")}</div>
    <p>${t("results.alloy")} ${i18n.num(c.alloyUm, 0)} + ${t("results.eta")} ${i18n.num(c.etaUm, 0)} = <b>${t("results.total")} ${i18n.num(c.totalUm, 0)} ${t("units.um")}</b></p>
    <p class="mono">${t("qc.readings")}: ${q.readings.join(" \xB7 ")} \u2014 ${t("qc.mean")} ${i18n.num(q.meanUm, 0)}, ${t("qc.min")} ${q.minUm}</p>
    <ul class="req">${req}</ul>
    <p>${t("results.pickup")}: ${i18n.pct(c.zinc.pickupPct)} \xB7 ${t("qc.score")}: ${q.score}</p>
    ${c.defects.length ? `<ul class="defects">${c.defects.map((d) => `<li class="${d.severity}"><b>${t("severity." + d.severity)} \xB7 ${t("defects." + d.code)}${d.areaPct ? ` (${i18n.pct(d.areaPct)})` : ""}</b><br>${t("causes." + d.cause)}. <span class="fix">${t("fixes." + d.cause)}</span></li>`).join("")}</ul>` : `<p class="ok">\u2713 ${t("qc.noDefects")}</p>`}
  </section>`;
}
function render() {
  document.documentElement.lang = i18n.locale;
  document.title = `${t("app.title")} \u2013 ${t("app.subtitle")}`;
  $("#title").textContent = t("app.title");
  $("#subtitle").textContent = t("app.subtitle");
  $("#lang").innerHTML = ["en", "tr"].map((l) => `<button data-lang="${l}" aria-pressed="${i18n.locale === l}">${t("lang." + l)}</button>`).join("");
  $("#lang").setAttribute("aria-label", t("app.languageLabel"));
  $("#controls").innerHTML = controlsHTML();
  $("#hud").innerHTML = hudHTML();
  const busy = !!dip && dip.phase !== "done" && dip.phase !== "blowout";
  $("#actions").innerHTML = `<button id="b-start" ${busy ? "disabled" : ""}>${dip && !busy ? t("actions.reset") : t("actions.start")}</button><button id="b-skim" ${dip?.phase === "dwelling" ? "" : "disabled"}>${t("actions.skim")}</button><button id="b-withdraw" class="hot" ${dip?.phase === "dwelling" ? "" : "disabled"}>${t("actions.withdraw")}</button>
    <span class="speed">${[1, 6, 15].map((v) => `<button data-speed="${v}" aria-pressed="${ui.speed === v}">${v}\xD7</button>`).join("")}</span>`;
  $("#result").innerHTML = resultHTML();
}
function liveUpdate() {
  $("#hud").innerHTML = hudHTML();
}
var cv = $("#scene");
var cx = cv.getContext("2d");
var W = 640;
var H = 360;
function fit() {
  const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || W;
  cv.width = w * dpr;
  cv.height = w * H / W * dpr;
  cx.setTransform(w / W * dpr, 0, 0, w / W * dpr, 0, 0);
}
addEventListener("resize", fit);
var css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
var tt = 0;
var last = performance.now();
var simAcc = 0;
var lastPhase = "";
var bubbles = [];
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1e3);
  last = now;
  tt += dt;
  if (dip && dip.phase !== "done" && dip.phase !== "blowout" && dip.phase !== "ready") {
    simAcc += dt * ui.speed;
    while (simAcc >= 0.1) {
      dip.step(0.1);
      simAcc -= 0.1;
    }
    if (dip.phase === "done" || dip.phase === "blowout") {
      finish();
    } else if (dip.phase !== lastPhase) render();
    else if (Math.floor(tt * 6) !== Math.floor((tt - dt) * 6)) liveUpdate();
    lastPhase = dip.phase;
  }
  draw(dt);
  requestAnimationFrame(frame);
}
function draw(dt) {
  const bg = css("--panel2"), ink = css("--ink");
  cx.fillStyle = bg;
  cx.fillRect(0, 0, W, H);
  const kx = 150, kw = 340, ky = 150, kh = 160, surfY = ky + 18;
  cx.fillStyle = "#8d4a32";
  cx.fillRect(kx - 26, ky - 8, kw + 52, kh + 20);
  cx.save();
  cx.beginPath();
  cx.rect(kx - 26, ky - 8, kw + 52, kh + 20);
  cx.clip();
  cx.strokeStyle = "rgba(0,0,0,.22)";
  for (let y = ky - 8; y < ky + kh + 12; y += 10) for (let x = kx - 26 + y / 10 % 2 * 8; x < kx + kw + 26; x += 16) cx.strokeRect(x, y, 16, 10);
  cx.restore();
  cx.fillStyle = "#30353a";
  cx.fillRect(kx, ky, kw, kh);
  const g = cx.createLinearGradient(0, surfY, 0, ky + kh);
  g.addColorStop(0, "#e2e8eb");
  g.addColorStop(1, "#98a3aa");
  cx.fillStyle = g;
  cx.beginPath();
  cx.moveTo(kx + 3, ky + kh - 3);
  for (let x = kx + 3; x <= kx + kw - 3; x += 4) cx.lineTo(x, surfY + Math.sin(x * 0.07 + tt * 2.2) * 1.4 + Math.sin(x * 0.023 - tt * 1.3) * 1.1);
  cx.lineTo(kx + kw - 3, ky + kh - 3);
  cx.closePath();
  cx.fill();
  cx.strokeStyle = "rgba(232,130,40,.85)";
  cx.lineWidth = 2;
  cx.beginPath();
  for (let x = kx + 3; x <= kx + kw - 3; x += 4) {
    const y = surfY + Math.sin(x * 0.07 + tt * 2.2) * 1.4 + Math.sin(x * 0.023 - tt * 1.3) * 1.1;
    x === kx + 3 ? cx.moveTo(x, y) : cx.lineTo(x, y);
  }
  cx.stroke();
  cx.lineWidth = 1;
  const ash = dip ? dip.kettle.ash : 0.45;
  cx.fillStyle = "rgba(120,112,98,.85)";
  for (let i = 0; i < Math.round(ash * 90); i++) {
    const x = kx + 6 + i * 97 % (kw - 12), w = 4 + i * 7 % 9;
    cx.fillRect(x, surfY - 1 + Math.sin(i + tt) * 0.8, w, 2.4);
  }
  const part = dip ? dip.part : currentPart();
  const ph = 120, pw = 190;
  const depth = dip ? dip.immersed : 0, topY = surfY - ph - 30 + depth * (ph + 36);
  const angle = (dip ? dip.controls.entryAngleDeg : ui.angle) * Math.PI / 180;
  const cxm = kx + kw / 2;
  cx.fillStyle = css("--muted");
  cx.fillRect(0, 16, W, 5);
  cx.fillStyle = css("--steel");
  cx.fillRect(cxm - 18, 12, 36, 13);
  cx.strokeStyle = ink;
  cx.beginPath();
  cx.moveTo(cxm - 8, 25);
  cx.lineTo(cxm - pw / 2 + 10, topY - 8);
  cx.moveTo(cxm + 8, 25);
  cx.lineTo(cxm + pw / 2 - 10, topY - 8);
  cx.stroke();
  cx.save();
  cx.translate(cxm, topY);
  cx.rotate(angle * 0.35);
  cx.fillStyle = "#c96f1d";
  cx.fillRect(-pw / 2, -10, pw, 6);
  const done = result && !result.coating.scrapped, matte = done && result.coating.appearance === "matte";
  const steel = done ? matte ? "#9da3a7" : "#dbe2e6" : dip ? "#aeb6b9" : "#5c544e";
  cx.fillStyle = steel;
  cx.strokeStyle = "rgba(0,0,0,.35)";
  if (part.hollow) {
    for (let i = 0; i < 3; i++) {
      cx.fillRect(-pw / 2 + 8, 6 + i * 26, pw - 16, 18);
      cx.strokeRect(-pw / 2 + 8, 6 + i * 26, pw - 16, 18);
    }
  } else {
    cx.fillRect(-pw / 2 + 8, 4, pw - 16, 10);
    cx.fillRect(-pw / 2 + 8, ph - 24, pw - 16, 10);
    cx.fillRect(-10, 4, 20, ph - 18);
    cx.strokeRect(-pw / 2 + 8, 4, pw - 16, ph - 18);
  }
  if (done && result.coating.defects.some((d) => d.code === "bareSpots")) {
    cx.fillStyle = "#3c3430";
    for (let i = 0; i < 8; i++) cx.fillRect(-pw / 2 + 20 + i * 20, 20 + i % 3 * 22, 7, 5);
  }
  if (done && !matte) for (let i = 0; i < 9; i++) {
    cx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(tt * 5 + i * 1.7)})`;
    cx.fillRect(-pw / 2 + 16 + i * 19, 8 + i % 4 * 22, 2, 2);
  }
  cx.restore();
  if (depth > 0) {
    cx.fillStyle = "rgba(200,208,213,.93)";
    cx.fillRect(kx + 3, surfY + 3, kw - 6, ky + kh - surfY - 6);
  }
  const boil = dip ? dip.boil : 0;
  if (dip && depth > 0.2 && Math.random() < boil * 1.4) bubbles.push({ x: cxm + (Math.random() - 0.5) * pw, y: surfY + 4, v: 20 + Math.random() * 30, r: 2 + Math.random() * 4 * boil });
  for (const b of bubbles) {
    b.y -= b.v * dt;
    b.r += dt * 6;
    cx.fillStyle = `rgba(240,240,236,${Math.max(0, 0.6 - (surfY - b.y) / 120)})`;
    cx.beginPath();
    cx.arc(b.x, b.y, b.r, 0, 7);
    cx.fill();
  }
  while (bubbles.length && bubbles[0].y < surfY - 110) bubbles.shift();
  if (dip?.phase === "blowout") {
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI, r = 40 + tt * 160 % 180;
      cx.fillStyle = "#e2e8eb";
      cx.fillRect(cxm + Math.cos(a) * r, surfY - Math.sin(a) * r, 4, 4);
    }
  }
  cx.fillStyle = ink;
  cx.font = "600 12px system-ui, sans-serif";
  cx.textAlign = "center";
  cx.fillText(`${t("stages.kettle.name")} \xB7 ${i18n.num(dip ? dip.kettle.tempC : ui.bath, 0)} ${t("units.c")}`, cxm, ky + kh + 26);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.lang) {
    i18n.setLocale(b.dataset.lang);
    return;
  }
  if (b.dataset.speed) {
    ui.speed = +b.dataset.speed;
    render();
    return;
  }
  if (b.id === "b-start") {
    if (dip && (dip.phase === "done" || dip.phase === "blowout")) {
      dip = null;
      result = null;
      render();
    } else startDip();
  }
  if (b.id === "b-skim" && dip) {
    dip.skim();
    liveUpdate();
  }
  if (b.id === "b-withdraw" && dip) {
    dip.withdraw();
    render();
  }
});
document.addEventListener("input", (e) => {
  const el = e.target, k = el.dataset.k;
  if (!k) return;
  if (el.type === "range") {
    ui[k] = +el.value;
    const o = el.parentElement.querySelector("output");
    if (o) o.textContent = `${i18n.num(+el.value, +el.step < 1 ? 1 : 0)} ${o.textContent.split(" ").slice(1).join(" ")}`;
  }
});
document.addEventListener("change", (e) => {
  const el = e.target, k = el.dataset.k;
  if (!k) return;
  const r = ui;
  if (el.type === "checkbox") r[k] = el.checked;
  else if (k === "part") {
    ui.part = el.value;
    ui.vent = 0;
  } else if (el.tagName === "SELECT") r[k] = +el.value;
  render();
});
i18n.onChange((l) => {
  store.set("zm-lang", l);
  render();
});
fit();
render();
requestAnimationFrame(frame);
