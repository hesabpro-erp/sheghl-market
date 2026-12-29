import { doc, esc, icon, brandLockup, langSwitch } from '../ui.js';
import { pick } from '../i18n.js';
import { date, dec, money, num, plural } from '../format.js';

function phoneShell({ t, lang, dir, path, active, children, loggedIn }) {
  const tabs = [
    ['m.home', 'home', '/m/' + active],
    ['m.orders', 'box', '/m/' + active],
    ['m.offers', 'receipt', '/m/' + active],
    ['m.wallet', 'wallet', '/m/' + active],
    ['m.profile', 'user', '/login'],
  ];
  return doc({
    lang,
    dir,
    title: `${t(active === 'provider' ? 'm.provider' : 'm.client')} · ${t('brand.name')}`,
    bodyClass: 'phone-page',
    body: `<div class="phone">
      <div class="phone-status"><span>9:41</span><span class="phone-sig"><i></i><i></i><i></i><i></i></span></div>
      <div class="phone-head">
        ${brandLockup(lang, { size: 28 })}
        <span style="margin-inline-start:auto">${langSwitch(t, path)}</span>
      </div>
      <div class="phone-body">${children}</div>
      <nav class="phone-tabs">
        ${tabs.map(([key, ic, href], i) => `<a class="phone-tab${i === 0 ? ' on' : ''}" href="${esc(href)}">${icon(ic, 18)}<span>${esc(t(key))}</span></a>`).join('')}
      </nav>
      <div class="phone-note">${esc(t('m.preview'))} · ${esc(loggedIn ? t('top.signed') : t('m.login'))}</div>
    </div>`,
  });
}

export function providerAppPage({ t, lang, dir, path, provider, orders, projects, wallet, offers, loggedIn }) {
  const newOrders = orders.filter((o) => o.status === 'new').length;
  const active = orders.filter((o) => o.status === 'in_progress').length;
  const children = `
    <div class="phone-hero">
      <h2>${esc(t('m.greeting'))}, ${esc(pick(lang, provider, 'name').split(' ')[0])}</h2>
      <p>${esc(pick(lang, provider, 'title'))} · ${esc(pick(lang, provider, 'city'))}</p>
      <div class="amount">${esc(money(lang, wallet.available))}</div>
      <p>${esc(t('m.available'))}</p>
    </div>
    <div class="phone-stats">
      <div class="phone-stat"><b>${esc(num(newOrders))}</b><span>${esc(t('m.newOrders'))}</span></div>
      <div class="phone-stat"><b>${esc(num(active))}</b><span>${esc(t('m.activeOrders'))}</span></div>
      <div class="phone-stat"><b>${esc(dec(provider.rating))}</b><span>${esc(t('m.rating'))}</span></div>
    </div>
    <div>
      <div class="phone-sec-title"><span>${esc(t('m.recent'))}</span><a href="/app/workspace">${esc(t('m.viewAll'))}</a></div>
      ${orders.slice(0, 3).map((o) => `<div class="phone-card">
        <span class="avatar">${icon('box', 15)}</span>
        <span style="flex:1"><b>${esc(pick(lang, o, 'title'))}</b><small>${esc(pick(lang, o, 'client'))} · ${esc(date(lang, o.due_at))}</small></span>
        <span class="svc-price">${esc(money(lang, o.amount))}</span>
      </div>`).join('')}
    </div>
    <div>
      <div class="phone-sec-title"><span>${esc(t('m.openProjects'))}</span><a href="/app/projects">${esc(t('m.viewAll'))}</a></div>
      ${projects.slice(0, 2).map((p) => `<div class="phone-card">
        <span class="avatar">${icon('briefcase', 15)}</span>
        <span style="flex:1"><b>${esc(pick(lang, p, 'title'))}</b><small>${esc(t('m.budget'))}: ${esc(money(lang, p.budget))}</small></span>
        <span class="chip">${esc(t('m.sendOffer'))}</span>
      </div>`).join('')}
    </div>`;
  return phoneShell({ t, lang, dir, path, active: 'provider', children, loggedIn });
}

export function clientAppPage({ t, lang, dir, path, client, projects, offers, orders, loggedIn }) {
  const children = `
    <div class="phone-hero">
      <h2>${esc(t('m.greeting'))}, ${esc(pick(lang, client, 'name').split(' ')[0])}</h2>
      <p>${esc(t('login.role.client'))}${pick(lang, client, 'city') ? ' · ' + esc(pick(lang, client, 'city')) : ''}${client.company ? ' · ' + esc(pick(lang, client, 'company')) : ''}</p>
      <div class="amount">${esc(plural(lang, projects.length, 'm.projects', t))}</div>
      <p>${esc(t('m.openProjects'))}</p>
    </div>
    <div class="phone-stats">
      <div class="phone-stat"><b>${esc(num(projects.filter((p) => p.new_offers > 0).length))}</b><span>${esc(t('m.offers'))}</span></div>
      <div class="phone-stat"><b>${esc(num(orders.length))}</b><span>${esc(t('m.activeOrders'))}</span></div>
      <div class="phone-stat"><b>${esc(num(offers.length))}</b><span>${esc(t('m.pending'))}</span></div>
    </div>
    <div>
      <div class="phone-sec-title"><span>${esc(t('m.projects'))}</span><a href="/app/projects">${esc(t('m.viewAll'))}</a></div>
      ${projects.slice(0, 3).map((p) => `<div class="phone-card">
        <span class="avatar">${icon('briefcase', 15)}</span>
        <span style="flex:1"><b>${esc(pick(lang, p, 'title'))}</b><small>${esc(money(lang, p.budget))} · ${esc(date(lang, p.deadline))}</small></span>
        <span class="chip">${esc(plural(lang, p.new_offers, 'm.offers', t))}</span>
      </div>`).join('')}
    </div>
    <div>
      <div class="phone-sec-title"><span>${esc(t('m.yourOffers'))}</span></div>
      ${offers.length ? offers.slice(0, 3).map((o) => `<div class="phone-card">
        <span class="avatar">${icon('receipt', 15)}</span>
        <span style="flex:1"><b>${esc(pick(lang, o, 'name'))}</b><small>${esc(pick(lang, o, 'provider_title'))} · ${esc(plural(lang, o.days, 'c.days', t))}</small></span>
        <span class="svc-price">${esc(money(lang, o.price))}</span>
      </div>`).join('') : `<div class="phone-card"><span style="flex:1"><small>${esc(t('m.noOffers'))}</small></span></div>`}
    </div>`;
  return phoneShell({ t, lang, dir, path, active: 'client', children, loggedIn });
}
