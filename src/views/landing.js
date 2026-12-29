import { doc, esc, icon, catIcon, brandLockup, langSwitch } from '../ui.js';
import { getSetting, getSettingEn } from '../db.js';
import { pick } from '../i18n.js';
import { dayMonth, dec, money, num, plural } from '../format.js';

function publicNav({ t, lang, path }) {
  const links = [
    ['/', 'nav.home'],
    ['/#services', 'nav.services'],
    ['/#projects', 'nav.projects'],
    ['/#providers', 'nav.providers'],
  ];
  return `<header class="nav">
  <div class="nav-inner">
    <a class="brand" href="/" aria-label="${esc(t('brand.name'))}">${brandLockup(lang, { size: 34 })}</a>
    <nav class="nav-links">
      ${links.map(([href, key]) => `<a href="${href}">${esc(t(key))}</a>`).join('')}
    </nav>
    <div class="nav-actions">
      ${langSwitch(t, path)}
      <a class="btn btn-sm" href="/login">${esc(t('nav.login'))}</a>
    </div>
  </div>
</header>`;
}

function publicFooter({ t, lang }) {
  const phone = lang === 'en' ? getSettingEn('support_phone', '0100 445 2211') : getSetting('support_phone', '0100 445 2211');
  const email = getSetting('support_email', 'support@sheghl.app');
  const hours = lang === 'en' ? getSettingEn('support_hours') : getSetting('support_hours');
  const note = lang === 'en' ? getSettingEn('footer_note') : getSetting('footer_note');
  return `<footer class="footer">
  <div class="footer-inner">
    <div>
      <a href="/">${brandLockup(lang, { size: 36, light: true, tag: true })}</a>
      <p>${esc(t('brand.tagline'))}</p>
      <div class="footer-badges">
        <span>${icon('check', 14)} ${esc(t('home.proof.verified'))}</span>
        <span>${icon('check', 14)} ${esc(t('home.proof.escrow'))}</span>
      </div>
    </div>
    <div>
      <h4>${esc(t('footer.platform'))}</h4>
      <ul>
        <li><a href="/#services">${esc(t('nav.services'))}</a></li>
        <li><a href="/#projects">${esc(t('nav.projects'))}</a></li>
        <li><a href="/#providers">${esc(t('nav.providers'))}</a></li>
        <li><a href="/login">${esc(t('nav.login'))}</a></li>
      </ul>
    </div>
    <div>
      <h4>${esc(t('footer.support'))}</h4>
      <ul>
        <li dir="ltr">${esc(phone)}</li>
        <li dir="ltr">${esc(email)}</li>
        <li>${esc(hours)}</li>
        <li>${esc(t('footer.help'))}</li>
      </ul>
    </div>
    <div>
      <h4>${esc(t('footer.pros'))}</h4>
      <ul>
        <li>${esc(t('footer.join'))}</li>
        <li>${esc(t('footer.commission'))}</li>
        <li>${esc(t('footer.terms'))}</li>
        <li>${esc(t('footer.privacy'))}</li>
      </ul>
    </div>
  </div>
  <div class="footer-note">
    <span>© 2026 ${esc(t('brand.name'))} · ${esc(t('footer.rights'))}</span>
    <span>${esc(note)}</span>
  </div>
</footer>`;
}

export function landingPage({ t, lang, dir, path, kpis, series, featured, categories, projects, providers }) {
  const bars = () => {
    const s12 = series.slice(-12);
    const max = Math.max(...s12.map((s) => s.orders), 1);
    return `<div class="chart" aria-hidden="true">${s12.map((s) => `<div class="chart-col"><div class="chart-bar" style="height:${Math.max(8, Math.round((s.orders / max) * 100))}%"></div></div>`).join('')}</div>
      <div class="mini-axis"><span>${esc(dayMonth(lang, s12[0].day))}</span><span>${esc(dayMonth(lang, s12[Math.floor((s12.length - 1) / 2)].day))}</span><span>${esc(dayMonth(lang, s12[s12.length - 1].day))}</span></div>`;
  };

  const body = `${publicNav({ t, lang, path })}
<main>
  <section class="hero">
    <div class="hero-inner">
      <div class="hero-copy">
        <h1>${esc(t('home.hero.title'))}</h1>
        <p class="lead">${esc(t('home.hero.sub'))}</p>
        <div class="hero-actions">
          <a class="btn btn-lg" href="/login">${esc(t('home.hero.cta1'))}${icon('arrow', 17).replace('class="i"','class="i i-fwd"')}</a>
          <a class="btn btn-outline btn-lg" href="#services">${esc(t('home.hero.cta2'))}</a>
        </div>
        <div class="hero-proof">
          <span>${icon('check', 15)} ${esc(t('home.proof.verified'))}</span>
          <span>${icon('check', 15)} ${esc(t('home.proof.escrow'))}</span>
          <span>${icon('check', 15)} ${esc(t('home.proof.mobile'))}</span>
        </div>
      </div>
      <div class="hero-panel">
        <div class="hero-panel-head"><h3>${esc(t('home.panel.title'))}</h3><span>${esc(t('home.panel.note'))}</span></div>
        <div class="mini-kpis">
          <div class="mini-kpi"><b>${esc(num(kpis.services))}</b><span>${esc(t('home.kpi.services'))}</span></div>
          <div class="mini-kpi"><b>${esc(num(kpis.providers))}</b><span>${esc(t('home.kpi.providers'))}</span></div>
          <div class="mini-kpi"><b>${esc(dec(kpis.rating))}</b><span>${esc(t('home.kpi.rating'))}</span></div>
        </div>
        ${bars()}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div><h2>${esc(t('home.cats.title'))}</h2><p>${esc(t('home.cats.sub'))}</p></div></div>
    <div class="cat-grid">
      ${categories.map((c) => `<a class="cat-card" href="#services"><span class="cat-ico">${catIcon(c.id, 18)}</span><span><b>${esc(pick(lang, c, 'name'))}</b><small>${esc(plural(lang, c.services, 'svc.count', t))}</small></span></a>`).join('')}
    </div>
  </section>

  <section class="section alt" id="services">
    <div class="section-head">
      <div><h2>${esc(t('home.featured.title'))}</h2><p>${esc(t('home.featured.sub'))}</p></div>
      <a class="more" href="/login">${esc(t('nav.quote'))}${icon('arrow', 15).replace('class="i"','class="i i-fwd"')}</a>
    </div>
    <div class="svc-grid">
      ${featured.map((f) => `<article class="svc-card">
        <div class="svc-thumb">${f.photo ? `<img src="${esc(f.photo)}" alt="${esc(pick(lang, f, 'title'))}" loading="lazy" />` : catIcon(f.category_id, 26)}</div>
        <div class="svc-body">
          <h4>${esc(pick(lang, f, 'title'))}</h4>
          <span class="cell-sub">${esc(pick(lang, f, 'provider'))}</span>
          <div class="svc-meta">
            <span class="svc-price">${esc(t('home.from'))} ${esc(money(lang, f.price_from))}</span>
            <span class="svc-rate">${icon('star', 14)} ${esc(dec(f.rating))}</span>
          </div>
        </div>
      </article>`).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div><h2>${esc(t('home.how.title'))}</h2><p>${esc(t('home.how.sub'))}</p></div></div>
    <div class="feature-grid">
      ${[['briefcase', 1], ['receipt', 2], ['box', 3], ['shield', 4]].map(([ic, n]) => `<div class="feature">
        <div class="ico">${icon(ic, 21)}</div>
        <h3>${esc(t(`home.how.${n}.t`))}</h3>
        <p>${esc(t(`home.how.${n}.d`))}</p>
      </div>`).join('')}
    </div>
  </section>

  <section class="section alt" id="projects">
    <div class="section-head"><div><h2>${esc(t('home.projects.title'))}</h2><p>${esc(t('home.projects.sub'))}</p></div></div>
    <div class="two-col">
      <div class="list-card">
        <h3>${esc(t('home.projects.title'))}</h3>
        ${projects.map((p) => `<div class="row-item">
          <span class="avatar">${esc(pick(lang, p, 'title').charAt(0))}</span>
          <span><b>${esc(pick(lang, p, 'title'))}</b><small>${esc(pick(lang, p, 'category'))} · ${esc(pick(lang, p, 'client'))}</small></span>
          <span class="right"><b>${esc(money(lang, p.budget))}</b><small>${esc(plural(lang, p.offers_count, 'home.projects.offers', t))}</small></span>
        </div>`).join('')}
      </div>
      <div class="list-card" id="providers">
        <h3>${esc(t('home.providers.title'))}</h3>
        ${providers.map((p) => `<div class="row-item">
          <span class="avatar">${esc(pick(lang, p, 'name').charAt(0))}</span>
          <span><b>${esc(pick(lang, p, 'name'))}</b><small>${esc(pick(lang, p, 'title'))} · ${esc(pick(lang, p, 'city'))}</small></span>
          <span class="right"><b>${icon('star', 13)} ${esc(dec(p.rating))}</b><small>${esc(plural(lang, p.completed, 'home.providers.completed', t))}</small></span>
        </div>`).join('')}
      </div>
    </div>
  </section>

  <section class="cta-band">
    <div class="cta-inner">
      <div><h2>${esc(t('home.cta.title'))}</h2><p>${esc(t('home.cta.sub'))}</p></div>
      <div class="cta-actions">
        <a class="btn btn-lg" href="/login">${esc(t('home.cta.btn'))}</a>
        <a class="btn btn-outline btn-lg" href="/login">${esc(t('home.cta.btn2'))}</a>
      </div>
    </div>
  </section>
</main>
${publicFooter({ t, lang })}`;

  return doc({ lang, dir, title: `${t('brand.name')} · ${t('brand.tag')}`, description: t('brand.tagline'), body });
}
