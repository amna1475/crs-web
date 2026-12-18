// Usage: node scripts/vitals.js lh.json
// Prints Lighthouse category scores + core metrics, exits 1 if a target (>= 90) is missed.
const fs = require('node:fs');

const file = process.argv[2] || 'lh.json';
const lh = JSON.parse(fs.readFileSync(file, 'utf8'));
const pct = (c) => Math.round((lh.categories[c]?.score ?? 0) * 100);
const a = (id) => lh.audits[id]?.displayValue ?? 'n/a';

const scores = {
  performance: pct('performance'),
  accessibility: pct('accessibility'),
  'best-practices': pct('best-practices'),
  seo: pct('seo'),
};
console.table(scores);
console.table({ FCP: a('first-contentful-paint'), LCP: a('largest-contentful-paint'), TBT: a('total-blocking-time'), CLS: a('cumulative-layout-shift') });

const failed = ['performance', 'accessibility'].filter((k) => scores[k] < 90);
if (failed.length) {
  console.error(`Below target (90): ${failed.join(', ')}`);
  process.exit(1);
}
console.log('Targets met: performance >= 90 and accessibility >= 90');
