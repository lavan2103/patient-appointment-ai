import React, { useState } from 'react'
import api from '../services/api'

const initial = { patient_name: '', datetime: '', type: '', previous_missed: 0, confirmed: false }

export default function AppointmentForm({ onSaved }) {
  const [form, setForm] = useState(initial)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const save = async (e) => {
    e.preventDefault(); setError(null); setLoading(true)
    try {
      await api.create(form)
      setForm(initial)
      onSaved && onSaved()
    } catch (err) { setError(err.message) }
    setLoading(false)
  }

  return (
    <form className="appt-form" onSubmit={save}>
      <h2>Schedule Appointment</h2>
      {error && <div className="error" role="alert" aria-live="assertive">{error}</div>}
      <label htmlFor="patient_name">Patient name
        <input id="patient_name" value={form.patient_name} onChange={e=>setForm({...form, patient_name:e.target.value})} required />
      </label>
      <label htmlFor="datetime">Date & Time
        <input id="datetime" type="datetime-local" value={form.datetime} onChange={e=>setForm({...form, datetime:e.target.value})} required />
      </label>
      <label htmlFor="type">Type
        <input id="type" value={form.type} onChange={e=>setForm({...form, type:e.target.value})} placeholder="Checkup, Surgery, Procedure" required />
      </label>
      <label htmlFor="previous_missed">Previous missed
        <input id="previous_missed" type="number" min="0" value={form.previous_missed} onChange={e=>setForm({...form, previous_missed:Number(e.target.value)})} />
      </label>
      <label htmlFor="confirmed">Confirmed
        <input id="confirmed" type="checkbox" checked={form.confirmed} onChange={e=>setForm({...form, confirmed:e.target.checked})} />
      </label>
      <button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save'}</button>
    </form>
  )
}