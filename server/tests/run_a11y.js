const { chromium } = require('playwright');
const axeSource = require('axe-core').source;

async function run() {
  const url = process.env.URL || 'http://localhost:5173';
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });

  // inject axe
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () => {
    return await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2aa', 'section508'] } });
  });
  console.log('Accessibility violations:', results.violations.length);
  results.violations.forEach(v => {
    console.log(`- ${v.id}: ${v.help} (impact=${v.impact})`);
    v.nodes.forEach(n => {
      console.log('  Target:', n.target.join(', '));
      console.log('  Failure summary:', n.failureSummary);
    });
  });

  await browser.close();
}

run().catch(e => { console.error(e); process.exit(1); });
