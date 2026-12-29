// One dictionary, two complete languages. Every visible string in the product
// resolves through t(); nothing is written inline in a template.
export const LANGS = ['ar', 'en'];
export const DEFAULT_LANG = 'ar';

const D = {
  'nf.title': ['الصفحة مش موجودة', 'Page not found'],
  'nf.sub': ['الرابط ده مش موجود. ارجع للصفحة الرئيسية.', 'That link does not exist. Head back to the home page.'],
  'nf.back': ['الرئيسية', 'Home'],
  'err.title': ['حصلت مشكلة', 'Something went wrong'],
  'err.sub': ['العملية دي ما تمتش. جرّب تاني، ولو المشكلة فضلت كلم الدعم.', 'That did not go through. Try again, and contact support if it keeps happening.'],
  'err.back': ['رجوع للرئيسية', 'Back to home'],
  'err.linked.title': ['السجل ده مرتبط بسجلات تانية', 'That record is still linked to other records'],
  'err.linked.body': ['ما اتحذفش حاجة. السجلات دي لسه بتشير للسجل المطلوب، فاحذفها أو افصلها الأول.', 'Nothing was deleted. These records still point at it, so remove or detach them first.'],
  'err.conflict.title': ['التغيير ده ما ينفعش مع السجلات الموجودة', 'That change conflicts with existing records'],
  'err.conflict.body': ['القيمة دي بتشير لسجل مش موجود. راجع الاختيار وجرّب تاني.', 'A value in that request points at a record that does not exist. Check it and try again.'],
  'fk.order_items': ['سطور طلبات', 'order lines'],
  'fk.cart_items': ['سطور سلة', 'cart items'],
  'fk.reviews': ['تقييمات', 'reviews'],
  'fk.orders': ['طلبات', 'orders'],
  'fk.offers': ['عروض', 'offers'],
  'fk.payments': ['مدفوعات', 'payments'],
  'fk.enrollments': ['تسجيلات', 'enrollments'],
  'fk.lessons': ['دروس', 'lessons'],
  'fk.deals': ['فرص', 'deals'],
  'fk.tasks': ['مهام', 'tasks'],
  'fk.contacts': ['جهات اتصال', 'contacts'],
  'fk.services': ['خدمات', 'services'],
  'fk.projects': ['مشاريع', 'projects'],
  'fk.products': ['منتجات', 'products'],
  'fk.courses': ['كورسات', 'courses'],
  'fk.messages': ['رسائل', 'messages'],
  'fk.disputes': ['نزاعات', 'disputes'],
  'fk.leads': ['عملاء محتملين', 'leads'],
  'fk.clients': ['عملاء', 'clients'],
  'fk.providers': ['محترفون', 'professionals'],
  'fk.students': ['طلاب', 'students'],
  'fk.instructors': ['مدربون', 'instructors'],
  'fk.buyers': ['مشترون', 'buyers'],
  'fk.vendors': ['بائعون', 'vendors'],
  'fk.couriers': ['مناديب', 'couriers'],
  'fk.users': ['مستخدمون', 'users'],
  // ---------------------------------------------------------------- brand & shell
  'del.notfound': ['السجل ده مش موجود', 'That record no longer exists'],
  'del.blocked': ['مش بنحذف {name}: فيه {refs} سجل مرتبط بيه. اوقفيه أو أرشيفيه بدل الحذف.', 'Cannot delete {name}: {refs} records point at it. Suspend or archive it instead.'],
  'brand.name': ['شغل ماركت', 'Sheghl Market'],
  'brand.tag': ['منصة خدمات للمحترفين', 'Professional services platform'],
  'brand.tagline': ['سوق خدمات عربي: انشر مشروعك أو قدّم خدمتك، وتابع التسليم والدفع والتقييم من مكان واحد.', 'An Arabic services marketplace: post a project or offer your service, then follow delivery, payment and reviews in one place.'],
  'lang.switch': ['English', 'عربي'],
  'lang.label': ['اللغة', 'Language'],
  'nav.home': ['الرئيسية', 'Home'],
  'nav.services': ['الخدمات', 'Services'],
  'nav.projects': ['المشاريع', 'Projects'],
  'nav.providers': ['المحترفون', 'Professionals'],
  'nav.login': ['دخول', 'Sign in'],
  'nav.quote': ['اطلب عرضاً', 'Request a quote'],
  'nav.talk': ['تحدث معنا', 'Talk to us'],
  'nav.menu': ['القائمة', 'Menu'],
  'nav.close': ['إغلاق', 'Close'],

  // ---------------------------------------------------------------- landing
  'home.hero.title': ['لاقي المحترف المناسب لشغلك', 'Find the right professional for the work'],
  'home.hero.sub': ['نظام واحد للشركات: اطلب خدمة أو انشر مشروع، واستلم عروض من محترفين موثّقين، وتابع التسليم والدفع والتقييم.', 'One system for companies: order a service or post a project, collect offers from verified professionals, and follow delivery, payment and reviews.'],
  'home.hero.cta1': ['اطلب عرضاً', 'Request a quote'],
  'home.hero.cta2': ['شاهد النظام', 'See the system'],
  'home.proof.verified': ['مقدمو خدمة موثّقون', 'Verified professionals'],
  'home.proof.escrow': ['دفع محفوظ حتى التسليم', 'Payment held until delivery'],
  'home.proof.mobile': ['متابعة من الموبايل', 'Track from mobile'],
  'home.kpi.services': ['خدمة منشورة', 'Published services'],
  'home.kpi.providers': ['مقدم خدمة', 'Professionals'],
  'home.kpi.rating': ['متوسط التقييم', 'Average rating'],
  'home.kpi.orders': ['طلب هذا الشهر', 'Orders this month'],
  'home.cats.title': ['تصفح حسب المجال', 'Browse by category'],
  'home.cats.sub': ['ثلاثة عشر مجالًا، وكل مجال بمحترفين موثّقين وأسعار معلنة.', 'Thirteen categories, each with verified professionals and published prices.'],
  'home.featured.title': ['خدمات جاهزة للطلب', 'Services ready to order'],
  'home.featured.sub': ['أسعار معلنة ومواعيد تسليم واضحة، من غير مفاوضات.', 'Published prices and clear delivery times, with no haggling.'],
  'home.from': ['من', 'From'],
  'home.how.title': ['من نشر الشغل لحد الاستلام', 'From posting the work to taking delivery'],
  'home.how.sub': ['أربع خطوات واضحة، وكل خطوة موثّقة داخل النظام.', 'Four clear steps, each recorded inside the system.'],
  'home.how.1.t': ['انشر مشروعك', 'Post your project'],
  'home.how.1.d': ['اكتب المطلوب والميزانية والميعاد، والعروض توصلك من محترفين موثّقين.', 'Write the scope, budget and deadline; offers arrive from verified professionals.'],
  'home.how.2.t': ['قارن العروض', 'Compare offers'],
  'home.how.2.d': ['كل عرض بسعره ومدته وملاحظاته، وتختار على طول.', 'Every offer carries its price, duration and notes, so you can choose right away.'],
  'home.how.3.t': ['مساحة عمل واحدة', 'One workspace'],
  'home.how.3.d': ['المراحل والملفات والرسايل في مكان واحد للطرفين.', 'Milestones, files and messages in one place for both sides.'],
  'home.how.4.t': ['دفع محفوظ', 'Held payment'],
  'home.how.4.d': ['المبلغ محفوظ لحد ما تستلم وتوافق، وبعدها يتحول للمحترف.', 'Funds are held until you receive and approve the work, then released to the professional.'],
  'home.projects.title': ['مشاريع مفتوحة الآن', 'Projects open now'],
  'home.projects.sub': ['عملاء بينشروا شغلهم وعايزين عروض.', 'Clients posting work and waiting for offers.'],
  'home.projects.budget': ['الميزانية', 'Budget'],
  'home.projects.offers': ['عرض', 'offers'],
  'home.providers.title': ['محترفون على المنصة', 'Professionals on the platform'],
  'home.providers.sub': ['تقييمات حقيقية من شغل منتهي.', 'Real ratings from completed work.'],
  'home.providers.completed': ['مشروع منتهي', 'completed projects'],
  'home.cta.title': ['جاهز تشغّل شغلك على النظام؟', 'Ready to run your work on the system?'],
  'home.cta.sub': ['فريق المنصة يجهّز لك الحساب والصلاحيات، ويستقبل أول طلب في نفس اليوم.', 'Our team sets up your account and permissions, and takes your first order the same day.'],
  'home.cta.btn': ['تحدث معنا', 'Talk to us'],
  'home.cta.btn2': ['دخول', 'Sign in'],
  'home.panel.title': ['حركة المنصة', 'Platform activity'],
  'home.panel.note': ['آخر ١٤ يومًا', 'Last 14 days'],
  'footer.platform': ['المنصة', 'Platform'],
  'footer.support': ['الدعم', 'Support'],
  'footer.pros': ['للمحترفين', 'For professionals'],
  'footer.join': ['انضم كمقدم خدمة', 'Join as a professional'],
  'footer.commission': ['سياسة العمولة', 'Commission policy'],
  'footer.terms': ['شروط الاستخدام', 'Terms of use'],
  'footer.privacy': ['سياسة الخصوصية', 'Privacy policy'],
  'footer.help': ['مركز المساعدة', 'Help centre'],
  'footer.hours': ['مواعيد الدعم', 'Support hours'],
  'footer.rights': ['جميع الحقوق محفوظة', 'All rights reserved'],
  'footer.system': ['نظام تشغيل خدمات متكامل', 'Integrated services operations system'],

  // ---------------------------------------------------------------- login
  'login.title': ['تسجيل الدخول', 'Sign in'],
  'login.sub': ['ادخل بحسابك أو استخدم حسابًا من حسابات العرض.', 'Use your account, or one of the demo accounts.'],
  'login.email': ['البريد الإلكتروني', 'Email'],
  'login.password': ['كلمة المرور', 'Password'],
  'login.submit': ['دخول', 'Sign in'],
  'login.demo': ['حسابات العرض — اضغط للدخول مباشرة', 'Demo accounts — click to sign in'],
  'login.demo.note': ['بيانات العرض للدخول فقط. كل الأسماء والأرقام تجريبية.', 'Demo data for sign-in only. All names and figures are fictional.'],
  'login.bad': ['البريد الإلكتروني أو كلمة المرور غير صحيحة', 'Wrong email or password'],
  'login.head': ['شغلك بيبدأ بعرض واحد', 'Your work starts with one offer'],
  'login.head.sub': ['ثلاث صلاحيات، ونفس النظام على الكمبيوتر والموبايل.', 'Three roles, the same system on desktop and mobile.'],
  'login.role.admin': ['مدير المنصة', 'Platform admin'],
  'login.role.staff': ['فريق التشغيل', 'Operations team'],
  'login.role.provider': ['مقدم خدمة', 'Professional'],
  'login.role.client': ['عميل', 'Client'],
  'login.hint.admin': ['صلاحية كاملة: المحترفون، العمولة، النزاعات، الفريق', 'Full access: professionals, commission, disputes, team'],
  'login.hint.provider': ['تطبيق المحترف: عروض، طلبات، محفظة', 'Professional app: offers, orders, wallet'],
  'login.hint.client': ['تطبيق العميل: طلبات وعروض ودفع', 'Client app: orders, offers, payment'],
  'login.back': ['رجوع للموقع', 'Back to site'],
};

import { APP } from './dict-app.js';
Object.assign(D, APP);

export function t(lang, key, vars) {
  const entry = D[key];
  let out = entry ? (lang === 'en' ? entry[1] : entry[0]) : key;
  if (vars) for (const k of Object.keys(vars)) out = out.split(`{${k}}`).join(String(vars[k]));
  return out;
}

export function translator(lang) {
  const l = LANGS.includes(lang) ? lang : DEFAULT_LANG;
  const fn = (key, vars) => t(l, key, vars);
  fn.lang = l;
  fn.dir = l === 'en' ? 'ltr' : 'rtl';
  fn.other = l === 'en' ? 'ar' : 'en';
  return fn;
}

export function langFromCookie(header = '') {
  for (const part of String(header).split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === 'lang') {
      const v = part.slice(i + 1).trim();
      if (LANGS.includes(v)) return v;
    }
  }
  return null;
}

// The chosen language wins from ?lang=, then the cookie, then Arabic.
export function resolveLang(url, cookieHeader) {
  const q = url.searchParams.get('lang');
  if (q && LANGS.includes(q)) return q;
  return langFromCookie(cookieHeader) || DEFAULT_LANG;
}

// Picks the row's localised field with a safe fallback to the other language.
export function pick(lang, row, field) {
  if (!row) return '';
  const primary = lang === 'en' ? row[`${field}_en`] : row[field];
  const fallback = lang === 'en' ? row[field] : row[`${field}_en`];
  return String(primary || fallback || '');
}
