import { useState, useRef, useCallback } from 'react'
import { fetchUsers, fetchChartData, searchItems, saveSettings, computeReportData, AuthenticationError, RateLimitError, NetworkError, TimeoutError } from './api'

const CHAOS_ACTIONS = [
  { name: 'Fetch users', fn: () => fetchUsers() },
  { name: 'Fetch chart', fn: () => fetchChartData() },
  { name: 'Search query', fn: () => searchItems('test') },
  { name: 'Save settings', fn: () => saveSettings({ name: 'X', email: 'bad' }) },
  { name: 'Bad search', fn: () => searchItems('"><script>alert(1)</script>') },
  { name: 'Undefined access', fn: () => { const x: unknown = undefined; return (x as { foo: { bar: string } }).foo.bar } },
  { name: 'Stack overflow', fn: () => computeReportData(0) },
  {
    name: 'Unhandled rejection',
    fn: () => {
      // Fire-and-forget promise rejection
      new Promise((_, reject) => reject(new Error('Unhandled: background sync failed')))
    },
  },
  {
    name: 'Custom business error',
    fn: () => {
      class InsufficientCreditsError extends Error {
        constructor() {
          super('Insufficient credits: 0 remaining, 100 required')
          this.name = 'InsufficientCreditsError'
        }
      }
      throw new InsufficientCreditsError()
    },
  },
  {
    name: 'Chunk load error',
    fn: () => {
      throw new Error('Loading chunk 7 failed.\n(error: https://app.example.com/static/js/7.abc123.js)')
    },
  },
  {
    name: 'Auth expired (users)',
    fn: () => { throw new AuthenticationError('/api/users') },
  },
  {
    name: 'Auth expired (analytics)',
    fn: () => { throw new AuthenticationError('/api/analytics') },
  },
  {
    name: 'Auth expired (settings)',
    fn: () => { throw new AuthenticationError('/api/settings') },
  },
  {
    name: 'Rate limit (users)',
    fn: () => { throw new RateLimitError('/api/users', 45) },
  },
  {
    name: 'Rate limit (search)',
    fn: () => { throw new RateLimitError('/api/search', 60) },
  },
  {
    name: 'Network down (analytics)',
    fn: () => { throw new NetworkError('/api/analytics') },
  },
  {
    name: 'Network down (settings)',
    fn: () => { throw new NetworkError('/api/settings') },
  },
  {
    name: 'Timeout (users)',
    fn: () => { throw new TimeoutError('/api/users', 30000) },
  },
  {
    name: 'Timeout (search)',
    fn: () => { throw new TimeoutError('/api/search', 25000) },
  },
]

export function ChaosMode() {
  const [active, setActive] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const runRandomAction = useCallback(() => {
    const action = CHAOS_ACTIONS[Math.floor(Math.random() * CHAOS_ACTIONS.length)]
    console.log(`Running: ${action.name}`)
    try {
      const result = action.fn()
      if (result instanceof Promise) {
        result.catch(err => console.error(`Async error:`, err))
      }
    } catch (err) {
      console.error(`Error:`, err)
    }
  }, [])

  const toggle = () => {
    if (active) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      intervalRef.current = null
      setActive(false)
    } else {
      runRandomAction() // fire one immediately
      intervalRef.current = setInterval(runRandomAction, 5000 + Math.random() * 10000)
      setActive(true)
    }
  }

  return (
    <div className={`chaos-toggle ${active ? 'active' : ''}`}>
      <button onClick={toggle}>
        {active ? 'Stop Simulation' : 'Simulate Traffic'}
      </button>
    </div>
  )
}
