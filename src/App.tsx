import { useState } from 'react'
import { UserTable } from './components/UserTable'
import { ChartWidget } from './components/ChartWidget'
import { SearchBar } from './components/SearchBar'
import { SettingsForm } from './components/SettingsForm'
import { ChaosMode } from './components/ChaosMode'
import { ErrorBoundary } from './components/ErrorBoundary'
import './App.css'

function App() {
  const [widgetKey, setWidgetKey] = useState(0)

  return (
    <div className="app">
      <header className="header">
        <h1>Dashboard</h1>
        <div className="header-actions">
          <button className="reset-btn" onClick={() => setWidgetKey(k => k + 1)}>
            Reset Widgets
          </button>
          <ChaosMode />
        </div>
      </header>

      <main className="dashboard" key={widgetKey}>
        <div className="widget wide">
          <ErrorBoundary name="User Table">
            <UserTable />
          </ErrorBoundary>
        </div>
        <div className="widget">
          <ErrorBoundary name="Chart">
            <ChartWidget />
          </ErrorBoundary>
        </div>
        <div className="widget">
          <ErrorBoundary name="Search">
            <SearchBar />
          </ErrorBoundary>
        </div>
        <div className="widget">
          <ErrorBoundary name="Settings">
            <SettingsForm />
          </ErrorBoundary>
        </div>
      </main>
    </div>
  )
}

export default App;
