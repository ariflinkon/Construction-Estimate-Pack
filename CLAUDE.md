# Construction Estimate Pack

An online tool of geckox.net for house owners, contractors, engineers and developers in Bangladesh. The owner is a solo developer who reviews, deploys and sells it, and writes in Bangla.

## Working rules

- No sign-up, payment, website menu or footer in this app. They belong to geckox.net (repository GeckoX-Business-Hub). The contract between the two is `docs/online-tools.md` there. What a package allows is set in the License Panel.
- A quotation, client link or client Excel file never holds costs, overhead or profit. `makeQuote()` is the only place that builds one.
- Every formula and constant is in `resources/js/lib/estimate.ts` and explained in `docs/ESTIMATING.md`. Change both together, and the tests.
- A market price has a source and a date. A price without a source is marked as a guess.
- An estimate keeps its own copy of the prices. Publishing market prices never changes a saved one.
- Never commit `.env` or credentials.

## How it is built

- Laravel 13, PHP 8.4 (web requests on the server run 8.3, so use nothing newer), Inertia 3, React 19, TypeScript, Tailwind 4. MariaDB on the server, SQLite in tests
- The browser does all calculation. The server keeps the estimate as JSON, and checks only what it depends on
- Autosave (`lib/save.ts`) sends the whole estimate with a revision number. An old tab gets 409. Unsaved work stays in the browser
- Fonts, shapes and the logo are those of geckox.net. The colours are of the building site (`resources/css/app.css`). Each category of work has one colour and icon everywhere, from `components/category.tsx`
- The side menu starts small on a desktop, with its button in the middle of the edge. The owner asked for this
- Every link goes through `to()`, because the app lives under `/estimate`
- Every text is in `resources/js/lang/{bn,en}.ts` and `lang/{bn,en}`
- Build with `npm run build` and commit `public/build`. No Node process on the server

## Commands

```
php artisan test                        # PHP tests
npm test && npm run types:check         # unit tests and types
npx playwright test --trace off         # browser tests, phone and desktop, with e2e/site.mjs as geckox.net
vendor/bin/pint && npm run check:fix    # code style
php artisan app:status                  # how the live app is doing
```
