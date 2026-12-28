import fs from 'node:fs';

const news = JSON.parse(fs.readFileSync('public/assets/data/news.json', 'utf8'));

const lines = news.flatMap(item => {
  const rules = [];
  if (item.numeric_id) {
    rules.push(`/${item.numeric_id}  /news/${item.id}  301!`);
  }
  if (item.short_slug) {
    rules.push(`/${item.short_slug}  /news/${item.id}  301!`);
  }
  return rules;
});

lines.push('/*  /index.html  200');
fs.writeFileSync('public/_redirects', lines.join('\n') + '\n');
console.log(`Generated ${lines.length - 1} redirects`);