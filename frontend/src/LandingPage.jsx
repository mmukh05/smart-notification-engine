import { useState, useEffect } from 'react'

export default function LandingPage({ onLaunch }) {
  return (
    <div style={styles.page}>
      {/* ── Navigation ── */}
      <nav style={styles.nav}>
        <div style={styles.navInner}>
          <div style={styles.navBrand}>
            <span style={styles.navLogo}>NDE</span>
            <span style={styles.navTitle}>Notification Decision Engine</span>
          </div>
          <div style={styles.navLinks}>
            <a href="#how-it-works" style={styles.navLink}>How It Works</a>
            <a href="#demo" style={styles.navLink}>Interactive Demo</a>
            <a href="#ab-testing" style={styles.navLink}>A/B Testing</a>
            <a href="#features" style={styles.navLink}>Features</a>
            <button onClick={onLaunch} style={styles.navCta}>Launch App</button>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={styles.hero}>
        <div style={styles.heroInner}>
          <div style={styles.heroBadge}>Open-Source · No AI Dependencies · Fully Explainable</div>
          <h1 style={styles.heroTitle}>
            The notification layer<br />
            <span style={styles.heroAccent}>your users deserve.</span>
          </h1>
          <p style={styles.heroSub}>
            A decision engine that evaluates every notification against engagement
            history, fatigue risk, and business rules — then tells you exactly
            <strong style={{ color: 'var(--text)' }}> why </strong> it chose to send or suppress.
          </p>
          <div style={styles.heroBtns}>
            <button onClick={onLaunch} style={styles.primaryBtn}>Launch the App</button>
            <a href="#demo" style={styles.secondaryBtn}>See How It Works</a>
          </div>
          <PipelineAnimation />
        </div>
      </section>

      {/* ── The Problem ── */}
      <section style={styles.section}>
        <div style={styles.sectionInner}>
          <div style={styles.sectionLabel}>The Problem</div>
          <h2 style={styles.sectionTitle}>Notifications are a double-edged sword</h2>
          <p style={styles.sectionSub}>
            Send too many and users opt out. Send too few and you miss conversions.
            Most teams fly blind, with no way to see why a notification was sent or test alternative strategies.
          </p>
          <div style={styles.problemGrid}>
            <ProblemCard number="01" title="Over-notification" desc="Users receive too many pings, leading to fatigue, ignoring, and eventually opting out. Each lost user costs $30–100+ in re-acquisition." color="var(--red)" />
            <ProblemCard number="02" title="No explainability" desc="Why was this notification sent? Why was it suppressed? No one on the team knows — it's a black box." color="var(--yellow)" />
            <ProblemCard number="03" title="No experimentation" desc="Changing strategy means code changes and blind rollouts. There's no safe way to test 'what if we send less?'" color="var(--primary)" />
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section style={{ ...styles.section, background: 'var(--surface)' }} id="how-it-works">
        <div style={styles.sectionInner}>
          <div style={styles.sectionLabel}>Decision Pipeline</div>
          <h2 style={styles.sectionTitle}>Six stages. Full transparency at every step.</h2>
          <p style={styles.sectionSub}>
            Every notification passes through this pipeline. Every decision is logged and explainable.
          </p>
          <div style={styles.pipelineGrid}>
            {[
              { step: '1', title: 'Event Trigger', desc: 'A business event fires — refill reminder, inactivity alert, promo offer, or any custom event you define in your data.' },
              { step: '2', title: 'Rule Engine', desc: 'Hard gates check first: quiet hours (10pm–8am), daily cap (max 2/day), opt-out status, and 2-hour cooldown between sends.' },
              { step: '3', title: 'Scoring Model', desc: '40% Engagement (open rate + recency) + 40% Conversion (event importance) − 20% Fatigue (over-notification risk). Threshold: 0.50.' },
              { step: '4', title: 'A/B Test Layer', desc: 'If an experiment is active, the user is bucketed into control or variant. The variant modifies threshold, tone, frequency, or timing.' },
              { step: '5', title: 'Decision Output', desc: 'SEND or SUPPRESS — with a full audit trail: which rules fired, how each score was calculated, and the plain-English "why" narrative.' },
              { step: '6', title: 'Smart Copy', desc: 'If sent, the engine generates tone-aware, profile-aware notification copy — friendly, urgent, personalized, or minimal — adapted to the A/B variant.' },
            ].map((p) => (
              <div key={p.step} style={styles.pipelineCard}>
                <div style={styles.pipelineStep}>{p.step}</div>
                <h3 style={styles.pipelineTitle}>{p.title}</h3>
                <p style={styles.pipelineDesc}>{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Interactive Demo ── */}
      <section style={styles.section} id="demo">
        <div style={styles.sectionInner}>
          <div style={styles.sectionLabel}>Interactive Walkthrough</div>
          <h2 style={styles.sectionTitle}>From data upload to decision — in 60 seconds</h2>
          <p style={styles.sectionSub}>
            Click through each step to see exactly how the engine processes your data, evaluates notifications, and produces actionable results.
          </p>
          <InteractiveDemo onLaunch={onLaunch} />
        </div>
      </section>

      {/* ── A/B Testing Deep Dive ── */}
      <section style={{ ...styles.section, background: 'var(--surface)' }} id="ab-testing">
        <div style={styles.sectionInner}>
          <div style={styles.sectionLabel}>A/B Experimentation</div>
          <h2 style={styles.sectionTitle}>Test notification strategies before shipping</h2>
          <p style={styles.sectionSub}>
            The 3-step experiment wizard lets you test any hypothesis — from "should we send more aggressively?" to "does personalized copy convert better?"
          </p>
          <ABTestingDemo onLaunch={onLaunch} />
        </div>
      </section>

      {/* ── Features ── */}
      <section style={styles.section} id="features">
        <div style={styles.sectionInner}>
          <div style={styles.sectionLabel}>Capabilities</div>
          <h2 style={styles.sectionTitle}>Everything in one self-contained engine</h2>
          <div style={styles.featureGrid}>
            <FeatureCard title="Evaluate" desc="Pick any user + event, run the decision, and get a full breakdown: scores, rules, A/B assignment, and a plain-English explanation." tags={['Scoring', 'Rules', 'Explainability']} />
            <FeatureCard title="User Segments" desc="Auto-classifies users into Power Users, Engaged, At Risk, and Dormant — based on engagement and fatigue signals." tags={['Segmentation', 'Behavioral']} />
            <FeatureCard title="A/B Experimentation" desc="6 built-in strategies: send aggressiveness, frequency cap, cooldown period, personalization, message tone, and send timing." tags={['A/B Testing', 'ROI', 'Winner']} />
            <FeatureCard title="Business Matrix" desc="Every user x every event in one table. See send rates, suppression patterns, fatigued users, and blocked high-value notifications." tags={['Analytics', 'Heatmap']} />
            <FeatureCard title="Feedback Loop" desc="Simulate what happens when a user opens, ignores, converts, or opts out — scores update in real-time, decisions change." tags={['Simulation', 'Before/After']} />
            <FeatureCard title="Bring Your Own Data" desc="Upload CSV or JSON with your own users and events. The engine auto-detects the data type and loads instantly. One-click reset." tags={['BYOD', 'CSV', 'JSON']} />
          </div>
        </div>
      </section>

      {/* ── Tech + Use Cases ── */}
      <section style={{ ...styles.section, background: 'var(--surface)' }}>
        <div style={styles.sectionInner}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40 }}>
            <div>
              <div style={styles.sectionLabel}>Built With</div>
              <h2 style={{ ...styles.sectionTitle, fontSize: '1.5rem' }}>Zero external services</h2>
              <div style={{ display: 'grid', gap: 10, marginTop: 24 }}>
                <TechRow name="FastAPI" detail="Python backend with auto-generated Swagger docs" />
                <TechRow name="React 18 + Vite" detail="Fast single-page frontend, hot reload" />
                <TechRow name="In-Memory Data" detail="No database — upload and go, reset anytime" />
                <TechRow name="Template Copy Engine" detail="Smart message generation, no LLM or API calls" />
                <TechRow name="MIT License" detail="Fork, modify, and ship — no restrictions" />
              </div>
            </div>
            <div>
              <div style={styles.sectionLabel}>Built For</div>
              <h2 style={{ ...styles.sectionTitle, fontSize: '1.5rem' }}>Who should use this?</h2>
              <div style={{ display: 'grid', gap: 10, marginTop: 24 }}>
                <RoleRow role="Product Managers" desc="Test strategies and present data-driven notification recommendations" />
                <RoleRow role="Growth Engineers" desc="Prototype notification logic with your real user data" />
                <RoleRow role="Data Scientists" desc="Inspect scoring weights and validate engagement vs. fatigue tradeoffs" />
                <RoleRow role="Students" desc="Learn how production notification systems work — fully transparent" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Channels ── */}
      <section style={styles.section} id="channels">
        <div style={styles.sectionInner}>
          <div style={styles.sectionLabel}>Delivery Channels</div>
          <h2 style={styles.sectionTitle}>Channel-agnostic decisions, pluggable delivery</h2>
          <p style={styles.sectionSub}>
            The engine decides <strong style={{ color: 'var(--text)' }}>whether</strong> to send — not <em>how</em>. Delivery integrations are separate, so you can plug in any channel.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 }}>
            <div style={{ ...styles.featureCard }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary)', marginBottom: 8 }}>Push</div>
              <p style={styles.featureDesc}>Mobile and web push notifications. The engine outputs a SEND decision with message copy — your app delivers it via the platform's native push service.</p>
              <div style={{ ...styles.featureTags, marginTop: 14 }}>
                <span style={styles.featureTag}>APNs</span>
                <span style={styles.featureTag}>FCM</span>
                <span style={styles.featureTag}>OneSignal</span>
              </div>
              <div style={{ marginTop: 16, padding: '12px 14px', background: 'var(--surface)', borderRadius: 8, fontSize: '0.82rem', color: 'var(--muted)', lineHeight: 1.6 }}>
                <strong style={{ color: 'var(--text)', fontSize: '0.78rem' }}>Integration path:</strong><br/>
                Your app registers device tokens (APNs for iOS, FCM for Android/Web). When the engine returns SEND, your backend calls the push provider API with the token + generated copy.
              </div>
            </div>
            <div style={{ ...styles.featureCard }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--green)', marginBottom: 8 }}>SMS</div>
              <p style={styles.featureDesc}>Text messages via carrier gateways. The engine decides and generates copy — your backend routes the message through an SMS aggregator to the carrier network.</p>
              <div style={{ ...styles.featureTags, marginTop: 14 }}>
                <span style={styles.featureTag}>Twilio</span>
                <span style={styles.featureTag}>Vonage</span>
                <span style={styles.featureTag}>Sinch</span>
              </div>
              <div style={{ marginTop: 16, padding: '12px 14px', background: 'var(--surface)', borderRadius: 8, fontSize: '0.82rem', color: 'var(--muted)', lineHeight: 1.6 }}>
                <strong style={{ color: 'var(--text)', fontSize: '0.78rem' }}>Integration path:</strong><br/>
                Your backend stores user phone numbers. When the engine returns SEND, you call an SMS aggregator API (e.g. Twilio) which routes to the mobile carrier for delivery.
              </div>
            </div>
          </div>
          <div style={{ marginTop: 24, padding: '16px 20px', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.7 }}>
            <strong style={{ color: 'var(--text)' }}>Note:</strong> This engine is a decision layer, not a delivery service. It outputs SEND or SUPPRESS with full context. You wire the SEND output to your delivery provider of choice. The scoring, rules, A/B testing, and copy generation work identically regardless of channel.
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={styles.ctaSection}>
        <div style={styles.sectionInner}>
          <h2 style={styles.ctaTitle}>Try it now</h2>
          <p style={styles.ctaSub}>No sign-up required. Upload your data, run decisions, test strategies.</p>
          <div style={styles.heroBtns}>
            <button onClick={onLaunch} style={styles.primaryBtn}>Launch the App</button>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={styles.footer}>
        <div style={styles.footerInner}>
          <div style={styles.footerBrand}>
            <span style={styles.navLogo}>NDE</span>
            <span style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Smart Notification Decision Engine</span>
          </div>
          <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>Open-source prototype · MIT License</div>
        </div>
      </footer>
    </div>
  )
}


/* ═══════════════════════════════════════════════════════════════════
   ANIMATED PIPELINE — auto-plays in hero
   ═══════════════════════════════════════════════════════════════════ */

function PipelineAnimation() {
  const [active, setActive] = useState(0)
  const stages = ['Event', 'Rules', 'Score', 'A/B', 'Decision', 'Copy']

  useEffect(() => {
    const t = setInterval(() => setActive(a => (a + 1) % stages.length), 1800)
    return () => clearInterval(t)
  }, [])

  return (
    <div style={{ marginTop: 48, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 0 }}>
      {stages.map((s, i) => (
        <div key={s} style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{
            width: 52, height: 52, borderRadius: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.72rem', fontWeight: 700, letterSpacing: 0.3,
            background: i <= active ? 'var(--primary)' : 'var(--card)',
            color: i <= active ? '#fff' : 'var(--muted)',
            border: `2px solid ${i <= active ? 'var(--primary)' : 'var(--border)'}`,
            transition: 'all 0.4s ease',
            transform: i === active ? 'scale(1.12)' : 'scale(1)',
            boxShadow: i === active ? '0 0 20px rgba(124,106,255,0.35)' : 'none',
          }}>{s}</div>
          {i < stages.length - 1 && (
            <div style={{
              width: 32, height: 2,
              background: i < active ? 'var(--primary)' : 'var(--border)',
              transition: 'background 0.4s ease',
            }} />
          )}
        </div>
      ))}
    </div>
  )
}


/* ═══════════════════════════════════════════════════════════════════
   INTERACTIVE DEMO — 5-step walkthrough with animated mock screens
   ═══════════════════════════════════════════════════════════════════ */

const DEMO_STEPS = [
  { id: 'upload', tab: 'Step 1', title: 'Upload Your Data', desc: 'Go to the "Your Data" tab and upload CSV or JSON files. The engine auto-detects whether a file contains users (has open_rate field) or events (has importance field). You can also upload a single combined JSON with both.', screen: 'upload' },
  { id: 'schema', tab: 'Step 2', title: 'Review the Schema', desc: 'After uploading, see the full data schema — every field, its type, valid range, and whether it applies to users, events, or both. This tells you exactly what the engine expects.', screen: 'schema' },
  { id: 'evaluate', tab: 'Step 3', title: 'Run a Decision', desc: 'Select any user + event pair and click "Run Decision". The engine returns SEND or SUPPRESS with full scoring breakdown, rule audit, and a plain-English explanation of why.', screen: 'evaluate' },
  { id: 'feedback', tab: 'Step 4', title: 'Simulate Feedback', desc: 'After a decision, simulate the user\'s response: opened, ignored, converted, or opted out. Watch engagement and fatigue scores update in real-time — the next decision changes based on this feedback.', screen: 'feedback' },
  { id: 'segments', tab: 'Step 5', title: 'Explore Segments', desc: 'The User Segments tab auto-classifies your users into Power Users, Engaged, At Risk, and Dormant based on their engagement and fatigue profiles. Use this to target A/B experiments.', screen: 'segments' },
]

function InteractiveDemo({ onLaunch }) {
  const [step, setStep] = useState(0)
  const [animPhase, setAnimPhase] = useState(0)

  useEffect(() => {
    setAnimPhase(0)
    const t = setInterval(() => setAnimPhase(p => p < 3 ? p + 1 : p), 1200)
    return () => clearInterval(t)
  }, [step])

  const current = DEMO_STEPS[step]

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 24, alignItems: 'start' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {DEMO_STEPS.map((s, i) => (
          <button key={s.id} onClick={() => setStep(i)} style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '14px 16px', borderRadius: 10, border: 'none',
            background: i === step ? 'var(--primary-glow)' : 'transparent',
            cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
          }}>
            <div style={{
              width: 28, height: 28, borderRadius: 7, flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.78rem', fontWeight: 800,
              background: i === step ? 'var(--primary)' : i < step ? 'var(--green)' : 'var(--card)',
              color: (i === step || i < step) ? '#fff' : 'var(--muted)',
              border: `1px solid ${i === step ? 'var(--primary)' : i < step ? 'var(--green)' : 'var(--border)'}`,
            }}>{i < step ? '\u2713' : i + 1}</div>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: i === step ? 'var(--text)' : 'var(--muted)' }}>{s.title}</div>
          </button>
        ))}
        <button onClick={onLaunch} style={{ ...styles.primaryBtn, marginTop: 12, padding: '12px 20px', fontSize: '0.88rem', textAlign: 'center' }}>
          Try It Yourself
        </button>
      </div>

      <div style={{ background: 'var(--card)', borderRadius: 16, border: '1px solid var(--border)', overflow: 'hidden', minHeight: 420 }}>
        <div style={{ padding: '12px 18px', background: 'var(--surface)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f57' }} />
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#febc2e' }} />
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#28c840' }} />
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Notification Decision Engine</div>
          <div style={{ width: 50 }} />
        </div>
        <div style={{ padding: '28px 32px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 6 }}>{current.title}</h3>
          <p style={{ fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.7, marginBottom: 24 }}>{current.desc}</p>
          {current.screen === 'upload' && <UploadScreen phase={animPhase} />}
          {current.screen === 'schema' && <SchemaScreen phase={animPhase} />}
          {current.screen === 'evaluate' && <EvaluateScreen phase={animPhase} />}
          {current.screen === 'feedback' && <FeedbackScreen phase={animPhase} />}
          {current.screen === 'segments' && <SegmentsScreen phase={animPhase} />}
        </div>
      </div>
    </div>
  )
}


/* ── Mock screens ── */

function UploadScreen({ phase }) {
  return (
    <div>
      <div style={{ ...box, borderStyle: 'dashed', textAlign: 'center', padding: '28px 20px', borderColor: phase >= 1 ? 'var(--primary)' : 'var(--border)', transition: 'all 0.4s' }}>
        <div style={{ fontSize: '1.8rem', marginBottom: 8, opacity: 0.5 }}>{'\u2191'}</div>
        <div style={{ fontWeight: 600, marginBottom: 4 }}>Drop files here or click to browse</div>
        <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>CSV or JSON — users and events auto-detected</div>
      </div>
      {phase >= 1 && (
        <div style={{ marginTop: 16, display: 'flex', gap: 10, transition: 'opacity 0.5s' }}>
          <FileChip type="CSV" name="users.csv" detail="10 users detected" color="var(--primary)" bg="rgba(99,102,241,0.12)" />
          <FileChip type="CSV" name="events.csv" detail="4 events detected" color="var(--yellow)" bg="rgba(251,191,36,0.12)" />
        </div>
      )}
      {phase >= 2 && (
        <div style={{ marginTop: 14, padding: '10px 16px', background: 'rgba(52,211,153,0.08)', border: '1px solid var(--green)', borderRadius: 8, fontSize: '0.85rem', color: 'var(--green)', fontWeight: 600 }}>
          Loaded 10 users and 4 events successfully
        </div>
      )}
      {phase >= 3 && (
        <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <StatBox value="10" label="Users Loaded" color="var(--primary)" />
          <StatBox value="4" label="Events Loaded" color="var(--yellow)" />
        </div>
      )}
    </div>
  )
}

function SchemaScreen({ phase }) {
  const fields = [
    { field: 'id', applies: 'both', type: 'string', range: '\u2014' },
    { field: 'name / label', applies: 'both', type: 'string', range: '\u2014' },
    { field: 'open_rate', applies: 'user', type: 'float', range: '0.0 \u2013 1.0' },
    { field: 'last_active_days', applies: 'user', type: 'int', range: '0+' },
    { field: 'importance', applies: 'event', type: 'float', range: '0.0 \u2013 1.0' },
    { field: 'description', applies: 'event', type: 'string', range: '\u2014' },
  ]
  return (
    <div style={{ ...box, padding: 0, overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
        <thead>
          <tr style={{ background: 'var(--surface)' }}>
            {['Field', 'Applies To', 'Type', 'Range'].map(h => <th key={h} style={thStyle}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {fields.map((f, i) => (
            <tr key={f.field} style={{ opacity: phase >= Math.floor(i / 2) ? 1 : 0.15, transition: 'opacity 0.5s', borderTop: '1px solid var(--border)' }}>
              <td style={{ ...tdStyle, fontFamily: 'monospace', fontWeight: 600, color: f.applies === 'user' ? 'var(--primary)' : f.applies === 'event' ? 'var(--yellow)' : 'var(--text)' }}>{f.field}</td>
              <td style={tdStyle}>
                <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: '0.7rem', fontWeight: 600, background: f.applies === 'user' ? 'rgba(99,102,241,0.12)' : f.applies === 'event' ? 'rgba(251,191,36,0.12)' : 'var(--surface)', color: f.applies === 'user' ? 'var(--primary)' : f.applies === 'event' ? 'var(--yellow)' : 'var(--text)' }}>{f.applies}</span>
              </td>
              <td style={{ ...tdStyle, color: 'var(--muted)' }}>{f.type}</td>
              <td style={{ ...tdStyle, fontFamily: 'monospace', fontSize: '0.75rem' }}>{f.range}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function EvaluateScreen({ phase }) {
  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <div style={{ flex: 1 }}><div style={labelStyle}>User</div><div style={selectStyle}>David Lee (91% open rate)</div></div>
        <div style={{ flex: 1 }}><div style={labelStyle}>Event</div><div style={selectStyle}>Refill Due (90% importance)</div></div>
        <div style={{ alignSelf: 'flex-end' }}>
          <div style={{ padding: '9px 20px', borderRadius: 8, background: phase >= 1 ? 'var(--green)' : 'var(--primary)', color: '#fff', fontWeight: 700, fontSize: '0.82rem', transition: 'background 0.3s' }}>
            {phase >= 1 ? 'SEND' : 'Run Decision'}
          </div>
        </div>
      </div>
      {phase >= 1 && (
        <div style={{ ...box, borderColor: 'var(--green)', background: 'rgba(52,211,153,0.04)', padding: '16px 20px', marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--green)', letterSpacing: 1 }}>SEND</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: 2 }}>Score 0.73 exceeds threshold 0.50. User is engaged and event is important.</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>0.73</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Final Score</div>
            </div>
          </div>
        </div>
      )}
      {phase >= 2 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={box}>
            <div style={miniHeader}>Score Breakdown</div>
            <ScoreBarMini label="Engagement" value={85} color="var(--primary)" />
            <ScoreBarMini label="Conversion" value={90} color="var(--green)" />
            <ScoreBarMini label="Fatigue" value={12} color="var(--red)" />
          </div>
          <div style={box}>
            <div style={miniHeader}>Rules</div>
            {['Quiet hours', 'Daily cap', 'Opt-out', 'Cooldown'].map(r => (
              <div key={r} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '4px 0' }}>
                <span>{r}</span><span style={{ color: 'var(--green)', fontWeight: 600, fontSize: '0.72rem' }}>PASS</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {phase >= 3 && (
        <div style={{ ...box, marginTop: 10, borderColor: 'var(--green)', borderLeft: '3px solid var(--green)' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 4 }}>Why was this sent?</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--muted)', lineHeight: 1.6 }}>
            All rules passed. Score 0.73 exceeds threshold 0.50. Key factors: high engagement history (likely to open), high-importance event.
          </div>
        </div>
      )}
    </div>
  )
}

function FeedbackScreen({ phase }) {
  const actions = [
    { label: 'Opened', desc: 'Boosts engagement', active: phase >= 1 },
    { label: 'Ignored', desc: 'Increases fatigue', active: false },
    { label: 'Converted', desc: 'Big boost', active: false },
    { label: 'Opted Out', desc: 'Blocks all', active: false },
  ]
  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        {actions.map(a => (
          <div key={a.label} style={{ ...box, flex: 1, textAlign: 'center', padding: '14px 8px', borderColor: a.active ? 'var(--primary)' : 'var(--border)', background: a.active ? 'var(--primary-glow)' : 'transparent', transition: 'all 0.4s' }}>
            <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{a.label}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>{a.desc}</div>
          </div>
        ))}
      </div>
      {phase >= 2 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 12, alignItems: 'center' }}>
          <div style={box}>
            <div style={{ ...miniHeader, color: 'var(--muted)' }}>Before</div>
            <MetricRow label="Engagement" value="85%" /><MetricRow label="Fatigue" value="12%" /><MetricRow label="Score" value="0.730" bold />
          </div>
          <div style={{ fontSize: '1.2rem', color: 'var(--muted)' }}>{'\u2192'}</div>
          <div style={{ ...box, borderColor: 'var(--primary)' }}>
            <div style={{ ...miniHeader, color: 'var(--primary)' }}>After</div>
            <MetricRow label="Engagement" value="90%" changed /><MetricRow label="Fatigue" value="8%" changed /><MetricRow label="Score" value="0.783" bold changed />
          </div>
        </div>
      )}
      {phase >= 3 && (
        <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--surface)', borderRadius: 8, fontSize: '0.82rem', color: 'var(--muted)', textAlign: 'center' }}>
          User engaged! Open rate up, fatigue down. Future notifications more likely to be sent.
        </div>
      )}
    </div>
  )
}

function SegmentsScreen({ phase }) {
  const segs = [
    { name: 'Power Users', count: 3, color: 'var(--primary)', bg: 'rgba(99,102,241,0.12)' },
    { name: 'Engaged', count: 3, color: 'var(--green)', bg: 'rgba(52,211,153,0.12)' },
    { name: 'At Risk', count: 2, color: 'var(--yellow)', bg: 'rgba(251,191,36,0.12)' },
    { name: 'Dormant', count: 2, color: 'var(--red)', bg: 'rgba(239,68,68,0.12)' },
  ]
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 16 }}>
        {segs.map((s, i) => (
          <div key={s.name} style={{ ...box, textAlign: 'center', padding: '16px 10px', background: s.bg, borderColor: s.color, opacity: phase >= Math.floor(i / 2) ? 1 : 0.15, transition: 'all 0.5s' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: s.color }}>{s.count}</div>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: s.color, marginTop: 2 }}>{s.name}</div>
          </div>
        ))}
      </div>
      {phase >= 2 && (
        <div style={box}>
          <div style={miniHeader}>Power Users</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['David Lee', 'Henry Nguyen', 'Alice Johnson'].map(n => (
              <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px', background: 'rgba(99,102,241,0.08)', borderRadius: 10, fontSize: '0.8rem' }}>
                <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', fontWeight: 700 }}>{n[0]}</div>
                <span style={{ fontWeight: 600 }}>{n}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}


/* ═══════════════════════════════════════════════════════════════════
   A/B TESTING DEMO — 3-step wizard walkthrough
   ═══════════════════════════════════════════════════════════════════ */

function ABTestingDemo({ onLaunch }) {
  const [abStep, setAbStep] = useState(0)
  const strategies = [
    { name: 'Send Aggressiveness', desc: 'Lower the score threshold so more notifications get sent', control: 'Threshold: 0.50', variant: 'Threshold: 0.30' },
    { name: 'Frequency Cap', desc: 'Allow more notifications per day', control: 'Max 2/day', variant: 'Max 5/day' },
    { name: 'Message Tone', desc: 'Switch from friendly to urgent copy', control: 'Friendly tone', variant: 'Urgent tone' },
    { name: 'Cooldown Period', desc: 'Reduce time between notifications', control: '2h cooldown', variant: '30min cooldown' },
    { name: 'Personalization', desc: 'Use user-profile-aware copy', control: 'Generic copy', variant: 'Personalized copy' },
    { name: 'Send Timing', desc: 'Send immediately vs. at preferred time', control: 'Preferred hour', variant: 'Send now' },
  ]

  return (
    <div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 24 }}>
        {['Choose Strategy', 'Configure Audience', 'View Results'].map((label, i) => (
          <button key={label} onClick={() => setAbStep(i)} style={{
            padding: '10px 20px', borderRadius: 10, border: '1px solid',
            borderColor: i === abStep ? 'var(--primary)' : 'var(--border)',
            background: i === abStep ? 'var(--primary)' : 'transparent',
            color: i === abStep ? '#fff' : 'var(--muted)',
            fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer',
          }}>
            {i + 1}. {label}
          </button>
        ))}
      </div>

      {abStep === 0 && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
            {strategies.map((s, i) => (
              <div key={s.name} style={{ ...box, cursor: 'pointer', borderColor: i === 0 ? 'var(--primary)' : 'var(--border)', background: i === 0 ? 'rgba(99,102,241,0.04)' : 'transparent' }}>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 6 }}>{s.name}</div>
                <p style={{ color: 'var(--muted)', fontSize: '0.8rem', lineHeight: 1.5, marginBottom: 12 }}>{s.desc}</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: '0.75rem' }}>
                  <div style={{ padding: '6px 8px', background: 'var(--surface)', borderRadius: 6 }}>
                    <div style={{ color: 'var(--muted)', fontSize: '0.68rem', marginBottom: 2 }}>Control</div>
                    <div style={{ fontWeight: 600 }}>{s.control}</div>
                  </div>
                  <div style={{ padding: '6px 8px', background: 'var(--surface)', borderRadius: 6 }}>
                    <div style={{ color: 'var(--muted)', fontSize: '0.68rem', marginBottom: 2 }}>Variant</div>
                    <div style={{ fontWeight: 600 }}>{s.variant}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <button onClick={() => setAbStep(1)} style={{ ...styles.primaryBtn, padding: '12px 32px', fontSize: '0.9rem' }}>Next: Configure Audience →</button>
          </div>
        </div>
      )}

      {abStep === 1 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div style={box}>
            <div style={miniHeader}>Audience Configuration</div>
            <div style={{ marginBottom: 20 }}>
              <div style={labelStyle}>Include % of users</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>100%</div>
              <div style={{ height: 6, borderRadius: 3, background: 'var(--border)', marginTop: 8 }}><div style={{ height: '100%', borderRadius: 3, background: 'var(--primary)', width: '100%' }} /></div>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 4 }}>10 of 10 users</div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <div style={labelStyle}>Control / Variant Split</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>50% / 50%</div>
              <div style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 8 }}>
                <div style={{ width: '50%', background: 'var(--primary)' }} /><div style={{ width: '50%', background: 'var(--yellow)' }} />
              </div>
            </div>
            <div>
              <div style={labelStyle}>Duration</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>14 days</div>
            </div>
          </div>
          <div style={box}>
            <div style={miniHeader}>Strategy: Send Aggressiveness</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 12, alignItems: 'center', marginBottom: 20 }}>
              <div style={{ padding: 14, background: 'var(--surface)', borderRadius: 10, border: '2px solid var(--primary)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Control</div>
                <div style={{ fontWeight: 700 }}>Threshold 0.50</div>
              </div>
              <div style={{ color: 'var(--muted)' }}>vs</div>
              <div style={{ padding: 14, background: 'var(--surface)', borderRadius: 10, border: '2px solid var(--yellow)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Variant</div>
                <div style={{ fontWeight: 700 }}>Threshold 0.30</div>
              </div>
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--muted)', lineHeight: 1.6 }}>
              <strong style={{ color: 'var(--text)' }}>What this tests:</strong> Will lowering the score threshold from 0.50 to 0.30 increase send rate without significantly increasing opt-outs?
            </div>
          </div>
          <div style={{ gridColumn: '1 / -1', textAlign: 'center' }}>
            <button onClick={() => setAbStep(2)} style={{ ...styles.primaryBtn, padding: '12px 32px', fontSize: '0.9rem' }}>Run Experiment →</button>
          </div>
        </div>
      )}

      {abStep === 2 && (
        <div>
          <div style={{ ...box, borderColor: 'var(--green)', textAlign: 'center', padding: '20px', marginBottom: 16 }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Send Aggressiveness Test</div>
            <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--green)' }}>+24% lift</div>
            <div style={{ fontSize: '1rem', fontWeight: 600, marginTop: 6 }}>Winner: Variant</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
            <div style={{ ...box, borderColor: 'var(--primary)' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Control</div>
              <div style={{ fontWeight: 700, marginBottom: 10 }}>Standard (threshold 0.50)</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)', marginBottom: 4 }}>54%</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Send Rate (7/13 sent)</div>
            </div>
            <div style={{ ...box, borderColor: 'var(--yellow)', position: 'relative' }}>
              <div style={{ position: 'absolute', top: -8, right: 12, background: 'var(--green)', color: '#fff', padding: '2px 10px', borderRadius: 10, fontSize: '0.68rem', fontWeight: 700 }}>WINNER</div>
              <div style={{ fontSize: '0.68rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Variant</div>
              <div style={{ fontWeight: 700, marginBottom: 10 }}>Aggressive (threshold 0.30)</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--yellow)', marginBottom: 4 }}>78%</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Send Rate (11/14 sent)</div>
            </div>
          </div>
          <div style={{ ...box, borderColor: 'var(--green)' }}>
            <div style={miniHeader}>ROI Impact Estimate</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div style={{ textAlign: 'center', padding: 12, background: 'var(--surface)', borderRadius: 8 }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--muted)', marginBottom: 4 }}>Revenue Delta</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--green)' }}>+$4.20</div>
              </div>
              <div style={{ textAlign: 'center', padding: 12, background: 'var(--surface)', borderRadius: 8 }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--muted)', marginBottom: 4 }}>Opt-Out Cost</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--red)' }}>-$1.50</div>
              </div>
              <div style={{ textAlign: 'center', padding: 12, background: 'rgba(52,211,153,0.08)', borderRadius: 8, border: '1px solid var(--green)' }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--muted)', marginBottom: 4 }}>Net Impact</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--green)' }}>+$2.70</div>
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <button onClick={onLaunch} style={{ ...styles.primaryBtn, padding: '12px 32px', fontSize: '0.9rem' }}>Run Your Own Experiment</button>
          </div>
        </div>
      )}
    </div>
  )
}


/* ═══════════════════════════════════════════════════════════════════
   SHARED COMPONENTS
   ═══════════════════════════════════════════════════════════════════ */

function FileChip({ type, name, detail, color, bg }) {
  return (
    <div style={{ ...box, flex: 1, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px' }}>
      <div style={{ width: 32, height: 32, borderRadius: 6, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, color }}>{type}</div>
      <div>
        <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{name}</div>
        <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>{detail}</div>
      </div>
    </div>
  )
}

function StatBox({ value, label, color }) {
  return (
    <div style={{ ...box, textAlign: 'center', padding: '14px' }}>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{label}</div>
    </div>
  )
}

function ScoreBarMini({ label, value, color }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 3 }}>
        <span>{label}</span><span style={{ fontWeight: 700, color }}>{value}%</span>
      </div>
      <div style={{ height: 5, borderRadius: 3, background: 'var(--border)', overflow: 'hidden' }}>
        <div style={{ height: '100%', borderRadius: 3, background: color, width: `${value}%`, transition: 'width 0.6s ease' }} />
      </div>
    </div>
  )
}

function MetricRow({ label, value, bold, changed }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', padding: '3px 0' }}>
      <span>{label}</span>
      <span style={{ fontWeight: bold ? 800 : 600, color: changed ? 'var(--yellow)' : 'inherit' }}>{value}</span>
    </div>
  )
}

function ProblemCard({ number, title, desc, color }) {
  return (
    <div style={{ ...styles.problemCard, borderTopColor: color }}>
      <div style={{ ...styles.problemNum, color }}>{number}</div>
      <h3 style={styles.problemTitle}>{title}</h3>
      <p style={styles.problemDesc}>{desc}</p>
    </div>
  )
}

function FeatureCard({ title, desc, tags }) {
  return (
    <div style={styles.featureCard}>
      <h3 style={styles.featureTitle}>{title}</h3>
      <p style={styles.featureDesc}>{desc}</p>
      <div style={styles.featureTags}>
        {tags.map(t => <span key={t} style={styles.featureTag}>{t}</span>)}
      </div>
    </div>
  )
}

function TechRow({ name, detail }) {
  return (
    <div style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '12px 14px', background: 'var(--card)', borderRadius: 10, border: '1px solid var(--border)' }}>
      <div style={{ fontWeight: 700, fontSize: '0.9rem', minWidth: 120 }}>{name}</div>
      <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>{detail}</div>
    </div>
  )
}

function RoleRow({ role, desc }) {
  return (
    <div style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '12px 14px', background: 'var(--card)', borderRadius: 10, border: '1px solid var(--border)' }}>
      <div style={{ fontWeight: 700, fontSize: '0.9rem', minWidth: 140 }}>{role}</div>
      <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>{desc}</div>
    </div>
  )
}


/* ═══════════════════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════════════════ */

const box = { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, padding: '16px' }
const labelStyle = { fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }
const selectStyle = { padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.82rem', fontWeight: 500 }
const thStyle = { textAlign: 'left', padding: '10px 14px', fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.5 }
const tdStyle = { padding: '10px 14px', fontSize: '0.82rem' }
const miniHeader = { fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }

const styles = {
  page: { background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh' },
  nav: { position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, background: 'rgba(11,13,17,0.85)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--border)' },
  navInner: { maxWidth: 1140, margin: '0 auto', padding: '14px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  navBrand: { display: 'flex', alignItems: 'center', gap: 10 },
  navLogo: { fontSize: '0.85rem', fontWeight: 800, color: 'var(--primary)', letterSpacing: 1, padding: '4px 10px', border: '2px solid var(--primary)', borderRadius: 6 },
  navTitle: { fontWeight: 700, fontSize: '0.95rem' },
  navLinks: { display: 'flex', alignItems: 'center', gap: 24 },
  navLink: { color: 'var(--muted)', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 500 },
  navCta: { padding: '8px 20px', borderRadius: 8, border: '1px solid var(--primary)', background: 'var(--primary)', color: '#fff', fontWeight: 700, fontSize: '0.85rem' },

  hero: { paddingTop: 120, paddingBottom: 60, textAlign: 'center' },
  heroInner: { maxWidth: 900, margin: '0 auto', padding: '0 32px' },
  heroBadge: { display: 'inline-block', padding: '6px 16px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 600, background: 'var(--primary-glow)', color: 'var(--primary)', marginBottom: 24, letterSpacing: 0.5 },
  heroTitle: { fontSize: '3.2rem', fontWeight: 800, lineHeight: 1.15, marginBottom: 20, letterSpacing: -1 },
  heroAccent: { color: 'var(--primary)' },
  heroSub: { fontSize: '1.1rem', color: 'var(--muted)', lineHeight: 1.7, maxWidth: 620, margin: '0 auto 32px' },
  heroBtns: { display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' },
  primaryBtn: { padding: '14px 32px', borderRadius: 10, border: 'none', background: 'var(--primary)', color: '#fff', fontWeight: 700, fontSize: '1rem', cursor: 'pointer' },
  secondaryBtn: { padding: '14px 32px', borderRadius: 10, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', fontWeight: 600, fontSize: '1rem', textDecoration: 'none', cursor: 'pointer' },

  section: { padding: '80px 0' },
  sectionInner: { maxWidth: 1100, margin: '0 auto', padding: '0 32px' },
  sectionLabel: { fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 10 },
  sectionTitle: { fontSize: '2rem', fontWeight: 800, marginBottom: 12, lineHeight: 1.2 },
  sectionSub: { fontSize: '1rem', color: 'var(--muted)', lineHeight: 1.7, maxWidth: 640, marginBottom: 40 },

  problemGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 },
  problemCard: { background: 'var(--card)', borderRadius: 14, padding: '28px 24px', borderTop: '3px solid' },
  problemNum: { fontSize: '0.85rem', fontWeight: 800, marginBottom: 8, fontFamily: 'monospace' },
  problemTitle: { fontSize: '1.1rem', fontWeight: 700, marginBottom: 8 },
  problemDesc: { fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.6 },

  pipelineGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 },
  pipelineCard: { background: 'var(--card)', borderRadius: 14, padding: '24px 22px', border: '1px solid var(--border)' },
  pipelineStep: { width: 32, height: 32, borderRadius: 8, background: 'var(--primary-glow)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem', marginBottom: 12 },
  pipelineTitle: { fontSize: '1rem', fontWeight: 700, marginBottom: 6 },
  pipelineDesc: { fontSize: '0.85rem', color: 'var(--muted)', lineHeight: 1.6 },

  featureGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 },
  featureCard: { background: 'var(--card)', borderRadius: 14, padding: '24px 22px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column' },
  featureTitle: { fontSize: '1.05rem', fontWeight: 700, marginBottom: 8 },
  featureDesc: { fontSize: '0.85rem', color: 'var(--muted)', lineHeight: 1.6, flex: 1 },
  featureTags: { display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 14 },
  featureTag: { padding: '3px 10px', borderRadius: 12, fontSize: '0.72rem', fontWeight: 600, background: 'var(--primary-glow)', color: 'var(--primary)' },

  ctaSection: { padding: '80px 0', textAlign: 'center', background: 'linear-gradient(180deg, var(--bg) 0%, rgba(124,106,255,0.06) 100%)' },
  ctaTitle: { fontSize: '2.2rem', fontWeight: 800, marginBottom: 12 },
  ctaSub: { fontSize: '1.05rem', color: 'var(--muted)', marginBottom: 32, lineHeight: 1.6 },

  footer: { borderTop: '1px solid var(--border)', padding: '24px 0' },
  footerInner: { maxWidth: 1100, margin: '0 auto', padding: '0 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  footerBrand: { display: 'flex', alignItems: 'center', gap: 10 },
}
