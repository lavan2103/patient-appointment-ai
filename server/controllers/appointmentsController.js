const service = require('../services/appointmentsService');
const validator = require('../validators/appointmentValidator');

async function list(req, res, next) {
  try {
    const { search, confirmation, risk } = req.query;
    const results = service.list({ search, confirmation, risk });
    res.json(results);
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const appt = service.get(req.params.id);
    if (!appt) return res.status(404).json({ error: 'Appointment not found' });
    res.json(appt);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { error, value } = validator.create.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });
    const appt = service.create(value);
    res.status(201).json(appt);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { error, value } = validator.update.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });
    const appt = service.update(req.params.id, value);
    res.json(appt);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    service.remove(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getOne, create, update, remove };