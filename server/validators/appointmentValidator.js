const Joi = require('joi');

const create = Joi.object({
  patient_name: Joi.string().min(1).max(200).required(),
  datetime: Joi.string().required().custom((value, helpers) => {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return helpers.error('any.invalid');
    return value;
  }),
  type: Joi.string().min(1).max(100).required(),
  previous_missed: Joi.number().integer().min(0).default(0),
  confirmed: Joi.boolean().default(false)
});

const update = Joi.object({
  patient_name: Joi.string().min(1).max(200),
  datetime: Joi.string().custom((value, helpers) => {
    if (value === undefined) return value;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return helpers.error('any.invalid');
    return value;
  }),
  type: Joi.string().min(1).max(100),
  previous_missed: Joi.number().integer().min(0),
  confirmed: Joi.boolean()
});

module.exports = { create, update };