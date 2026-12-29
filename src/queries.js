import { all, one, run } from './db.js';
import {  isoDay, nowInstant } from './format.js';

// Arabic is often written with diacritics and read without them. A reader who
// types what they see must find a row stored the other way round, so both the
// column and the term are compared with the marks stripped.
const MARKS = ['\u064B', '\u064C', '\u064D', '\u064E', '\u064F', '\u0650', '\u0651', '\u0652', '\u0653', '\u0654', '\u0655', '\u0670', '\u0640'];
export const normText = (value) => String(value == null ? '' : value).replace(/[\u064B-\u0655\u0670\u0640]/g, '').toLowerCase();
export const normSql = (col) => MARKS.reduce((acc, ch) => `REPLACE(${acc}, '${ch}', '')`, col);

export function kpis() {
  const services = one('SELECT count(*) AS n FROM services').n;
  const providers = one('SELECT count(*) AS n FROM providers').n;
  const rating = one('SELECT round(avg(rating), 1) AS r FROM providers').r;
  const today = one("SELECT count(*) AS n FROM orders WHERE date(created_at) = date('now','localtime')").n;
  const gmv = one("SELECT coalesce(sum(amount),0) AS s FROM orders WHERE date(created_at) = date('now','localtime')").s;
  const openProjects = one("SELECT count(*) AS n FROM projects WHERE status = 'open'").n;
  const offers = one('SELECT count(*) AS n FROM offers').n;
  const commission = one("SELECT coalesce(sum(commission),0) AS s FROM orders WHERE date(created_at) = date('now','localtime')").s;
  return { services, providers, rating, today, gmv, openProjects, offers, commission };
}

export function dailySeries(days = 14) {
  const rows = all(
    `SELECT date(created_at) AS day, count(*) AS orders, coalesce(sum(amount),0) AS gmv
     FROM orders WHERE date(created_at) >= date('now','localtime', ?)
     GROUP BY day ORDER BY day`,
    `-${days - 1} days`
  );
  const map = new Map(rows.map((r) => [r.day, r]));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = isoDay(-i);
    const hit = map.get(day);
    out.push({ day, orders: hit ? hit.orders : 0, gmv: hit ? hit.gmv : 0 });
  }
  return out;
}

const SERVICE_COLS = `s.*, p.name AS provider, p.name_en AS provider_en, p.photo AS provider_photo,
  p.rating AS provider_rating, c.name AS category, c.name_en AS category_en`;

export function categories() {
  return all(
    `SELECT c.*, count(s.id) AS services, coalesce(min(s.price_from),0) AS min_price
     FROM categories c LEFT JOIN services s ON s.category_id = c.id
     GROUP BY c.id ORDER BY c.sort`
  );
}

export function featuredServices(limit = 4) {
  return all(
    `SELECT ${SERVICE_COLS} FROM services s JOIN providers p ON p.id = s.provider_id JOIN categories c ON c.id = s.category_id
     WHERE s.featured = 1 ORDER BY s.id LIMIT ?`,
    limit
  );
}

// The filter a list and its count must agree on: one where clause builds both,
// so a header can never count one set of rows and print another.
// null means the filter can never match, so the list is empty and the count 0.
function serviceFilter({ cat = 0, q = '' } = {}) {
  const where = ['1 = 1'];
  const params = [];
  if (Number.isNaN(cat)) return null;
  if (cat) {
    if (!one('SELECT 1 AS ok FROM categories WHERE id = ?', cat)) return null;
    where.push('s.category_id = ?');
    params.push(cat);
  }
  // Whatever a row prints, the search must find it: the service, the provider
  // and the category in either language, and the numbers in the days and rating
  // columns.
  if (q) {
    const term = `%${normText(q)}%`;
    const cols = [normSql('s.title'), normSql('s.title_en'), normSql('p.name'), normSql('p.name_en'), normSql('c.name'), normSql('c.name_en')];
    const clauses = cols.map((col) => `${col} LIKE ?`);
    for (let i = 0; i < cols.length; i++) params.push(term);
    const digits = String(q).replace(/[^0-9.]/g, '');
    if (digits) {
      clauses.push('CAST(s.delivery_days AS TEXT) = ?', 'CAST(s.rating AS TEXT) = ?');
      params.push(digits, digits);
    }
    where.push(`(${clauses.join(' OR ')})`);
  }
  return { where: where.join(' AND '), params };
}

const SERVICE_FROM = `services s JOIN providers p ON p.id = s.provider_id JOIN categories c ON c.id = s.category_id`;

export function serviceList({ cat = 0, q = '', limit = 24, offset = 0 } = {}) {
  const f = serviceFilter({ cat, q });
  if (!f) return [];
  return all(
    `SELECT ${SERVICE_COLS} FROM ${SERVICE_FROM}
     WHERE ${f.where} ORDER BY s.featured DESC, s.orders_count DESC LIMIT ? OFFSET ?`,
    ...f.params, limit, offset
  );
}

export function countServices({ cat = 0, q = '' } = {}) {
  const f = serviceFilter({ cat, q });
  if (!f) return 0;
  return one(`SELECT count(*) AS n FROM ${SERVICE_FROM} WHERE ${f.where}`, ...f.params).n;
}

// A filter value that matches no record is a mistake the page must name, not a
// filter that quietly produces an empty list the reader reads as "none exist".
export function filterProblem({ category = 0 } = {}) {
  if (Number.isNaN(category)) return 'category';
  if (category && !one('SELECT 1 AS ok FROM categories WHERE id = ?', category)) return 'category';
  return '';
}

export function serviceDetail(id) {
  const service = one(
    `SELECT ${SERVICE_COLS}, p.reviews_count, p.completed, p.city, p.city_en, p.response_minutes,
            p.title AS provider_title, p.title_en AS provider_title_en
     FROM services s JOIN providers p ON p.id = s.provider_id JOIN categories c ON c.id = s.category_id
     WHERE s.id = ?`,
    id
  );
  if (!service) return null;
  const reviews = all(
    `SELECT r.*, cl.name AS client, cl.name_en AS client_en
     FROM reviews r JOIN clients cl ON cl.id = r.client_id
     WHERE r.provider_id = ? ORDER BY r.created_at DESC LIMIT 5`,
    service.provider_id
  );
  const others = all(
    'SELECT id, title, title_en, price_from, delivery_days FROM services WHERE provider_id = ? AND id <> ? ORDER BY orders_count DESC LIMIT 4',
    service.provider_id, id
  );
  const reviewTotal = one('SELECT count(*) AS n FROM reviews WHERE provider_id = ?', service.provider_id).n;
  return { service, reviews, others, reviewTotal };
}

export function serviceById(id) {
  return one(
    `SELECT ${SERVICE_COLS} FROM services s JOIN providers p ON p.id = s.provider_id JOIN categories c ON c.id = s.category_id WHERE s.id = ?`,
    id
  );
}

export function createService({ providerId, categoryId, title, titleEn, description, descriptionEn, price, days, photo }) {
  const stamp = nowInstant();
  const info = run(
    `INSERT INTO services (provider_id, category_id, title, title_en, description, description_en, price_from, delivery_days, photo, orders_count, rating, featured, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?)`,
    providerId, categoryId, title, titleEn || '', description || '', descriptionEn || '', price, days, photo || '', stamp
  );
  return Number(info.lastInsertRowid);
}

export function deleteService(id) {
  // a record other records point at is refused, never cascaded: a cascade
  // destroys rows the person deleting never saw
  const refs = one('SELECT count(*) AS n FROM orders WHERE service_id = ?', id).n;
  if (refs > 0) return { ok: false, refs };
  run('DELETE FROM services WHERE id = ?', id);
  return { ok: true, refs: 0 };
}

export function providerOptions() {
  return all('SELECT id, name, name_en FROM providers ORDER BY id LIMIT 120');
}

export function recentActivity(limit = 6) {
  return all(
    `SELECT o.code, o.title, o.title_en, o.amount, o.status, o.created_at,
            p.name AS provider, p.name_en AS provider_en, p.photo AS provider_photo
     FROM orders o JOIN providers p ON p.id = o.provider_id
     ORDER BY o.created_at DESC LIMIT ?`,
    limit
  );
}

export function orderStatusMix() {
  return all("SELECT status, count(*) AS n FROM orders WHERE date(created_at) = date('now','localtime') GROUP BY status ORDER BY n DESC");
}

export function projects({ status = '' } = {}) {
  const where = status ? 'WHERE pr.status = ?' : '';
  const params = status ? [status] : [];
  return all(
    `SELECT pr.*, c.name AS category, c.name_en AS category_en,
            cl.name AS client, cl.name_en AS client_en, cl.company, cl.company_en,
            (SELECT count(*) FROM offers o WHERE o.project_id = pr.id) AS offers_count,
            (SELECT min(price) FROM offers o WHERE o.project_id = pr.id) AS min_offer
     FROM projects pr JOIN categories c ON c.id = pr.category_id JOIN clients cl ON cl.id = pr.client_id
     ${where} ORDER BY pr.id`,
    ...params
  );
}

export function countOffers({ projectId = 0 } = {}) {
  return projectId
    ? one('SELECT count(*) AS n FROM offers WHERE project_id = ?', projectId).n
    : one('SELECT count(*) AS n FROM offers').n;
}

export function offers({ projectId = 0, limit = 40, offset = 0 } = {}) {
  const where = projectId ? 'WHERE o.project_id = ?' : '';
  const params = projectId ? [projectId] : [];
  return all(
    `SELECT o.*, p.name AS provider, p.name_en AS provider_en, p.title AS provider_title, p.title_en AS provider_title_en,
            p.rating, p.photo AS provider_photo, pr.title AS project, pr.title_en AS project_en
     FROM offers o JOIN providers p ON p.id = o.provider_id JOIN projects pr ON pr.id = o.project_id
     ${where} ORDER BY o.status = 'new' DESC, o.created_at DESC LIMIT ? OFFSET ?`,
    ...params, limit, offset
  );
}

export function countOrdersFor(providerId = 0) {
  return providerId
    ? one('SELECT count(*) AS n FROM orders WHERE provider_id = ?', providerId).n
    : one('SELECT count(*) AS n FROM orders').n;
}

export function ordersFor(providerId = 0, limit = 20, offset = 0) {
  const where = providerId ? 'WHERE o.provider_id = ?' : '';
  const params = providerId ? [providerId] : [];
  params.push(limit);
  return all(
    `SELECT o.*, p.name AS provider, p.name_en AS provider_en, cl.name AS client, cl.name_en AS client_en,
            s.title AS service, s.title_en AS service_en
     FROM orders o JOIN providers p ON p.id = o.provider_id JOIN clients cl ON cl.id = o.client_id
     LEFT JOIN services s ON s.id = o.service_id
     ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`,
    ...params, offset
  );
}

export function threads() {
  return all(
    `SELECT m.order_id, o.title, o.title_en, o.code, p.name AS provider, p.name_en AS provider_en,
            cl.name AS client, cl.name_en AS client_en, max(m.created_at) AS last_at, count(*) AS total,
            (SELECT body FROM messages x WHERE x.order_id = m.order_id ORDER BY x.id DESC LIMIT 1) AS last_body
     FROM messages m JOIN orders o ON o.id = m.order_id JOIN providers p ON p.id = o.provider_id JOIN clients cl ON cl.id = o.client_id
     GROUP BY m.order_id ORDER BY last_at DESC`
  );
}

export function messagesFor(orderId) {
  return all('SELECT * FROM messages WHERE order_id = ? ORDER BY id', orderId);
}

export function countPayments() { return one('SELECT count(*) AS n FROM payments').n; }

export function payments(limit = 20, offset = 0) {
  return all(
    `SELECT pay.*, o.code, o.title, o.title_en FROM payments pay JOIN orders o ON o.id = pay.order_id ORDER BY pay.created_at DESC LIMIT ? OFFSET ?`,
    limit, offset
  );
}

export function paymentMix() {
  return all('SELECT method, method_en, count(*) AS n, coalesce(sum(amount),0) AS total FROM payments GROUP BY method, method_en ORDER BY total DESC');
}

export function wallet(providerId) {
  const paid = one(
    "SELECT coalesce(sum(amount),0) AS gross, coalesce(sum(commission),0) AS commission FROM orders WHERE provider_id = ? AND status = 'completed'",
    providerId
  );
  const pending = one(
    "SELECT coalesce(sum(amount),0) AS gross FROM orders WHERE provider_id = ? AND status = 'in_progress'",
    providerId
  );
  const net = paid.gross - paid.commission;
  return { gross: paid.gross, commission: paid.commission, net, pending: pending.gross, available: net };
}

export function countReviews() { return one('SELECT count(*) AS n FROM reviews').n; }

export function reviews(limit = 24, offset = 0) {
  return all(
    `SELECT r.*, p.name AS provider, p.name_en AS provider_en, p.photo AS provider_photo,
            cl.name AS client, cl.name_en AS client_en
     FROM reviews r JOIN providers p ON p.id = r.provider_id JOIN clients cl ON cl.id = r.client_id
     ORDER BY r.created_at DESC LIMIT ? OFFSET ?`,
    limit, offset
  );
}

export function ratingMix() {
  return all('SELECT rating, count(*) AS n FROM reviews GROUP BY rating ORDER BY rating DESC');
}

export function disputes() {
  return all(
    `SELECT d.*, o.code AS order_code, o.title, o.title_en, p.name AS provider, p.name_en AS provider_en,
            cl.name AS client, cl.name_en AS client_en
     FROM disputes d JOIN orders o ON o.id = d.order_id JOIN providers p ON p.id = o.provider_id JOIN clients cl ON cl.id = o.client_id
     ORDER BY d.status = 'open' DESC, d.id`
  );
}

export function providerTable(limit = 12) {
  return all(
    `SELECT p.*, (SELECT count(*) FROM services s WHERE s.provider_id = p.id) AS services,
            (SELECT coalesce(sum(amount - commission),0) FROM orders o WHERE o.provider_id = p.id AND o.status = 'completed') AS earned
     FROM providers p ORDER BY p.rating DESC, p.completed DESC LIMIT ?`,
    limit
  );
}

export function platformStats() {
  const gmv = one("SELECT coalesce(sum(amount),0) AS s FROM orders WHERE status = 'completed'").s;
  const commission = one("SELECT coalesce(sum(commission),0) AS s FROM orders WHERE status = 'completed'").s;
  const openDisputes = one("SELECT count(*) AS n FROM disputes WHERE status <> 'closed'").n;
  const avgRating = one('SELECT round(avg(rating),2) AS r FROM reviews').r;
  const clients = one('SELECT count(*) AS n FROM clients').n;
  return { gmv, commission, openDisputes, avgRating, clients };
}

export function clientProjects(clientId) {
  return all(
    `SELECT pr.*, c.name AS category, c.name_en AS category_en,
            (SELECT count(*) FROM offers o WHERE o.project_id = pr.id AND o.status = 'new') AS new_offers
     FROM projects pr JOIN categories c ON c.id = pr.category_id WHERE pr.client_id = ? ORDER BY pr.id`,
    clientId
  );
}

export function offersForProject(projectId) {
  return all(
    `SELECT o.*, p.name AS provider, p.name_en AS provider_en, p.title AS provider_title, p.title_en AS provider_title_en,
            p.rating, p.photo AS provider_photo
     FROM offers o JOIN providers p ON p.id = o.provider_id WHERE o.project_id = ? ORDER BY o.price LIMIT 5`,
    projectId
  );
}

export function clientOrders(clientId, limit = 6) {
  return all(
    `SELECT o.*, p.name AS provider, p.name_en AS provider_en, p.photo AS provider_photo
     FROM orders o JOIN providers p ON p.id = o.provider_id WHERE o.client_id = ? ORDER BY o.created_at DESC LIMIT ?`,
    clientId, limit
  );
}

export function providerOrders(providerId, limit = 6) {
  return all(
    `SELECT o.*, cl.name AS client, cl.name_en AS client_en
     FROM orders o JOIN clients cl ON cl.id = o.client_id WHERE o.provider_id = ? ORDER BY o.created_at DESC LIMIT ?`,
    providerId, limit
  );
}

export function providerProfile(providerId) {
  return one('SELECT * FROM providers WHERE id = ?', providerId);
}

export function serviceCategories() {
  return all('SELECT id, name, name_en FROM categories ORDER BY sort');
}

// ------------------------------------------------------------------ team
export function teamMembers() {
  return all("SELECT * FROM users WHERE role IN ('admin','staff') ORDER BY role = 'admin' DESC, id");
}

export function userById(id) {
  return one('SELECT * FROM users WHERE id = ?', id);
}

export function emailTaken(email, exceptId = 0) {
  return Boolean(one('SELECT id FROM users WHERE lower(email) = lower(?) AND id <> ?', email, exceptId));
}

export function createStaff({ name, nameEn, email, passwordHash, role, jobTitle, jobTitleEn, phone }) {
  const stamp = nowInstant();
  const info = run(
    `INSERT INTO users (name, name_en, email, password_hash, role, job_title, job_title_en, phone, provider_id, client_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?)`,
    name, nameEn || name, email.toLowerCase(), passwordHash, role, jobTitle || '', jobTitleEn || '', phone || '', stamp
  );
  return Number(info.lastInsertRowid);
}

export function deleteStaff(id) {
  run("DELETE FROM users WHERE id = ? AND role IN ('admin','staff')", id);
}

export function adminCount() {
  return one("SELECT count(*) AS n FROM users WHERE role = 'admin'").n;
}
