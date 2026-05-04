import { useState, useEffect } from 'react'
import LandingPage from './LandingPage'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export default function App() {
  const [showLanding, setShowLanding] = useState(true)
  const [users, setUsers] = useState([])
  const [events, setEvents] = useState([])
  const [userId, setUserId] = useState('')
  const [eventType, setEventType] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState([])
  const [tab, setTab] = useState('evaluate')
  const [matrix, setMatrix] = useState(null)
  const [matrixLoading, setMatrixLoading] = useState(false)

  // Segments state
  const [segments, setSegments] = useState(null)
  const [segLoading, setSegLoading] = useState(false)

  // Feedback state
  const [feedbackAction, setFeedbackAction] = useState(null)
  const [feedbackResult, setFeedbackResult] = useState(null)
  const [feedbackLoading, setFeedbackLoading] = useState(false)
  const [showHero, setShowHero] = useState(true)
  const [showHowItWorks, setShowHowItWorks] = useState(false)

  // Data upload state
  const [dataSchema, setDataSchema] = useState(null)
  const [uploadStatus, setUploadStatus] = useState(null)
  const [uploading, setUploading] = useState(false)

  // A/B comparison state
  const [abCompare, setAbCompare] = useState(null)
  const [abLoading, setAbLoading] = useState(false)
  const [abStep, setAbStep] = useState(1)
  const [abPresets, setAbPresets] = useState(null)
  const [abConfig, setAbConfig] = useState({
    experiment_name: '',
    hypothesis: '',
    test_type: 'send_aggressiveness',
    audience_pct: 100,
    split_ratio: 50,
    duration_days: 14,
    event_types: [],
  })

  useEffect(() => {
    Promise.all([
      fetch(`${API}/users`).then(r => r.json()),
      fetch(`${API}/events`).then(r => r.json()),
      fetch(`${API}/ab-presets`).then(r => r.json()),
    ]).then(([u, e, p]) => {
      setUsers(u); setEvents(e); setAbPresets(p)
      if (u.length) setUserId(u[0].id)
      if (e.length) setEventType(e[0].id)
    }).catch(() => setError('Cannot reach backend — is it running on :8000?'))
  }, [])

  const refreshData = async () => {
    const [u, e] = await Promise.all([
      fetch(`${API}/users`).then(r => r.json()),
      fetch(`${API}/events`).then(r => r.json()),
    ])
    setUsers(u); setEvents(e)
    if (u.length) setUserId(u[0].id)
    if (e.length) setEventType(e[0].id)
    setResult(null); setMatrix(null); setSegments(null)
  }

  const loadSchema = async () => {
    if (!dataSchema) {
      const res = await fetch(`${API}/schema`)
      setDataSchema(await res.json())
    }
  }

  const uploadCombined = async (usersData, eventsData) => {
    setUploading(true); setUploadStatus(null)
    try {
      const body = {}
      if (usersData && usersData.length) body.users = usersData
      if (eventsData && eventsData.length) body.events = eventsData
      const res = await fetch(`${API}/upload-combined`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.detail || 'Upload failed')
      const parts = []
      if (result.users_loaded) parts.push(`${result.users_loaded} users`)
      if (result.events_loaded) parts.push(`${result.events_loaded} events`)
      setUploadStatus({ type: 'success', message: `Loaded ${parts.join(' and ')} successfully` })
      setDataSchema(null) // refresh schema
      await refreshData()
    } catch (e) { setUploadStatus({ type: 'error', message: `${e.message}` }) }
    finally { setUploading(false) }
  }

  const uploadSingleType = async (type, data) => {
    setUploading(true); setUploadStatus(null)
    try {
      const body = type === 'users' ? { users: data } : { events: data }
      const res = await fetch(`${API}/upload-combined`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.detail || 'Upload failed')
      setUploadStatus({ type: 'success', message: `Loaded ${result.users_loaded || result.events_loaded} ${type}` })
      await refreshData()
    } catch (e) { setUploadStatus({ type: 'error', message: `${e.message}` }) }
    finally { setUploading(false) }
  }

  const parseCSVToJSON = (csvText) => {
    const lines = csvText.trim().split('\n')
    if (lines.length < 2) return []
    const headers = lines[0].split(',')
    return lines.slice(1).filter(l => l.trim()).map(line => {
      const vals = line.split(',')
      const obj = {}
      headers.forEach((h, i) => {
        let v = (vals[i] || '').trim()
        if (v === 'true' || v === 'True') v = true
        else if (v === 'false' || v === 'False') v = false
        else if (!isNaN(v) && v !== '') v = Number(v)
        obj[h.trim()] = v
      })
      return obj
    })
  }

  const resetData = async () => {
    setUploading(true)
    try {
      await fetch(`${API}/reset-data`, { method: 'POST' })
      setUploadStatus({ type: 'success', message: 'Reset to built-in demo data' })
      await refreshData()
    } catch (e) { setUploadStatus({ type: 'error', message: `${e.message}` }) }
    finally { setUploading(false) }
  }

  const handleUnifiedUpload = (e) => {
    const files = Array.from(e.target.files)
    if (!files.length) return
    let allUsers = [], allEvents = []
    let processed = 0
    files.forEach(file => {
      const reader = new FileReader()
      reader.onload = (ev) => {
        const text = ev.target.result
        try {
          if (file.name.endsWith('.csv')) {
            const rows = parseCSVToJSON(text)
            if (rows.length && rows[0].open_rate !== undefined) allUsers.push(...rows)
            else if (rows.length && rows[0].importance !== undefined) allEvents.push(...rows)
            else if (file.name.toLowerCase().includes('user')) allUsers.push(...rows)
            else if (file.name.toLowerCase().includes('event')) allEvents.push(...rows)
            else allUsers.push(...rows) // default
          } else {
            const data = JSON.parse(text)
            if (data.users || data.events) {
              if (data.users) allUsers.push(...(Array.isArray(data.users) ? data.users : Object.values(data.users)))
              if (data.events) allEvents.push(...(Array.isArray(data.events) ? data.events : Object.values(data.events)))
            } else if (Array.isArray(data)) {
              if (data.length && data[0].open_rate !== undefined) allUsers.push(...data)
              else if (data.length && data[0].importance !== undefined) allEvents.push(...data)
              else if (file.name.toLowerCase().includes('user')) allUsers.push(...data)
              else if (file.name.toLowerCase().includes('event')) allEvents.push(...data)
            }
          }
        } catch { setUploadStatus({ type: 'error', message: `Could not parse ${file.name}` }) }
        processed++
        if (processed === files.length) {
          uploadCombined(allUsers, allEvents)
        }
      }
      reader.readAsText(file)
    })
    e.target.value = '' // reset input
  }

  const selectedUser = users.find(u => u.id === userId)
  const selectedEvent = events.find(e => e.id === eventType)

  const run = async () => {
    setLoading(true); setError(''); setResult(null); setFeedbackAction(null); setFeedbackResult(null)
    try {
      const res = await fetch(`${API}/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, event_type: eventType }),
      })
      if (!res.ok) throw new Error(await res.text())
      const data = await res.json()
      setResult(data)
      setHistory(prev => [data, ...prev].slice(0, 20))
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const runMatrix = async () => {
    setMatrixLoading(true)
    try {
      const res = await fetch(`${API}/evaluate-all`, { method: 'POST' })
      setMatrix(await res.json())
    } catch (e) { setError(e.message) }
    finally { setMatrixLoading(false) }
  }

  const loadSegments = async () => {
    setSegLoading(true)
    try {
      const res = await fetch(`${API}/segments`)
      setSegments(await res.json())
    } catch (e) { setError(e.message) }
    finally { setSegLoading(false) }
  }

  const sendFeedback = async (action) => {
    if (!result) return
    setFeedbackLoading(true); setFeedbackAction(action)
    try {
      const res = await fetch(`${API}/simulate-feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, event_type: eventType, action }),
      })
      setFeedbackResult(await res.json())
    } catch (e) { setError(e.message) }
    finally { setFeedbackLoading(false) }
  }

  const runAbCompare = async () => {
    setAbLoading(true)
    try {
      const res = await fetch(`${API}/compare-ab`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(abConfig),
      })
      const data = await res.json()
      setAbCompare(data)
      setAbStep(3)
    } catch (e) { setError(e.message) }
    finally { setAbLoading(false) }
  }

  const SEGMENT_COLORS = {
    'power_users': { bg: 'rgba(99,102,241,0.12)', color: 'var(--primary)', icon: '●' },
    'engaged': { bg: 'rgba(52,211,153,0.12)', color: 'var(--green)', icon: '●' },
    'at_risk': { bg: 'rgba(251,191,36,0.12)', color: 'var(--yellow)', icon: '▲' },
    'dormant': { bg: 'rgba(239,68,68,0.12)', color: 'var(--red)', icon: '◆' },
  }

  if (showLanding) {
    return <LandingPage onLaunch={() => setShowLanding(false)} />
  }

  return (
    <div style={s.shell}>
      {/* Sidebar */}
      <aside style={s.sidebar}>
        <div style={s.logo}>NDE</div>
        <h2 style={s.brand}>Notification<br/>Decision Engine</h2>
        <p style={s.brandSub}>Rule-based + ML scoring</p>

        <nav style={s.nav}>
          <NavBtn active={false} icon="←" label="Home" onClick={() => setShowLanding(true)} />
          <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
          <NavBtn active={tab === 'evaluate'} icon="→" label="Evaluate" onClick={() => setTab('evaluate')} />
          <NavBtn active={tab === 'segments'} icon="●" label="User Segments" onClick={() => { setTab('segments'); if (!segments) loadSegments() }} />
          <NavBtn active={tab === 'abcompare'} icon="◆" label="A/B Comparison" onClick={() => setTab('abcompare')} />
          <NavBtn active={tab === 'matrix'} icon="■" label="Business Matrix" onClick={() => { setTab('matrix'); if (!matrix) runMatrix() }} />
          <NavBtn active={tab === 'data'} icon="◇" label="Try Me" onClick={() => { setTab('data'); loadSchema() }} />
        </nav>

        <div style={s.pipeline}>
          <div style={s.pipeTitle}>Decision Pipeline</div>
          {['Event Received', 'Rule Engine', 'Score Model', 'A/B Test', 'Decision', 'Message'].map((step, i) => (
            <div key={i} style={s.pipeStep}>
              <div style={{ ...s.pipeDot, background: step === 'A/B Test' ? 'var(--yellow)' : 'var(--primary)' }} />
              {i < 5 && <div style={s.pipeLine} />}
              <span style={s.pipeLabel}>{step}</span>
            </div>
          ))}
        </div>

        <div style={s.sidebarFooter}>
          <a href={`${API}/docs`} target="_blank" rel="noreferrer" style={s.apiLink}>API Docs (Swagger)</a>
        </div>
      </aside>

      {/* Main Content */}
      <main style={s.main}>
        {error && <div style={s.error}>{error}</div>}

        {/* EVALUATE TAB */}
        {tab === 'evaluate' && (
          <>
            {/* Welcome Hero */}
            {showHero && (
              <div style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(52,211,153,0.06))', border: '1px solid var(--primary)', borderRadius: 'var(--radius-lg)', padding: '28px 28px 24px', marginBottom: 24, position: 'relative' }}>
                <button onClick={() => setShowHero(false)} style={{ position: 'absolute', top: 12, right: 16, background: 'none', border: 'none', color: 'var(--muted)', fontSize: '1.2rem', cursor: 'pointer' }}>×</button>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: 8 }}>Welcome to the Notification Decision Engine</div>
                <p style={{ color: 'var(--muted)', fontSize: '0.92rem', lineHeight: 1.7, maxWidth: 700, marginBottom: 16 }}>
                  This is an <strong style={{ color: 'var(--text)' }}>interactive prototype</strong> that decides whether to send or suppress a notification for any user.
                  It combines <strong style={{ color: 'var(--primary)' }}>rule-based filtering</strong> (quiet hours, daily caps, opt-outs) with
                  an <strong style={{ color: 'var(--green)' }}>ML-style scoring model</strong> that weighs engagement, conversion potential, and fatigue risk.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                  <span style={{ padding: '6px 14px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600, background: 'rgba(99,102,241,0.12)', color: 'var(--primary)' }}>1. Pick a user & event below</span>
                  <span style={{ padding: '6px 14px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600, background: 'rgba(52,211,153,0.12)', color: 'var(--green)' }}>2. Click "Run Decision" to see the outcome</span>
                  <span style={{ padding: '6px 14px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600, background: 'rgba(251,191,36,0.12)', color: 'var(--yellow)' }}>3. Read the "Why?" breakdown to understand the logic</span>
                </div>
                <button onClick={() => setShowHowItWorks(!showHowItWorks)} style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 16px', color: 'var(--primary)', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer' }}>
                  {showHowItWorks ? '▼' : '▶'} How does the scoring work?
                </button>
                {showHowItWorks && (
                  <div style={{ marginTop: 16, padding: '18px 20px', background: 'var(--card)', borderRadius: 12, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700, marginBottom: 12 }}>Scoring Formula</div>
                    <div style={{ fontFamily: 'monospace', fontSize: '1rem', padding: '12px 16px', background: 'var(--surface)', borderRadius: 8, marginBottom: 14, letterSpacing: 0.5 }}>
                      Final Score = <span style={{ color: 'var(--primary)' }}>0.4 × Engagement</span> + <span style={{ color: 'var(--green)' }}>0.4 × Conversion</span> − <span style={{ color: 'var(--red)' }}>0.2 × Fatigue</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, fontSize: '0.82rem' }}>
                      <div style={{ padding: 12, background: 'rgba(99,102,241,0.06)', borderRadius: 8 }}>
                        <div style={{ fontWeight: 700, color: 'var(--primary)', marginBottom: 4 }}>Engagement (40%)</div>
                        <div style={{ color: 'var(--muted)', lineHeight: 1.5 }}>Based on open rate history and how recently the user was active. High = likely to interact.</div>
                      </div>
                      <div style={{ padding: 12, background: 'rgba(52,211,153,0.06)', borderRadius: 8 }}>
                        <div style={{ fontWeight: 700, color: 'var(--green)', marginBottom: 4 }}>Conversion (40%)</div>
                        <div style={{ color: 'var(--muted)', lineHeight: 1.5 }}>How important is this event? Refill reminders score higher than promos. Matched to user behavior.</div>
                      </div>
                      <div style={{ padding: 12, background: 'rgba(239,68,68,0.06)', borderRadius: 8 }}>
                        <div style={{ fontWeight: 700, color: 'var(--red)', marginBottom: 4 }}>Fatigue (−20%)</div>
                        <div style={{ color: 'var(--muted)', lineHeight: 1.5 }}>Penalizes over-notification: too many sent today, recent ignores, or short cooldown windows.</div>
                      </div>
                    </div>
                    <div style={{ marginTop: 14, fontSize: '0.82rem', color: 'var(--muted)', lineHeight: 1.6 }}>
                      <strong style={{ color: 'var(--text)' }}>Threshold: 0.50</strong> — If the final score ≥ 0.50 AND no rules block it → <strong style={{ color: 'var(--green)' }}>SEND</strong>. Otherwise → <strong style={{ color: 'var(--red)' }}>SUPPRESS</strong>.
                      Rules checked: quiet hours (10pm–8am), daily cap (max 2/day), opt-out consent, and 2-hour cooldown between notifications.
                    </div>
                  </div>
                )}
              </div>
            )}

            <section style={s.controlRow}>
              <div style={s.field}>
                <label style={s.label}>Select User</label>
                <select style={s.select} value={userId} onChange={e => { setUserId(e.target.value); setResult(null); setFeedbackAction(null); setFeedbackResult(null) }}>
                  {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Select Event</label>
                <select style={s.select} value={eventType} onChange={e => { setEventType(e.target.value); setResult(null); setFeedbackAction(null); setFeedbackResult(null) }}>
                  {events.map(ev => <option key={ev.id} value={ev.id}>{ev.label}</option>)}
                </select>
              </div>
              <button style={s.runBtn} onClick={run} disabled={loading}>
                {loading ? 'Evaluating…' : '▶  Run Decision'}
              </button>
            </section>

            {!result && !loading && (
              <div style={{ textAlign: 'center', padding: '32px 20px', color: 'var(--muted)', fontSize: '0.9rem', background: 'var(--card)', borderRadius: 'var(--radius-lg)', border: '1px dashed var(--border)', marginBottom: 20 }}>
                <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>↑</div>
                <div style={{ fontWeight: 600, color: 'var(--text)', fontSize: '1rem', marginBottom: 6 }}>Select a user and event, then click "Run Decision"</div>
                <div>The engine will evaluate whether to send or suppress the notification and show you exactly <strong>why</strong>.</div>
                <div style={{ marginTop: 12, fontSize: '0.82rem' }}>
                  <strong>Tip:</strong> Pick <em>Carol Smith</em> (she opted out) or <em>David Lee</em> (high engagement) to see different outcomes.
                </div>
              </div>
            )}

            <section style={s.contextRow}>
              {selectedUser && <UserProfileCard user={selectedUser} />}
              {selectedEvent && <EventCard event={selectedEvent} />}
            </section>

            {result && (
              <section>
                <DecisionBanner result={result} />

                {/* WHY THIS DECISION — plain English narrative */}
                <div style={{ ...s.card, marginBottom: 20, borderColor: result.decision === 'send' ? 'var(--green)' : 'var(--red)', borderLeft: '4px solid ' + (result.decision === 'send' ? 'var(--green)' : 'var(--red)') }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 10 }}>Why was this {result.decision === 'send' ? 'sent' : 'suppressed'}?</h3>
                  <div style={{ fontSize: '0.9rem', lineHeight: 1.8, color: 'var(--text)' }}>
                    {(() => {
                      const blocked = result.rules_applied.filter(r => r.blocked)
                      const eng = result.engagement_score
                      const conv = result.conversion_score
                      const fat = result.fatigue_score
                      const score = result.final_score
                      const thresh = result.threshold_used || 0.5
                      const parts = []

                      // Step 1: Rules
                      if (blocked.length > 0) {
                        parts.push(
                          <div key="rules" style={{ marginBottom: 10 }}>
                            <span style={{ color: 'var(--red)', fontWeight: 700 }}>Blocked by rules:</span>{' '}
                            {blocked.map(b => b.rule.replaceAll('_', ' ')).join(', ')}.
                            <span style={{ color: 'var(--muted)', fontSize: '0.82rem' }}> — Even if the score was high, these hard rules prevent sending.</span>
                          </div>
                        )
                      } else {
                        parts.push(
                          <div key="rules" style={{ marginBottom: 10 }}>
                            <span style={{ color: 'var(--green)', fontWeight: 700 }}>All rules passed</span>
                            <span style={{ color: 'var(--muted)', fontSize: '0.82rem' }}> — Not in quiet hours, under daily cap, user hasn't opted out, cooldown elapsed.</span>
                          </div>
                        )
                      }

                      // Step 2: Score breakdown
                      parts.push(
                        <div key="score" style={{ marginBottom: 10, padding: '10px 14px', background: 'var(--surface)', borderRadius: 8 }}>
                          <span style={{ fontWeight: 700 }}>Score calculation: </span>
                          <span style={{ fontFamily: 'monospace' }}>
                            <span style={{ color: 'var(--primary)' }}>0.4×{(eng*100).toFixed(0)}%</span>
                            {' + '}
                            <span style={{ color: 'var(--green)' }}>0.4×{(conv*100).toFixed(0)}%</span>
                            {' − '}
                            <span style={{ color: 'var(--red)' }}>0.2×{(fat*100).toFixed(0)}%</span>
                            {' = '}
                            <strong style={{ color: score >= thresh ? 'var(--green)' : 'var(--red)', fontSize: '1.05rem' }}>{score.toFixed(2)}</strong>
                          </span>
                          <span style={{ color: 'var(--muted)', fontSize: '0.82rem' }}> (threshold: {thresh.toFixed(2)})</span>
                        </div>
                      )

                      // Step 3: Interpretation
                      const reasons = []
                      if (eng >= 0.7) reasons.push('high engagement history (likely to open)')
                      else if (eng <= 0.3) reasons.push('low engagement (rarely opens notifications)')
                      if (conv >= 0.7) reasons.push('high-importance event')
                      else if (conv <= 0.3) reasons.push('low-importance event')
                      if (fat >= 0.5) reasons.push('elevated fatigue (too many recent notifications)')
                      else if (fat <= 0.1) reasons.push('minimal fatigue risk')

                      if (result.decision === 'send') {
                        parts.push(
                          <div key="why">
                            <span style={{ fontWeight: 700, color: 'var(--green)' }}>→ Decision: SEND</span>
                            {reasons.length > 0 && <span> because: {reasons.join(', ')}.</span>}
                            {' '}Score {score.toFixed(2)} exceeds threshold {thresh.toFixed(2)}, and no rules blocked.
                          </div>
                        )
                      } else {
                        parts.push(
                          <div key="why">
                            <span style={{ fontWeight: 700, color: 'var(--red)' }}>→ Decision: SUPPRESS</span>
                            {blocked.length > 0
                              ? <span> because hard rules blocked it{score < thresh ? ` and score ${score.toFixed(2)} is below threshold ${thresh.toFixed(2)}` : ''}.</span>
                              : <span> because score {score.toFixed(2)} is below threshold {thresh.toFixed(2)}.{reasons.length > 0 && ` Key factors: ${reasons.join(', ')}.`}</span>
                            }
                          </div>
                        )
                      }

                      return parts
                    })()}
                  </div>
                </div>

                {/* Channel Recommendation */}
                {result.decision === 'send' && result.recommended_channel && (
                  <div style={{ ...s.card, marginBottom: 20, borderColor: 'var(--primary)', borderLeft: '4px solid var(--primary)' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 10 }}>Recommended Channel</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 16, alignItems: 'center' }}>
                      <div style={{ padding: '14px 16px', background: result.recommended_channel === 'push' ? 'var(--primary-glow)' : 'var(--surface)', borderRadius: 10, border: `2px solid ${result.recommended_channel === 'push' ? 'var(--primary)' : 'var(--border)'}`, textAlign: 'center' }}>
                        <div style={{ fontSize: '0.68rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Push</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: result.recommended_channel === 'push' ? 'var(--primary)' : 'var(--muted)' }}>{((result.push_open_rate || 0) * 100).toFixed(0)}%</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>open rate</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>vs</div>
                      </div>
                      <div style={{ padding: '14px 16px', background: result.recommended_channel === 'sms' ? 'rgba(52,211,153,0.06)' : 'var(--surface)', borderRadius: 10, border: `2px solid ${result.recommended_channel === 'sms' ? 'var(--green)' : 'var(--border)'}`, textAlign: 'center' }}>
                        <div style={{ fontSize: '0.68rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>SMS</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: result.recommended_channel === 'sms' ? 'var(--green)' : 'var(--muted)' }}>{((result.sms_response_rate || 0) * 100).toFixed(0)}%</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>response rate</div>
                      </div>
                    </div>
                    <div style={{ marginTop: 12, fontSize: '0.85rem', color: 'var(--muted)', textAlign: 'center' }}>{result.channel_reason}</div>
                  </div>
                )}

                <div style={s.resultGrid}>
                  <ScoresCard result={result} />
                  <RulesCard result={result} />
                  <ABCard result={result} />
                  <NotifPreviewCard result={result} />
                </div>

                {/* Feedback Loop */}
                <div style={{ ...s.card, marginTop: 20, borderColor: feedbackResult ? 'var(--primary)' : 'var(--border)' }}>
                  <h3 style={s.cardTitle}>Simulate User Feedback</h3>
                  <p style={{ color: 'var(--muted)', fontSize: '0.82rem', marginTop: 4, marginBottom: 16 }}>
                    How did the user respond? This updates their profile scores in real-time.
                  </p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {[
                      { action: 'opened', icon: '', label: 'Opened', desc: 'Boosts engagement' },
                      { action: 'ignored', icon: '', label: 'Ignored', desc: 'Increases fatigue' },
                      { action: 'converted', icon: '', label: 'Converted', desc: 'Big engagement boost' },
                      { action: 'opted_out', icon: '', label: 'Opted Out', desc: 'User leaves' },
                    ].map(fb => (
                      <button key={fb.action}
                        onClick={() => sendFeedback(fb.action)}
                        disabled={feedbackLoading}
                        style={{
                          ...s.feedbackBtn,
                          borderColor: feedbackAction === fb.action ? 'var(--primary)' : 'var(--border)',
                          background: feedbackAction === fb.action ? 'var(--primary-glow)' : 'var(--surface)',
                        }}>
                        <span style={{ fontSize: '1.3rem' }}>{fb.icon}</span>
                        <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{fb.label}</span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>{fb.desc}</span>
                      </button>
                    ))}
                  </div>

                  {feedbackResult && (
                    <div style={{ marginTop: 20 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 14, alignItems: 'center' }}>
                        <div style={{ background: 'var(--surface)', borderRadius: 10, padding: 16 }}>
                          <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, fontWeight: 600 }}>Before</div>
                          <div style={{ display: 'grid', gap: 8, fontSize: '0.85rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Engagement</span><span style={{ fontWeight: 700 }}>{(feedbackResult.before.engagement * 100).toFixed(0)}%</span></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Conversion</span><span style={{ fontWeight: 700 }}>{(feedbackResult.before.conversion * 100).toFixed(0)}%</span></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Fatigue</span><span style={{ fontWeight: 700 }}>{(feedbackResult.before.fatigue * 100).toFixed(0)}%</span></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 6 }}><span style={{ fontWeight: 700 }}>Score</span><span style={{ fontWeight: 800, fontSize: '1.1rem' }}>{feedbackResult.before.final_score.toFixed(3)}</span></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Decision</span><span style={{ fontWeight: 700, color: feedbackResult.before.decision === 'send' ? 'var(--green)' : 'var(--red)' }}>{feedbackResult.before.decision.toUpperCase()}</span></div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: '1.5rem' }}>→</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 700, marginTop: 4 }}>{feedbackAction}</div>
                        </div>
                        <div style={{ background: 'var(--surface)', borderRadius: 10, padding: 16, border: '1px solid var(--primary)' }}>
                          <div style={{ fontSize: '0.72rem', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, fontWeight: 600 }}>After</div>
                          <div style={{ display: 'grid', gap: 8, fontSize: '0.85rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Engagement</span><span style={{ fontWeight: 700, color: feedbackResult.after.engagement !== feedbackResult.before.engagement ? 'var(--yellow)' : 'inherit' }}>{(feedbackResult.after.engagement * 100).toFixed(0)}%</span></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Conversion</span><span style={{ fontWeight: 700, color: feedbackResult.after.conversion !== feedbackResult.before.conversion ? 'var(--yellow)' : 'inherit' }}>{(feedbackResult.after.conversion * 100).toFixed(0)}%</span></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Fatigue</span><span style={{ fontWeight: 700, color: feedbackResult.after.fatigue !== feedbackResult.before.fatigue ? 'var(--yellow)' : 'inherit' }}>{(feedbackResult.after.fatigue * 100).toFixed(0)}%</span></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 6 }}><span style={{ fontWeight: 700 }}>Score</span><span style={{ fontWeight: 800, fontSize: '1.1rem', color: feedbackResult.after.final_score !== feedbackResult.before.final_score ? 'var(--yellow)' : 'inherit' }}>{feedbackResult.after.final_score.toFixed(3)}</span></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Decision</span><span style={{ fontWeight: 700, color: feedbackResult.after.decision === 'send' ? 'var(--green)' : 'var(--red)' }}>{feedbackResult.after.decision.toUpperCase()}</span></div>
                          </div>
                        </div>
                      </div>
                      {feedbackResult.before.decision !== feedbackResult.after.decision && (
                        <div style={{ marginTop: 12, padding: '10px 14px', background: feedbackResult.after.decision === 'send' ? 'var(--green-bg)' : 'var(--red-bg)', borderRadius: 8, fontSize: '0.85rem', fontWeight: 700, textAlign: 'center', color: feedbackResult.after.decision === 'send' ? 'var(--green)' : 'var(--red)' }}>
                          Decision changed: {feedbackResult.before.decision.toUpperCase()} → {feedbackResult.after.decision.toUpperCase()}
                        </div>
                      )}
                      <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--surface)', borderRadius: 8, fontSize: '0.82rem', color: 'var(--muted)', textAlign: 'center' }}>
                        {feedbackResult.insight}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {history.length > 0 && <HistoryTable history={history} />}
          </>
        )}

        {/* SEGMENTS TAB */}
        {tab === 'segments' && (
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>User Segments</h2>
                <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>Automatically classified based on engagement, activity & fatigue signals</p>
              </div>
              <button style={s.runBtn} onClick={loadSegments} disabled={segLoading}>
                {segLoading ? 'Loading…' : 'Refresh'}
              </button>
            </div>

            {segments && (
              <>
                <div style={{ ...s.kpiRow, gridTemplateColumns: 'repeat(' + Object.keys(segments.segments).length + ', 1fr)', marginBottom: 24 }}>
                  {Object.entries(segments.segments).map(([name, seg]) => {
                    const sc = SEGMENT_COLORS[name] || { bg: 'var(--surface)', color: 'var(--text)', icon: '●' }
                    return (
                      <div key={name} style={{ ...s.kpi, background: sc.bg, borderColor: sc.color }}>
                        <div style={{ fontSize: '1.5rem', marginBottom: 4 }}>{sc.icon}</div>
                        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: sc.color }}>{seg.users.length}</div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: sc.color, marginTop: 2 }}>{seg.label}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: 4 }}>{seg.description}</div>
                      </div>
                    )
                  })}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  {Object.entries(segments.segments).map(([name, seg]) => {
                    const sc = SEGMENT_COLORS[name] || { bg: 'var(--surface)', color: 'var(--text)', icon: '��' }
                    return (
                      <div key={name} style={{ ...s.card, borderColor: sc.color }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                          <div>
                            <span style={{ fontSize: '1.1rem', marginRight: 8 }}>{sc.icon}</span>
                            <span style={{ fontWeight: 800, fontSize: '1.05rem' }}>{seg.label}</span>
                          </div>
                          <span style={{ padding: '3px 10px', borderRadius: 12, fontSize: '0.75rem', fontWeight: 700, background: sc.bg, color: sc.color }}>
                            {seg.users.length} user{seg.users.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                        <div style={{ padding: '10px 14px', background: 'var(--surface)', borderRadius: 8, marginBottom: 14 }}>
                          <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4, fontWeight: 600 }}>Segment Profile</div>
                          <div style={{ fontSize: '0.88rem', lineHeight: 1.6 }}>{seg.description}</div>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {seg.users.map(u => (
                            <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px', background: sc.bg, borderRadius: 10, fontSize: '0.8rem' }}>
                              <div style={{ width: 22, height: 22, borderRadius: '50%', background: sc.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700 }}>
                                {u.name.charAt(0)}
                              </div>
                              <span style={{ fontWeight: 600 }}>{u.name}</span>
                              <span style={{ color: 'var(--muted)', fontSize: '0.72rem' }}>({(u.open_rate * 100).toFixed(0)}% open)</span>
                              {u.preferred_channel && (
                                <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '1px 6px', borderRadius: 8, background: u.preferred_channel === 'push' ? 'rgba(99,102,241,0.12)' : 'rgba(52,211,153,0.12)', color: u.preferred_channel === 'push' ? 'var(--primary)' : 'var(--green)' }}>
                                  {u.preferred_channel.toUpperCase()}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </section>
        )}

        {/* A/B EXPERIMENTATION TAB */}
        {tab === 'abcompare' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Run an Experiment</h2>
                <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>Pick a strategy to test → randomize users → see predicted outcomes</p>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                {['What to Test', 'Audience', 'Results'].map((label, i) => (
                  <span key={i} style={{ padding: '5px 12px', borderRadius: 16, fontSize: '0.75rem', fontWeight: 700, background: abStep === i + 1 ? 'var(--primary)' : 'var(--surface)', color: abStep === i + 1 ? '#fff' : 'var(--muted)' }}>
                    {i + 1}. {label}
                  </span>
                ))}
              </div>
            </div>

            {/* STEP 1 */}
            {abStep === 1 && abPresets && (
              <div>
                <h3 style={{ ...s.sectionTitle, marginBottom: 16 }}>What do you want to test?</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  {Object.entries(abPresets).map(([key, p]) => {
                    const selected = abConfig.test_type === key
                    return (
                      <div key={key} onClick={() => setAbConfig({ ...abConfig, test_type: key, experiment_name: p.label })}
                        style={{ ...s.card, cursor: 'pointer', borderColor: selected ? 'var(--primary)' : 'var(--border)', background: selected ? 'rgba(99,102,241,0.04)' : 'var(--card)', transition: 'all 0.15s' }}>
                        <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 6 }}>{p.label}</div>
                        <p style={{ color: 'var(--muted)', fontSize: '0.84rem', lineHeight: 1.5, marginBottom: 12 }}>{p.description}</p>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <div style={{ padding: '8px 10px', background: 'var(--surface)', borderRadius: 8, fontSize: '0.78rem' }}>
                            <div style={{ color: 'var(--muted)', marginBottom: 2 }}>Control</div>
                            <div style={{ fontWeight: 600 }}>{p.control_label}</div>
                          </div>
                          <div style={{ padding: '8px 10px', background: 'var(--surface)', borderRadius: 8, fontSize: '0.78rem' }}>
                            <div style={{ color: 'var(--muted)', marginBottom: 2 }}>Variant</div>
                            <div style={{ fontWeight: 600 }}>{p.variant_label}</div>
                          </div>
                        </div>
                        {selected && <div style={{ marginTop: 10, textAlign: 'center', fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 700 }}>Selected</div>}
                      </div>
                    )
                  })}
                </div>

                <div style={{ ...s.card, marginTop: 20 }}>
                  <h4 style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 8 }}>Which notifications? <span style={{ fontWeight: 400, color: 'var(--muted)', fontSize: '0.8rem' }}>(optional — leave empty for all)</span></h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {events.map(ev => {
                      const sel = abConfig.event_types.includes(ev.id)
                      return (
                        <button key={ev.id}
                          style={{ ...s.chipBtn, background: sel ? 'var(--yellow)' : 'var(--surface)', color: sel ? '#000' : 'var(--text)', borderColor: sel ? 'var(--yellow)' : 'var(--border)' }}
                          onClick={() => setAbConfig({ ...abConfig, event_types: sel ? abConfig.event_types.filter(x => x !== ev.id) : [...abConfig.event_types, ev.id] })}
                        >{ev.label}</button>
                      )
                    })}
                  </div>
                </div>

                <div style={{ ...s.card, marginTop: 16 }}>
                  <label style={s.label}>Hypothesis (optional)</label>
                  <input style={s.input} placeholder="e.g. Sending more notifications will increase app engagement by 10%"
                    value={abConfig.hypothesis} onChange={e => setAbConfig({ ...abConfig, hypothesis: e.target.value })} />
                </div>

                <div style={{ textAlign: 'center', marginTop: 24 }}>
                  <button style={{ ...s.runBtn, padding: '14px 48px', fontSize: '1rem' }} onClick={() => setAbStep(2)}>
                    Next: Configure Audience →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {abStep === 2 && (
              <div>
                <div style={{ ...s.card, marginBottom: 16 }}>
                  <h3 style={s.cardTitle}>Audience & Duration</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20, marginTop: 16 }}>
                    <div>
                      <label style={s.label}>Include % of users</label>
                      <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>{abConfig.audience_pct}%</div>
                      <input type="range" min="20" max="100" step="10" value={abConfig.audience_pct}
                        onChange={e => setAbConfig({ ...abConfig, audience_pct: parseInt(e.target.value) })}
                        style={{ width: '100%', marginTop: 8 }} />
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{Math.ceil(users.length * abConfig.audience_pct / 100)} of {users.length} users</div>
                    </div>
                    <div>
                      <label style={s.label}>Control / Variant</label>
                      <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>{abConfig.split_ratio}% / {100 - abConfig.split_ratio}%</div>
                      <input type="range" min="20" max="80" step="10" value={abConfig.split_ratio}
                        onChange={e => setAbConfig({ ...abConfig, split_ratio: parseInt(e.target.value) })}
                        style={{ width: '100%', marginTop: 8 }} />
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>How to split between groups</div>
                    </div>
                    <div>
                      <label style={s.label}>Duration</label>
                      <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>{abConfig.duration_days}d</div>
                      <input type="range" min="3" max="60" step="1" value={abConfig.duration_days}
                        onChange={e => setAbConfig({ ...abConfig, duration_days: parseInt(e.target.value) })}
                        style={{ width: '100%', marginTop: 8 }} />
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>How long to run</div>
                    </div>
                  </div>
                </div>

                {abPresets && abPresets[abConfig.test_type] && (
                  <div style={{ ...s.card, marginBottom: 16 }}>
                    <h3 style={s.cardTitle}>Strategy Being Tested</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 12, marginTop: 14, alignItems: 'center' }}>
                      <div style={{ padding: 14, background: 'var(--surface)', borderRadius: 10, border: '2px solid var(--primary)', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Control</div>
                        <div style={{ fontWeight: 700, fontSize: '1rem' }}>{abPresets[abConfig.test_type].control_label}</div>
                      </div>
                      <div style={{ fontSize: '1.5rem', color: 'var(--muted)' }}>vs</div>
                      <div style={{ padding: 14, background: 'var(--surface)', borderRadius: 10, border: '2px solid var(--yellow)', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Variant</div>
                        <div style={{ fontWeight: 700, fontSize: '1rem' }}>{abPresets[abConfig.test_type].variant_label}</div>
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 24 }}>
                  <button style={{ ...s.chipBtn, padding: '12px 24px' }} onClick={() => setAbStep(1)}>← Back</button>
                  <button style={{ ...s.runBtn, padding: '14px 48px', fontSize: '1rem' }} onClick={runAbCompare} disabled={abLoading}>
                    {abLoading ? 'Randomizing & Running…' : 'Run Experiment'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Results */}
            {abStep === 3 && abCompare && (
              <div>
                <div style={{ ...s.card, marginBottom: 20, borderColor: abCompare.outcome.winner === 'Variant' ? 'var(--green)' : 'var(--border)', textAlign: 'center', padding: '24px 20px' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
                    {abCompare.experiment.test_label}
                  </div>
                  <div style={{ fontSize: '2.4rem', fontWeight: 800, color: abCompare.outcome.lift_pct > 0 ? 'var(--green)' : abCompare.outcome.lift_pct < 0 ? 'var(--red)' : 'var(--muted)' }}>
                    {abCompare.outcome.lift_pct > 0 ? '+' : ''}{abCompare.outcome.lift_pct}% lift
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: 8, color: 'var(--text)' }}>
                    Winner: {abCompare.outcome.winner}
                  </div>
                  <div style={{ color: 'var(--muted)', fontSize: '0.85rem', marginTop: 6 }}>
                    {abCompare.experiment.start_date} → {abCompare.experiment.end_date} · {abCompare.experiment.duration_days} days · {abCompare.experiment.events_tested.join(', ')}
                  </div>
                  {abCompare.experiment.hypothesis && (
                    <div style={{ marginTop: 12, padding: '8px 16px', background: 'var(--surface)', borderRadius: 8, fontSize: '0.82rem', fontStyle: 'italic' }}>
                      Hypothesis: {abCompare.experiment.hypothesis}
                    </div>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                  {['control', 'variant'].map(gk => {
                    const g = abCompare.groups[gk]
                    const strat = abCompare.strategies[gk]
                    const isWinner = abCompare.outcome.winner.toLowerCase() === gk
                    return (
                      <div key={gk} style={{ ...s.card, borderColor: gk === 'control' ? 'var(--primary)' : 'var(--yellow)', position: 'relative' }}>
                        {isWinner && <div style={{ position: 'absolute', top: -10, right: 16, background: 'var(--green)', color: '#fff', padding: '2px 12px', borderRadius: 12, fontSize: '0.72rem', fontWeight: 700 }}>WINNER</div>}
                        <div style={{ marginBottom: 14 }}>
                          <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>{gk === 'control' ? 'Control' : 'Variant'}</div>
                          <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 4 }}>{strat.label}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: 2 }}>{strat.description}</div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.78rem', marginBottom: 14 }}>
                          <div style={{ padding: '6px 10px', background: 'var(--surface)', borderRadius: 6 }}>Threshold: <strong>{strat.threshold}</strong></div>
                          <div style={{ padding: '6px 10px', background: 'var(--surface)', borderRadius: 6 }}>Tone: <strong>{strat.tone}</strong></div>
                          <div style={{ padding: '6px 10px', background: 'var(--surface)', borderRadius: 6 }}>Daily cap: <strong>{strat.daily_cap}</strong></div>
                          <div style={{ padding: '6px 10px', background: 'var(--surface)', borderRadius: 6 }}>Cooldown: <strong>{strat.cooldown}h</strong></div>
                        </div>
                        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: 8 }}>USERS ({g.users.length})</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {g.users.map(u => (
                              <span key={u.id} style={{ padding: '3px 8px', background: 'var(--surface)', borderRadius: 10, fontSize: '0.76rem' }}>
                                {u.name} {u.opted_out ? '(out)' : ''}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <div style={{ textAlign: 'center', padding: '10px', background: 'var(--surface)', borderRadius: 8 }}>
                            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>{(g.summary.send_rate * 100).toFixed(0)}%</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Send Rate ({g.summary.sends}/{g.summary.total} sent)</div>
                          </div>
                          <div style={{ textAlign: 'center', padding: '10px', background: 'var(--surface)', borderRadius: 8 }}>
                            <div style={{ fontSize: '0.68rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Channel Split</div>
                            {(() => {
                              const pushCount = g.results.filter(r => r.decision === 'send' && r.channel === 'push').length
                              const smsCount = g.results.filter(r => r.decision === 'send' && r.channel === 'sms').length
                              return (
                                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 4 }}>
                                  <div><span style={{ fontWeight: 800, color: 'var(--primary)' }}>{pushCount}</span> <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Push</span></div>
                                  <div><span style={{ fontWeight: 800, color: 'var(--green)' }}>{smsCount}</span> <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>SMS</span></div>
                                </div>
                              )
                            })()}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* ROI Calculator */}
                {abCompare.roi && (
                  <div style={{ ...s.card, marginBottom: 20, borderColor: abCompare.roi.net_impact >= 0 ? 'var(--green)' : 'var(--red)' }}>
                    <h3 style={s.cardTitle}>ROI Impact Estimate</h3>
                    <p style={{ color: 'var(--muted)', fontSize: '0.82rem', marginTop: 4, marginBottom: 16 }}>Projected business impact based on send rates, opt-out risk, and notification volume</p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
                      <div style={{ textAlign: 'center', padding: 16, background: 'var(--surface)', borderRadius: 10 }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Revenue Delta</div>
                        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: abCompare.roi.revenue_delta >= 0 ? 'var(--green)' : 'var(--red)' }}>
                          {abCompare.roi.revenue_delta >= 0 ? '+' : ''}${abCompare.roi.revenue_delta.toFixed(2)}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 4 }}>From additional sends</div>
                      </div>
                      <div style={{ textAlign: 'center', padding: 16, background: 'var(--surface)', borderRadius: 10 }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Opt-Out Cost</div>
                        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--red)' }}>
                          -${abCompare.roi.optout_cost.toFixed(2)}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 4 }}>User churn risk</div>
                      </div>
                      <div style={{ textAlign: 'center', padding: 16, background: abCompare.roi.net_impact >= 0 ? 'var(--green-bg)' : 'var(--red-bg)', borderRadius: 10, border: '2px solid ' + (abCompare.roi.net_impact >= 0 ? 'var(--green)' : 'var(--red)') }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Net Impact</div>
                        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: abCompare.roi.net_impact >= 0 ? 'var(--green)' : 'var(--red)' }}>
                          {abCompare.roi.net_impact >= 0 ? '+' : ''}${abCompare.roi.net_impact.toFixed(2)}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 4 }}>Per experiment cycle</div>
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ ...s.card, marginBottom: 20, borderColor: 'var(--yellow)' }}>
                  <h3 style={s.cardTitle}>Recommendation</h3>
                  <p style={{ marginTop: 8, fontSize: '0.9rem', lineHeight: 1.7 }}>{abCompare.outcome.recommendation}</p>
                </div>

                <details style={{ marginBottom: 20 }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '1rem', padding: '12px 0' }}>View Detailed Per-User Results</summary>
                  {['control', 'variant'].map(gk => {
                    const g = abCompare.groups[gk]
                    const strat = abCompare.strategies[gk]
                    return (
                      <div key={gk} style={{ marginTop: 16 }}>
                        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 10, color: gk === 'control' ? 'var(--primary)' : 'var(--yellow)' }}>
                          {strat.label}
                        </h4>
                        {g.results.map((r, i) => (
                          <div key={i} style={{ ...s.card, marginBottom: 8, padding: '10px 14px', borderColor: r.blocked ? 'var(--red)' : r.decision === 'send' ? 'var(--green)' : 'var(--border)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontWeight: 600 }}>{r.user_name}</span>
                                <span style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>→ {r.event_label}</span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>(score: {r.score})</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                {r.rule_checks.map((rc, j) => (
                                  <span key={j} style={{ fontSize: '0.65rem', padding: '2px 5px', borderRadius: 8, background: rc.passed ? 'rgba(52,211,153,0.1)' : 'rgba(239,68,68,0.1)', color: rc.passed ? 'var(--green)' : 'var(--red)' }}>
                                    {rc.passed ? '✓' : '✗'}{rc.rule.replace('_', ' ')}
                                  </span>
                                ))}
                                <span style={{ ...s.pill, background: r.decision === 'send' ? 'var(--green-bg)' : 'var(--red-bg)', color: r.decision === 'send' ? 'var(--green)' : 'var(--red)' }}>
                                  {r.decision}
                                </span>
                                {r.decision === 'send' && r.channel && (
                                  <span style={{ ...s.pill, background: r.channel === 'push' ? 'rgba(99,102,241,0.1)' : 'rgba(52,211,153,0.1)', color: r.channel === 'push' ? 'var(--primary)' : 'var(--green)' }}>
                                    {r.channel.toUpperCase()}
                                  </span>
                                )}
                              </div>
                            </div>
                            {r.message && <div style={{ marginTop: 6, fontSize: '0.8rem', fontStyle: 'italic', color: 'var(--muted)' }}>{r.message}</div>}
                            {r.blocked && <div style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--red)' }}>Blocked: {r.block_reasons.join('; ')}</div>}
                          </div>
                        ))}
                      </div>
                    )
                  })}
                </details>

                <div style={{ textAlign: 'center', marginTop: 10 }}>
                  <button style={{ ...s.chipBtn, padding: '12px 28px' }} onClick={() => { setAbStep(1); setAbCompare(null) }}>Run Another Experiment</button>
                </div>
              </div>
            )}
          </>
        )}

        {/* MATRIX TAB */}
        {tab === 'matrix' && (
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Business Decision Matrix</h2>
                <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>Every user × every event — with business impact insights</p>
              </div>
              <button style={s.runBtn} onClick={runMatrix} disabled={matrixLoading}>
                {matrixLoading ? 'Loading…' : 'Refresh'}
              </button>
            </div>

            {matrix && (
              <>
                <div style={{ ...s.kpiRow, gridTemplateColumns: 'repeat(7, 1fr)' }}>
                  <KPI label="Total Evaluated" value={matrix.summary.total} />
                  <KPI label="Send" value={matrix.summary.send} color="var(--green)" />
                  <KPI label="Suppress" value={matrix.summary.suppress} color="var(--red)" />
                  <KPI label="Send Rate" value={(matrix.summary.send_rate * 100).toFixed(0) + '%'} color="var(--primary)" />
                  <KPI label="Avg Score" value={matrix.summary.avg_score ? matrix.summary.avg_score.toFixed(2) : '—'} color="var(--blue)" />
                  <KPI label="Fatigued Users" value={matrix.summary.fatigued_user_count != null ? matrix.summary.fatigued_user_count : '—'} color="var(--yellow)" />
                  <KPI label="High-Value Suppressed" value={matrix.summary.high_value_suppressed != null ? matrix.summary.high_value_suppressed : '—'} color="var(--red)" />
                </div>

                {(matrix.summary.fatigued_user_count > 0 || matrix.summary.high_value_suppressed > 0) && (
                  <div style={{ ...s.card, marginBottom: 20, borderColor: 'var(--yellow)' }}>
                    <h3 style={s.cardTitle}>Business Insights</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                      {matrix.summary.fatigued_user_count > 0 && (
                        <div style={s.insightRow}>
                          <span style={{ fontSize: '1.2rem' }}>▲</span>
                          <div>
                            <div style={{ fontWeight: 600 }}>{matrix.summary.fatigued_user_count} user(s) show high fatigue</div>
                            <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Consider reducing notification frequency for these users to prevent opt-outs.</div>
                          </div>
                        </div>
                      )}
                      {matrix.summary.high_value_suppressed > 0 && (
                        <div style={s.insightRow}>
                          <span style={{ fontSize: '1.2rem' }}>▼</span>
                          <div>
                            <div style={{ fontWeight: 600 }}>{matrix.summary.high_value_suppressed} high-value notification(s) being suppressed</div>
                            <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Important events blocked. Review rules or lower the threshold via A/B test.</div>
                          </div>
                        </div>
                      )}
                      {matrix.summary.send_rate > 0.7 && (
                        <div style={s.insightRow}>
                          <span style={{ fontSize: '1.2rem' }}>▲</span>
                          <div>
                            <div style={{ fontWeight: 600 }}>High send rate ({(matrix.summary.send_rate * 100).toFixed(0)}%)</div>
                            <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Monitor opt-out rates to ensure user experience is not degrading.</div>
                          </div>
                        </div>
                      )}
                      {matrix.summary.send_rate < 0.3 && (
                        <div style={s.insightRow}>
                          <span style={{ fontSize: '1.2rem' }}>▼</span>
                          <div>
                            <div style={{ fontWeight: 600 }}>Low send rate ({(matrix.summary.send_rate * 100).toFixed(0)}%)</div>
                            <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Most notifications suppressed. Consider whether rules are too aggressive.</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div style={{ overflowX: 'auto' }}>
                  <table style={s.matrixTable}>
                    <thead>
                      <tr>
                        <th style={s.th}>User</th>
                        {events.map(ev => <th key={ev.id} style={s.th}>{ev.label}</th>)}
                        <th style={s.th}>User Summary</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(u => {
                        const userResults = matrix.results.filter(x => x.user.id === u.id)
                        const userSends = userResults.filter(r => r.decision === 'send').length
                        const avgFatigue = userResults.length ? (userResults.reduce((a, r) => a + r.fatigue_score, 0) / userResults.length) : 0
                        return (
                          <tr key={u.id}>
                            <td style={s.tdUser}>
                              {u.name}
                              {u.opted_out && <span style={{ color: 'var(--red)', fontSize: '0.75rem', display: 'block' }}>Opted out</span>}
                            </td>
                            {events.map(ev => {
                              const r = matrix.results.find(x => x.user.id === u.id && x.event.id === ev.id)
                              if (!r) return <td key={ev.id} style={s.td}>—</td>
                              return (
                                <td key={ev.id} style={{ ...s.td, background: r.decision === 'send' ? 'var(--green-bg)' : 'var(--red-bg)' }}>
                                  <div style={{ fontWeight: 700, color: r.decision === 'send' ? 'var(--green)' : 'var(--red)', fontSize: '0.85rem' }}>
                                    {r.decision === 'send' ? '✓ Send' : '✗ Suppress'}
                                  </div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Score: {r.final_score.toFixed(2)}</div>
                                  {r.decision === 'send' && r.recommended_channel && (
                                    <div style={{ fontSize: '0.68rem', fontWeight: 600, color: r.recommended_channel === 'push' ? 'var(--primary)' : 'var(--green)', marginTop: 2 }}>
                                      via {r.recommended_channel.toUpperCase()}
                                    </div>
                                  )}
                                </td>
                              )
                            })}
                            <td style={s.td}>
                              <div style={{ fontSize: '0.82rem' }}>
                                <span style={{ color: 'var(--green)' }}>{userSends} send</span> / <span style={{ color: 'var(--red)' }}>{userResults.length - userSends} suppress</span>
                              </div>
                              <div style={{ fontSize: '0.75rem', color: avgFatigue > 0.5 ? 'var(--yellow)' : 'var(--muted)' }}>
                                Fatigue: {(avgFatigue * 100).toFixed(0)}% {avgFatigue > 0.5 && '▲'}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        {/* TRY ME TAB */}
        {tab === 'data' && (
          <section>
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Try Me — Upload Your Own Data</h2>
              <p style={{ color: 'var(--muted)', fontSize: '0.9rem', lineHeight: 1.7, marginTop: 6 }}>
                Want to test the engine with your own data? Upload your users and events below and run decisions, A/B tests, and segmentation on your real data.
              </p>
            </div>

            {/* HOW IT WORKS — step by step */}
            <div style={{ ...s.card, marginBottom: 20, borderColor: 'var(--primary)', borderLeft: '4px solid var(--primary)' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 12 }}>How to Get Started</h3>
              <div style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 800, flexShrink: 0 }}>1</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Prepare your data files</div>
                    <div style={{ color: 'var(--muted)', fontSize: '0.84rem', lineHeight: 1.6, marginTop: 2 }}>
                      Create a <strong>users</strong> file and an <strong>events</strong> file (CSV or JSON). Or use a single combined JSON with both. See the format guide and field reference below.
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 800, flexShrink: 0 }}>2</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Upload below</div>
                    <div style={{ color: 'var(--muted)', fontSize: '0.84rem', lineHeight: 1.6, marginTop: 2 }}>
                      Click "Choose Files" and select your file(s). The engine auto-detects whether a file contains users (has <code style={{ background: 'var(--surface)', padding: '1px 5px', borderRadius: 4, fontSize: '0.78rem' }}>open_rate</code>) or events (has <code style={{ background: 'var(--surface)', padding: '1px 5px', borderRadius: 4, fontSize: '0.78rem' }}>importance</code>).
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 800, flexShrink: 0 }}>3</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Go to Evaluate, Segments, or A/B tabs</div>
                    <div style={{ color: 'var(--muted)', fontSize: '0.84rem', lineHeight: 1.6, marginTop: 2 }}>
                      Your uploaded data is now live. Pick any user + event in <strong>Evaluate</strong> to see SEND/SUPPRESS + recommended channel. Check <strong>User Segments</strong> for auto-classification. Run an <strong>A/B experiment</strong> to compare strategies — including Push vs. SMS channel testing.
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 800, flexShrink: 0 }}>4</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Simulate feedback and iterate</div>
                    <div style={{ color: 'var(--muted)', fontSize: '0.84rem', lineHeight: 1.6, marginTop: 2 }}>
                      After a SEND decision, simulate the user's response (opened, ignored, converted, opted out). Scores update in real-time and future decisions change. Use "Reset to Demo Data" anytime to start over.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {uploadStatus && (
              <div style={{ padding: '12px 18px', borderRadius: 'var(--radius)', marginBottom: 16, fontSize: '0.9rem', border: '1px solid', borderColor: uploadStatus.type === 'success' ? 'var(--green)' : 'var(--red)', background: uploadStatus.type === 'success' ? 'var(--green-bg)' : 'var(--red-bg)', color: uploadStatus.type === 'success' ? 'var(--green)' : 'var(--red)' }}>
                {uploadStatus.message}
              </div>
            )}

            {/* Unified Upload */}
            <div style={{ ...s.card, borderColor: 'var(--primary)', marginBottom: 20, textAlign: 'center', padding: '32px 24px' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>↑</div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 6 }}>Upload Data Files</h3>
              <p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: 20, maxWidth: 500, margin: '0 auto 20px' }}>
                Select one or more files — <strong>users CSV</strong>, <strong>events CSV</strong>, or a <strong>combined JSON</strong> with both.
                Files with <code style={{ background: 'var(--surface)', padding: '1px 5px', borderRadius: 4, fontSize: '0.8rem' }}>open_rate</code> are detected as users; files with <code style={{ background: 'var(--surface)', padding: '1px 5px', borderRadius: 4, fontSize: '0.8rem' }}>importance</code> as events.
              </p>
              <label style={{ ...s.runBtn, display: 'inline-block', cursor: 'pointer', textAlign: 'center', opacity: uploading ? 0.6 : 1, padding: '12px 32px', fontSize: '1rem' }}>
                {uploading ? 'Uploading...' : 'Choose Files (CSV or JSON)'}
                <input type="file" accept=".csv,.json" multiple onChange={handleUnifiedUpload} style={{ display: 'none' }} disabled={uploading} />
              </label>
              <p style={{ color: 'var(--muted)', fontSize: '0.78rem', marginTop: 12 }}>
                Or use a single JSON file: <code style={{ background: 'var(--surface)', padding: '2px 6px', borderRadius: 4 }}>{'{ "users": [...], "events": [...] }'}</code>
              </p>
            </div>

            {/* Current data summary + reset */}
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 24, flexWrap: 'wrap' }}>
              <div style={{ ...s.card, flex: 1, minWidth: 140, textAlign: 'center', padding: '16px' }}>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>{users.length}</div>
                <div style={{ color: 'var(--muted)', fontSize: '0.82rem', fontWeight: 600 }}>Users Loaded</div>
              </div>
              <div style={{ ...s.card, flex: 1, minWidth: 140, textAlign: 'center', padding: '16px' }}>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--yellow)' }}>{events.length}</div>
                <div style={{ color: 'var(--muted)', fontSize: '0.82rem', fontWeight: 600 }}>Events Loaded</div>
              </div>
              <button style={{ ...s.chipBtn, padding: '12px 24px', flexShrink: 0 }} onClick={resetData} disabled={uploading}>
                Reset to Demo Data
              </button>
            </div>

            {/* Schema Reference */}
            {dataSchema && dataSchema.fields && (
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: 16 }}>Data Schema</h3>
                <p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: 8, lineHeight: 1.6 }}>
                  All fields required for your upload. The <strong style={{ color: 'var(--primary)' }}>Applies To</strong> column shows whether a field belongs to users, events, or both.
                </p>
                <p style={{ color: 'var(--muted)', fontSize: '0.82rem', marginBottom: 20 }}>
                  Upload format: <code style={{ background: 'var(--surface)', padding: '2px 6px', borderRadius: 4 }}>{dataSchema.upload_format?.json_structure || '{"users":[...],"events":[...]}'}</code>
                </p>

                <div style={{ ...s.card, marginBottom: 16 }}>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid var(--border)' }}>
                          <th style={{ textAlign: 'left', padding: '8px 10px', color: 'var(--muted)', fontWeight: 600 }}>Field</th>
                          <th style={{ textAlign: 'left', padding: '8px 10px', color: 'var(--muted)', fontWeight: 600 }}>Applies To</th>
                          <th style={{ textAlign: 'left', padding: '8px 10px', color: 'var(--muted)', fontWeight: 600 }}>Type</th>
                          <th style={{ textAlign: 'left', padding: '8px 10px', color: 'var(--muted)', fontWeight: 600 }}>Range</th>
                          <th style={{ textAlign: 'left', padding: '8px 10px', color: 'var(--muted)', fontWeight: 600 }}>Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dataSchema.fields.map((f, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                            <td style={{ padding: '8px 10px', fontWeight: 600, fontFamily: 'monospace', color: f.applies_to.includes('user') && f.applies_to.includes('event') ? 'var(--text)' : f.applies_to === 'user' ? 'var(--primary)' : 'var(--yellow)' }}>{f.field}</td>
                            <td style={{ padding: '8px 10px' }}>
                              <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: '0.72rem', fontWeight: 600, background: f.applies_to.includes('user') && f.applies_to.includes('event') ? 'var(--surface)' : f.applies_to === 'user' ? 'var(--primary-glow)' : 'var(--yellow-bg)', color: f.applies_to.includes('user') && f.applies_to.includes('event') ? 'var(--text)' : f.applies_to === 'user' ? 'var(--primary)' : 'var(--yellow)' }}>{f.applies_to}</span>
                            </td>
                            <td style={{ padding: '8px 10px', color: 'var(--muted)' }}>{f.type}</td>
                            <td style={{ padding: '8px 10px', fontFamily: 'monospace', fontSize: '0.78rem' }}>{f.range}</td>
                            <td style={{ padding: '8px 10px', color: 'var(--muted)', maxWidth: 340 }}>{f.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Sample data preview */}
            <details style={{ marginTop: 16 }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '1rem', padding: '12px 0' }}>Sample Upload Formats</summary>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 12 }}>
                <div style={s.card}>
                  <h4 style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 8 }}>Combined JSON (single file)</h4>
                  <pre style={{ background: 'var(--surface)', padding: 12, borderRadius: 8, fontSize: '0.72rem', overflow: 'auto', lineHeight: 1.6 }}>
{`{
  "users": [
    {"id":"u1","name":"Alice","open_rate":0.82,
     "last_active_days":1,"notifications_today":0,
     "ignored_recently":1,"opted_out":false,
     "last_notification_hours_ago":5,
     "preferred_hour":9,
     "push_open_rate":0.85,
     "sms_response_rate":0.40}
  ],
  "events": [
    {"id":"refill_due","label":"Refill Due",
     "importance":0.9,
     "description":"Prescription refill"}
  ]
}`}
                  </pre>
                </div>
                <div style={s.card}>
                  <h4 style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 8 }}>CSV files (auto-detected)</h4>
                  <p style={{ color: 'var(--muted)', fontSize: '0.78rem', marginBottom: 8 }}>Users CSV:</p>
                  <pre style={{ background: 'var(--surface)', padding: 10, borderRadius: 8, fontSize: '0.7rem', overflow: 'auto', lineHeight: 1.5, marginBottom: 12 }}>
{`id,name,open_rate,last_active_days,notifications_today,ignored_recently,opted_out,last_notification_hours_ago,preferred_hour,push_open_rate,sms_response_rate
u1,Alice,0.82,1,0,1,false,5,9,0.85,0.40`}
                  </pre>
                  <p style={{ color: 'var(--muted)', fontSize: '0.78rem', marginBottom: 8 }}>Events CSV:</p>
                  <pre style={{ background: 'var(--surface)', padding: 10, borderRadius: 8, fontSize: '0.7rem', overflow: 'auto', lineHeight: 1.5 }}>
{`id,label,importance,description
refill_due,Refill Due,0.9,Prescription refill`}
                  </pre>
                </div>
              </div>
            </details>

            {/* Current data preview */}
            <details open style={{ marginTop: 16 }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '1rem', padding: '12px 0' }}>Currently Loaded Users ({users.length})</summary>
              <div style={{ overflowX: 'auto', marginTop: 8 }}>
                <table style={{ ...s.matrixTable, fontSize: '0.8rem' }}>
                  <thead>
                    <tr>
                      {['ID', 'Name', 'Open Rate', 'Last Active', 'Notifs Today', 'Ignored', 'Opted Out', 'Last Notif (h)', 'Pref Hour', 'Push Rate', 'SMS Rate', 'Best Channel'].map(h => (
                        <th key={h} style={s.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => {
                      const pushR = u.push_open_rate != null ? u.push_open_rate : 0.5
                      const smsR = u.sms_response_rate != null ? u.sms_response_rate : 0.5
                      const bestCh = pushR >= smsR ? 'push' : 'sms'
                      return (
                      <tr key={u.id}>
                        <td style={s.td}><code>{u.id}</code></td>
                        <td style={s.tdUser}>{u.name}</td>
                        <td style={s.td}>{(u.open_rate * 100).toFixed(0)}%</td>
                        <td style={s.td}>{u.last_active_days}d</td>
                        <td style={s.td}>{u.notifications_today}</td>
                        <td style={s.td}>{u.ignored_recently}</td>
                        <td style={{ ...s.td, color: u.opted_out ? 'var(--red)' : 'var(--green)' }}>{u.opted_out ? 'Yes' : 'No'}</td>
                        <td style={s.td}>{u.last_notification_hours_ago}h</td>
                        <td style={s.td}>{u.preferred_hour}:00</td>
                        <td style={s.td}>{(pushR * 100).toFixed(0)}%</td>
                        <td style={s.td}>{(smsR * 100).toFixed(0)}%</td>
                        <td style={s.td}><span style={{ fontWeight: 700, fontSize: '0.75rem', padding: '2px 8px', borderRadius: 8, background: bestCh === 'push' ? 'rgba(99,102,241,0.12)' : 'rgba(52,211,153,0.12)', color: bestCh === 'push' ? 'var(--primary)' : 'var(--green)' }}>{bestCh.toUpperCase()}</span></td>
                      </tr>
                    )})}
                  </tbody>
                </table>
              </div>
            </details>

            {/* Events table */}
            <details open style={{ marginTop: 16 }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '1rem', padding: '12px 0' }}>Currently Loaded Events ({events.length})</summary>
              <div style={{ overflowX: 'auto', marginTop: 8 }}>
                <table style={{ ...s.matrixTable, fontSize: '0.8rem' }}>
                  <thead>
                    <tr>
                      {['ID', 'Label', 'Importance', 'Description'].map(h => (
                        <th key={h} style={s.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {events.map(ev => (
                      <tr key={ev.id}>
                        <td style={s.td}><code>{ev.id}</code></td>
                        <td style={s.tdUser}>{ev.label}</td>
                        <td style={s.td}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ ...s.impBar, width: 80 }}>
                              <div style={{ ...s.impFill, width: `${(ev.importance * 100)}%` }} />
                            </div>
                            <span>{(ev.importance * 100).toFixed(0)}%</span>
                          </div>
                        </td>
                        <td style={{ ...s.td, color: 'var(--muted)' }}>{ev.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>
        )}
      </main>
    </div>
  )
}

/* Reusable Components */

function NavBtn({ active, icon, label, onClick }) {
  return (
    <button onClick={onClick} style={{ ...s.navBtn, background: active ? 'var(--primary-glow)' : 'transparent', color: active ? 'var(--primary)' : 'var(--muted)' }}>
      <span>{icon}</span><span>{label}</span>
    </button>
  )
}

function Card({ title, subtitle, children }) {
  return (
    <div style={s.card}>
      <div style={{ marginBottom: 16 }}>
        <h3 style={s.cardTitle}>{title}</h3>
        {subtitle && <div style={{ color: 'var(--muted)', fontSize: '0.8rem', marginTop: 2 }}>{subtitle}</div>}
      </div>
      {children}
    </div>
  )
}

function KPI({ label, value, color }) {
  return (
    <div style={s.kpi}>
      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: color || 'var(--text)' }}>{value}</div>
      <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 2 }}>{label}</div>
    </div>
  )
}

function ScoreBar({ label, value, color, desc }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <div>
          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{label}</span>
          {desc && <span style={{ color: 'var(--muted)', fontSize: '0.78rem', marginLeft: 8 }}>{desc}</span>}
        </div>
        <span style={{ fontWeight: 700, fontSize: '0.9rem', color }}>{(value * 100).toFixed(0)}%</span>
      </div>
      <div style={s.barBg}>
        <div style={{ ...s.barFill, width: (value * 100) + '%', background: color }} />
      </div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div style={s.stat}>
      <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontWeight: 700, fontSize: '1rem' }}>{value}</div>
    </div>
  )
}

function UserProfileCard({ user }) {
  return (
    <div style={s.profileCard}>
      <div style={s.profileHeader}>
        <div style={s.avatar}>{user.name.charAt(0)}</div>
        <div>
          <div style={s.profileName}>{user.name}</div>
          <div style={s.profileId}>{user.id}{user.opted_out ? ' · Opted Out' : ''}</div>
        </div>
      </div>
      <div style={s.statGrid}>
        <Stat label="Open Rate" value={(user.open_rate * 100).toFixed(0) + '%'} />
        <Stat label="Last Active" value={user.last_active_days === 0 ? 'Today' : user.last_active_days + 'd ago'} />
        <Stat label="Notifs Today" value={user.notifications_today} />
        <Stat label="Recent Ignores" value={user.ignored_recently} />
        <Stat label="Last Notif" value={user.last_notification_hours_ago + 'h ago'} />
        <Stat label="Pref. Hour" value={user.preferred_hour + ':00'} />
      </div>
    </div>
  )
}

function EventCard({ event }) {
  return (
    <div style={s.eventCard}>
      <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 }}>Event Trigger</div>
      <div style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 6 }}>{event.label}</div>
      <div style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: 12 }}>{event.description}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Importance</span>
        <div style={s.impBar}><div style={{ ...s.impFill, width: (event.importance * 100) + '%' }} /></div>
        <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{(event.importance * 100).toFixed(0)}%</span>
      </div>
    </div>
  )
}

function DecisionBanner({ result }) {
  return (
    <div style={{ ...s.banner, borderColor: result.decision === 'send' ? 'var(--green)' : 'var(--red)', background: result.decision === 'send' ? 'var(--green-bg)' : 'var(--red-bg)' }}>
      <div style={s.bannerLeft}>
        <span style={{ fontSize: '2.2rem', fontWeight: 800 }}>{result.decision === 'send' ? '✓' : '✗'}</span>
        <div>
          <div style={{ ...s.bannerDecision, color: result.decision === 'send' ? 'var(--green)' : 'var(--red)' }}>{result.decision.toUpperCase()}</div>
          <div style={s.bannerExpl}>{result.explanation}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
        {result.decision === 'send' && result.recommended_channel && (
          <div style={{ textAlign: 'center', padding: '8px 16px', background: 'var(--surface)', borderRadius: 10, border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>Best Channel</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary)' }}>{result.recommended_channel.toUpperCase()}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>{(result.channel_confidence * 100).toFixed(0)}% confidence</div>
          </div>
        )}
        <div style={s.bannerScore}>
          <div style={{ fontSize: '2rem', fontWeight: 800 }}>{result.final_score.toFixed(2)}</div>
          <div style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>Final Score</div>
        </div>
      </div>
    </div>
  )
}

function ScoresCard({ result }) {
  return (
    <Card title="Scoring Breakdown" subtitle="Weighted: 40% eng + 40% conv − 20% fatigue">
      <ScoreBar label="Engagement" value={result.engagement_score} color="var(--primary)" desc="Open rate + recency" />
      <ScoreBar label="Conversion" value={result.conversion_score} color="var(--green)" desc="Event importance" />
      <ScoreBar label="Fatigue" value={result.fatigue_score} color="var(--red)" desc="Over-notification risk" />
      <div style={s.threshold}>
        <span>Decision threshold {result.threshold_used !== 0.5 && <span style={{ color: 'var(--yellow)', fontSize: '0.75rem' }}>(A/B adjusted)</span>}</span>
        <span style={{ fontWeight: 700 }}>{result.threshold_used ? result.threshold_used.toFixed(2) : '0.50'}</span>
      </div>
    </Card>
  )
}

function RulesCard({ result }) {
  return (
    <Card title="Rule Engine" subtitle={result.rules_applied.filter(r => r.blocked).length + ' of ' + result.rules_applied.length + ' rules blocked'}>
      {result.rules_applied.map((r, i) => (
        <div key={i} style={s.ruleRow}>
          <div style={{ ...s.ruleBadge, background: r.blocked ? 'var(--red-bg)' : 'var(--green-bg)', color: r.blocked ? 'var(--red)' : 'var(--green)' }}>
            {r.blocked ? 'BLOCK' : 'PASS'}
          </div>
          <div>
            <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{r.rule.replaceAll('_', ' ')}</div>
            <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>{r.detail}</div>
          </div>
        </div>
      ))}
    </Card>
  )
}

function ABCard({ result }) {
  return (
    <Card title="A/B Test Layer" subtitle={(result.ab_tests ? result.ab_tests.length : 0) + ' active experiments'}>
      {result.ab_tests && result.ab_tests.length > 0 ? result.ab_tests.map((ab, i) => (
        <div key={i} style={{ marginBottom: i < result.ab_tests.length - 1 ? 16 : 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{ab.experiment_name}</span>
            <span style={{ ...s.abBadge }}>{ab.variant_key === 'control' ? 'Control' : 'Variant'}</span>
          </div>
          <div style={{ color: 'var(--muted)', fontSize: '0.82rem', marginBottom: 4 }}>{ab.variant_label}</div>
          <div style={{ color: 'var(--muted)', fontSize: '0.78rem', fontStyle: 'italic' }}>{ab.description}</div>
        </div>
      )) : (
        <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>No active experiments</div>
      )}
      {result.tone_used && (
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
          <span style={{ color: 'var(--muted)' }}>Message tone</span>
          <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{result.tone_used}</span>
        </div>
      )}
    </Card>
  )
}

function NotifPreviewCard({ result }) {
  return (
    <Card title="Notification Preview" subtitle={'Best time: ' + result.recommended_time}>
      {result.message ? (
        <div style={s.phoneFrame}>
          <div style={s.phoneNotch} />
          <div style={s.phoneNotif}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>●</span>
              <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>MyApp</span>
              <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--muted)' }}>now</span>
            </div>
            <div style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>{result.message}</div>
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--muted)' }}>
          <div style={{ fontSize: '2rem', marginBottom: 8 }}>—</div>
          <div>Notification suppressed — no message generated</div>
        </div>
      )}
    </Card>
  )
}

function HistoryTable({ history }) {
  return (
    <section style={{ marginTop: 28 }}>
      <h3 style={s.sectionTitle}>Decision History <span style={{ fontWeight: 400, color: 'var(--muted)', fontSize: '0.85rem' }}>({history.length} this session)</span></h3>
      <div style={s.historyTable}>
        <div style={s.historyHeader}>
          <span>User</span><span>Event</span><span>Score</span><span>Decision</span>
        </div>
        {history.map((h, i) => (
          <div key={i} style={s.historyRow}>
            <span>{h.user.name}</span>
            <span>{h.event.label}</span>
            <span style={{ fontWeight: 700 }}>{h.final_score.toFixed(2)}</span>
            <span style={{ ...s.pill, background: h.decision === 'send' ? 'var(--green-bg)' : 'var(--red-bg)', color: h.decision === 'send' ? 'var(--green)' : 'var(--red)' }}>
              {h.decision}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

/* Styles */
const s = {
  shell: { display: 'flex', minHeight: '100vh' },
  sidebar: { width: 250, background: 'var(--surface)', borderRight: '1px solid var(--border)', padding: '24px 20px', display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh', flexShrink: 0, overflowY: 'auto' },
  logo: { fontSize: '1rem', fontWeight: 800, marginBottom: 4, color: 'var(--primary)', letterSpacing: 1 },
  brand: { fontSize: '1.05rem', fontWeight: 800, lineHeight: 1.3 },
  brandSub: { color: 'var(--muted)', fontSize: '0.78rem', marginTop: 4 },
  nav: { marginTop: 28, display: 'flex', flexDirection: 'column', gap: 4 },
  navBtn: { display: 'flex', gap: 10, alignItems: 'center', padding: '10px 14px', borderRadius: 'var(--radius)', border: 'none', fontWeight: 600, fontSize: '0.9rem', width: '100%', textAlign: 'left', transition: 'all .15s' },
  pipeline: { marginTop: 'auto', marginBottom: 20 },
  pipeTitle: { fontSize: '0.75rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12, fontWeight: 600 },
  pipeStep: { display: 'flex', alignItems: 'center', gap: 10, position: 'relative', paddingLeft: 6, marginBottom: 0 },
  pipeDot: { width: 10, height: 10, borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, zIndex: 1 },
  pipeLine: { position: 'absolute', left: 10, top: 14, width: 2, height: 20, background: 'var(--border)' },
  pipeLabel: { fontSize: '0.82rem', color: 'var(--muted)', padding: '6px 0' },
  sidebarFooter: { borderTop: '1px solid var(--border)', paddingTop: 14 },
  apiLink: { color: 'var(--muted)', fontSize: '0.82rem', textDecoration: 'none' },
  main: { flex: 1, padding: '28px 32px', maxWidth: 1100, overflow: 'auto' },
  error: { background: 'var(--red-bg)', color: 'var(--red)', padding: '10px 16px', borderRadius: 'var(--radius)', marginBottom: 16, fontSize: '0.9rem', border: '1px solid var(--red)' },
  controlRow: { display: 'flex', gap: 14, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 20 },
  field: { flex: 1, minWidth: 180 },
  label: { display: 'block', marginBottom: 6, fontWeight: 600, fontSize: '0.8rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.5 },
  select: { width: '100%', padding: '10px 14px', borderRadius: 'var(--radius)', border: '1px solid var(--border)', background: 'var(--card)', color: 'var(--text)', fontSize: '0.95rem', paddingRight: 36 },
  input: { width: '100%', padding: '10px 14px', borderRadius: 'var(--radius)', border: '1px solid var(--border)', background: 'var(--card)', color: 'var(--text)', fontSize: '0.95rem', boxSizing: 'border-box' },
  runBtn: { padding: '10px 28px', borderRadius: 'var(--radius)', border: '1px solid var(--primary)', background: 'var(--primary)', color: '#fff', fontWeight: 700, fontSize: '0.95rem', whiteSpace: 'nowrap', transition: 'all .15s' },
  contextRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 },
  profileCard: { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px' },
  profileHeader: { display: 'flex', gap: 14, alignItems: 'center', marginBottom: 16 },
  avatar: { width: 42, height: 42, borderRadius: '50%', background: 'var(--primary-glow)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', fontWeight: 700 },
  profileName: { fontWeight: 700, fontSize: '1.05rem' },
  profileId: { color: 'var(--muted)', fontSize: '0.82rem' },
  statGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 },
  stat: { background: 'var(--surface)', borderRadius: 8, padding: '10px 12px' },
  eventCard: { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center' },
  impBar: { flex: 1, height: 6, borderRadius: 3, background: 'var(--border)', overflow: 'hidden' },
  impFill: { height: '100%', borderRadius: 3, background: 'var(--yellow)' },
  banner: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderRadius: 'var(--radius-lg)', marginBottom: 20, border: '1px solid' },
  bannerLeft: { display: 'flex', gap: 16, alignItems: 'center' },
  bannerDecision: { fontSize: '1.5rem', fontWeight: 800, letterSpacing: 1 },
  bannerExpl: { color: 'var(--muted)', fontSize: '0.85rem', marginTop: 2, maxWidth: 500 },
  bannerScore: { textAlign: 'center' },
  resultGrid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 },
  card: { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px' },
  cardTitle: { fontSize: '1rem', fontWeight: 700 },
  threshold: { display: 'flex', justifyContent: 'space-between', paddingTop: 12, marginTop: 8, borderTop: '1px solid var(--border)', fontSize: '0.85rem', color: 'var(--muted)' },
  ruleRow: { display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 14 },
  ruleBadge: { padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, letterSpacing: 0.5, flexShrink: 0, marginTop: 2 },
  abBadge: { padding: '2px 10px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 600, background: 'var(--yellow-bg)', color: 'var(--yellow)' },
  barBg: { height: 8, borderRadius: 4, background: 'var(--border)', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4, transition: 'width 0.5s ease' },
  phoneFrame: { background: 'var(--surface)', borderRadius: 20, padding: '12px', maxWidth: 280, margin: '0 auto', border: '2px solid var(--border)' },
  phoneNotch: { width: 60, height: 6, borderRadius: 3, background: 'var(--border)', margin: '0 auto 12px' },
  phoneNotif: { background: 'var(--card)', borderRadius: 12, padding: '14px' },
  sectionTitle: { fontSize: '1.05rem', fontWeight: 700, marginBottom: 12 },
  historyTable: { background: 'var(--card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'hidden' },
  historyHeader: { display: 'grid', gridTemplateColumns: '1fr 1fr 80px 100px', padding: '10px 16px', background: 'var(--surface)', fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 },
  historyRow: { display: 'grid', gridTemplateColumns: '1fr 1fr 80px 100px', padding: '12px 16px', borderTop: '1px solid var(--border)', alignItems: 'center', fontSize: '0.9rem' },
  pill: { padding: '3px 10px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 700, textAlign: 'center', textTransform: 'uppercase' },
  chipBtn: { padding: '8px 16px', borderRadius: 20, fontSize: '0.85rem', fontWeight: 600, border: '1px solid var(--border)', cursor: 'pointer', transition: 'all 0.15s' },
  kpiRow: { display: 'grid', gap: 14, marginBottom: 20 },
  kpi: { background: 'var(--card)', borderRadius: 'var(--radius-lg)', padding: '16px', textAlign: 'center', border: '1px solid var(--border)' },
  matrixTable: { width: '100%', borderCollapse: 'separate', borderSpacing: 0, background: 'var(--card)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border)' },
  th: { padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', fontWeight: 600, color: 'var(--muted)', background: 'var(--surface)', textTransform: 'uppercase', letterSpacing: 0.5 },
  td: { padding: '12px 16px', borderTop: '1px solid var(--border)' },
  tdUser: { padding: '12px 16px', borderTop: '1px solid var(--border)', fontWeight: 600, whiteSpace: 'nowrap' },
  feedbackBtn: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '14px 20px', borderRadius: 12, border: '2px solid var(--border)', cursor: 'pointer', transition: 'all 0.15s', minWidth: 100 },
  insightRow: { display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 0' },
}
