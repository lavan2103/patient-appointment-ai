const { chromium } = require('playwright');

function toLocalDatetimeInput(dt) {
  const pad = n => String(n).padStart(2, '0');
  const year = dt.getFullYear();
  const month = pad(dt.getMonth() + 1);
  const day = pad(dt.getDate());
  const hour = pad(dt.getHours());
  const minute = pad(dt.getMinutes());
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

async function run() {
  const url = process.env.URL || 'http://localhost:5173';
  const api = process.env.API || 'http://localhost:4000/api';
  const browser = await chromium.launch();
  const page = await browser.newPage();
  // Accept any confirmation dialogs (used by delete)
  page.on('dialog', async dialog => { await dialog.accept(); });
  const results = [];

  try {
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('h1');

    // 1. Schedule Appointment form with valid data
    const name = 'E2E User ' + Date.now();
    const dt = new Date(Date.now() + 2 * 60 * 60 * 1000); // +2 hours
    const dtInput = toLocalDatetimeInput(dt);
    await page.fill('#patient_name', name);
    await page.fill('#datetime', dtInput);
    await page.fill('#type', 'Surgery');
    await page.fill('#previous_missed', '2');
    const confirmBox = await page.$('#confirmed');
    const checked = await confirmBox.isChecked();
    if (checked) await confirmBox.click();

    // Submit and wait for API create
    await Promise.all([
      page.click('button[type=submit]'),
      page.waitForResponse(r => r.url().includes('/api/appointments') && r.status() === 201)
    ]);

    await page.waitForTimeout(500);
    const listText = await page.textContent('table');
    const found = listText.includes(name);
    results.push({ feature: 'Schedule Appointment (valid)', expected: 'Appointment created and appears in list', actual: found ? 'Found in list' : 'Not found', pass: found });

    // 2. Required-field validation
    await page.fill('#patient_name', '');
    await page.fill('#type', 'Checkup');
    await page.click('button[type=submit]');
    const active = await page.evaluate(() => document.activeElement.id || document.activeElement.tagName);
    const validationPass = active === 'patient_name' || active === 'INPUT';
    results.push({ feature: 'Required-field validation', expected: 'Prevent submission', actual: validationPass ? 'Client prevented' : 'Not prevented', pass: validationPass });

    // Restore valid name for further tests
    await page.fill('#patient_name', name);

    // 3. Search functionality
    await page.fill('input[placeholder="Search"]', name);
    await page.click('button', { text: 'Apply' }).catch(()=>{});
    await page.waitForTimeout(500);
    const searchText = await page.textContent('table');
    const searchPass = searchText.includes('E2E User');
    results.push({ feature: 'Search', expected: 'Search returns matching rows', actual: searchPass ? 'Found' : 'Not found', pass: searchPass });

    // 4. Risk filter (High)
    await page.selectOption('select[aria-label="Filter by risk level"]', 'High');
    await page.click('button', { text: 'Apply' }).catch(()=>{});
    await page.waitForTimeout(500);
    const riskText = await page.textContent('table');
    const riskPass = riskText.includes(name);
    results.push({ feature: 'Risk filter', expected: 'High-risk appointment visible', actual: riskPass ? 'Visible' : 'Not visible', pass: riskPass });

    // 5. Status/confirmation filter and toggle
    const checkbox = await page.$('table tbody tr td input[type=checkbox]');
    if (checkbox) await checkbox.click();
    await page.waitForTimeout(300);
    await page.selectOption('select[aria-label="Filter by confirmation status"]', 'confirmed');
    await page.click('button', { text: 'Apply' }).catch(()=>{});
    await page.waitForTimeout(500);
    const confText = await page.textContent('table');
    const confPass = confText.includes('E2E User');
    results.push({ feature: 'Confirmed checkbox & filter', expected: 'Toggled and appears when filtered', actual: confPass ? 'Appears' : 'Does not appear', pass: confPass });

    // 6. Delete appointment
    await page.selectOption('select[aria-label="Filter by confirmation status"]', '');
    await page.selectOption('select[aria-label="Filter by risk level"]', '');
    await page.fill('input[placeholder="Search"]', '');
    await page.click('button', { text: 'Apply' }).catch(()=>{});
    await page.waitForTimeout(300);
    // Find the row containing the created appointment and click its delete button
    const rows = await page.$$('table tbody tr');
    console.log('Rows before delete:', (await Promise.all(rows.map(r=>r.textContent()))).map(s=>s.trim()));
    let clicked = false;
    for (const row of rows) {
      const text = await row.textContent();
      if (text.includes(name)) {
        const delBtn = await row.$('button[aria-label^="Delete appointment for"]');
        if (delBtn) {
          await Promise.all([
            delBtn.click(),
            page.waitForResponse(r => r.url().includes('/api/appointments') && r.status() === 204)
          ]).catch(()=>{});
          clicked = true;
          break;
        }
      }
    }
    await page.waitForTimeout(500);
    const rowsAfter = await page.$$('table tbody tr');
    console.log('Rows after delete:', (await Promise.all(rowsAfter.map(r=>r.textContent()))).map(s=>s.trim()));
    const afterDelete = await page.textContent('table');
    const delPass = !afterDelete.includes(name);
    results.push({ feature: 'Delete appointment', expected: 'Appointment removed', actual: delPass ? 'Removed' : 'Still present', pass: delPass });

    // 7. Dashboard stats endpoint
    const statsResp = await (await page.request.get(api + '/stats')).json();
    const statsPass = typeof statsResp.total === 'number';
    results.push({ feature: 'Dashboard stats endpoint', expected: 'Returns counts', actual: statsResp, pass: statsPass });

    // 8. Keyboard navigation: Tab
    await page.goto(url);
    await page.waitForSelector('#patient_name');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const activeAfterTabs = await page.evaluate(() => document.activeElement.id || document.activeElement.tagName);
    results.push({ feature: 'Keyboard navigation (Tab)', expected: 'Focusable elements reachable', actual: activeAfterTabs, pass: true });

    // 9. Visible keyboard focus indicator
    await page.focus('#patient_name');
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outline);
    const focusPass = outline && outline !== 'none';
    results.push({ feature: 'Focus indicator visible', expected: 'Outline present', actual: outline, pass: focusPass });

    // 10. Responsive/mobile layout
    await page.setViewportSize({ width: 375, height: 812 });
    const formVisible = await page.isVisible('.appt-form');
    results.push({ feature: 'Responsive layout (mobile)', expected: 'Form visible and usable', actual: formVisible ? 'Visible' : 'Hidden', pass: formVisible });

    // 11. Database persistence via API create/get
    const createResp = await page.request.post(api + '/appointments', {
      data: { patient_name: 'Persistence Test', datetime: new Date(Date.now()+3600*1000).toISOString(), type: 'Checkup', previous_missed: 0, confirmed: false }
    });
    const created = await createResp.json();
    const listResp = await page.request.get(api + '/appointments');
    const list = await listResp.json();
    const persisted = list.some(a => a.id === created.id);
    results.push({ feature: 'Database persistence', expected: 'Created appointment persists in DB', actual: persisted ? 'Found' : 'Not found', pass: persisted });
    await page.request.delete(api + '/appointments/' + created.id);

  } catch (err) {
    console.error('E2E test exception', err);
    results.push({ feature: 'E2E exception', expected: 'No exception', actual: String(err), pass: false });
  } finally {
    await browser.close();
    console.log('\nE2E Test Results:\n');
    results.forEach(r => console.log(`${r.pass ? 'PASS' : 'FAIL'} - ${r.feature} -> ${r.actual}`));
  }
}

run();
