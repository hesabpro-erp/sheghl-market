import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { one, all, run, getSetting, isSeeded, resetData } from './src/db.js';
import { seed } from './src/seed.js';
import { verifyPassword, hashPassword, signSession, readSession } from './src/auth.js';
import * as q from './src/queries.js';
import { translator, resolveLang, pick, LANGS } from './src/i18n.js';
import { esc, confirmPage, pager } from './src/ui.js';
import { landingPage } from './src/views/landing.js';
import { errorPage } from './src/views/error.js';
import { refsFor } from './src/constraints.js';
import { loginPage } from './src/views/login.js';
import * as app from './src/views/app.js';
import { providerAppPage, clientAppPage } from './src/views/mobile.js';
import { nowInstant } from './src/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3300);

if (!isSeeded()) {
  resetData();
  seed();
  console.log('seeded demo database');
}

const MIME = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8' };

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie || '').sg_session;
  const session = readSession(token);
  if (!session) return null;
  return one('SELECT * FROM users WHERE id = ?', session.uid) || null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => resolve(new URLSearchParams(raw)));
    req.on('error', reject);
  });
}

function sendHtml(res, html, status = 200) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}
function redirect(res, location, headers = {}) {
  res.writeHead(302, { Location: location, ...headers });
  res.end();
}
function flashUrl(base, key, params = {}) {
  const search = new URLSearchParams({ msg: key });
  for (const [k, v] of Object.entries(params)) search.set(k, v);
  return `${base}?${search.toString()}`;
}
function serveStatic(res, pathname) {
  const file = path.join(PUBLIC_DIR, pathname.replace(/^\/+/, ''));
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
  const body = fs.readFileSync(file);
  const ext = path.extname(file);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': ext === '.woff2' ? 'public, max-age=31536000, immutable' : 'no-cache', 'Content-Length': body.length });
  res.end(body);
  return true;
}

const ROLE_HOME = { admin: '/app', staff: '/app', provider: '/m/provider', client: '/m/client' };
function homeFor(user) {
  if (!user) return '/login';
  return ROLE_HOME[user.role] || '/login';
}
// The one place that decides whether a request may proceed. Every guarded route
// calls this: no route checks a session on its own, so a new route cannot ship
// with a weaker check than its neighbours.
function allow(res, user, roles, pathname) {
  if (!user) { redirect(res, `/login?next=${encodeURIComponent(pathname)}`); return false; }
  if (roles && !roles.includes(user.role)) { redirect(res, homeFor(user)); return false; }
  return true;
}
function setSession(user) {
  const token = signSession({ uid: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
  return `sg_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`;
}
function langCookie(lang) {
  return `lang=${lang}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 365}`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  const lang = resolveLang(url, req.headers.cookie || '');
  const t = translator(lang);
  const dir = t.dir;

  // switching language writes the cookie and returns to the same page
  if (url.searchParams.has('lang')) {
    const clean = new URL(url.toString());
    clean.searchParams.delete('lang');
    return redirect(res, encodeURI(clean.pathname + (clean.search || '')), { 'Set-Cookie': langCookie(lang) });
  }

  if (pathname === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, services: one('SELECT count(*) AS n FROM services').n }));
    return;
  }
  if (serveStatic(res, pathname)) return;

  const user = currentUser(req);
  const msg = url.searchParams.get('msg') || '';
  const errKey = url.searchParams.get('err') || '';
  const flash = msg ? t(msg, { name: url.searchParams.get('name') || '' }) : '';
  const error = errKey ? t(errKey) : '';

  try {
    if (pathname === '/' && req.method === 'GET') {
      sendHtml(res, landingPage({
        t, lang, dir, path: pathname,
        kpis: q.kpis(),
        series: q.dailySeries(14),
        featured: q.featuredServices(4),
        categories: q.categories(),
        projects: q.projects({ status: 'open' }).slice(0, 5),
        providers: q.providerTable(5),
      }));
      return;
    }

    if (pathname === '/login' && req.method === 'GET') {
      if (user) return redirect(res, homeFor(user));
      sendHtml(res, loginPage({ t, lang, dir, path: pathname, kpis: q.kpis() }));
      return;
    }

    if (pathname === '/login' && req.method === 'POST') {
      const body = await readBody(req);
      const email = String(body.get('email') || '').trim().toLowerCase();
      const password = String(body.get('password') || '');
      const found = one('SELECT * FROM users WHERE lower(email) = ?', email);
      if (!found || !verifyPassword(password, found.password_hash)) {
        sendHtml(res, loginPage({ t, lang, dir, path: pathname, kpis: q.kpis(), error: t('login.bad'), email }), 401);
        return;
      }
      const next = url.searchParams.get('next') || '';
      redirect(res, next.startsWith('/') && !next.startsWith('//') ? next : homeFor(found), { 'Set-Cookie': setSession(found) });
      return;
    }

    if (pathname.startsWith('/login/demo/') && req.method === 'GET') {
      const role = pathname.split('/').pop();
      const mail = { admin: 'admin@sheghl.app', staff: 'staff@sheghl.app', provider: 'provider@sheghl.app', client: 'client@sheghl.app' }[role];
      const found = mail ? one('SELECT * FROM users WHERE email = ?', mail) : null;
      if (!found) return redirect(res, '/login');
      const next = url.searchParams.get('next') || '';
      const target = next.startsWith('/') && !next.startsWith('//') ? next : homeFor(found);
      return redirect(res, encodeURI(target), { 'Set-Cookie': setSession(found) });
    }

    if (pathname === '/logout') {
      return redirect(res, '/login', { 'Set-Cookie': 'sg_session=; Path=/; Max-Age=0' });
    }

    if (pathname === '/m/provider' || pathname === '/m/customer' || pathname === '/m/client') {
      const isProviderApp = pathname === '/m/provider';
      if (!allow(res, user, isProviderApp ? ['admin', 'provider'] : ['admin', 'client'], pathname)) return;
      const provider = user.provider_id ? q.providerProfile(user.provider_id) : q.providerProfile(1);
      const client = user.client_id ? one('SELECT * FROM clients WHERE id = ?', user.client_id) : one('SELECT * FROM clients WHERE id = 1');
      if (isProviderApp) {
        sendHtml(res, providerAppPage({ t, lang, dir, path: pathname, provider, orders: q.providerOrders(provider.id, 6), projects: q.projects({ status: 'open' }).slice(0, 4), wallet: q.wallet(provider.id), offers: q.offers().slice(0, 3), loggedIn: Boolean(user) }));
      } else {
        const projects = q.clientProjects(client.id);
        sendHtml(res, clientAppPage({ t, lang, dir, path: pathname, client, projects, offers: projects.length ? q.offersForProject(projects[0].id) : [], orders: q.clientOrders(client.id, 3), loggedIn: Boolean(user) }));
      }
      return;
    }

    if (pathname === '/app' || pathname.startsWith('/app/')) {
      if (!allow(res, user, ['admin', 'staff'], pathname)) return;
      const adminOnly = pathname === '/app/settings' || pathname.startsWith('/app/team');
      if (adminOnly && user.role !== 'admin') return redirect(res, '/app?err=' + encodeURIComponent('team.err.role'));
      const base = { t, lang, dir, user, path: req.url, flash, error };

      if (pathname === '/app') {
        sendHtml(res, app.dashboardPage({ ...base, kpis: q.kpis(), series: q.dailySeries(14), recent: q.recentActivity(6), statuses: q.orderStatusMix(), projects: q.projects({ status: 'open' }).slice(0, 5) }));
        return;
      }

      if (pathname === '/app/services' && req.method === 'GET') {
        // A filter that arrives as something unparseable matches nothing; it must not
        // quietly drop itself and show the whole list.
        const rawCat = url.searchParams.get('cat');
        const cat = rawCat === null || rawCat === '' ? 0 : Number(rawCat);
        const qq = url.searchParams.get('q') || '';
        const pageSize = 60;
        const total = q.countServices({ cat, q: qq });
        const pages = Math.max(1, Math.ceil(total / pageSize));
        const page = Math.min(Math.max(1, Number(url.searchParams.get('page') || 1) || 1), pages);
        const items = q.serviceList({ cat, q: qq, limit: pageSize, offset: (page - 1) * pageSize });
        const problem = q.filterProblem({ category: cat });
        sendHtml(res, app.servicesPage({ ...base, items, categories: q.serviceCategories(), cat, q: qq,
          total,
          pagerHtml: pager({ t, path: req.url, page, pageSize, total }),
          error: problem ? t('filter.unknown', { value: String(rawCat) }) : error }));
        return;
      }

      if (pathname === '/app/services/new' && req.method === 'GET') {
        sendHtml(res, app.serviceFormPage({ ...base, categories: q.serviceCategories(), providers: q.providerOptions() }));
        return;
      }

      if (pathname === '/app/services' && req.method === 'POST') {
        const body = await readBody(req);
        const values = {
          title: String(body.get('title') || '').trim(),
          title_en: String(body.get('title_en') || '').trim(),
          category_id: Number(body.get('category_id') || 1),
          provider_id: Number(body.get('provider_id') || 1),
          price_from: Number(body.get('price_from') || 0),
          delivery_days: Number(body.get('delivery_days') || 0),
          description: String(body.get('description') || '').trim(),
        };
        let errKey = '';
        if (!values.title) errKey = 'svc.err.name';
        else if (!(values.price_from > 0)) errKey = 'svc.err.price';
        else if (!(values.delivery_days > 0)) errKey = 'svc.err.days';
        if (errKey) {
          sendHtml(res, app.serviceFormPage({ ...base, categories: q.serviceCategories(), providers: q.providerOptions(), values, error: t(errKey) }), 400);
          return;
        }
        q.createService({
          providerId: values.provider_id,
          categoryId: values.category_id,
          title: values.title,
          titleEn: values.title_en,
          description: values.description,
          descriptionEn: '',
          price: values.price_from,
          days: values.delivery_days,
          photo: '',
        });
        return redirect(res, flashUrl('/app/services', 'svc.added', { name: values.title }));
      }

      const delMatch = pathname.match(/^\/app\/services\/(\d+)\/delete$/);
      if (delMatch) {
        const service = q.serviceById(Number(delMatch[1]));
        if (!service) return redirect(res, `/app/services?err=` + encodeURIComponent(t('del.notfound')));
        if (req.method === 'GET') {
          sendHtml(res, confirmPage({ t, lang, dir, title: t('svc.title'), name: pick(lang, service, 'title'), action: pathname, backHref: '/app/services' }));
          return;
        }
        if (req.method === 'POST') {
          const del = q.deleteService(service.id);
          if (!del.ok) return redirect(res, `/app/services?err=` + encodeURIComponent(t('del.blocked', { name: pick(lang, service, 'title'), refs: String(del.refs) })));
          return redirect(res, flashUrl('/app/services', 'svc.deleted', { name: pick(lang, service, 'title') }));
        }
      }

      const svcMatch = pathname.match(/^\/app\/service\/(\d+)$/);
      if (svcMatch) {
        const detail = q.serviceDetail(Number(svcMatch[1]));
        if (!detail) return sendHtml(res, `<p>${esc(t('svc.detail.notfound'))}</p>`, 404);
        sendHtml(res, app.servicePage({ ...base, ...detail }));
        return;
      }

      if (pathname === '/app/projects') {
        sendHtml(res, app.projectsPage({ ...base, rows: q.projects() }));
        return;
      }
      if (pathname === '/app/offers') {
        const accept = pathname.match(/^\/app\/offers\/(\d+)\/accept$/);
        if (req.method === 'POST') {
          const id = Number(pathname.split('/')[3]);
          run("UPDATE offers SET status = 'accepted' WHERE id = ?", id);
          return redirect(res, flashUrl('/app/offers', 'off.accepted'));
        }
        const pageSize = 40;
        const total = q.countOffers();
        const pages = Math.max(1, Math.ceil(total / pageSize));
        const page = Math.min(Math.max(1, Number(url.searchParams.get('page') || 1) || 1), pages);
        sendHtml(res, app.offersPage({ ...base, rows: q.offers({ limit: pageSize, offset: (page - 1) * pageSize }), total, pagerHtml: pager({ t, path: req.url, page, pageSize, total }) }));
        return;
      }
      if (pathname === '/app/workspace') {
        const pageSize = 12;
        const total = q.countOrdersFor(0);
        const pages = Math.max(1, Math.ceil(total / pageSize));
        const page = Math.min(Math.max(1, Number(url.searchParams.get('page') || 1) || 1), pages);
        sendHtml(res, app.workspacePage({ ...base, rows: q.ordersFor(0, pageSize, (page - 1) * pageSize), total, pagerHtml: pager({ t, path: req.url, page, pageSize, total }) }));
        return;
      }
      if (pathname === '/app/chat') {
        if (req.method === 'POST') {
          const body = await readBody(req);
          const orderId = Number(body.get('order_id') || 0);
          const text = String(body.get('body') || '').trim();
          if (orderId && text) {
            run('INSERT INTO messages (order_id, side, body, body_en, created_at) VALUES (?, ?, ?, ?, ?)', orderId, user.role === 'provider' ? 'provider' : 'client', text, '', nowInstant());
          }
          return redirect(res, flashUrl(`/app/chat?order=${orderId}`, 'chat.sent'));
        }
        const threads = q.threads();
        const orderId = Number(url.searchParams.get('order') || (threads[0] ? threads[0].order_id : 0));
        sendHtml(res, app.chatPage({ ...base, rows: threads, orderId, messages: orderId ? q.messagesFor(orderId) : [] }));
        return;
      }
      if (pathname === '/app/payments') {
        const pageSize = 20;
        const count = q.countPayments();
        const pages = Math.max(1, Math.ceil(count / pageSize));
        const page = Math.min(Math.max(1, Number(url.searchParams.get('page') || 1) || 1), pages);
        const rows = q.payments(pageSize, (page - 1) * pageSize);
        sendHtml(res, app.paymentsPage({ ...base, rows, mix: q.paymentMix(), total: rows.reduce((s, r) => s + Number(r.amount), 0), count, pagerHtml: pager({ t, path: req.url, page, pageSize, total: count }) }));
        return;
      }
      if (pathname === '/app/wallet') {
        const providerId = user.provider_id || 1;
        sendHtml(res, app.walletPage({ ...base, w: q.wallet(providerId), rows: q.ordersFor(providerId, 12), rate: getSetting('commission_rate', '12'), total: q.countOrdersFor(providerId) }));
        return;
      }
      if (pathname === '/app/reviews') {
        const pageSize = 20;
        const total = q.countReviews();
        const pages = Math.max(1, Math.ceil(total / pageSize));
        const page = Math.min(Math.max(1, Number(url.searchParams.get('page') || 1) || 1), pages);
        const rows = q.reviews(pageSize, (page - 1) * pageSize);
        sendHtml(res, app.reviewsPage({ ...base, rows, mix: q.ratingMix(), avg: one('SELECT round(avg(rating),2) AS r FROM reviews').r, total, pagerHtml: pager({ t, path: req.url, page, pageSize, total }) }));
        return;
      }
      if (pathname === '/app/disputes') {
        sendHtml(res, app.disputesPage({ ...base, rows: q.disputes() }));
        return;
      }

      if (pathname === '/app/team' && req.method === 'GET') {
        sendHtml(res, app.teamPage({ ...base, rows: q.teamMembers() }));
        return;
      }
      if (pathname === '/app/team/new' && req.method === 'GET') {
        sendHtml(res, app.teamFormPage({ ...base }));
        return;
      }
      if (pathname === '/app/team' && req.method === 'POST') {
        const body = await readBody(req);
        const values = {
          name: String(body.get('name') || '').trim(),
          name_en: String(body.get('name_en') || '').trim(),
          email: String(body.get('email') || '').trim().toLowerCase(),
          password: String(body.get('password') || ''),
          role: String(body.get('role') || 'staff'),
          phone: String(body.get('phone') || '').trim(),
        };
        let errKey = '';
        if (!values.name) errKey = 'team.err.name';
        else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email)) errKey = 'team.err.email';
        else if (q.emailTaken(values.email)) errKey = 'team.err.email.taken';
        else if (values.password.length < 8) errKey = 'team.err.password';
        else if (!['admin', 'staff'].includes(values.role)) errKey = 'team.err.role';
        if (errKey) {
          sendHtml(res, app.teamFormPage({ ...base, values, error: t(errKey) }), 400);
          return;
        }
        q.createStaff({ ...values, nameEn: values.name_en, passwordHash: hashPassword(values.password), jobTitle: values.role === 'admin' ? 'مدير' : 'تشغيل', jobTitleEn: values.role === 'admin' ? 'Admin' : 'Operations' });
        return redirect(res, flashUrl('/app/team', 'team.added', { name: values.name }));
      }

      const teamDel = pathname.match(/^\/app\/team\/(\d+)\/delete$/);
      if (teamDel) {
        const target = q.userById(Number(teamDel[1]));
        if (!target) return redirect(res, '/app/team');
        let blockKey = '';
        if (Number(target.id) === Number(user.id)) blockKey = 'team.err.self';
        else if (target.role === 'admin' && q.adminCount() <= 1) blockKey = 'team.err.last';
        if (blockKey) return redirect(res, '/app/team?err=' + encodeURIComponent(blockKey));
        if (req.method === 'GET') {
          sendHtml(res, confirmPage({ t, lang, dir, title: t('team.title'), name: pick(lang, target, 'name'), action: pathname, backHref: '/app/team' }));
          return;
        }
        if (req.method === 'POST') {
          q.deleteStaff(target.id);
          return redirect(res, flashUrl('/app/team', 'team.deleted', { name: pick(lang, target, 'name') }));
        }
      }

      if (pathname === '/app/settings') {
        const set = (k, v) => run('INSERT INTO settings (key, value, value_en) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', k, String(v), String(v));
        if (req.method === 'POST') {
          const body = await readBody(req);
          set('commission_rate', body.get('commission_rate') || '12');
          set('payout_min', body.get('payout_min') || '500');
          set('support_phone', body.get('support_phone') || '');
          set('support_email', body.get('support_email') || '');
          return redirect(res, flashUrl('/app/settings', 'set.saved'));
        }
        sendHtml(res, app.settingsPage({ ...base, stats: q.platformStats(), settings: { commission_rate: getSetting('commission_rate', '12'), payout_min: getSetting('payout_min', '500'), support_phone: getSetting('support_phone', ''), support_email: getSetting('support_email', '') } }));
        return;
      }

      sendHtml(res, errorPage({ t, lang, dir, status: 404, title: t('nf.title'), body: t('nf.sub'), backHref: '/', backLabel: t('nf.back') }), 404);
      return;
    }

    sendHtml(res, errorPage({ t, lang, dir, status: 404, title: t('nf.title'), body: t('nf.sub'), backHref: '/', backLabel: t('nf.back') }), 404);
  } catch (e) {
    // Logged, never printed: a database message is not a sentence a person can act on.
    // One line carries what an operator needs to find it again: method, URL, message.
    console.error('[route error]', req.method, req.url, String((e && e.message) || e));
    if (e && e.stack) console.error(e.stack);
    const raw = String((e && e.message) || '');
    const lang2 = (() => { try { return resolveLang(url, req.headers.cookie || ''); } catch { return 'ar'; } })();
    const t2 = translator(lang2);
    const dir2 = lang2 === 'en' ? 'ltr' : 'rtl';
    const ROUTE_TABLES = { 'services': 'services', 'projects': 'projects', 'team': 'users', 'clients': 'clients', 'providers': 'providers' };
    const delMatch2 = pathname.match(/^\/app\/([a-z-]+)\/(\d+)\/delete$/);
    const linked = delMatch2 && ROUTE_TABLES[delMatch2[1]]
      ? refsFor(ROUTE_TABLES[delMatch2[1]], Number(delMatch2[2]))
      : [];
    const constraint = /constraint failed|FOREIGN KEY/i.test(raw);
    if (constraint) {
      const status = 409;
      const body = linked.length
        ? errorPage({ t: t2, lang: lang2, dir: dir2, status, title: t2('err.linked.title'), body: t2('err.linked.body'), refs: linked, backHref: '/app' })
        : errorPage({ t: t2, lang: lang2, dir: dir2, status, title: t2('err.conflict.title'), body: t2('err.conflict.body'), backHref: '/app' });
      res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(body);
      return;
    }
    const body = errorPage({ t: t2, lang: lang2, dir: dir2, status: 500, backHref: '/' });
    res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(body);
  }
});

// A process that dies without a log line tells the next person nothing. Node
// treats an unhandled rejection as fatal by default, so a single rejected
// promise inside a route can take the whole service down with a silent exit.
// These log the reason and keep the process up; the request that caused it
// still gets its own error page from the route handler.
process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason && (reason.stack || reason.message || reason));
});
process.on('uncaughtException', (err) => {
  console.error('[uncaughtException]', err && (err.stack || err.message || err));
});

server.listen(PORT, () => console.log(`Sheghl Market on http://localhost:${PORT}`));
