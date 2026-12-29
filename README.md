# Sheghl Market — شغل ماركت

Operations platform for an Arabic services marketplace: clients post projects, professionals
send offers, both sides follow orders, payments, commission and reviews. Server-rendered Node
(no build step) on a SQLite database.

## Run

```bash
npm start          # http://localhost:3300, seeds the demo database on first boot
PORT=8080 npm start
```

Node 22+ (uses `node:sqlite`). `SHEGHL_DB` overrides the database path.

## Roles and demo accounts

| Role | Email | Password | Lands on |
| --- | --- | --- | --- |
| Platform admin | admin@sheghl.app | admin1234 | `/app` |
| Operations | staff@sheghl.app | staff1234 | `/app` |
| Professional | provider@sheghl.app | provider1234 | `/m/provider` |
| Client | client@sheghl.app | client1234 | `/m/client` |

The login page lists all four; clicking one signs in directly (`/login/demo/<role>`).
Admins created from **Team & access** can sign in immediately with the password set there.

## What is inside

- **Landing** (`/`): categories, featured services, open projects, professionals, contact CTA.
  No pricing or plan pages anywhere in the product.
- **Dashboard** (`/app`): overview KPIs, 14-day order chart, status mix, latest orders, open
  projects; services, projects, offers, workspace, messages, payments, wallet, reviews,
  disputes, team and settings.
- **Services CRUD** (`/app/services`): create a service from a real form, delete it from a
  confirmation page. Records are written to SQLite and survive a reload.
- **Team & access** (`/app/team`): list admins and operations staff, add one with email,
  password and role, delete one. You cannot delete the account you are signed in with, and the
  last admin cannot be deleted.
- **Phone apps**: `/m/provider` and `/m/client`, 390-wide layout, same data and same language
  switch as the desktop.
- **Bilingual**: one dictionary module (`src/i18n.js` + `src/dict-app.js`) behind a `t()` helper,
  resolved from `?lang=` then a cookie. Arabic is RTL, English is LTR, layout mirrors through
  CSS logical properties. Every seeded row carries an `_en` twin, so the English interface has
  no Arabic copy and the Arabic interface has no English UI copy.
- **Logo**: one mark (`public/logo.svg`, same geometry as `public/favicon.svg`) rendered as a
  lockup on the landing header, login page, dashboard sidebar and both phone apps.

## Layout

```
server.js              routes, session, CRUD handlers
src/db.js              schema (bilingual columns) and query helpers
src/seed.js            demo data, Arabic + English
src/queries.js         read models
src/i18n.js            language resolution, t(), pick()
src/dict-app.js        dashboard + phone dictionary
src/ui.js              shell, components, icons, logo
src/views/*.js         landing, login, dashboard pages, phone apps
public/styles.css      one stylesheet, logical properties, 375/768/1280/1920
public/ui.js           mobile drawer only
scripts/shots.sh       docs screenshots with headless Chrome
docs/screenshots/      current screenshots
```

## Screenshots

`bash scripts/shots.sh http://localhost:3300` regenerates `docs/screenshots` at 1280 desktop and
390 phone widths.

Demo data: names, figures and prices are fictional.
