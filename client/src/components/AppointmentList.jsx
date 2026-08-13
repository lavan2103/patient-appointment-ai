import React, { useState } from 'react'
import api from '../services/api'

export default function AppointmentList({ appointments = [], refresh, loading }) {
  const [search, setSearch] = useState('')
  const [filterRisk, setFilterRisk] = useState('')
  const [filterConfirm, setFilterConfirm] = useState('')

  const doSearch = async () => {
    await refresh({ search: search || undefined, risk: filterRisk || undefined, confirmation: filterConfirm || undefined })
  }

  const remove = async (id) => {
    if (!confirm('Delete appointment?')) return
    await api.remove(id)
    refresh()
  }

  const toggleConfirm = async (item) => {
    await api.update(item.id, { confirmed: !item.confirmed })
    refresh()
  }

  return (
    <section className="appt-list">
      <h2>Appointments</h2>
      <div className="controls">
        <input placeholder="Search" value={search} onChange={e=>setSearch(e.target.value)} />
        <select aria-label="Filter by risk level" value={filterRisk} onChange={e=>setFilterRisk(e.target.value)}>
          <option value="">All Risks</option>
          <option>Low</option>
          <option>Medium</option>
          <option>High</option>
        </select>
        <select aria-label="Filter by confirmation status" value={filterConfirm} onChange={e=>setFilterConfirm(e.target.value)}>
          <option value="">All</option>
          <option value="confirmed">Confirmed</option>
          <option value="unconfirmed">Unconfirmed</option>
        </select>
        <button onClick={doSearch}>Apply</button>
      </div>
      {loading ? <div>Loading...</div> : (
        <table>
          <caption>Appointments list</caption>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Patient</th>
              <th scope="col">Type</th>
              <th scope="col">Missed</th>
              <th scope="col">Confirmed</th>
              <th scope="col">Risk</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map(a=> (
              <tr key={a.id} className={a.risk_level === 'High' ? 'high' : ''}>
                <td>{new Date(a.datetime).toLocaleString()}</td>
                <td>{a.patient_name}</td>
                <td>{a.type}</td>
                <td>{a.previous_missed}</td>
                <td><input type="checkbox" aria-label={`Toggle confirmation for ${a.patient_name}`} checked={Boolean(a.confirmed)} onChange={()=>toggleConfirm(a)} /></td>
                <td>
                  <strong>{a.risk_level}</strong>
                  <div className="explain">{a.risk_explanation}</div>
                  <div className="action">{a.suggested_action}</div>
                </td>
                <td>
                  <button onClick={()=>remove(a.id)} aria-label={`Delete appointment for ${a.patient_name}`}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}