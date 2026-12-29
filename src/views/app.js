import { appShell, pageHead, card, table, kpi, badge, field, esc, icon, catIcon, statBar } from '../ui.js';
import { pick } from '../i18n.js';
import { date, dateTime, dayMonth, dec, money, num, plural, shownLine, statusKey } from '../format.js';

const td = (label, content, cls = '') => `<td data-label="${esc(label)}" class="${cls}">${content}</td>`;

function shellProps({ t, lang, dir, user, path }) {
  return { t, lang, dir, user, path, active: path.split('?')[0] };
}

// ------------------------------------------------------------------ overview
export function dashboardPage({ t, lang, dir, user, path, kpis, series, recent, statuses, projects, flash, error }) {
  const content = `
    <div class="page-head"><div></div><div class="page-actions"><a class="btn btn-outline btn-sm" href="/app/services">${icon('grid', 16)} ${esc(t('side.services'))}</a><a class="btn btn-sm" href="/app/services/new">${icon('plus', 16)} ${esc(t('svc.new'))}</a></div></div>
    <div class="kpi-grid">
      ${kpi({ label: t('ov.kpi.gmv'), value: money(lang, kpis.gmv), iconName: 'cash' })}
      ${kpi({ label: t('ov.kpi.orders'), value: num(kpis.today), iconName: 'box' })}
      ${kpi({ label: t('ov.kpi.commission'), value: money(lang, kpis.commission), iconName: 'chart' })}
      ${kpi({ label: t('ov.kpi.open'), value: num(kpis.openProjects), iconName: 'briefcase' })}
      ${kpi({ label: t('ov.kpi.providers'), value: num(kpis.providers), iconName: 'users' })}
    </div>
    <div class="grid-2">
      ${card({
        title: t('ov.chart.title'),
        sub: t('ov.chart.note'),
        body: `<div class="card-body">${statBar(lang, series, t)}</div>`,
      })}
      ${card({
        title: t('ov.mix'),
        body: `<div class="card-body meta-list">
          ${statuses.map((s) => `<div class="meta-row"><span>${esc(t(statusKey(s.status)))}</span><span><b>${esc(num(s.n))}</b></span></div>`).join('')}
        </div>`,
      })}
    </div>
    ${card({
      title: t('ov.recent'),
      actions: `<a class="btn btn-outline btn-sm" href="/app/workspace">${esc(t('ov.recent.all'))}</a>`,
      body: table({
        t,
        head: [{ label: t('ord.col.code') }, { label: t('ord.col.service') }, { label: t('ord.col.provider') }, { label: t('c.amount'), align: 'end' }, { label: t('c.status') }],
        rows: recent.map((o) => `<tr>
          ${td(t('ord.col.code'), `<span class="cell-strong" dir="ltr">${esc(o.code)}</span>`)}
          ${td(t('ord.col.service'), `${esc(pick(lang, o, 'title'))}<div class="cell-sub">${esc(dateTime(lang, o.created_at))}</div>`)}
          ${td(t('ord.col.provider'), esc(pick(lang, o, 'provider')))}
          ${td(t('c.amount'), esc(money(lang, o.amount)), 'ta-end')}
          ${td(t('c.status'), badge(t, o.status))}
        </tr>`),
      }),
    })}
    ${card({
      title: t('ov.projects'),
      body: table({
        t,
        head: [{ label: t('c.project') }, { label: t('prj.col.client') }, { label: t('prj.col.budget'), align: 'end' }, { label: t('prj.col.offers'), align: 'end' }, { label: t('c.status') }],
        rows: projects.map((p) => `<tr>
          ${td(t('c.project'), `<span class="cell-strong">${esc(pick(lang, p, 'title'))}</span><div class="cell-sub">${esc(pick(lang, p, 'category'))}</div>`)}
          ${td(t('prj.col.client'), esc(pick(lang, p, 'client')))}
          ${td(t('prj.col.budget'), esc(money(lang, p.budget)), 'ta-end')}
          ${td(t('prj.col.offers'), esc(String(p.offers_count)), 'ta-end')}
          ${td(t('c.status'), badge(t, p.status))}
        </tr>`),
      }),
    })}`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('ov.title'), subtitle: t('ov.sub'), content, flash, error, active: '/app' });
}

// ------------------------------------------------------------------ services
export function servicesPage({ t, lang, dir, user, path, items, categories, cat, q, total, pagerHtml = '', flash, error }) {
  const rows = items.map((s) => `<tr>
    ${td(t('c.service'), `<div class="cell-strong">${esc(pick(lang, s, 'title'))}</div><div class="cell-sub">${esc(pick(lang, s, 'category'))}</div>`)}
    ${td(t('c.provider'), esc(pick(lang, s, 'provider')))}
    ${td(t('c.price'), esc(money(lang, s.price_from)), 'ta-end')}
    ${td(t('c.days'), esc(String(s.delivery_days)), 'ta-end')}
    ${td(t('svc.col.rating'), Number(s.rating) > 0 ? `<span class="svc-rate">${icon('star', 13)} ${esc(dec(s.rating))}</span>` : '<span class="cell-sub">—</span>')}
    ${td(t('c.actions'), `<div class="row-actions">
      <a class="btn btn-outline btn-sm" href="/app/service/${s.id}">${esc(t('svc.detail'))}</a>
      <a class="btn btn-outline btn-sm btn-icon" href="/app/services/${s.id}/delete" aria-label="${esc(t('c.delete'))}">${icon('trash', 15)}</a>
    </div>`, 'ta-end')}
  </tr>`);

  const content = `
    ${pageHead({
      t,
      title: t('svc.title'),
      sub: '',
      actions: `<a class="btn btn-sm" href="/app/services/new">${icon('plus', 16)} ${esc(t('svc.new'))}</a>`,
    })}
    ${card({
      title: t('svc.title'),
      actions: `<form class="searchbar" method="get" action="/app/services">
        <input type="search" name="q" value="${esc(q)}" placeholder="${esc(t('svc.search'))}" />
        <select name="cat">${[{ value: 0, label: t('c.all') }, ...categories.map((c) => ({ value: c.id, label: pick(lang, c, 'name') }))].map((o) => `<option value="${o.value}"${Number(o.value) === Number(cat) ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>
        <button class="btn btn-outline btn-sm" type="submit">${icon('filter', 15)} ${esc(t('c.filter'))}</button>
      </form>`,
      body: table({
        t,
        pager: pagerHtml,
        head: [
          { label: t('c.service') },
          { label: t('c.provider') },
          { label: t('c.price'), align: 'end' },
          { label: t('c.days'), align: 'end' },
          { label: t('svc.col.rating') },
          { label: t('c.actions'), align: 'end' },
        ],
        rows,
      }),
    })}`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('svc.title'), subtitle: shownLine(lang, items.length, total, 'svc.count', t), content, flash, error, active: '/app/services' });
}

export function serviceFormPage({ t, lang, dir, user, path, categories, providers, values = {}, error }) {
  const content = `
    ${pageHead({ t, title: t('svc.form.title'), sub: t('svc.form.sub'), actions: `<a class="btn btn-outline btn-sm" href="/app/services">${icon('arrow', 15).replace('class="i"','class="i i-back"')} ${esc(t('c.back'))}</a>` })}
    ${card({
      title: t('svc.form.title'),
      body: `<div class="card-body"><form method="post" action="/app/services">
        <div class="form-grid">
          ${field({ t, label: t('svc.form.name'), name: 'title', value: values.title || '', required: true })}
          ${field({ t, label: t('svc.form.name_en'), name: 'title_en', value: values.title_en || '', ltr: true, hint: t('svc.form.name_en.hint') })}
          ${field({ t, label: t('svc.form.cat'), name: 'category_id', value: values.category_id || (categories[0] && categories[0].id), options: categories.map((c) => ({ value: c.id, label: pick(lang, c, 'name') })) })}
          ${field({ t, label: t('svc.form.provider'), name: 'provider_id', value: values.provider_id || (providers[0] && providers[0].id), options: providers.map((p) => ({ value: p.id, label: pick(lang, p, 'name') })) })}
          ${field({ t, label: t('svc.form.price'), name: 'price_from', type: 'number', value: values.price_from || '', required: true, min: '1', step: '1' })}
          ${field({ t, label: t('svc.form.delivery'), name: 'delivery_days', type: 'number', value: values.delivery_days || 3, required: true, min: '1' })}
          <div class="span-2">${field({ t, label: t('svc.form.desc'), name: 'description', textarea: true, value: values.description || '' })}</div>
        </div>
        <div class="form-actions">
          <button class="btn" type="submit">${icon('check', 16)} ${esc(t('c.save'))}</button>
          <a class="btn btn-outline" href="/app/services">${esc(t('c.cancel'))}</a>
        </div>
      </form></div>`,
    })}`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('svc.form.title'), content, error, active: '/app/services' });
}

export function servicePage({ t, lang, dir, user, path, service, reviews, others, reviewTotal = 0 }) {
  const content = `
    ${pageHead({
      t,
      title: pick(lang, service, 'title'),
      sub: `${pick(lang, service, 'category')} · ${pick(lang, service, 'provider')}`,
      actions: `<a class="btn btn-outline btn-sm" href="/app/services">${icon('arrow', 15).replace('class="i"','class="i i-back"')} ${esc(t('c.back'))}</a>
        <a class="btn btn-outline btn-sm" href="/app/services/${service.id}/delete">${icon('trash', 15)} ${esc(t('c.delete'))}</a>`,
    })}
    <div class="detail-grid">
      ${card({
        title: t('svc.detail.about'),
        body: `<div class="card-body">
          <div class="detail-hero">
            <div class="svc-thumb" style="width:120px;border-radius:12px">${service.photo ? `<img src="${esc(service.photo)}" alt="" />` : catIcon(service.category_id, 26)}</div>
            <div>
              <p>${esc(pick(lang, service, 'description'))}</p>
            </div>
          </div>
          <div class="meta-list" style="margin-top:18px">
            <div class="meta-row"><span>${esc(t('svc.detail.price'))}</span><b>${esc(money(lang, service.price_from))}</b></div>
            <div class="meta-row"><span>${esc(t('svc.detail.delivery'))}</span><b>${esc(plural(lang, service.delivery_days, 'c.days', t))}</b></div>
            <div class="meta-row"><span>${esc(t('svc.col.orders'))}</span><b>${esc(num(service.orders_count))}</b></div>
            <div class="meta-row"><span>${esc(t('svc.col.rating'))}</span><b>${icon('star', 13)} ${esc(dec(service.rating))}</b></div>
          </div>
        </div>`,
      })}
      ${card({
        title: t('svc.detail.reviews'),
        sub: shownLine(lang, reviews.length, reviewTotal, 'n.reviews', t),
        body: reviews.length
          ? `<div class="card-body" style="display:grid;gap:12px">${reviews.map((r) => `<div><b>${esc(pick(lang, r, 'client'))}</b> <span class="svc-rate">${icon('star', 12)} ${esc(String(r.rating))}</span><p class="cell-sub">${esc(pick(lang, r, 'body'))}</p></div>`).join('')}</div>`
          : `<div class="empty">${icon('star', 22)}<p>${esc(t('rev.none'))}</p></div>`,
      })}
    </div>`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('svc.detail'), content, active: '/app/services' });
}

// ------------------------------------------------------------------ projects / offers
export function projectsPage({ t, lang, dir, user, path, rows, flash, error }) {
  const content = `
    ${pageHead({ t, title: t('prj.title'), sub: t('prj.sub') })}
    ${card({
      title: t('prj.title'),
      body: table({
        t,
        head: [{ label: t('c.project') }, { label: t('prj.col.client') }, { label: t('prj.col.budget'), align: 'end' }, { label: t('prj.col.min'), align: 'end' }, { label: t('prj.col.deadline') }, { label: t('prj.col.offers'), align: 'end' }, { label: t('c.status') }],
        rows: rows.map((p) => `<tr>
          ${td(t('c.project'), `<span class="cell-strong">${esc(pick(lang, p, 'title'))}</span><div class="cell-sub">${esc(pick(lang, p, 'category'))}</div>`)}
          ${td(t('prj.col.client'), `${esc(pick(lang, p, 'client'))}${p.company ? `<div class="cell-sub">${esc(pick(lang, p, 'company'))}</div>` : ''}`)}
          ${td(t('prj.col.budget'), esc(money(lang, p.budget)), 'ta-end')}
          ${td(t('prj.col.min'), p.min_offer ? esc(money(lang, p.min_offer)) : '—', 'ta-end')}
          ${td(t('prj.col.deadline'), esc(date(lang, p.deadline)))}
          ${td(t('prj.col.offers'), esc(String(p.offers_count)), 'ta-end')}
          ${td(t('c.status'), badge(t, p.status))}
        </tr>`),
        empty: `<div class="empty">${icon('briefcase', 22)}<p>${esc(t('prj.none'))}</p></div>`,
      }),
    })}`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('prj.title'), subtitle: t('prj.sub'), content, flash, error, active: '/app/projects' });
}

export function offersPage({ t, lang, dir, user, path, rows, total = 0, pagerHtml = '', flash, error }) {
  const content = `
    ${pageHead({ t, title: t('off.title'), sub: t('off.sub') })}
    ${card({
      title: t('off.title'),
      body: table({
        t,
        pager: pagerHtml,
        head: [{ label: t('off.col.project') }, { label: t('c.provider') }, { label: t('off.col.price'), align: 'end' }, { label: t('off.col.days'), align: 'end' }, { label: t('c.status') }, { label: t('c.actions'), align: 'end' }],
        rows: rows.map((o) => `<tr>
          ${td(t('off.col.project'), `<span class="cell-strong">${esc(pick(lang, o, 'project'))}</span><div class="cell-sub">${esc(dateTime(lang, o.created_at))}</div>`)}
          ${td(t('c.provider'), `${esc(pick(lang, o, 'provider'))}<div class="cell-sub">${esc(pick(lang, o, 'provider_title'))}</div>`)}
          ${td(t('off.col.price'), esc(money(lang, o.price)), 'ta-end')}
          ${td(t('off.col.days'), esc(plural(lang, o.days, 'c.days', t)), 'ta-end')}
          ${td(t('c.status'), badge(t, o.status))}
          ${td(t('c.actions'), o.status === 'new'
            ? `<form method="post" action="/app/offers/${o.id}/accept" class="row-actions"><button class="btn btn-outline btn-sm" type="submit">${esc(t('off.accept'))}</button></form>`
            : '<span class="cell-sub">—</span>', 'ta-end')}
        </tr>`),
      }),
    })}`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('off.title'), subtitle: shownLine(lang, rows.length, total, 'n.offers', t), content, flash, error, active: '/app/offers' });
}

// ------------------------------------------------------------------ workspace
export function workspacePage({ t, lang, dir, user, path, rows, total = 0, pagerHtml = '', flash, error }) {
  const content = `
    ${pageHead({ t, title: t('ord.title'), sub: t('ord.sub') })}
    ${card({
      title: t('ord.title'),
      body: table({
        t,
        pager: pagerHtml,
        head: [{ label: t('ord.col.code') }, { label: t('ord.col.service') }, { label: t('ord.col.client') }, { label: t('c.amount'), align: 'end' }, { label: t('ord.col.due') }, { label: t('ord.col.progress') }, { label: t('c.status') }],
        rows: rows.map((o) => `<tr>
          ${td(t('ord.col.code'), `<span class="cell-strong" dir="ltr">${esc(o.code)}</span>`)}
          ${td(t('ord.col.service'), `${esc(pick(lang, o, 'title'))}<div class="cell-sub">${esc(pick(lang, o, 'provider'))}</div>`)}
          ${td(t('ord.col.client'), esc(pick(lang, o, 'client')))}
          ${td(t('c.amount'), esc(money(lang, o.amount)), 'ta-end')}
          ${td(t('ord.col.due'), esc(date(lang, o.due_at)))}
          ${td(t('ord.col.progress'), `<div class="progress"><span style="width:${Math.min(100, Number(o.progress) || 0)}%"></span></div><div class="cell-sub">${esc(String(o.progress))}%</div>`)}
          ${td(t('c.status'), badge(t, o.status))}
        </tr>`),
        empty: `<div class="empty">${icon('box', 22)}<p>${esc(t('ord.none'))}</p></div>`,
      }),
    })}`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('ord.title'), subtitle: shownLine(lang, rows.length, total, 'n.orders', t), content, flash, error, active: '/app/workspace' });
}

// ------------------------------------------------------------------ chat
export function chatPage({ t, lang, dir, user, path, rows, orderId, messages, flash, error }) {
  const current = rows.find((r) => Number(r.order_id) === Number(orderId));
  const content = `
    ${pageHead({ t, title: t('chat.title'), sub: t('chat.sub') })}
    <div class="chat-layout">
      ${card({
        title: t('chat.threads'),
        body: rows.length
          ? rows.map((r) => `<a class="thread${Number(r.order_id) === Number(orderId) ? ' on' : ''}" href="/app/chat?order=${r.order_id}">
              <b>${esc(pick(lang, r, 'title'))}</b>
              <small>${esc(pick(lang, r, 'provider'))} · ${esc(dateTime(lang, r.last_at))}</small>
            </a>`).join('')
          : `<div class="empty">${icon('chat', 22)}<p>${esc(t('c.none'))}</p></div>`,
      })}
      <div class="card">
        <header class="card-head"><div><h2>${esc(current ? pick(lang, current, 'title') : t('chat.pick'))}</h2><p>${esc(current ? pick(lang, current, 'client') + ' · ' + current.code : '')}</p></div></header>
        <div class="msgs">
          ${messages.length
            ? messages.map((m) => `<div class="msg${(user.role === 'client' && m.side === 'client') || (user.role === 'provider' && m.side === 'provider') ? ' mine' : ''}">${esc(pick(lang, m, 'body'))}<small>${esc(t('chat.' + m.side))} · ${esc(dateTime(lang, m.created_at))}</small></div>`).join('')
            : `<div class="empty">${icon('chat', 22)}<p>${esc(t('chat.empty'))}</p></div>`}
        </div>
        ${orderId ? `<form class="composer" method="post" action="/app/chat">
          <input type="hidden" name="order_id" value="${orderId}" />
          <input name="body" placeholder="${esc(t('chat.placeholder'))}" required />
          <button class="btn" type="submit">${icon('send', 16)} ${esc(t('chat.send'))}</button>
        </form>` : ''}
      </div>
    </div>`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('chat.title'), subtitle: t('chat.sub'), content, flash, error, active: '/app/chat' });
}

// ------------------------------------------------------------------ payments / wallet
export function paymentsPage({ t, lang, dir, user, path, rows, mix, total, count = 0, pagerHtml = '', flash, error }) {
  const content = `
    ${pageHead({ t, title: t('pay.title'), sub: t('pay.sub') })}
    <div class="grid-2">
      ${card({
        title: t('pay.title'),
        body: table({
          t,
          pager: pagerHtml,
          head: [{ label: t('pay.col.order') }, { label: t('pay.col.method') }, { label: t('c.amount'), align: 'end' }, { label: t('c.date') }, { label: t('c.status') }],
          rows: rows.map((p) => `<tr>
            ${td(t('pay.col.order'), `<span class="cell-strong" dir="ltr">${esc(p.code)}</span><div class="cell-sub">${esc(pick(lang, p, 'title'))}</div>`)}
            ${td(t('pay.col.method'), esc(pick(lang, p, 'method')))}
            ${td(t('c.amount'), esc(money(lang, p.amount)), 'ta-end')}
            ${td(t('c.date'), esc(dateTime(lang, p.created_at)))}
            ${td(t('c.status'), badge(t, p.status))}
          </tr>`),
          empty: `<div class="empty">${icon('wallet', 22)}<p>${esc(t('pay.none'))}</p></div>`,
        }),
      })}
      ${card({
        title: t('pay.mix'),
        body: `<div class="card-body meta-list">
          ${mix.map((m) => `<div class="meta-row"><span>${esc(pick(lang, m, 'method'))}</span><span><b>${esc(money(lang, m.total))}</b></span></div>`).join('')}
          <div class="meta-row"><span>${esc(t('pay.total'))}</span><b>${esc(money(lang, total))}</b></div>
        </div>`,
      })}
    </div>`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('pay.title'), subtitle: shownLine(lang, rows.length, count, 'n.payments', t), content, flash, error, active: '/app/payments' });
}

export function walletPage({ t, lang, dir, user, path, w, rows, rate, total = 0, flash, error }) {
  const content = `
    ${pageHead({ t, title: t('wal.title'), sub: t('wal.sub') })}
    <div class="kpi-grid">
      ${kpi({ label: t('wal.gross'), value: money(lang, w.gross), iconName: 'cash' })}
      ${kpi({ label: t('wal.commission'), value: money(lang, w.commission), iconName: 'chart' })}
      ${kpi({ label: t('wal.net'), value: money(lang, w.net), iconName: 'wallet' })}
      ${kpi({ label: t('wal.available'), value: money(lang, w.available), iconName: 'check' })}
    </div>
    ${card({
      title: t('wal.orders'),
      sub: `${t('wal.rate')}: ${esc(String(rate))}%`,
      body: table({
        t,
        head: [{ label: t('ord.col.code') }, { label: t('ord.col.service') }, { label: t('c.amount'), align: 'end' }, { label: t('ord.col.commission'), align: 'end' }, { label: t('c.status') }],
        rows: rows.map((o) => `<tr>
          ${td(t('ord.col.code'), `<span class="cell-strong" dir="ltr">${esc(o.code)}</span>`)}
          ${td(t('ord.col.service'), esc(pick(lang, o, 'title')))}
          ${td(t('c.amount'), esc(money(lang, o.amount)), 'ta-end')}
          ${td(t('ord.col.commission'), esc(money(lang, o.commission)), 'ta-end')}
          ${td(t('c.status'), badge(t, o.status))}
        </tr>`),
      }),
    })}`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('wal.title'), subtitle: shownLine(lang, rows.length, total, 'n.orders', t), content, flash, error, active: '/app/wallet' });
}

// ------------------------------------------------------------------ reviews / disputes
export function reviewsPage({ t, lang, dir, user, path, rows, mix, avg, total = 0, pagerHtml = '', flash, error }) {
  const content = `
    ${pageHead({ t, title: t('rev.title'), sub: t('rev.sub') })}
    <div class="grid-2">
      ${card({
        title: t('rev.title'),
        body: table({
          t,
          pager: pagerHtml,
          head: [{ label: t('c.provider') }, { label: t('c.client') }, { label: t('svc.col.rating') }, { label: t('c.review') }, { label: t('c.date') }],
          rows: rows.map((r) => `<tr>
            ${td(t('c.provider'), esc(pick(lang, r, 'provider')))}
            ${td(t('c.client'), esc(pick(lang, r, 'client')))}
            ${td(t('svc.col.rating'), `<span class="svc-rate">${icon('star', 13)} ${esc(String(r.rating))}</span>`)}
            ${td(t('c.review'), esc(pick(lang, r, 'body')))}
            ${td(t('c.date'), esc(dateTime(lang, r.created_at)))}
          </tr>`),
          empty: `<div class="empty">${icon('star', 22)}<p>${esc(t('rev.none'))}</p></div>`,
        }),
      })}
      ${card({
        title: t('rev.mix'),
        body: `<div class="card-body meta-list">
          <div class="meta-row"><span>${esc(t('rev.avg'))}</span><b>${esc(dec(avg))}</b></div>
          ${mix.map((m) => `<div class="meta-row"><span>${icon('star', 13)} ${esc(String(m.rating))}</span><b>${esc(num(m.n))}</b></div>`).join('')}
        </div>`,
      })}
    </div>`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('rev.title'), subtitle: shownLine(lang, rows.length, total, 'n.reviews', t), content, flash, error, active: '/app/reviews' });
}

export function disputesPage({ t, lang, dir, user, path, rows, flash, error }) {
  const content = `
    ${pageHead({ t, title: t('dsp.title'), sub: t('dsp.sub') })}
    ${card({
      title: t('dsp.title'),
      body: table({
        t,
        head: [{ label: t('ord.col.code') }, { label: t('ord.col.service') }, { label: t('dsp.col.reason') }, { label: t('dsp.col.amount'), align: 'end' }, { label: t('c.date') }, { label: t('c.status') }],
        rows: rows.map((d) => `<tr>
          ${td(t('ord.col.code'), `<span class="cell-strong" dir="ltr">${esc(d.code)}</span>`)}
          ${td(t('ord.col.service'), `${esc(pick(lang, d, 'title'))}<div class="cell-sub">${esc(pick(lang, d, 'provider'))} · ${esc(pick(lang, d, 'client'))}</div>`)}
          ${td(t('dsp.col.reason'), esc(pick(lang, d, 'reason')))}
          ${td(t('dsp.col.amount'), esc(money(lang, d.amount)), 'ta-end')}
          ${td(t('c.date'), esc(dateTime(lang, d.created_at)))}
          ${td(t('c.status'), badge(t, d.status))}
        </tr>`),
        empty: `<div class="empty">${icon('flag', 22)}<p>${esc(t('dsp.none'))}</p></div>`,
      }),
    })}`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('dsp.title'), subtitle: t('dsp.sub'), content, flash, error, active: '/app/disputes' });
}

// ------------------------------------------------------------------ team
export function teamPage({ t, lang, dir, user, path, rows, flash, error }) {
  const content = `
    ${pageHead({
      t,
      title: t('team.title'),
      sub: '',
      actions: `<a class="btn btn-sm" href="/app/team/new">${icon('plus', 16)} ${esc(t('team.new'))}</a>`,
    })}
    ${card({
      title: t('team.title'),
      sub: t('team.sub'),
      body: table({
        t,
        head: [{ label: t('c.name') }, { label: t('c.email') }, { label: t('c.role') }, { label: t('c.phone') }, { label: t('c.date') }, { label: t('c.actions'), align: 'end' }],
        rows: rows.map((u) => {
          const self = Number(u.id) === Number(user.id);
          return `<tr>
            ${td(t('c.name'), `<span class="cell-strong">${esc(pick(lang, u, 'name'))}</span>${self ? ` <span class="badge badge-info">${esc(t('team.you'))}</span>` : ''}<div class="cell-sub">${esc(pick(lang, u, 'job_title'))}</div>`)}
            ${td(t('c.email'), `<span dir="ltr">${esc(u.email)}</span>`)}
            ${td(t('c.role'), `<span class="badge ${u.role === 'admin' ? 'badge-info' : 'badge-muted'}">${esc(t('role.' + u.role))}</span>`)}
            ${td(t('c.phone'), `<span dir="ltr">${esc(u.phone || '—')}</span>`)}
            ${td(t('c.date'), esc(date(lang, u.created_at)))}
            ${td(t('c.actions'), self
              ? `<span class="cell-sub">${esc(t('team.you'))}</span>`
              : `<div class="row-actions"><a class="btn btn-outline btn-sm btn-icon" href="/app/team/${u.id}/delete" aria-label="${esc(t('c.delete'))}">${icon('trash', 15)}</a></div>`, 'ta-end')}
          </tr>`;
        }),
        empty: `<div class="empty">${icon('users', 22)}<p>${esc(t('c.none'))}</p></div>`,
      }),
    })}`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('team.title'), subtitle: t('team.sub'), content, flash, error, active: '/app/team' });
}

export function teamFormPage({ t, lang, dir, user, path, values = {}, error }) {
  const roles = [
    { value: 'admin', label: t('role.admin') },
    { value: 'staff', label: t('role.staff') },
  ];
  const content = `
    ${pageHead({ t, title: t('team.form.title'), sub: t('team.form.sub'), actions: `<a class="btn btn-outline btn-sm" href="/app/team">${icon('arrow', 15).replace('class="i"','class="i i-back"')} ${esc(t('c.back'))}</a>` })}
    ${card({
      title: t('team.form.title'),
      body: `<div class="card-body"><form method="post" action="/app/team">
        <div class="form-grid">
          ${field({ t, label: t('team.form.name'), name: 'name', value: values.name || '', required: true })}
          ${field({ t, label: t('c.email'), name: 'email', type: 'email', value: values.email || '', required: true, ltr: true })}
          ${field({ t, label: t('team.form.password'), name: 'password', type: 'password', required: true, ltr: true, hint: t('team.form.password.hint') })}
          ${field({ t, label: t('team.form.role'), name: 'role', value: values.role || 'staff', options: roles })}
          ${field({ t, label: t('c.phone'), name: 'phone', value: values.phone || '', ltr: true })}
          ${field({ t, label: t('svc.form.name_en'), name: 'name_en', value: values.name_en || '', ltr: true, hint: t('svc.form.name_en.hint') })}
        </div>
        <div class="form-actions">
          <button class="btn" type="submit">${icon('check', 16)} ${esc(t('c.save'))}</button>
          <a class="btn btn-outline" href="/app/team">${esc(t('c.cancel'))}</a>
        </div>
      </form></div>`,
    })}`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('team.form.title'), content, error, active: '/app/team' });
}

// ------------------------------------------------------------------ settings
export function settingsPage({ t, lang, dir, user, path, settings, stats, flash, error }) {
  const content = `
    ${pageHead({ t, title: t('set.title'), sub: t('set.sub') })}
    <div class="grid-2">
      ${card({
        title: t('set.title'),
        body: `<div class="card-body"><form method="post" action="/app/settings">
          ${field({ t, label: t('set.commission'), name: 'commission_rate', type: 'number', value: settings.commission_rate, min: '0', step: '1' })}
          ${field({ t, label: t('set.payout'), name: 'payout_min', type: 'number', value: settings.payout_min, min: '0' })}
          ${field({ t, label: t('set.phone'), name: 'support_phone', value: settings.support_phone, ltr: true })}
          ${field({ t, label: t('set.email'), name: 'support_email', value: settings.support_email, ltr: true })}
          <div class="form-actions"><button class="btn" type="submit">${icon('check', 16)} ${esc(t('c.save'))}</button></div>
        </form></div>`,
      })}
      ${card({
        title: t('ov.title'),
        body: `<div class="card-body meta-list">
          <div class="meta-row"><span>${esc(t('wal.gross'))}</span><b>${esc(money(lang, stats.gmv))}</b></div>
          <div class="meta-row"><span>${esc(t('wal.commission'))}</span><b>${esc(money(lang, stats.commission))}</b></div>
          <div class="meta-row"><span>${esc(t('dsp.open'))}</span><b>${esc(num(stats.openDisputes))}</b></div>
          <div class="meta-row"><span>${esc(t('rev.avg'))}</span><b>${esc(dec(stats.avgRating))}</b></div>
        </div>`,
      })}
    </div>`;
  return appShell({ ...shellProps({ t, lang, dir, user, path }), title: t('set.title'), subtitle: t('set.sub'), content, flash, error, active: '/app/settings' });
}
