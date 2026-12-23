# Construction Estimate Pack

Building cost estimates, BOQ and quotations for Bangladesh, in Bangla and English. It is an online tool of [geckox.net](https://geckox.net), listed in the Tools menu, and runs at `geckox.net/estimate`.

- Free calculators at `/estimate/quick`: house cost, one piece of work, unit converter
- Full estimates: measurements, materials with waste, own prices, overhead and profit, payment stages, real cost against estimate
- Quotation, internal sheet, BOQ without prices and shopping list for print or PDF; Excel with formulas; a link for the client
- Excel files open in GeckoX Site Log's BOQ import

Accounts, packages and payments are on geckox.net. There is no sign-up here.

## Run it

```
composer install && npm ci
cp .env.example .env && php artisan key:generate && touch database/database.sqlite
php artisan migrate --seed
npm run build && php artisan serve
```

The calculators open at `/quick`. Signing in needs geckox.net, or its stand-in from `e2e/site.mjs`, which the browser tests start by themselves.

More: [CLAUDE.md](CLAUDE.md) for how it is built, [docs/ESTIMATING.md](docs/ESTIMATING.md) for the formulas, [docs/OPERATIONS.md](docs/OPERATIONS.md) for the live server.
