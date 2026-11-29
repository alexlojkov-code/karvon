// Реестр фактов: единственный источник дат и цифр на сайте (SPEC §9.3).
// Каждый факт выводится со сноской на /sources#<id>. Придумывать факты запрещено.

export type Lang = 'ru' | 'en' | 'uz';
export const LANGS = ['ru', 'en', 'uz'] as const satisfies readonly Lang[];

export interface Source {
  title: string;
  url: `https://${string}`;
  accessed: string; // YYYY-MM-DD
}

export interface Fact {
  /** Крупное значение для карточки: «1417–1420» */
  value: Record<Lang, string>;
  /** Подпись под значением */
  label: Record<Lang, string>;
  /** Полная формулировка факта для страницы источников */
  statement: Record<Lang, string>;
  /** Пояснение — обязательно для спорных фактов */
  note?: Record<Lang, string>;
  disputed?: boolean;
  sources: [Source, ...Source[]];
}

const A = '2026-11-29';

export const FACTS = {
  age: {
    value: { ru: '2750 → 3000', en: '2,750 → 3,000', uz: '2750 → 3000' },
    label: {
      ru: 'лет — официальный возраст города',
      en: 'years — the city’s official age',
      uz: 'yil — shaharning rasmiy yoshi',
    },
    statement: {
      ru: 'В 2007 году Самарканд отмечал 2750-летие. В июле 2025 года областной Кенгаш народных депутатов утвердил возраст города в 3000 лет по итогам раскопок 2024 года; в ноябре 2025 года эту оценку поддержала научная конференция при участии ЮНЕСКО.',
      en: 'In 2007 Samarkand celebrated its 2,750th anniversary. In July 2025 the regional council of people’s deputies set the city’s age at 3,000 years, based on excavations carried out in 2024; in November 2025 a scholarly conference held with UNESCO supported that estimate.',
      uz: '2007-yilda Samarqand 2750 yilligini nishonladi. 2025-yil iyulida viloyat xalq deputatlari Kengashi 2024-yilgi qazishmalar natijasida shahar yoshini 3000 yil deb tasdiqladi; 2025-yil noyabrida bu bahoni YUNESKO ishtirokidagi ilmiy konferensiya qoʻllab-quvvatladi.',
    },
    note: {
      ru: 'Возраст древних городов — оценка, а не точная дата: цифра менялась вместе с новыми раскопками.',
      en: 'The age of an ancient city is an estimate, not an exact date: the figure has changed as new excavations were made.',
      uz: 'Qadimiy shaharlarning yoshi aniq sana emas, balki baho: raqam yangi qazishmalar bilan birga oʻzgarib kelgan.',
    },
    disputed: true,
    sources: [
      {
        title: 'UzDaily — 2750th anniversary celebrations of Samarkand held (27.08.2007)',
        url: 'https://www.uzdaily.uz/en/post/1112',
        accessed: A,
      },
      {
        title: 'Kun.uz — New findings push Samarkand’s origins back to 3,000 years ago (26.07.2025)',
        url: 'https://kun.uz/en/news/2025/07/26/new-findings-push-samarkands-origins-back-to-3000-years-ago',
        accessed: A,
      },
      {
        title: 'Anhor.uz — Самарканду официально присвоили возраст 3000 лет',
        url: 'https://anhor.uz/news/age-2/',
        accessed: A,
      },
      {
        title: 'Gov.uz (Узбектуризм) — Возраст Самарканда официально установлен в 3000 лет',
        url: 'https://gov.uz/ru/uzbektourism/news/view/100679',
        accessed: A,
      },
    ],
  },
  alexander: {
    value: { ru: '329 до н. э.', en: '329 BCE', uz: 'mil. avv. 329' },
    label: {
      ru: 'Александр Македонский берёт Мараканду',
      en: 'Alexander the Great takes Marakanda',
      uz: 'Iskandar Zulqarnayn Marakandani egallaydi',
    },
    statement: {
      ru: 'В 329 году до н. э. Александр Македонский захватил Мараканду — столицу согдийской сатрапии державы Ахеменидов.',
      en: 'In 329 BCE Alexander the Great captured Marakanda, the capital of the Achaemenid satrapy of Sogdia.',
      uz: 'Miloddan avvalgi 329-yilda Iskandar Zulqarnayn Ahamoniylar davlatining Sugʻd satrapligi poytaxti Marakandani egalladi.',
    },
    sources: [
      { title: 'Wikipedia — Samarkand', url: 'https://en.wikipedia.org/wiki/Samarkand', accessed: A },
      { title: 'Википедия — Самарканд', url: 'https://ru.wikipedia.org/wiki/Самарканд', accessed: A },
    ],
  },
  'sogdian-letters': {
    value: { ru: '313–314', en: '313–314', uz: '313–314' },
    label: {
      ru: '«Древние письма» согдийских купцов',
      en: 'The “Ancient Letters” of Sogdian merchants',
      uz: 'Sugʻd savdogarlarining «Qadimiy maktublari»',
    },
    statement: {
      ru: '«Древние письма», написанные согдийскими купцами в 313–314 годах, показывают сеть торговцев из Самарканда, протянувшуюся до Китая.',
      en: 'The “Ancient Letters”, written by Sogdian merchants in 313–314, reveal a network of traders from Samarkand that reached as far as China.',
      uz: '313–314-yillarda sugʻd savdogarlari yozgan «Qadimiy maktublar» Samarqanddan Xitoygacha choʻzilgan savdogarlar tarmogʻini koʻrsatadi.',
    },
    sources: [
      {
        title: 'UNESCO Silk Roads Programme — Samarcande',
        url: 'https://fr.unesco.org/silkroad/content/samarcande',
        accessed: A,
      },
      { title: 'Wikipedia — Sogdia (Ancient Letters)', url: 'https://en.wikipedia.org/wiki/Sogdia', accessed: A },
    ],
  },
  afrasiab: {
    value: { ru: '1220', en: '1220', uz: '1220' },
    label: {
      ru: 'Афрасиаб разрушен монголами',
      en: 'Afrasiab destroyed by the Mongols',
      uz: 'Afrosiyob moʻgʻullar tomonidan vayron qilindi',
    },
    statement: {
      ru: 'Городище Афрасиаб — место древнего Самарканда (Мараканды). Город на холме был разрушен при монгольском нашествии в 1220 году, и Самарканд отстроился южнее.',
      en: 'The Afrasiab mound is the site of ancient Samarkand (Marakanda). The hilltop city was destroyed during the Mongol invasion of 1220, and Samarkand was rebuilt further south.',
      uz: 'Afrosiyob qadimiy Samarqand (Marakanda) oʻrni. Tepalikdagi shahar 1220-yilda moʻgʻullar bosqinida vayron boʻldi va Samarqand janubroqda qayta qurildi.',
    },
    sources: [
      {
        title: 'University of Bologna, Uzbekscapes — Afrasyab',
        url: 'https://site.unibo.it/uzbekscapes/en/state-museum/afrasyab',
        accessed: A,
      },
    ],
  },
  talas: {
    value: { ru: '751', en: '751', uz: '751' },
    label: {
      ru: 'битва при Таласе',
      en: 'the Battle of Talas',
      uz: 'Talas jangi',
    },
    statement: {
      ru: 'Битва при Таласе произошла в 751 году. По традиции считается, что пленные китайцы после неё передали Самарканду технологию изготовления бумаги.',
      en: 'The Battle of Talas took place in 751. Tradition holds that Chinese prisoners taken there passed the craft of papermaking to Samarkand.',
      uz: 'Talas jangi 751-yilda boʻlib oʻtgan. Anʼanaga koʻra, undan keyin asir olingan xitoyliklar Samarqandga qogʻoz tayyorlash sirini oʻrgatgan.',
    },
    note: {
      ru: 'Это легенда: письменные свидетельства говорят, что бумагу в Согде знали раньше.',
      en: 'This is a legend: written evidence shows that paper was known in Sogdia earlier.',
      uz: 'Bu rivoyat: yozma dalillar Sugʻdda qogʻoz bundan oldin ham maʼlum boʻlganini koʻrsatadi.',
    },
    disputed: true,
    sources: [
      { title: 'Wikipedia — Battle of Talas', url: 'https://en.wikipedia.org/wiki/Battle_of_Talas', accessed: A },
    ],
  },
  mugh: {
    value: { ru: 'до 712', en: 'before 712', uz: '712-yilgacha' },
    label: {
      ru: 'бумажные документы с горы Муг',
      en: 'paper documents from Mount Mugh',
      uz: 'Mugʻ togʻidan topilgan qogʻoz hujjatlar',
    },
    statement: {
      ru: 'Бумагу в Согде использовали ещё до 751 года: среди документов из крепости на горе Муг, датируемых временем до 712 года, есть написанные на бумаге.',
      en: 'Paper was used in Sogdia before 751: the documents from the fortress on Mount Mugh, dated to before 712, include some written on paper.',
      uz: 'Sugʻdda qogʻoz 751-yildan oldin ham ishlatilgan: Mugʻ togʻidagi qalʼadan topilgan, 712-yilgacha boʻlgan hujjatlar orasida qogʻozga yozilganlari bor.',
    },
    sources: [
      {
        title: 'HistoryofInformation.com — Paper in Samarkand',
        url: 'https://www.historyofinformation.com/detail.php?id=5028',
        accessed: A,
      },
    ],
  },
  'bibi-khanym': {
    value: { ru: '1399–1404', en: '1399–1404', uz: '1399–1404' },
    label: { ru: 'мечеть Биби-Ханым', en: 'Bibi-Khanym Mosque', uz: 'Bibixonim masjidi' },
    statement: {
      ru: 'Соборная мечеть Биби-Ханым строилась в 1399–1404 годах (некоторые источники называют 1405 год).',
      en: 'The Bibi-Khanym congregational mosque was built in 1399–1404 (some sources give 1405).',
      uz: 'Bibixonim jome masjidi 1399–1404-yillarda qurilgan (baʼzi manbalarda 1405-yil koʻrsatiladi).',
    },
    note: {
      ru: 'Год окончания в источниках расходится: 1404 или 1405.',
      en: 'Sources differ on the completion year: 1404 or 1405.',
      uz: 'Manbalarda qurilish tugagan yil turlicha: 1404 yoki 1405.',
    },
    disputed: true,
    sources: [
      {
        title: 'University of Washington, Silk Road Seattle — Bibi Khanum Mosque',
        url: 'https://depts.washington.edu/silkroad/cities/uz/samarkand/bibi.html',
        accessed: A,
      },
    ],
  },
  'gur-emir': {
    value: { ru: '1403–1404', en: '1403–1404', uz: '1403–1404' },
    label: { ru: 'мавзолей Гур-Эмир', en: 'Gur-e-Amir Mausoleum', uz: 'Goʻri Amir maqbarasi' },
    statement: {
      ru: 'Мавзолей Гур-Эмир, где похоронен Тимур, построен в 1403–1404 годах.',
      en: 'The Gur-e-Amir Mausoleum, where Timur is buried, was built in 1403–1404.',
      uz: 'Amir Temur dafn etilgan Goʻri Amir maqbarasi 1403–1404-yillarda qurilgan.',
    },
    sources: [{ title: 'Wikipedia — Gur-e-Amir', url: 'https://en.wikipedia.org/wiki/Gur-e-Amir', accessed: A }],
  },
  'ulugbek-madrasa': {
    value: { ru: '1417–1420', en: '1417–1420', uz: '1417–1420' },
    label: { ru: 'медресе Улугбека', en: 'Ulugh Beg Madrasa', uz: 'Ulugʻbek madrasasi' },
    statement: {
      ru: 'Медресе Улугбека на Регистане построено в 1417–1420 годах — первое из трёх медресе площади.',
      en: 'The Ulugh Beg Madrasa on the Registan was built in 1417–1420, the first of the square’s three madrasas.',
      uz: 'Registondagi Ulugʻbek madrasasi 1417–1420-yillarda qurilgan — maydondagi uch madrasaning birinchisi.',
    },
    sources: [{ title: 'Wikipedia — Registan', url: 'https://en.wikipedia.org/wiki/Registan', accessed: A }],
  },
  observatory: {
    value: { ru: '≈ 40 м', en: '≈ 40 m', uz: '≈ 40 m' },
    label: {
      ru: 'радиус дуги секстанта, ок. 1428 г.',
      en: 'radius of the sextant arc, c. 1428',
      uz: 'sekstant yoyi radiusi, 1428-yil atrofida',
    },
    statement: {
      ru: 'Обсерватория Улугбека завершена около 1428 года. Её главный инструмент — дуга радиусом около 40 метров, частично врезанная в холм.',
      en: 'Ulugh Beg’s observatory was completed around 1428. Its main instrument was an arc with a radius of about 40 metres, partly cut into the hill.',
      uz: 'Ulugʻbek rasadxonasi taxminan 1428-yilda qurib bitkazilgan. Uning asosiy asbobi radiusi 40 metrga yaqin yoy boʻlib, qisman tepalikka oʻyib ishlangan.',
    },
    sources: [
      {
        title: 'Wikipedia — Ulugh Beg Observatory',
        url: 'https://en.wikipedia.org/wiki/Ulugh_Beg_Observatory',
        accessed: A,
      },
      {
        title: 'arXiv:1804.08352 — Ulugh Beg’s observatory instruments',
        url: 'https://arxiv.org/pdf/1804.08352',
        accessed: A,
      },
    ],
  },
  catalog: {
    value: { ru: '1018', en: '1,018', uz: '1018' },
    label: {
      ru: 'звёзд в каталоге «Зидж-и Султани»',
      en: 'stars in the Zij-i Sultani catalogue',
      uz: 'yulduz «Ziji Sultoniy» katalogida',
    },
    statement: {
      ru: 'Звёздный каталог «Зидж-и Султани», составленный в обсерватории Улугбека, содержит 1018 звёзд; эпоха каталога — 1437 год.',
      en: 'The Zij-i Sultani star catalogue, compiled at Ulugh Beg’s observatory, lists 1,018 stars; its epoch is 1437.',
      uz: 'Ulugʻbek rasadxonasida tuzilgan «Ziji Sultoniy» yulduzlar katalogida 1018 ta yulduz bor; katalog davri — 1437-yil.',
    },
    note: {
      ru: 'Подсчёт звёзд в разных изданиях каталога немного расходится; здесь приведено общепринятое число.',
      en: 'Star counts differ slightly between editions of the catalogue; the commonly cited figure is used here.',
      uz: 'Katalogning turli nashrlarida yulduzlar soni biroz farq qiladi; bu yerda umumqabul qilingan raqam keltirilgan.',
    },
    disputed: true,
    sources: [
      {
        title: 'MacTutor History of Mathematics — Ulugh Beg',
        url: 'https://mathshistory.st-andrews.ac.uk/Biographies/Ulugh_Beg/',
        accessed: A,
      },
      {
        title: 'Biographical Encyclopedia of Astronomers — Ulugh Beg',
        url: 'https://islamsci.mcgill.ca/RASI/BEA/Ulugh_Beg_BEA.htm',
        accessed: A,
      },
    ],
  },
  'sher-dor': {
    value: { ru: '1619–1636', en: '1619–1636', uz: '1619–1636' },
    label: { ru: 'медресе Шердор', en: 'Sher-Dor Madrasa', uz: 'Sherdor madrasasi' },
    statement: {
      ru: 'Медресе Шердор на Регистане построено в 1619–1636 годах напротив медресе Улугбека.',
      en: 'The Sher-Dor Madrasa on the Registan was built in 1619–1636, facing the Ulugh Beg Madrasa.',
      uz: 'Registondagi Sherdor madrasasi 1619–1636-yillarda Ulugʻbek madrasasi roʻparasida qurilgan.',
    },
    sources: [
      { title: 'Wikipedia — Sher-Dor Madrasa', url: 'https://en.wikipedia.org/wiki/Sher-Dor_Madrasa', accessed: A },
    ],
  },
  'tilya-kori': {
    value: { ru: '1646–1660', en: '1646–1660', uz: '1646–1660' },
    label: { ru: 'медресе Тилля-Кари', en: 'Tilya-Kori Madrasa', uz: 'Tillakori madrasasi' },
    statement: {
      ru: 'Медресе Тилля-Кари, замкнувшее ансамбль Регистана, построено в 1646–1660 годах.',
      en: 'The Tilya-Kori Madrasa, which closed the Registan ensemble, was built in 1646–1660.',
      uz: 'Registon ansamblini yakunlagan Tillakori madrasasi 1646–1660-yillarda qurilgan.',
    },
    sources: [
      { title: 'Wikipedia — Tilya-Kori Madrasa', url: 'https://en.wikipedia.org/wiki/Tilya_Kori_Madrasa', accessed: A },
    ],
  },
  unesco: {
    value: { ru: '2001', en: '2001', uz: '2001' },
    label: {
      ru: '«Самарканд — перекрёсток культур» в списке ЮНЕСКО',
      en: '“Samarkand – Crossroad of Cultures” on the UNESCO list',
      uz: '«Samarqand — madaniyatlar chorrahasi» YUNESKO roʻyxatida',
    },
    statement: {
      ru: 'В 2001 году объект «Самарканд — перекрёсток культур» включён в Список всемирного наследия ЮНЕСКО (критерии i, ii, iv).',
      en: 'In 2001 “Samarkand – Crossroad of Cultures” was inscribed on the UNESCO World Heritage List (criteria i, ii, iv).',
      uz: '2001-yilda «Samarqand — madaniyatlar chorrahasi» YUNESKOning Butunjahon merosi roʻyxatiga kiritilgan (i, ii, iv mezonlari).',
    },
    sources: [
      {
        title: 'UNESCO World Heritage Centre — Samarkand – Crossroad of Cultures',
        url: 'https://whc.unesco.org/en/list/603',
        accessed: A,
      },
    ],
  },
} as const satisfies Record<string, Fact>;

export type FactId = keyof typeof FACTS;
export const FACT_IDS = Object.keys(FACTS) as [FactId, ...FactId[]];

export function getFact(id: FactId): Fact {
  return FACTS[id];
}
