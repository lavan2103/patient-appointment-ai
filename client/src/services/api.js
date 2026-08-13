const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000'
const API_BASE = (rawApiUrl.replace(/\/$/, '')) + '/api'

async function request(path, opts = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || 'Request failed')
  }
  return res.status === 204 ? null : res.json()
}

export default {
  list(filters = {}) {
    const params = new URLSearchParams(filters).toString()
    return request(`/appointments?${params}`)
  },
  stats() { return request('/stats') },
  create(data) { return request('/appointments', { method: 'POST', body: JSON.stringify(data) }) },
  update(id, data) { return request(`/appointments/${id}`, { method: 'PUT', body: JSON.stringify(data) }) },
  remove(id) { return request(`/appointments/${id}`, { method: 'DELETE' }) }
}