import { useEffect, useRef, useState } from 'react'
import { fetchUsers, captureError, RateLimitError } from './api'

interface User {
  id: number
  name: string
  email: string
  status: string
  role: string
}

export function UserTable() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    if (retryTimer.current) {
      clearTimeout(retryTimer.current)
      retryTimer.current = null
    }
    try {
      const data = await fetchUsers()
      setUsers(data as User[])
    } catch (err: unknown) {
      console.error('UserTable fetch error:', err)
      if (err instanceof RateLimitError) {
        // Auto-retry after the server-specified delay; don't report to Sentry
        setError(`Rate limited — retrying in ${err.retryAfter}s`)
        retryTimer.current = setTimeout(() => load(), err.retryAfter * 1000)
      } else {
        captureError(err)
        setError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    return () => {
      if (retryTimer.current) clearTimeout(retryTimer.current)
    }
  }, [])

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Users</h2>
        <button onClick={load} style={{ fontSize: 13, padding: '4px 12px' }}>Refresh</button>
      </div>

      {loading && <p className="loading">Loading users...</p>}
      {error && <p className="error-msg">Error: {error}</p>}

      {!loading && !error && (
        <table>
          <thead>
            <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id}>
                <td>{user.name.toUpperCase()}</td>
                <td>{user.email}</td>
                <td>{user.role}</td>
                <td><span className={`status ${user.status}`}>{user.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
