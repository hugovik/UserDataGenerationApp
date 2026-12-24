# MockData Studio
A browser-only synthetic user dataset generator built with React 19 and Faker.js.

## Run locally
```sh
npm ci
npm start
npm run test:data
npm run build
```

## Version 2.0
- 46 built-in fields, selectable groups, search and custom text/integer/boolean/date/UUID/choice fields.
- 1–10,000 records, five locales, seed and reference-date reproducibility, regional city/province/postal combinations.
- Canadian utility template and Alberta-only filter; test account identifiers are intentionally not production identifiers.
- Browser-local named templates, dark mode, paged preview, code preview.
- JSON, CSV, SQL (SQLite, PostgreSQL, MySQL, SQL Server), Firebase JSON, XML and native Excel XLSX.
- CSV formula-injection protection, XML escaping, typed spreadsheet cells and reserved example.com emails.

All processing is local. No real customer data is needed. Region-compatible mock addresses are not validated deliverable addresses; phone values outside North America are generated patterns, not verified unassigned numbers. Financial and utility identifiers are placeholders; the avatar URL uses a reserved example domain. Generated data must not be used for real transactions or contacting people. Edge cases deliberately introduce unusual values.

The legacy Create React App build pipeline is retained for compatibility with the original GitHub Pages deployment. Do not deploy until the changes are approved.
