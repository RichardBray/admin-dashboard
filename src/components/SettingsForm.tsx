import { useState } from 'react'
import { saveSettings, captureError } from './api'

export function SettingsForm() {
  const [name, setName] = useState('Acme Corp')
  const [email, setEmail] = useState('admin@acme.com')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    setSuccess(false)
    try {
      await saveSettings({ name, email })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 2000)
    } catch (err: unknown) {
      console.error('SettingsForm save error:', err)
      captureError(err)
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  const handleDangerousReset = () => {
    // Intentionally buggy: accessing property on null
    const config = null as unknown as { defaults: { name: string } }
    setName(config.defaults.name)
  }

  return (
    <>
      <h2>Settings</h2>
      <div className="settings-form">
        <div className="form-group">
          <label>Company Name</label>
          <input value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Admin Email</label>
          <input value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div className="form-actions">
          <button className="save-btn" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button onClick={handleDangerousReset}>Reset to Defaults</button>
        </div>
        {error && <p className="error-msg">{error}</p>}
        {success && <p style={{ color: 'var(--success)', fontSize: 13 }}>Settings saved!</p>}
      </div>
    </>
  )
}
