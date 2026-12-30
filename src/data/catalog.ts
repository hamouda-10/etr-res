export interface PerfumeNote {
  title: string;
  body: string;
}

export interface PerfumeSizeOption {
  ml: 50 | 100;
  label: string;
  priceEgp: number;
  compareAtEgp?: number;
}

export interface PerfumeOptics {
  /** Beer-Lambert absorption coefficients per unit length in linear RGB */
  liquidAbsorb: [number, number, number];
  /** Cap lacquer base color in linear RGB */
  capColor: [number, number, number];
  /** Gold hardware tint in linear RGB */
  goldColor: [number, number, number];
  /** Subtle tint multiplier for the front printed Arabic label */
  labelColor: string;
  /** Printed Arabic wordmark on the bottle front */
  labelBrand: string;
  /** Printed Arabic perfume name under the wordmark */
  labelName: string;
  /** Soft shadow wine/amber/plum color RGBA */
  shadowRgb: [number, number, number];
}

export type PerfumeCategory = 'all' | 'floral' | 'amber' | 'musk' | 'evening';

export interface PerfumeProduct {
  id: string;
  name: string;
  shortName: string;
  splitRight: string;
  splitLeft: string;
  subtitle: string;
  concentration: string;
  category: Exclude<PerfumeCategory, 'all'>;
  categoryLabel: string;
  shortDescription: string;
  tag?: string;
  sizes: PerfumeSizeOption[];
  image: string;
  longevity: string;
  sillage: string;
  notes: PerfumeNote[];
  optics: PerfumeOptics;
}

export const FLOWER_SHEET_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261230_123555_d93a9b86-8c36-4c06-bda9-9ffa9b3b773b.png&w=2048&q=85';

export const CATEGORY_FILTERS: { id: PerfumeCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'floral', label: 'زهرية' },
  { id: 'amber', label: 'عنبر وشرقية' },
  { id: 'musk', label: 'مسك ناعم' },
  { id: 'evening', label: 'سهرات ومساء' },
];

export const PERFUMES: PerfumeProduct[] = [
  {
    id: 'iris-original',
    name: 'إيريس الأصلي',
    shortName: 'إيريس',
    splitRight: 'إيـ',
    splitLeft: 'ريس',
    subtitle: 'إيريس أو دو بارفان',
    concentration: 'أو دو بارفان · 22%',
    category: 'floral',
    categoryLabel: 'زهرية بودرية',
    shortDescription: 'جذور السوسن المعتقة ثلاث سنوات مع لمسة فلفل وردي ومسك دافئ يدوم طوال اليوم.',
    tag: 'الإصدار الأيقوني',
    sizes: [
      { ml: 50, label: '50 مل', priceEgp: 1950, compareAtEgp: 2250 },
      { ml: 100, label: '100 مل', priceEgp: 2950, compareAtEgp: 3400 },
    ],
    image: '/src/assets/images/perfume_iris_original_1798652041472.jpg',
    longevity: '8–10 ساعات',
    sillage: 'متوازن وراقٍ',
    notes: [
      { title: 'جذور السوسن', body: 'بودري وبارد، معتق لثلاث سنوات كاملة قبل الاستخلاص.' },
      { title: 'الفلفل الوردي', body: 'شرارة مشرقة وسريعة تفتتح الدقيقة الأولى للعطر.' },
      { title: 'أوراق البنفسج', body: 'خضراء وندية، كأنها سيقان قطفت باكراً مع ندى الصباح.' },
      { title: 'المسك الناعم', body: 'دافئ وقريب، الأثر الذي يظل عالقاً بملابسك لساعات.' },
    ],
    optics: {
      liquidAbsorb: [0.62, 9.5, 5.4],
      capColor: [0.50, 0.0035, 0.030],
      goldColor: [0.64, 0.35, 0.12],
      labelColor: 'rgb(230,194,158)',
      labelBrand: 'إيسولفي',
      labelName: 'إيريس',
      shadowRgb: [94, 11, 38],
    },
  },
  {
    id: 'iris-noir',
    name: 'إيريس نوار',
    shortName: 'نوار',
    splitRight: 'نو',
    splitLeft: 'ار',
    subtitle: 'إيريس نوار إكستريت',
    concentration: 'إكستريت دو بارفان · 30%',
    category: 'evening',
    categoryLabel: 'مسائي فاخر',
    shortDescription: 'نسخة السهرة الداكنة من السوسن مع البرقوق الأسود والجلود المخملية والعنبر المدخن.',
    tag: 'الأكثر طلباً للسهرة',
    sizes: [
      { ml: 50, label: '50 مل', priceEgp: 2450 },
      { ml: 100, label: '100 مل', priceEgp: 3650, compareAtEgp: 4100 },
    ],
    image: '/src/assets/images/perfume_iris_noir_1798652040335.jpg',
    longevity: '12+ ساعة',
    sillage: 'قوي ولافت',
    notes: [
      { title: 'البرقوق الأسود', body: 'افتتاحية مخملية غنية بعمق الليل ودفء الفاكهة الداكنة.' },
      { title: 'السوسن الملكي', body: 'قلب زهري جريء يجمع بين الرقي والغموض الكثيف.' },
      { title: 'الجلد الناعم', body: 'لمسة جلدية مصقولة تمنح العطر طابعاً أرستقراطياً.' },
      { title: 'خشب الصندل والعنبر', body: 'قاعدة دافئة ومستقرة تدوم حتى صباح اليوم التالي.' },
    ],
    optics: {
      liquidAbsorb: [4.6, 11.2, 6.2],
      capColor: [0.055, 0.008, 0.036],
      goldColor: [0.68, 0.42, 0.14],
      labelColor: 'rgb(236,204,168)',
      labelBrand: 'إيسولفي',
      labelName: 'نوار',
      shadowRgb: [52, 12, 42],
    },
  },
  {
    id: 'dawn-iris',
    name: 'فجر السوسن',
    shortName: 'فجر',
    splitRight: 'فـ',
    splitLeft: 'جر',
    subtitle: 'فجر السوسن أو دو بارفان',
    concentration: 'أو دو بارفان · 18%',
    category: 'floral',
    categoryLabel: 'زهري نهاري',
    shortDescription: 'نفحات خفيفة ومشرقة من بتلات السوسن البيضاء مع الخوخ الناعم وزهر البرتقال.',
    sizes: [
      { ml: 50, label: '50 مل', priceEgp: 1750 },
      { ml: 100, label: '100 مل', priceEgp: 2650 },
    ],
    image: '/src/assets/images/perfume_dawn_iris_1798652041283.jpg',
    longevity: '6–8 ساعات',
    sillage: 'هادئ ومنعش',
    notes: [
      { title: 'الخوخ الأبيض', body: 'لمسة فاكهية رقيقة تشبه نسيم الصباح الباكر.' },
      { title: 'بتلات السوسن', body: 'رقيقة ومضيئة تمنح إحساساً بالنظافة والنعومة.' },
      { title: 'زهر البرتقال', body: 'إشراقة دافئة تعانق البشرة بهدوء طوال النهار.' },
      { title: 'أخشاب الكشمير', body: 'نهاية حريرية خفيفة تناسب كل أوقات العمل.' },
    ],
    optics: {
      liquidAbsorb: [0.16, 0.95, 1.85],
      capColor: [0.34, 0.025, 0.022],
      goldColor: [0.72, 0.49, 0.24],
      labelColor: 'rgb(112,32,48)',
      labelBrand: 'إيسولفي',
      labelName: 'فجر',
      shadowRgb: [132, 62, 58],
    },
  },
  {
    id: 'nile-amber',
    name: 'عنبر النيل',
    shortName: 'عنبر',
    splitRight: 'عنـ',
    splitLeft: 'بر',
    subtitle: 'عنبر النيل إكستريت',
    concentration: 'إكستريت دو بارفان · 28%',
    category: 'amber',
    categoryLabel: 'شرقي دافئ',
    shortDescription: 'مزيج مصري أصيل من العنبر الذهبي والفانيليا المحمصة مع عود ناعم وزعفران فاخر.',
    tag: 'إصدار مصري خاص',
    sizes: [
      { ml: 50, label: '50 مل', priceEgp: 2550 },
      { ml: 100, label: '100 مل', priceEgp: 3850, compareAtEgp: 4200 },
    ],
    image: '/src/assets/images/perfume_nile_amber_1798652041771.jpg',
    longevity: '12 ساعة',
    sillage: 'غني وفخم',
    notes: [
      { title: 'الزعفران المصري', body: 'خيط ذهبي دافئ يمهد لدخول العنبر الأصيل.' },
      { title: 'العنبر السائل', body: 'قلب عسلي فخم يمنح العطر هالة مشعة ودافئة.' },
      { title: 'الفانيليا المحمصة', body: 'حلاوة متوازنة غير ثقيلة تزيد العطر جاذبية.' },
      { title: 'العود الناعم', body: 'ختام شرقي رصين يعبر عن الفخامة الهادئة.' },
    ],
    optics: {
      liquidAbsorb: [0.35, 2.25, 8.2],
      capColor: [0.16, 0.014, 0.012],
      goldColor: [0.70, 0.41, 0.12],
      labelColor: 'rgb(245,222,186)',
      labelBrand: 'إيسولفي',
      labelName: 'عنبر',
      shadowRgb: [110, 54, 18],
    },
  },
  {
    id: 'damask-rose',
    name: 'ورد دمشقي',
    shortName: 'ورد',
    splitRight: 'و',
    splitLeft: 'رد',
    subtitle: 'ورد دمشقي أو دو بارفان',
    concentration: 'أو دو بارفان · 24%',
    category: 'floral',
    categoryLabel: 'زهري ياقوتي',
    shortDescription: 'توليفة آسرة من الورد الدمشقي المقطوف فجراً مع التوت الأحمر ولمسة عنبر وردي.',
    sizes: [
      { ml: 50, label: '50 مل', priceEgp: 2150 },
      { ml: 100, label: '100 مل', priceEgp: 3250 },
    ],
    image: '/src/assets/images/perfume_damask_rose_1798652042820.jpg',
    longevity: '9–11 ساعة',
    sillage: 'جذاب ومشرق',
    notes: [
      { title: 'التوت الأحمر', body: 'بداية مشرقة وحيوية تكسر كلاسيكية الورد.' },
      { title: 'الورد الدمشقي', body: 'زيت طبيعي مركز ينبض بالأنوثة والأناقة.' },
      { title: 'إبرة الراعي', body: 'توازن عشبي ناعم يرفع نقاء البتلات الياقوتية.' },
      { title: 'العنبر الوردي', body: 'ذيل عطري ناعم يشبه الحرير على البشرة.' },
    ],
    optics: {
      liquidAbsorb: [0.22, 4.9, 2.3],
      capColor: [0.34, 0.008, 0.032],
      goldColor: [0.76, 0.44, 0.30],
      labelColor: 'rgb(252,226,214)',
      labelBrand: 'إيسولفي',
      labelName: 'ورد',
      shadowRgb: [130, 18, 48],
    },
  },
  {
    id: 'velvet-musk',
    name: 'مسك المخمل',
    shortName: 'مسك',
    splitRight: 'مـ',
    splitLeft: 'سك',
    subtitle: 'مسك المخمل أو دو بارفان',
    concentration: 'أو دو بارفان · 20%',
    category: 'musk',
    categoryLabel: 'مسك وبودرة',
    shortDescription: 'نقاء حريري يجمع بين المسك الأبيض وخشب الأرز وبودرة السوسن الناعمة لكل يوم.',
    sizes: [
      { ml: 50, label: '50 مل', priceEgp: 1850 },
      { ml: 100, label: '100 مل', priceEgp: 2790 },
    ],
    image: '/src/assets/images/perfume_velvet_musk_1798652042504.jpg',
    longevity: '8–9 ساعات',
    sillage: 'قريب وناعم',
    notes: [
      { title: 'البرغموت الأبيض', body: 'نسمة نظافة مشرقة تفتتح العطر برشاقة.' },
      { title: 'المسك الحريري', body: 'طبقات ناعمة تعانق الجلد دون أي ثقل.' },
      { title: 'بودرة السوسن', body: 'توقيع الدار الهادئ الذي يمنح إحساساً بالترف.' },
      { title: 'خشب الأرز الأبيض', body: 'استقرار خشبي رقيق يدوم لساعات طويلة.' },
    ],
    optics: {
      liquidAbsorb: [0.10, 0.32, 0.85],
      capColor: [0.24, 0.015, 0.075],
      goldColor: [0.70, 0.50, 0.25],
      labelColor: 'rgb(94,11,38)',
      labelBrand: 'إيسولفي',
      labelName: 'مسك',
      shadowRgb: [108, 66, 78],
    },
  },
];

export interface Governorate {
  name: string;
  feeEgp: number;
  eta: string;
}

export const FREE_SHIPPING_THRESHOLD = 3000;

export const EGYPT_GOVERNORATES: Governorate[] = [
  { name: 'القاهرة', feeEgp: 65, eta: 'خلال 24–48 ساعة' },
  { name: 'الجيزة', feeEgp: 65, eta: 'خلال 24–48 ساعة' },
  { name: 'الإسكندرية', feeEgp: 75, eta: 'خلال 2–3 أيام' },
  { name: 'القليوبية', feeEgp: 75, eta: 'خلال 2–3 أيام' },
  { name: 'الدقهلية', feeEgp: 85, eta: 'خلال 2–4 أيام' },
  { name: 'الشرقية', feeEgp: 85, eta: 'خلال 2–4 أيام' },
  { name: 'الغربية', feeEgp: 85, eta: 'خلال 2–4 أيام' },
  { name: 'المنوفية', feeEgp: 85, eta: 'خلال 2–4 أيام' },
  { name: 'البحيرة', feeEgp: 85, eta: 'خلال 3–4 أيام' },
  { name: 'كفر الشيخ', feeEgp: 90, eta: 'خلال 3–4 أيام' },
  { name: 'دمياط', feeEgp: 90, eta: 'خلال 3–4 أيام' },
  { name: 'بورسعيد', feeEgp: 90, eta: 'خلال 2–4 أيام' },
  { name: 'الإسماعيلية', feeEgp: 90, eta: 'خلال 2–4 أيام' },
  { name: 'السويس', feeEgp: 90, eta: 'خلال 2–4 أيام' },
  { name: 'الفيوم', feeEgp: 95, eta: 'خلال 3–4 أيام' },
  { name: 'بني سويف', feeEgp: 95, eta: 'خلال 3–4 أيام' },
  { name: 'المنيا', feeEgp: 105, eta: 'خلال 3–5 أيام' },
  { name: 'أسيوط', feeEgp: 105, eta: 'خلال 3–5 أيام' },
  { name: 'سوهاج', feeEgp: 110, eta: 'خلال 4–5 أيام' },
  { name: 'قنا', feeEgp: 110, eta: 'خلال 4–5 أيام' },
  { name: 'الأقصر', feeEgp: 115, eta: 'خلال 4–6 أيام' },
  { name: 'أسوان', feeEgp: 115, eta: 'خلال 4–6 أيام' },
  { name: 'البحر الأحمر', feeEgp: 115, eta: 'خلال 4–6 أيام' },
  { name: 'مطروح', feeEgp: 115, eta: 'خلال 4–6 أيام' },
  { name: 'جنوب سيناء', feeEgp: 120, eta: 'خلال 4–6 أيام' },
  { name: 'شمال سيناء', feeEgp: 125, eta: 'خلال 5–7 أيام' },
  { name: 'الوادي الجديد', feeEgp: 125, eta: 'خلال 5–7 أيام' },
];

export type PaymentMethodId = 'instapay' | 'wallet' | 'card' | 'fawry' | 'cod';

export interface PaymentMethodDef {
  id: PaymentMethodId;
  title: string;
  subtitle: string;
  badgeText: string;
  feeEgp: number;
}

export const PAYMENT_METHODS: PaymentMethodDef[] = [
  {
    id: 'instapay',
    title: 'إنستا باي (InstaPay)',
    subtitle: 'تحويل فوري بالجنيه المصري بدون رسوم إضافية',
    badgeText: 'فوري ومجاني',
    feeEgp: 0,
  },
  {
    id: 'wallet',
    title: 'المحافظ الإلكترونية',
    subtitle: 'فودافون كاش، أورنج كاش، إتصالات كاش، WE Pay',
    badgeText: 'تحويل سريع',
    feeEgp: 0,
  },
  {
    id: 'card',
    title: 'بطاقة بنكية (فيزا / ماستركارد / ميزة)',
    subtitle: 'دفع إلكتروني آمن بجميع البطاقات المصرية والدولية',
    badgeText: 'ميزة · Visa',
    feeEgp: 0,
  },
  {
    id: 'fawry',
    title: 'فوري باي (Fawry Pay)',
    subtitle: 'ادفع نقداً بالكود المرجعي في أقرب ماكينة فوري خلال 48 ساعة',
    badgeText: 'كود مرجعي',
    feeEgp: 0,
  },
  {
    id: 'cod',
    title: 'الدفع عند الاستلام',
    subtitle: 'ادفع نقداً للمندوب بعد معاينة الطلب في جميع المحافظات',
    badgeText: '+25 ج.م رسوم تحصيل',
    feeEgp: 25,
  },
];

export const PROMO_CODES: Record<string, { type: 'percent' | 'fixed'; value: number; minOrder: number; label: string }> = {
  IRIS10: { type: 'percent', value: 10, minOrder: 0, label: 'خصم 10% على جميع العطور' },
  EGYPT200: { type: 'fixed', value: 200, minOrder: 2500, label: 'خصم 200 ج.م للطلبات فوق 2,500 ج.م' },
};

export function formatEgp(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ج.م`;
}
