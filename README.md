# RadoRado

Node.js site (v0.5.0) for everything Matthew J. Alvarado makes: books, writing, art, photography, apps, videos, merch, music, and health projects.

The site is a small Node server with no runtime dependencies. It reads catalog data from `content/`, renders pages from `views.js`, and serves static files from `public/`.

## Run locally

Requires Node.js 22 or newer.

```bash
npm start
```

The server listens on `http://127.0.0.1:3000` unless `PORT` is set. Open that address in a browser.

Useful routes:

- `/` home and work catalog
- `/shop` shop links
- `/about` about page
- `/surprise` random work item
- `/health` JSON health check

## Check the project

```bash
npm run build
npm test
```

`npm run build` validates catalog data, page links, and source URLs. It checks the site files in a cleaned environment so a host such as GoDaddy can run the build. `npm test` runs the site tests.

## Package for GoDaddy Node.js Hosting

```bash
npm run package:godaddy
```

That command validates the project, runs tests, and writes an upload zip. Upload that zip to GoDaddy Node.js Hosting. A GitHub connection has to be created in the Node.js Hosting page before GoDaddy can import from the repository.

## Project layout

- `server.js` — HTTP server
- `catalog.js` — catalog helpers and search index
- `views.js` — HTML pages
- `content/` — pages, work entries, and allowed destination URLs
- `public/` — CSS, client JavaScript, fonts, and media
- `tools/` — validation, tests, credential scan, and packaging
