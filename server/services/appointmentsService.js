const { v4: uuidv4 } = require('uuid');
const db = require('../db');

function classifyRisk(appt) {
  const now = new Date();
  const apptDate = new Date(appt.datetime);
  const hoursUntil = (apptDate - now) / (1000 * 60 * 60);

  // base score
  let score = 0;
  let reasons = [];

  if (appt.previous_missed >= 2) {
    score += 3;
    reasons.push('Multiple previous missed appointments');
  } else if (appt.previous_missed === 1) {
    score += 1;
    reasons.push('One previous missed appointment');
  }

  if (!appt.confirmed) {
    score += 2;
    reasons.push('Appointment not confirmed');
  }

  const highRiskTypes = ['Surgery', 'Procedure', 'Procedure Follow-up'];
  if (highRiskTypes.includes(appt.type)) {
    score += 2;
    reasons.push(`Appointment type: ${appt.type}`);
  }

  if (hoursUntil <= 48) {
    score += 1;
    reasons.push('Appointment within 48 hours');
  }

  let risk = 'Low';
  if (score >= 5) risk = 'High';
  else if (score >= 3) risk = 'Medium';

  const explanation = reasons.length ? reasons.join('; ') : 'No immediate risk factors identified';

  let suggested_action = 'Standard reminder';
  if (risk === 'High') suggested_action = 'Call patient and send SMS reminder; confirm attendance';
  else if (risk === 'Medium') suggested_action = 'Send reminder and request confirmation';

  return { risk, explanation, suggested_action };
}

module.exports = {
  list(filters) {
    return db.query(filters);
  },
  stats() {
    return db.getStats();
  },
  get(id) {
    return db.getById(id);
  },
  create(data) {
    const appt = {
      id: uuidv4(),
      patient_name: data.patient_name,
      datetime: data.datetime,
      type: data.type,
      previous_missed: Number(data.previous_missed || 0),
      confirmed: data.confirmed ? 1 : 0
    };
    const { risk, explanation, suggested_action } = classifyRisk(appt);
    appt.risk_level = risk;
    appt.risk_explanation = explanation;
    appt.suggested_action = suggested_action;
    db.insert(appt);
    return appt;
  },
  update(id, data) {
    const existing = db.getById(id);
    if (!existing) throw new Error('Not found');
    const appt = {
      id,
      patient_name: data.patient_name || existing.patient_name,
      datetime: data.datetime || existing.datetime,
      type: data.type || existing.type,
      previous_missed: Number(data.previous_missed ?? existing.previous_missed),
      confirmed: data.confirmed !== undefined ? (data.confirmed ? 1 : 0) : existing.confirmed
    };
    const { risk, explanation, suggested_action } = classifyRisk(appt);
    appt.risk_level = risk;
    appt.risk_explanation = explanation;
    appt.suggested_action = suggested_action;
    db.update(appt);
    return appt;
  },
  remove(id) {
    return db.delete(id);
  }
};