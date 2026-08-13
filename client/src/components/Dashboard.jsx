import React from 'react'

export default function Dashboard({ stats = {} }) {
  return (
    <section className="dashboard" aria-live="polite" role="status" aria-atomic="true">
      <div className="card">Total<br/><strong>{stats.total ?? 0}</strong></div>
      <div className="card">Confirmed<br/><strong>{stats.confirmed ?? 0}</strong></div>
      <div className="card">Unconfirmed<br/><strong>{stats.unconfirmed ?? 0}</strong></div>
      <div className="card">High Risk<br/><strong>{stats.highRisk ?? 0}</strong></div>
    </section>
  )
}