import type { Listing, ListingMode, Condition, ListingStatus, LaptopSpecification, ExchangeRequest } from '../api/types';
import { asset } from '../lib/asset';

/**
 * PREVIEW SAMPLE DATA — used only when no API is connected.
 * These are illustrative marketplace listings (seller-entered content), not AI output.
 * No damage results, price estimates, suitability scores or matches are seeded.
 */

export const ME = { student_id: 'stu_me', display_name: 'Demo Student' };

const SELLERS: Record<string, string> = {
  stu_me: ME.display_name,
  stu_mariam: 'Mariam S.',
  stu_omar: 'Omar K.',
  stu_youssef: 'Youssef A.',
  stu_nour: 'Nour H.',
  stu_salma: 'Salma T.',
  stu_karim: 'Karim E.',
  stu_habiba: 'Habiba M.',
  stu_ziad: 'Ziad F.',
};

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

interface SeedInput {
  id: string;
  seller: keyof typeof SELLERS;
  cat: string;
  type: string;
  title: string;
  desc: string;
  mode: ListingMode;
  price: number | null;
  cond: Condition;
  imgs: string[];
  h: number;
  status?: ListingStatus;
  spec?: Omit<LaptopSpecification, 'listing_id'>;
}

const make = (s: SeedInput): Listing => ({
  listing_id: s.id,
  seller_id: s.seller,
  category_id: s.cat,
  title: s.title,
  description: s.desc,
  item_type: s.type,
  listing_mode: s.mode,
  price_amount: s.mode === 'sale' ? s.price : null,
  currency: s.mode === 'sale' ? 'EGP' : null,
  condition: s.cond,
  status: s.status ?? 'active',
  created_at: hoursAgo(s.h),
  updated_at: hoursAgo(Math.max(0, s.h - 1)),
  images: s.imgs.map((src, i) => ({
    image_id: `${s.id}_img${i + 1}`,
    listing_id: s.id,
    storage_key_or_url: src,
    display_order: i,
    uploaded_at: hoursAgo(s.h),
  })),
  laptop_spec: s.spec ? { listing_id: s.id, ...s.spec } : null,
  seller: { student_id: s.seller, display_name: SELLERS[s.seller] },
});

export const SEED_LISTINGS: Listing[] = [
  make({
    id: 'lst_101', seller: 'stu_mariam', cat: 'cat_laptops', type: 'laptop',
    title: 'MacBook Air M1 13" — 8GB / 256GB',
    desc: 'Used for two years of architecture studio. Battery holds a full lecture day. Comes with original charger and a sleeve. Small mark on the lid corner.',
    mode: 'sale', price: 28500, cond: 'like_new', imgs: [asset('/img/laptop-silver.jpg'), asset('/img/laptop-topdown.jpg')], h: 3,
    spec: { cpu: 'Apple M1 (8-core)', ram_gb: 8, gpu: 'Apple M1 7-core GPU (integrated)', storage_type: 'SSD', storage_gb: 256, age_months: 36, condition_details: 'Light wear on the lid corner; keyboard and screen clean.' },
  }),
  make({
    id: 'lst_102', seller: 'stu_omar', cat: 'cat_laptops', type: 'laptop',
    title: 'Dell Latitude 7490 — i5 8th gen, 16GB RAM',
    desc: 'Business laptop, very solid keyboard. Upgraded to 16GB RAM and a 512GB SSD last year. Great for coding and office work.',
    mode: 'sale', price: 14000, cond: 'good', imgs: [asset('/img/laptop-dell.jpg')], h: 9, status: 'reserved',
    spec: { cpu: 'Intel Core i5-8350U', ram_gb: 16, gpu: 'Intel UHD 620 (integrated)', storage_type: 'SSD', storage_gb: 512, age_months: 60, condition_details: 'Normal palm-rest wear.' },
  }),
  make({
    id: 'lst_103', seller: 'stu_youssef', cat: 'cat_laptops', type: 'laptop',
    title: 'لابتوب جيمنج RTX 3060 — رامات 16 جيجا',
    desc: 'لابتوب جيمنج استعمال سنتين ونص، مناسب للرندر والبرمجة والألعاب. بطارية كويسة ومعاه الشاحن الأصلي. فيه خدش بسيط جنب التاتش باد.',
    mode: 'sale', price: 38000, cond: 'good', imgs: [asset('/img/laptop-wave.jpg'), asset('/img/laptop-rgb.jpg')], h: 20,
    spec: { cpu: 'Intel Core i7-11800H', ram_gb: 16, gpu: 'NVIDIA GeForce RTX 3060 6GB', storage_type: 'SSD', storage_gb: 1024, age_months: 30, condition_details: 'خدش بسيط جنب التاتش باد' },
  }),
  make({
    id: 'lst_104', seller: 'stu_nour', cat: 'cat_laptops', type: 'laptop',
    title: 'MacBook Pro 13" (2019) — swap for an iPad + pencil',
    desc: 'I mostly take handwritten notes now, so I would rather swap this for an iPad with a stylus. Battery service recommended soon.',
    mode: 'exchange', price: null, cond: 'fair', imgs: [asset('/img/laptop-desk-white.jpg')], h: 30,
    spec: { cpu: 'Intel Core i5 (8th gen, quad-core)', ram_gb: 8, gpu: 'Intel Iris Plus 645 (integrated)', storage_type: 'SSD', storage_gb: 128, age_months: 70, condition_details: 'Battery health reported by macOS: service recommended.' },
  }),
  make({
    id: 'lst_105', seller: 'stu_me', cat: 'cat_laptops', type: 'laptop',
    title: 'Lenovo ThinkPad T480 — perfect first coding laptop',
    desc: 'Reliable ThinkPad with the legendary keyboard. Two batteries (internal + external). Runs VS Code, Docker and Android Studio fine.',
    mode: 'sale', price: 11500, cond: 'good', imgs: [asset('/img/laptop-wood.jpg')], h: 44,
    spec: { cpu: 'Intel Core i5-8350U', ram_gb: 16, gpu: 'Intel UHD 620 (integrated)', storage_type: 'SSD', storage_gb: 256, age_months: 66, condition_details: 'Some shine on the keys.' },
  }),
  make({
    id: 'lst_106', seller: 'stu_salma', cat: 'cat_laptops', type: 'laptop',
    title: 'HP Pavilion 15 — screen has a visible scratch (see photos)',
    desc: 'Works perfectly, but there is a thin scratch on the display that you notice on dark backgrounds. Priced with that in mind.',
    mode: 'sale', price: 9000, cond: 'fair', imgs: [asset('/img/laptop-cafe.jpg')], h: 52,
    spec: { cpu: 'Intel Core i5-1035G1', ram_gb: 8, gpu: 'NVIDIA GeForce MX250 2GB', storage_type: 'SSD', storage_gb: 512, age_months: 48, condition_details: 'Thin scratch on display.' },
  }),
  make({
    id: 'lst_107', seller: 'stu_karim', cat: 'cat_laptops', type: 'laptop',
    title: 'Basic study laptop (Core i3, 4GB) — free for a first-year',
    desc: 'Slow but honest: fine for Word, PDFs and Zoom. I would love it to go to someone who does not have a laptop yet.',
    mode: 'donation', price: null, cond: 'fair', imgs: [asset('/img/laptop-gradient.jpg')], h: 70,
    spec: { cpu: 'Intel Core i3-7020U', ram_gb: 4, gpu: 'Intel HD 620 (integrated)', storage_type: 'HDD', storage_gb: 500, age_months: 96, condition_details: 'Hinge slightly loose.' },
  }),
  make({
    id: 'lst_201', seller: 'stu_habiba', cat: 'cat_books', type: 'book',
    title: 'Calculus: Early Transcendentals (8th ed.)',
    desc: 'Some pencil notes in chapters 2–5, otherwise clean. Used for Math 101 and 102.',
    mode: 'sale', price: 650, cond: 'good', imgs: [asset('/img/books-stack.jpg')], h: 5,
  }),
  make({
    id: 'lst_202', seller: 'stu_ziad', cat: 'cat_books', type: 'book bundle',
    title: 'كتب فيزياء وكيمياء سنة أولى هندسة (٥ كتب)',
    desc: 'كتب الترم الأول والتاني لسنة أولى هندسة، حالتها كويسة وفيها شوية ملاحظات بالقلم الرصاص. ببلاش لأي حد محتاجها.',
    mode: 'donation', price: null, cond: 'good', imgs: [asset('/img/books-row.jpg')], h: 14,
  }),
  make({
    id: 'lst_203', seller: 'stu_mariam', cat: 'cat_books', type: 'book bundle',
    title: 'Business & startup reading bundle (6 books)',
    desc: 'Entrepreneurship course reading list. Happy to swap for data-structures or algorithms books.',
    mode: 'exchange', price: null, cond: 'like_new', imgs: [asset('/img/books-startup.jpg')], h: 26,
  }),
  make({
    id: 'lst_204', seller: 'stu_salma', cat: 'cat_books', type: 'book',
    title: 'Anatomy notes + atlas (Medicine, year 2)',
    desc: 'Colour-coded summaries plus a used atlas. Covers upper limb, thorax and abdomen.',
    mode: 'sale', price: 400, cond: 'good', imgs: [asset('/img/book-open.jpg')], h: 60,
  }),
  make({
    id: 'lst_301', seller: 'stu_me', cat: 'cat_calculators', type: 'scientific calculator',
    title: 'Casio fx-991ES Plus — exam approved',
    desc: 'Works perfectly, new battery. Allowed in most engineering exams (check with your faculty).',
    mode: 'sale', price: 550, cond: 'like_new', imgs: [asset('/img/calc-scientific.jpg')], h: 8,
  }),
  make({
    id: 'lst_302', seller: 'stu_nour', cat: 'cat_calculators', type: 'calculator',
    title: 'آلة حاسبة بسيطة — مناسبة لمواد المحاسبة',
    desc: 'آلة حاسبة كبيرة وأزرارها مريحة، شغالة كويس. هدية لأي طالب تجارة.',
    mode: 'donation', price: null, cond: 'good', imgs: [asset('/img/calc-white.jpg')], h: 38,
  }),
  make({
    id: 'lst_401', seller: 'stu_youssef', cat: 'cat_lab', type: 'microscope',
    title: 'Student microscope (40x–1000x) with slides',
    desc: 'Compound microscope with LED light, three objectives and a box of prepared slides.',
    mode: 'sale', price: 3200, cond: 'good', imgs: [asset('/img/lab-microscopes.jpg')], h: 18,
  }),
  make({
    id: 'lst_402', seller: 'stu_me', cat: 'cat_lab', type: 'anatomy model',
    title: 'Heart anatomy model — removable parts',
    desc: 'Life-size heart model, opens into 4 parts. Swapping for a lab coat + goggles set.',
    mode: 'exchange', price: null, cond: 'like_new', imgs: [asset('/img/lab-heart.jpg')], h: 33,
  }),
  make({
    id: 'lst_403', seller: 'stu_habiba', cat: 'cat_lab', type: 'glassware',
    title: 'Lab glassware set — beakers, flasks, cylinders',
    desc: 'Borosilicate set used for one semester of general chemistry. Everything washed and boxed.',
    mode: 'sale', price: 450, cond: 'good', imgs: [asset('/img/lab-glass.jpg')], h: 75,
  }),
  make({
    id: 'lst_501', seller: 'stu_karim', cat: 'cat_engineering', type: 'electronics kit',
    title: 'Arduino Uno starter kit + 20 sensors',
    desc: 'Uno board, breadboard, jumper wires, servo, ultrasonic, temperature and IR sensors. Perfect for embedded-systems labs.',
    mode: 'sale', price: 900, cond: 'like_new', imgs: [asset('/img/eng-arduino.jpg'), asset('/img/eng-circuit.jpg')], h: 11,
  }),
  make({
    id: 'lst_502', seller: 'stu_omar', cat: 'cat_engineering', type: 'power tool',
    title: 'شنيور لاسلكي لمشاريع التخرج + بطاريتين',
    desc: 'دريل لاسلكي استخدمته في مشروع التخرج، معاه بطاريتين وشاحن وطقم بنط.',
    mode: 'sale', price: 1800, cond: 'good', imgs: [asset('/img/eng-drill.jpg')], h: 48,
  }),
  make({
    id: 'lst_503', seller: 'stu_ziad', cat: 'cat_engineering', type: 'drafting set',
    title: 'Drafting set: T-square, compass, scales',
    desc: 'Everything you need for Engineering Drawing 1. Free — just pick it up from the faculty.',
    mode: 'donation', price: null, cond: 'fair', imgs: [asset('/img/eng-drafting.jpg')], h: 90,
  }),
  make({
    id: 'lst_601', seller: 'stu_habiba', cat: 'cat_accessories', type: 'headphones',
    title: 'Over-ear headphones — great for library focus',
    desc: 'Comfortable, folds flat, 3.5mm + Bluetooth. Ear pads replaced in September.',
    mode: 'sale', price: 1200, cond: 'good', imgs: [asset('/img/acc-headphones.jpg')], h: 16,
  }),
  make({
    id: 'lst_602', seller: 'stu_salma', cat: 'cat_accessories', type: 'backpack',
    title: 'Laptop backpack 15.6" — water resistant',
    desc: 'Padded laptop sleeve, lots of pockets. Graduating, so it needs a new owner.',
    mode: 'donation', price: null, cond: 'good', imgs: [asset('/img/acc-backpack.jpg')], h: 22,
  }),
  make({
    id: 'lst_603', seller: 'stu_ziad', cat: 'cat_accessories', type: 'mouse',
    title: 'Wireless mouse (white) — swap for a keyboard',
    desc: 'Silent clicks, USB receiver included. Looking to swap for a compact keyboard.',
    mode: 'exchange', price: null, cond: 'like_new', imgs: [asset('/img/acc-mouse.jpg')], h: 40,
  }),
  make({
    id: 'lst_604', seller: 'stu_nour', cat: 'cat_laptops', type: 'tablet',
    title: 'iPad (9th gen) 64GB — note-taking machine',
    desc: 'Screen protector since day one. Comes with a case. Stylus not included.',
    mode: 'sale', price: 9500, cond: 'good', imgs: [asset('/img/acc-ipad.jpg')], h: 28,
  }),
  make({
    id: 'lst_701', seller: 'stu_mariam', cat: 'cat_supplies', type: 'stationery',
    title: 'Pencil case full of markers & fineliners',
    desc: 'Architecture studio leftovers: markers, fineliners, highlighters. Some are half used.',
    mode: 'donation', price: null, cond: 'good', imgs: [asset('/img/sup-pencilcase.jpg')], h: 6,
  }),
  make({
    id: 'lst_702', seller: 'stu_karim', cat: 'cat_supplies', type: 'notebooks',
    title: 'Unused A4 notebooks (pack of 5)',
    desc: 'Bought too many. 100 pages each, squared paper.',
    mode: 'sale', price: 120, cond: 'new', imgs: [asset('/img/sup-blank.jpg')], h: 55,
  }),
  make({
    id: 'lst_703', seller: 'stu_omar', cat: 'cat_supplies', type: 'stationery',
    title: 'ورق ملاحظات لاصق — باكو كبير',
    desc: 'باكو ورق ملاحظات لاصق جديد، مناسب للمذاكرة والمراجعة.',
    mode: 'donation', price: null, cond: 'new', imgs: [asset('/img/sup-sticky.jpg')], h: 64,
  }),
];

/** One sample exchange request owned by the demo student (no matches are seeded). */
export const SEED_MY_EXCHANGE_REQUESTS: ExchangeRequest[] = [
  {
    exchange_request_id: 'xr_seed_1',
    student_id: ME.student_id,
    offered_item_description: 'Heart anatomy model (removable parts)',
    needed_item_description: 'Lab coat + safety goggles (size M)',
    category_id: 'cat_lab',
    condition: 'like_new',
    status: 'active',
    created_at: hoursAgo(33),
  },
];
