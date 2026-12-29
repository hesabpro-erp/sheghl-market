import { db, run, one } from './db.js';
import { hashPassword } from './auth.js';
import { isoDay } from './format.js';
import { SCHEMA_VERSION } from './db.js';

function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// [ar name, en name, slug, icon, photo]
const CATEGORIES = [
  ['تصميم وهوية', 'Design & branding', 'design', 'brush', '/img/srv-logo.jpg'],
  ['برمجة وتطوير', 'Development', 'code', 'code', '/img/srv-web.jpg'],
  ['كتابة ومحتوى', 'Writing & content', 'writing', 'pen', '/img/srv-content.jpg'],
  ['صيانة منزلية', 'Home maintenance', 'maintenance', 'wrench', '/img/srv-home.jpg'],
  ['تسويق رقمي', 'Digital marketing', 'marketing', 'chart', '/img/srv-social.jpg'],
  ['تصوير ومونتاج', 'Photo & video', 'media', 'camera', '/img/srv-photo.jpg'],
  ['دروس وتعليم', 'Tutoring', 'tutoring', 'book', '/img/srv-tutoring.jpg'],
  ['محاسبة وضرائب', 'Accounting & tax', 'accounting', 'calc', '/img/srv-accounting.jpg'],
  ['تصميم داخلي', 'Interior design', 'interior', 'home', '/img/srv-interior.jpg'],
  ['ترجمة', 'Translation', 'translation', 'translate', '/img/srv-translation.jpg'],
  ['صوتيات', 'Voice-over', 'voice', 'mic', '/img/srv-voice.jpg'],
  ['إدخال بيانات', 'Data entry', 'data', 'grid', '/img/srv-data.jpg'],
  ['تطبيقات موبايل', 'Mobile apps', 'apps', 'phone', '/img/srv-app.jpg'],
];

// [category, ar title, en title, price, days, photo]
const SERVICE_SEED = [
  [1, 'تصميم لوجو احترافي مع ٣ مقترحات', 'Professional logo design with 3 concepts', 500, 3, '/img/srv-logo.jpg'],
  [2, 'برمجة موقع تعريفي متجاوب', 'Responsive company website build', 4000, 10, '/img/srv-web.jpg'],
  [3, 'كتابة محتوى تسويقي لصفحة الهبوط', 'Landing page marketing copy', 300, 2, '/img/srv-content.jpg'],
  [4, 'صيانة منزلية: سباكة وكهرباء', 'Home maintenance: plumbing and electrical', 200, 1, '/img/srv-home.jpg'],
  [5, 'إدارة سوشيال ميديا لمدة شهر', 'Social media management for a month', 3500, 30, '/img/srv-social.jpg'],
  [6, 'تصوير منتجات لمتجر إلكتروني', 'Product photography for an online store', 1200, 3, '/img/srv-photo.jpg'],
  [6, 'مونتاج فيديو ريلز ٦٠ ثانية', '60-second reels video edit', 800, 3, '/img/srv-video.jpg'],
  [7, 'درس رياضيات خصوصي أونلاين', 'Private online maths lesson', 150, 1, '/img/srv-tutoring.jpg'],
  [8, 'إعداد إقرار ضريبي سنوي', 'Annual tax return preparation', 2500, 5, '/img/srv-accounting.jpg'],
  [9, 'تصميم داخلي لغرفة مع خريطة 3D', 'Interior design for one room with a 3D plan', 3200, 12, '/img/srv-interior.jpg'],
  [10, 'ترجمة عقد أو مستند قانوني', 'Contract or legal document translation', 450, 2, '/img/srv-translation.jpg'],
  [11, 'تعليق صوتي عربي لإعلان', 'Arabic voice-over for a commercial', 700, 2, '/img/srv-voice.jpg'],
  [12, 'إدخال بيانات ١٠٠٠ صف في Excel', 'Data entry: 1,000 rows into Excel', 400, 2, '/img/srv-data.jpg'],
  [13, 'تصميم تطبيق موبايل واجهات كاملة', 'Mobile app UI design, full screens', 5200, 14, '/img/srv-app.jpg'],
];

const FIRST = ['أحمد','محمد','محمود','مصطفى','كريم','عمرو','هاني','شريف','إسلام','طارق','يوسف','سيف','منى','سارة','نورهان','هبة','ياسمين','دعاء','رنا','سلمى','عبد الله','رضوى','خالد','مينا'];
const FIRST_EN = ['Ahmed','Mohamed','Mahmoud','Mostafa','Karim','Amr','Hany','Sherif','Islam','Tarek','Youssef','Seif','Mona','Sara','Nourhan','Heba','Yasmine','Doaa','Rana','Salma','Abdullah','Radwa','Khaled','Mina'];
const LAST = ['سمير','عبد العال','الشريف','فؤاد','حسن','إبراهيم','النجار','سليمان','منصور','العشري','بدوي','رمضان','قنديل','عطية','الدسوقي','شعبان','الزيات','الطحاوي'];
const LAST_EN = ['Samir','Abdel-Aal','El-Sherif','Fouad','Hassan','Ibrahim','El-Naggar','Soliman','Mansour','El-Ashry','Badawy','Ramadan','Kandil','Attia','El-Desouky','Shaaban','El-Zayat','El-Tahawy'];
const CITIES = ['القاهرة','الجيزة','الإسكندرية','المنصورة','أسيوط','طنطا','بورسعيد','الأقصر','الزقازيق','سوهاج'];
const CITIES_EN = ['Cairo','Giza','Alexandria','Mansoura','Assiut','Tanta','Port Said','Luxor','Zagazig','Sohag'];
const TITLES = ['مصمم جرافيك','مطور واجهات','مطور Backend','كاتب محتوى','فني صيانة','أخصائي تسويق','مصور فوتوغرافي','مونتير فيديو','مدرس رياضيات','محاسب قانوني','مصمم داخلي','مترجم','مهندس صوت','مدخل بيانات','مطور تطبيقات'];
const TITLES_EN = ['Graphic designer','Front-end developer','Back-end developer','Content writer','Maintenance technician','Marketing specialist','Photographer','Video editor','Maths tutor','Chartered accountant','Interior designer','Translator','Audio engineer','Data entry specialist','App developer'];

const PROJECTS = [
  [1, 'محتاج لوجو لمطعم جديد على البحر', 'Logo for a new seaside restaurant', 3500],
  [2, 'موقع تعريفي لشركة شحن صغيرة', 'Website for a small shipping company', 12000],
  [3, 'محتوى تسويقي لحملة رمضان', 'Marketing content for a Ramadan campaign', 4000],
  [4, 'إصلاح تسريب حمام وتغيير خلاط', 'Fix a bathroom leak and replace a mixer tap', 900],
  [5, 'إدارة حسابات مطعم لمدة شهرين', 'Run a restaurant social accounts for two months', 9000],
  [6, 'تصوير ٢٠ منتج لمتجر ملابس', 'Photograph 20 products for a clothing store', 4500],
  [7, 'دروس رياضيات لطالب ثانوي أسبوعيًا', 'Weekly maths lessons for a secondary student', 2400],
  [8, 'إقرار ضريبي لشركة صغيرة', 'Tax return for a small company', 3000],
  [9, 'تصميم داخلي لعيادة أسنان', 'Interior design for a dental clinic', 15000],
  [10, 'ترجمة عقد وكالة لشركة أدوية', 'Translate an agency contract for a pharma company', 2600],
  [12, 'إدخال بيانات فواتير ٦ أشهر', 'Enter six months of invoices', 1800],
  [13, 'تطبيق موبايل لحجز مواعيد', 'Mobile app for appointment booking', 45000],
];

const REVIEWS = [
  ['شغل مرتب جدًا والتسليم قبل الميعاد. هطلب تاني.', 'Tidy work, delivered before the deadline. I will order again.'],
  ['فهم المطلوب من أول رسالة، ومحتاجش تعديلات كتير.', 'Understood the brief from the first message, few revisions needed.'],
  ['التعامل محترم والأسعار واضحة من الأول.', 'Professional to deal with and the pricing was clear from the start.'],
  ['الشغل كويس بس التعديلات خدت وقت شوية.', 'Good work, though the revisions took a while.'],
  ['أفضل تجربة تعاملت معاها على المنصة.', 'The best experience I have had on the platform.'],
  ['جودة عالية وسعر مناسب، أنصح بيه.', 'High quality at a fair price, I recommend them.'],
  ['سلم في الميعاد بالظبط ورد على كل استفساراتي.', 'Delivered exactly on time and answered every question.'],
  ['النتيجة أحسن من اللي كنت متوقعها بصراحة.', 'The result was better than I expected.'],
  ['محترف وبيرد بسرعة، شكرًا.', 'Professional and quick to reply.'],
  ['شغل تمام، بس كنت عايز مقترحات أكتر في الأول.', 'Good work, though I wanted more initial concepts.'],
];

const OFFER_NOTES = [
  ['أقدر أبدأ فورًا وأسلم في الميعاد. عندي أعمال مشابهة في نفس المجال.', 'I can start immediately and deliver on time. I have similar work in this field.'],
  ['السعر شامل التعديلات، وبعتلك نماذج من شغلي في الرسايل.', 'The price includes revisions; I sent samples of my work in the messages.'],
  ['ممكن نعمل جلسة قصيرة نحدد فيها التفاصيل قبل ما أبدأ.', 'We can hold a short call to agree the details before I start.'],
  ['خبرة ٦ سنين في نفس النوع، وبضمن التسليم في الميعاد.', 'Six years of experience in this exact work, and I guarantee on-time delivery.'],
];

export function seed() {
  const r = rng(20260506);
  const today = isoDay(0);
  // vary the hour per row: a table where every record was created at 09:00
  // reads as generated data, not as a business day
  let stampSeed = 7;
  const stamp = (d, h) => {
    const hour = h ?? [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19][stampSeed++ % 12];
    const minute = [5, 12, 23, 31, 40, 47, 52][stampSeed % 7];
    return `${d} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;
  };

  db.exec('DELETE FROM disputes; DELETE FROM reviews; DELETE FROM payments; DELETE FROM messages; DELETE FROM offers; DELETE FROM orders; DELETE FROM projects; DELETE FROM services; DELETE FROM providers; DELETE FROM clients; DELETE FROM categories; DELETE FROM users; DELETE FROM settings;');

  const insCat = db.prepare('INSERT INTO categories (id, name, name_en, slug, icon, photo, sort) VALUES (?, ?, ?, ?, ?, ?, ?)');
  CATEGORIES.forEach((c, i) => insCat.run(i + 1, c[0], c[1], c[2], c[3], c[4], i + 1));

  const insProvider = db.prepare('INSERT INTO providers (id, name, name_en, title, title_en, city, city_en, photo, rating, reviews_count, completed, response_minutes, verified, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const insService = db.prepare('INSERT INTO services (provider_id, category_id, title, title_en, description, description_en, price_from, delivery_days, photo, orders_count, rating, featured, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');

  const PROVIDER_COUNT = 840;
  for (let i = 1; i <= PROVIDER_COUNT; i++) {
    const fi = Math.floor(r() * FIRST.length);
    const li = Math.floor(r() * LAST.length);
    const ci = Math.floor(r() * CITIES.length);
    const ti = i % TITLES.length;
    const rating = i === 1 ? 4.8 : Math.round((4.6 + r() * 0.4) * 10) / 10;
    insProvider.run(i, `${FIRST[fi]} ${LAST[li]}`, `${FIRST_EN[fi]} ${LAST_EN[li]}`, TITLES[ti], TITLES_EN[ti], CITIES[ci], CITIES_EN[ci],
      i <= 4 ? `/img/pro-${i}.jpg` : '', rating, 20 + Math.floor(r() * 240), 30 + Math.floor(r() * 300), 15 + Math.floor(r() * 180), 1, `2024-0${1 + (i % 9)}-1${i % 9}`);
  }

  SERVICE_SEED.forEach((s, idx) => {
    const provider = idx < 4 ? idx + 1 : 5 + idx;
    insService.run(provider, s[0], s[1], s[2],
      `${s[1]}. التسليم في ${s[4]} أيام مع تعديلات حسب الاتفاق، والتواصل طول فترة الشغل على المنصة.`,
      `${s[2]}. Delivered in ${s[4]} days with revisions agreed up front; all communication stays on the platform.`,
      s[3], s[4], s[5], 10 + Math.floor(r() * 90), Math.round((4.5 + r() * 0.5) * 10) / 10, 1, stamp(isoDay(-(idx + 4))));
  });

  const TARGET_SERVICES = 3120;
  for (let i = 0; i < TARGET_SERVICES - SERVICE_SEED.length; i++) {
    const catId = (i % CATEGORIES.length) + 1;
    const sameCat = SERVICE_SEED.filter((s) => s[0] === catId);
    const base = sameCat.length ? sameCat[i % sameCat.length] : SERVICE_SEED[i % SERVICE_SEED.length];
    const price = Math.max(80, Math.round((base[3] * (0.6 + r() * 0.9)) / 10) * 10);
    insService.run((i % PROVIDER_COUNT) + 1, catId, base[1], base[2],
      `خدمة ${base[1]} من مقدم خدمة موثّق على شغل ماركت.`,
      `${base[2]} from a verified professional on Sheghl Market.`,
      price, base[4], '', 1 + Math.floor(r() * 120), Math.round((4.3 + r() * 0.7) * 10) / 10, 0, stamp(isoDay(-(i % 60))));
  }

  const insClient = db.prepare('INSERT INTO clients (id, name, name_en, phone, city, city_en, company, company_en, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const clients = [
    ['منى عبد الله', 'Mona Abdallah', '0100 224 5566', 'القاهرة', 'Cairo', 'مطعم بحري', 'Seaside Restaurant'],
    ['طارق شعبان', 'Tarek Shaaban', '0122 331 8899', 'الجيزة', 'Giza', 'شركة النيل للشحن', 'Nile Shipping Co.'],
    ['سلمى فؤاد', 'Salma Fouad', '0111 774 2200', 'الإسكندرية', 'Alexandria', '', ''],
    ['كريم منصور', 'Karim Mansour', '0106 118 4433', 'المنصورة', 'Mansoura', 'متجر لوكس', 'Lux Store'],
    ['هبة الدسوقي', 'Heba El-Desouky', '0127 665 9911', 'أسيوط', 'Assiut', 'عيادة سمايل', 'Smile Clinic'],
    ['عمرو الزيات', 'Amr El-Zayat', '0100 552 7788', 'طنطا', 'Tanta', 'مكتب المحاسبة الحديث', 'Modern Accounting Office'],
    ['رنا العشري', 'Rana El-Ashry', '0115 220 3344', 'القاهرة', 'Cairo', '', ''],
    ['يوسف رمضان', 'Youssef Ramadan', '0128 990 1122', 'بورسعيد', 'Port Said', 'شركة دلتا للأدوية', 'Delta Pharma'],
  ];
  clients.forEach((c, i) => insClient.run(i + 1, c[0], c[1], c[2], c[3], c[4], c[5], c[6], `2025-0${(i % 9) + 1}-12`));

  const insProject = db.prepare('INSERT INTO projects (id, code, client_id, category_id, title, title_en, description, description_en, budget, deadline, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  PROJECTS.forEach((p, i) => {
    const status = i < 4 ? 'open' : i < 7 ? 'in_progress' : 'closed';
    insProject.run(i + 1, `PRJ-${2400 + i}`, (i % clients.length) + 1, p[0], p[1], p[2],
      `${p[1]} — محتاج مقدم خدمة يبدأ قريب، والميزانية قابلة للنقاش لو الشغل يستاهل.`,
      `${p[2]} — looking for a professional who can start soon; the budget is negotiable for the right work.`,
      p[3], isoDay(6 + (i % 12)), status, isoDay(-(i % 9)));
  });

  const insOffer = db.prepare('INSERT INTO offers (id, project_id, provider_id, price, days, note, note_en, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const fresh = [[1, 1, 3400, 5, 0, 'new'], [1, 7, 3200, 6, 1, 'new'], [1, 12, 3650, 4, 2, 'new']];
  let offerId = 1;
  for (const [project, provider, price, days, noteIdx, status] of fresh) {
    insOffer.run(offerId++, project, provider, price, days, OFFER_NOTES[noteIdx][0], OFFER_NOTES[noteIdx][1], status, `${today} 09:20:00`);
  }
  for (let i = 0; i < 46; i++) {
    const projectId = 2 + (i % (PROJECTS.length - 1));
    const status = i < 6 ? 'accepted' : i < 10 ? 'rejected' : 'new';
    const note = OFFER_NOTES[i % OFFER_NOTES.length];
    insOffer.run(offerId++, projectId, 2 + ((i * 3) % 60), 1500 + Math.floor(r() * 12000), 3 + Math.floor(r() * 14), note[0], note[1], status,
      `${today} ${String(8 + (i % 10)).padStart(2, '0')}:${String(10 + (i % 40)).padStart(2, '0')}:00`);
  }

  const insOrder = db.prepare('INSERT INTO orders (id, code, client_id, provider_id, service_id, title, title_en, amount, commission, status, progress, due_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const prov1 = [
    ['تصميم لوجو مطعم بحري', 'Seaside restaurant logo', 1500, 'completed', 100],
    ['هوية بصرية لمتجر لوكس', 'Brand identity for Lux Store', 3273, 'completed', 100],
    ['تصميم بروشور فعالية', 'Event brochure design', 800, 'in_progress', 65],
    ['باقة سوشيال شهر', 'One month social package', 1400, 'in_progress', 30],
  ];
  let orderId = 1;
  for (const [title, titleEn, amount, status, progress] of prov1) {
    insOrder.run(orderId, `SGL-${7100 + orderId}`, 1 + (orderId % 8), 1, 1, title, titleEn, amount, Math.round(amount * 0.12), status, progress,
      isoDay(status === 'completed' ? -3 : 4), `${today} 10:${String(10 + orderId).padStart(2, '0')}:00`);
    orderId++;
  }
  const priceOf = (serviceId) => {
    const svc = one('SELECT price_from FROM services WHERE id = ?', serviceId);
    return svc ? Number(svc.price_from) : 500;
  };
  const orderAmount = (serviceId, i) => {
    const units = 1 + (i % 3);
    return Math.round(priceOf(serviceId) * units * 0.9 + 0) ;
  };
  const TODAY_TOTAL = 132;
  for (let i = 0; i < TODAY_TOTAL - prov1.length; i++) {
    const serviceId = (i % SERVICE_SEED.length) + 1;   // the same index that picks the title
    const amount = orderAmount(serviceId, i);
    const status = i < 46 ? 'in_progress' : i < 96 ? 'completed' : i < 118 ? 'new' : 'cancelled';
    const progress = status === 'completed' ? 100 : status === 'new' ? 0 : 15 + Math.floor(r() * 70);
    const base = SERVICE_SEED[i % SERVICE_SEED.length];
    insOrder.run(orderId, `SGL-${7200 + i}`, (i % clients.length) + 1, 2 + (i % 200), serviceId, base[1], base[2], amount, Math.round(amount * 0.12), status, progress,
      isoDay(2 + (i % 10)), `${today} ${String(8 + (i % 12)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}:00`);
    orderId++;
  }
  for (let d = 1; d <= 13; d++) {
    const count = 70 + Math.floor(r() * 70);
    for (let i = 0; i < count; i++) {
      const serviceId = (i % SERVICE_SEED.length) + 1;   // the same index that picks the title
      const amount = orderAmount(serviceId, i);
      const status = r() > 0.18 ? 'completed' : r() > 0.5 ? 'cancelled' : 'in_progress';
      const base = SERVICE_SEED[i % SERVICE_SEED.length];
      insOrder.run(orderId++, `SGL-H${d}-${i}`, (i % clients.length) + 1, 2 + (i % 400), serviceId, base[1], base[2], amount, Math.round(amount * 0.12), status, status === 'completed' ? 100 : 0,
        `${isoDay(-d + 5)} 12:00:00`, `${isoDay(-d)} ${String(8 + (i % 12)).padStart(2, '0')}:${String((i * 11) % 60).padStart(2, '0')}:00`);
    }
  }

  const insMsg = db.prepare('INSERT INTO messages (order_id, side, body, body_en, created_at) VALUES (?, ?, ?, ?, ?)');
  const threads = [
    [1, [['client', 'أهلًا، محتاج اللوجو يكون بسيط وينفع يتحط على لافتة.', 'Hi, I need the logo to be simple and work on a shop sign.'], ['provider', 'تمام، هبعتلك ٣ مقترحات النهاردة وهنختار أحسنهم.', 'Sure, I will send three concepts today and we pick the best one.'], ['client', 'ماشي، مستني أشوفهم.', 'Great, looking forward to them.']]],
    [2, [['provider', 'الهوية جاهزة، بعتلك الملفات بصيغة PDF و AI.', 'The identity is ready; I sent the files as PDF and AI.'], ['client', 'وصلت، شغل جميل جدًا شكرًا.', 'Got them, lovely work, thank you.']]],
    [3, [['client', 'فاضل إيه في الشغل؟', 'What is left on the work?'], ['provider', 'باقي صفحة الأسعار والتعديلات الأخيرة، هسلم بكرة.', 'The pricing page and the last revisions; I deliver tomorrow.']]],
    [4, [['provider', 'خطة الشهر جاهزة، هنبدأ بمحتوى المنتجات الجديدة.', 'The monthly plan is ready; we start with the new product content.'], ['client', 'تمام، ياريت نتقابل أونلاين نراجع الخطة.', 'Fine, let us meet online to review the plan.']]],
  ];
  for (const [order, msgs] of threads) {
    let minute = 20;
    for (const [side, body, bodyEn] of msgs) {
      insMsg.run(order, side, body, bodyEn, `${today} 11:${String(minute).padStart(2, '0')}:00`);
      minute += 7;
    }
  }

  const insPay = db.prepare('INSERT INTO payments (order_id, method, method_en, amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  const METHODS = [['محفظة', 'Wallet'], ['فوري', 'Fawry'], ['بطاقة', 'Card'], ['فودافون كاش', 'Vodafone Cash']];
  for (let i = 1; i <= 26; i++) {
    const o = one('SELECT amount FROM orders WHERE id = ?', i);
    const m = METHODS[i % METHODS.length];
    insPay.run(i, m[0], m[1], o ? o.amount : 500, i % 7 === 0 ? 'review' : 'paid', `${today} ${String(9 + (i % 9)).padStart(2, '0')}:15:00`);
  }

  const insReview = db.prepare('INSERT INTO reviews (order_id, provider_id, client_id, rating, body, body_en, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
  for (let i = 0; i < 32; i++) {
    const order = one('SELECT provider_id, client_id FROM orders WHERE id = ?', i + 1);
    const rev = REVIEWS[i % REVIEWS.length];
    insReview.run(i + 1, order ? order.provider_id : 2, order ? order.client_id : 1, i % 9 === 0 ? 4 : 5, rev[0], rev[1], `${today} ${String(12 + (i % 8)).padStart(2, '0')}:40:00`);
  }

  const insDispute = db.prepare('INSERT INTO disputes (code, order_id, reason, reason_en, amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const reasons = [
    ['الشغل مش مطابق للمتفق عليه', 'The work does not match what was agreed'],
    ['تأخير في التسليم بدون اتفاق', 'Late delivery with no agreement'],
    ['طلب تعديلات إضافية خارج الاتفاق', 'Extra revisions requested outside the agreement'],
    ['الملفات النهائية لم تُسلَّم', 'Final files were never delivered'],
  ];
  for (let i = 0; i < 6; i++) {
    const reason = reasons[i % reasons.length];
    insDispute.run(`DSP-${1100 + i}`, 3 + i, reason[0], reason[1], 800 + i * 450, i < 2 ? 'open' : i < 4 ? 'review' : 'closed', `${today} ${String(10 + i).padStart(2, '0')}:05:00`);
  }

  const insSetting = db.prepare('INSERT INTO settings (key, value, value_en) VALUES (?, ?, ?)');
  const settings = [
    ['schema_version', SCHEMA_VERSION, SCHEMA_VERSION],
    ['platform_name', 'شغل ماركت', 'Sheghl Market'],
    ['commission_rate', '12', '12'],
    ['payout_min', '500', '500'],
    ['support_phone', '0100 445 2211', '0100 445 2211'],
    ['support_email', 'support@sheghl.app', 'support@sheghl.app'],
    ['support_hours', 'يوميًا من ٩ ص إلى ١٠ م', 'Daily, 9am to 10pm'],
    ['footer_note', 'نظام تشغيل خدمات متكامل.', 'An integrated services operations system.'],
  ];
  for (const [k, v, ve] of settings) insSetting.run(k, v, ve);

  const insUser = db.prepare('INSERT INTO users (name, name_en, email, password_hash, role, job_title, job_title_en, phone, provider_id, client_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  insUser.run('هاني الشريف', 'Hany El-Sherif', 'admin@sheghl.app', hashPassword('admin1234'), 'admin', 'مدير المنصة', 'Platform admin', '0100 445 2211', null, null, stamp(isoDay(-320)));
  insUser.run('أحمد سمير', 'Ahmed Samir', 'provider@sheghl.app', hashPassword('provider1234'), 'provider', 'مقدم خدمة', 'Professional', '0101 220 3344', 1, null, stamp(isoDay(-300)));
  insUser.run('منى عبد الله', 'Mona Abdallah', 'client@sheghl.app', hashPassword('client1234'), 'client', 'عميل', 'Client', '0100 224 5566', null, 1, stamp(isoDay(-280)));
  insUser.run('ندى كمال', 'Nada Kamal', 'staff@sheghl.app', hashPassword('staff1234'), 'staff', 'مسؤول التشغيل', 'Operations lead', '0111 908 2277', null, null, stamp(isoDay(-200)));
  insUser.run('عمر فتحي', 'Omar Fathy', 'omar@sheghl.app', hashPassword('omar12345'), 'staff', 'دعم العملاء', 'Customer support', '0122 445 8890', null, null, stamp(isoDay(-120)));

  return { providers: PROVIDER_COUNT, services: TARGET_SERVICES };
}
