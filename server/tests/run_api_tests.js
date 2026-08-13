const fetch = global.fetch || require('node-fetch');
const API = 'http://localhost:4000/api';
const results = [];

async function run() {
  try {
    // 1. GET list
    let r = await fetch(`${API}/appointments`);
    results.push({test: 'GET /appointments returns 200', pass: r.status===200});

    // 2. POST invalid (missing patient_name)
    r = await fetch(`${API}/appointments`, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ datetime: new Date().toISOString(), type: 'Checkup' })});
    results.push({test: 'POST /appointments validation (missing patient_name) -> 400', pass: r.status===400});

    // 3. POST valid
    const body = { patient_name: 'Test User', datetime: new Date(Date.now()+1000*60*60*24).toISOString(), type: 'Checkup', previous_missed:1, confirmed:false };
    r = await fetch(`${API}/appointments`, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)});
    const created = await r.json();
    results.push({test: 'POST /appointments create valid -> 201', pass: r.status===201 && created && created.id});

    // 4. GET by id
    r = await fetch(`${API}/appointments/${created.id}`);
    results.push({test: 'GET /appointments/:id returns 200', pass: r.status===200});

    // 5. PUT update confirmed
    r = await fetch(`${API}/appointments/${created.id}`, {method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ confirmed: true })});
    const updated = await r.json();
    results.push({test: 'PUT /appointments/:id updates confirmed', pass: updated && Number(updated.confirmed)===1});

    // 6. Filter confirmation=confirmed
    r = await fetch(`${API}/appointments?confirmation=confirmed`);
    const confirmedList = await r.json();
    results.push({test: 'Filter confirmation=confirmed returns array', pass: Array.isArray(confirmedList)});

    // 7. Filter by search
    r = await fetch(`${API}/appointments?search=Test User`);
    const searchList = await r.json();
    results.push({test: 'Search returns created appointment', pass: Array.isArray(searchList) && searchList.some(a=>a.id===created.id)});

    // 8. Risk field present
    results.push({test: 'Created appointment has risk_level, risk_explanation, suggested_action', pass: !!(created.risk_level && created.risk_explanation && created.suggested_action)});

    // 9. Stats endpoint
    r = await fetch(`${API}/stats`);
    const stats = await r.json();
    results.push({test: 'GET /stats returns counts', pass: stats && typeof stats.total==='number'});

    // 10. DELETE appointment
    r = await fetch(`${API}/appointments/${created.id}`, {method:'DELETE'});
    results.push({test: 'DELETE /appointments/:id returns 204', pass: r.status===204});

  } catch (e) {
    results.push({test: 'Exception during tests', pass: false, error: e.message});
  }

  console.log('API Test Results:\n');
  results.forEach(r=> console.log(`${r.pass ? 'PASS' : 'FAIL'} - ${r.test}${r.error ? ' - '+r.error : ''}`));
}

run();
