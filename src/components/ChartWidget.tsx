import { useEffect, useRef, useState } from 'react'
import { fetchChartData, captureError, RateLimitError } from './api'

interface ChartData {
  labels: string[]
  values: number[]
}

export function ChartWidget() {
  const [data, setData] = useState<ChartData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = async () => {
    setError(null)
    if (retryTimer.current) {
      clearTimeout(retryTimer.current)
      retryTimer.current = null
    }
    try {
      const result = await fetchChartData()
      // This will crash the component if result is undefined (caught by ErrorBoundary)
      setData(result as ChartData)
    } catch (err: unknown) {
      console.error('ChartWidget fetch error:', err)
      if (err instanceof RateLimitError) {
        // Auto-retry after the server-specified delay; don't report to Sentry
        setError(`Rate limited — retrying in ${err.retryAfter}s`)
        retryTimer.current = setTimeout(() => load(), err.retryAfter * 1000)
      } else {
        captureError(err)
        setError(err instanceof Error ? err.message : String(err))
      }
    }
  }

  useEffect(() => {
    load()
    return () => {
      if (retryTimer.current) clearTimeout(retryTimer.current)
    }
  }, [])


  if (error) {
    return (
      <>
        <h2>Weekly Traffic</h2>
        <p className="error-msg">{error}</p>
        <button onClick={load} style={{ marginTop: 8, fontSize: 13 }}>Retry</button>
      </>
    )
  }

  if (!data) return <><h2>Weekly Traffic</h2><p className="loading">Loading chart...</p></>

  // This will throw if values contain NaN/null — caught by ErrorBoundary
  const max = Math.max(...data.values)

  return (
    <>
      <h2>Weekly Traffic</h2>
      <div className="chart-container">
        {data.values.map((val, i) => (
          <div
            key={i}
            className="bar"
            style={{ height: `${(val / max) * 100}%` }}
            title={`${data.labels[i]}: ${val}`}
          />
        ))}
      </div>
    </>
  )
}
