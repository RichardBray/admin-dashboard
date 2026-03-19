import { useEffect, useState } from 'react'
import { fetchChartData, captureError } from './api'

interface ChartData {
  labels: string[]
  values: number[]
}

export function ChartWidget() {
  const [data, setData] = useState<ChartData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setError(null)
    try {
      const result = await fetchChartData()
      // This will crash the component if result is undefined (caught by ErrorBoundary)
      setData(result as ChartData)
    } catch (err: unknown) {
      console.error('ChartWidget fetch error:', err)
      captureError(err)
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  useEffect(() => { load() }, [])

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
