import React, { useEffect, useState } from 'react'
import Dashboard from './components/Dashboard'
import AppointmentForm from './components/AppointmentForm'
import AppointmentList from './components/AppointmentList'
import api from './services/api'

export default function App() {
  const [appointments, setAppointments] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(false)

  const load = async (filters = {}) => {
    setLoading(true)
    const res = await api.list(filters)
    setAppointments(res)
    const s = await api.stats()
    setStats(s)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  return (
    <div className="app">
      <header>
        <h1>Patient Appointment AI</h1>
      </header>
      <main>
        <Dashboard stats={stats} />
        <div className="main-grid">
          <AppointmentForm onSaved={() => load()} />
          <AppointmentList appointments={appointments} refresh={load} loading={loading} />
        </div>
      </main>
    </div>
  )
}