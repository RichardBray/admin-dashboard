import { useState } from 'react'
import { searchItems, captureError } from './api'

interface Result {
  title: string
  id: string
}

export function SearchBar() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [error, setError] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)

  const handleSearch = async () => {
    if (!query.trim()) return
    setSearching(true)
    setError(null)
    try {
      const data = await searchItems(query)
      setResults(data)
    } catch (err: unknown) {
      console.error('SearchBar error:', err)
      captureError(err)
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSearching(false)
    }
  }

  return (
    <>
      <h2>Search</h2>
      <div className="search-container">
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="Search settings, users, configs..."
            style={{ flex: 1 }}
          />
          <button onClick={handleSearch} disabled={searching}>
            {searching ? '...' : 'Search'}
          </button>
        </div>

        {error && <p className="error-msg">{error}</p>}

        <div className="results">
          {results.length > 0 && results.map(r => (
            <div key={r.id} className="result-item">{r.title}</div>
          ))}
          {results.length === 0 && query && !searching && !error && (
            <p style={{ color: 'var(--text)', fontSize: 14, paddingTop: 12 }}>No results found</p>
          )}
        </div>
      </div>
    </>
  )
}
