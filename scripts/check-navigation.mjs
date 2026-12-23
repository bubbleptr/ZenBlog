import assert from 'node:assert/strict';

// Use a Cloudflare preview: Astro's own preview does not apply _headers.
const base = new URL(process.argv[2] ?? 'http://127.0.0.1:8787');
const pages = new Set();
const styles = new Set();
const collect = (links) => ({
  element(el) {
    links.add(el.getAttribute('href'));
  },
});

for (const home of ['/', '/zh/']) {
  const previousCount = pages.size;
  const response = await fetch(new URL(home, base));
  assert.equal(response.status, 200, home);
  await new HTMLRewriter()
    .on('header nav a[href]', collect(pages))
    .on('link[rel="stylesheet"][href^="/_astro/"]', collect(styles))
    .transform(response)
    .text();
  assert.ok(pages.size > previousCount, `Missing navigation on ${home}`);
}

assert.ok(styles.size, 'Expected built stylesheets');
const errors = [];
for (const path of [...pages, ...styles]) {
  const response = await fetch(new URL(path, base), { method: 'HEAD', redirect: 'manual' });
  if (response.status !== 200) {
    errors.push(`${path} returned ${response.status}`);
    continue;
  }
  const policy = response.headers.get('cache-control') ?? '';
  const ages = [...policy.matchAll(/(?:^|,\s*)max-age=(\d+)/gi)];
  const age = Number(ages[0]?.[1]);
  const validAge = pages.has(path)
    ? age > 0 && age <= 60
    : age > 60 && policy.includes('immutable');
  if (ages.length !== 1 || !validAge || /\bno-(cache|store)\b/i.test(policy)) {
    errors.push(`${path} has invalid Cache-Control: ${policy}`);
  }
}
assert.equal(errors.length, 0, errors.join('\n'));
console.log(`Verified ${pages.size} navigation targets and ${styles.size} stylesheets.`);
