import { useEffect, useMemo, useState } from 'react';

const API_URL = 'http://localhost:8000';
const DISCLAIMER =
  'Match percentages measure TF-IDF text similarity only. CareerMatch is not trained on hiring outcomes and does not predict hiring decisions.';
const STORAGE_KEY = 'careermatch_user';

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, options);
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      message = body.detail || message;
    } catch {
      // Keep the HTTP status message when the server does not return JSON.
    }
    throw new Error(message);
  }
  return response.json();
}

function normalizeUser(data) {
  const userId = data.user_id ?? data.id;
  if (userId == null || !data.username) {
    throw new Error('The server returned an incomplete user profile.');
  }
  return { user_id: userId, username: data.username };
}

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };
  if (name === 'spark') {
    return <svg {...common}><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" /></svg>;
  }
  if (name === 'file') {
    return <svg {...common}><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Z" /><path d="M13 3v7h7M8 14h8M8 18h6" /></svg>;
  }
  if (name === 'arrow') {
    return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
  }
  if (name === 'clock') {
    return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
  }
  if (name === 'upload') {
    return <svg {...common}><path d="M12 16V4m-4 4 4-4 4 4" /><path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2" /></svg>;
  }
  return <svg {...common}><path d="M20 7 10 17l-5-5" /></svg>;
}

function ErrorMessage({ children }) {
  if (!children) return null;
  return <div className="notice notice-error" role="alert">{children}</div>;
}

function LoginScreen({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await request(`/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      onLogin(normalizeUser(data));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function demoLogin() {
    setError('');
    setBusy(true);
    try {
      onLogin(normalizeUser(await request('/auth/demo-login', { method: 'POST' })));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="landing">
      <section className="landing-copy">
        <a className="brand" href="#" aria-label="CareerMatch home">
          <span className="brand-mark"><Icon name="spark" size={22} /></span>
          <span>career<span className="brand-light">match</span></span>
        </a>
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> A clearer next step</div>
          <h1>Your experience has a place to go.</h1>
          <p>Explore early-career roles that share the language of your experience. Start with your resume and see what skills line up.</p>
          <div className="hero-note">
            <span className="note-icon"><Icon name="spark" size={18} /></span>
            <span><strong>Clarity, not a crystal ball.</strong><br />A simple way to discover roles worth exploring.</span>
          </div>
        </div>
        <div className="landing-footer">A thoughtful starting point for your next chapter.</div>
      </section>

      <section className="auth-side">
        <div className="auth-card">
          <div className="auth-heading">
            <span className="mobile-brand"><span className="brand-mark"><Icon name="spark" size={20} /></span> careermatch</span>
            <p className="eyebrow">WELCOME TO CAREERMATCH</p>
            <h2>{mode === 'login' ? 'Good to have you back.' : 'Make a fresh start.'}</h2>
            <p className="muted">{mode === 'login' ? 'Sign in to pick up where you left off.' : 'Create an account to save your matches.'}</p>
          </div>
          <ErrorMessage>{error}</ErrorMessage>
          <form onSubmit={submit} className="auth-form">
            <label htmlFor="username">Username</label>
            <input id="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Your username" required />
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" required />
            <button className="button button-primary full-width" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <Icon name="arrow" size={17} />
            </button>
          </form>
          <div className="auth-switch">
            {mode === 'login' ? 'New to CareerMatch?' : 'Already have an account?'}{' '}
            <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
              {mode === 'login' ? 'Create account' : 'Sign in'}
            </button>
          </div>
          <div className="divider"><span>OR</span></div>
          <button type="button" className="button button-secondary full-width" onClick={demoLogin} disabled={busy}>
            <Icon name="spark" size={18} /> Use demo account
          </button>
          <p className="demo-caption">Take a look around with a ready-to-use profile.</p>
        </div>
      </section>
    </main>
  );
}

function RoleCard({ role, rank }) {
  const score = Number(role.similarity_score) || 0;
  return (
    <article className="role-card">
      <div className="role-topline">
        <span className="rank-label">RANK <strong>#{rank}</strong></span>
        <div className="score-wrap"><strong>{score.toFixed(1)}%</strong><span>similarity</span></div>
      </div>
      <div className="score-track" aria-label={`${score.toFixed(1)} percent similarity`}>
        <span style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
      </div>
      <h3>{role.title}</h3>
      <p className="role-description">{role.description}</p>
      <div className="skills-block">
        <span className="skills-label">MATCHED SKILLS</span>
        <div className="badge-list">
          {role.matched_skills?.length
            ? role.matched_skills.map((skill) => <span className="skill-badge skill-match" key={skill}>{skill}</span>)
            : <span className="empty-skills">No listed skills found in this resume</span>}
        </div>
      </div>
      {role.missing_skills?.length > 0 && (
        <div className="skills-block missing-block">
          <span className="skills-label">OTHER LISTED SKILLS</span>
          <div className="badge-list">
            {role.missing_skills.map((skill) => <span className="skill-badge skill-missing" key={skill}>{skill}</span>)}
          </div>
        </div>
      )}
    </article>
  );
}

function Results({ roles }) {
  if (!roles) return null;
  return (
    <section className="results-section" aria-live="polite">
      <div className="disclaimer"><span className="disclaimer-mark">i</span><p>{DISCLAIMER}</p></div>
      <div className="results-heading">
        <div><p className="eyebrow">YOUR RESULTS</p><h2>Roles to explore</h2></div>
        <span className="result-count">{roles.length} roles ranked</span>
      </div>
      {roles.length ? <div className="role-list">{roles.map((role, index) => <RoleCard key={role.id || role.title} role={role} rank={index + 1} />)}</div> : <div className="empty-state">No matching roles were returned. Try adding more detail to your resume.</div>}
    </section>
  );
}

function MatchScreen({ user }) {
  const [samples, setSamples] = useState(null);
  const [sampleError, setSampleError] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [selectedSample, setSelectedSample] = useState(false);
  const [file, setFile] = useState(null);
  const [roles, setRoles] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    request('/samples')
      .then((data) => { if (active) setSamples(data); })
      .catch((requestError) => { if (active) setSampleError(requestError.message); });
    return () => { active = false; };
  }, []);

  const sampleOptions = useMemo(() => [
    { key: 'data_analyst', label: 'Data Analyst Sample' },
    { key: 'frontend_dev', label: 'Frontend Sample' },
    { key: 'digital_marketing', label: 'Marketing Sample' },
  ], []);

  function loadSample(sample) {
    setResumeText(sample.resume_text);
    setSelectedSample(true);
    setFile(null);
    setRoles(null);
    setError('');
  }

  async function analyze(event) {
    event.preventDefault();
    setError('');
    if (!file && !resumeText.trim()) {
      setError('Add resume text or choose a PDF before analyzing.');
      return;
    }
    setBusy(true);
    try {
      let data;
      if (file) {
        const formData = new FormData();
        formData.append('user_id', String(user.user_id));
        formData.append('file', file);
        data = await request('/analyze/pdf', { method: 'POST', body: formData });
      } else {
        data = await request('/analyze/text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: user.user_id,
            resume_text: resumeText.trim(),
            source_type: selectedSample ? 'sample' : 'text',
          }),
        });
      }
      setRoles(Array.isArray(data.roles) ? data.roles : []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="workspace-grid">
      <section className="input-panel">
        <div className="section-heading">
          <span className="section-icon"><Icon name="spark" size={19} /></span>
          <div><p className="eyebrow">GET STARTED</p><h2>Find your matches</h2></div>
        </div>
        <p className="panel-intro">Share your experience to see which roles might be worth a closer look.</p>

        <div className="sample-area">
          <div className="field-heading"><span>Try a sample resume</span><span className="optional">QUICK LOAD</span></div>
          {sampleError ? <p className="inline-error">Couldn’t load samples: {sampleError}</p> : (
            <div className="sample-buttons">
              {sampleOptions.map((option) => (
                <button key={option.key} type="button" className={`sample-button ${selectedSample && resumeText === samples?.[option.key]?.resume_text ? 'sample-selected' : ''}`} onClick={() => samples?.[option.key] && loadSample(samples[option.key])} disabled={!samples}>
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={analyze}>
          <label className="field-heading" htmlFor="resume">Resume text</label>
          <textarea id="resume" value={resumeText} onChange={(event) => { setResumeText(event.target.value); setSelectedSample(false); }} placeholder="Paste your resume, skills, or a summary of your experience…" rows={9} />
          <div className="upload-row">
            <label className={`upload-box ${file ? 'upload-ready' : ''}`}>
              <input type="file" accept=".pdf,application/pdf" onChange={(event) => {
                const nextFile = event.target.files?.[0] || null;
                setFile(nextFile);
                setError(nextFile && nextFile.type !== 'application/pdf' ? 'Please choose a PDF file.' : '');
              }} />
              <span className="upload-icon"><Icon name="upload" size={19} /></span>
              <span className="upload-copy"><strong>{file ? file.name : 'Upload a resume PDF'}</strong><small>{file ? 'Ready to analyze' : 'PDF files only'}</small></span>
              {file && <button className="remove-file" type="button" aria-label="Remove selected PDF" onClick={(event) => { event.preventDefault(); setFile(null); }}>×</button>}
            </label>
          </div>
          <ErrorMessage>{error}</ErrorMessage>
          <button className="button button-primary analyze-button" type="submit" disabled={busy || (file && file.type !== 'application/pdf')}>
            {busy ? <><span className="spinner" /> Analyzing…</> : <>Analyze resume <Icon name="arrow" size={18} /></>}
          </button>
        </form>
      </section>
      <section className="results-column">
        {roles ? <Results roles={roles} /> : (
          <div className="results-placeholder">
            <div className="placeholder-art"><span className="art-spark"><Icon name="spark" size={25} /></span><span className="art-card art-card-one" /><span className="art-card art-card-two" /></div>
            <h2>Your next possibility starts here.</h2>
            <p>Once you share a resume, your most relevant roles and matching skills will appear here.</p>
            <div className="placeholder-points"><span><Icon name="check" size={16} /> Ranked role suggestions</span><span><Icon name="check" size={16} /> A clear view of listed skills</span></div>
          </div>
        )}
      </section>
    </div>
  );
}

function HistoryScreen({ user }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    request(`/history/${encodeURIComponent(user.user_id)}`)
      .then((data) => { if (active) setItems(data); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user.user_id]);

  if (loading) return <div className="history-loading"><span className="spinner" /> Loading your history…</div>;
  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  return (
    <section className="history-section">
      <div className="results-heading">
        <div><p className="eyebrow">YOUR JOURNEY</p><h2>Match history</h2></div>
        <span className="result-count">{items.length} {items.length === 1 ? 'analysis' : 'analyses'}</span>
      </div>
      {items.length === 0 ? (
        <div className="history-empty"><span className="empty-icon"><Icon name="clock" size={23} /></span><h3>No matches just yet</h3><p>Your completed resume analyses will be saved here.</p></div>
      ) : (
        <div className="history-list">
          {items.map((item) => {
            const results = Array.isArray(item.results) ? item.results : [];
            const best = results[0];
            const isExpanded = Boolean(expanded[item.id]);
            return (
              <article className="history-card" key={item.id}>
                <div className="history-card-top">
                  <div className="history-meta">
                    <span className={`source-pill source-${item.source_type}`}>{item.source_type}</span>
                    <span className="history-date"><Icon name="clock" size={15} />{new Date(`${item.created_at}${/Z|[+-]\d\d:\d\d$/.test(item.created_at) ? '' : 'Z'}`).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  </div>
                  {best && <div className="history-best"><span>TOP MATCH</span><strong>{best.title}</strong><b>{Number(best.similarity_score || 0).toFixed(1)}%</b></div>}
                </div>
                <p className="history-preview">{item.resume_preview || 'No resume preview available.'}</p>
                <button className="expand-button" type="button" aria-expanded={isExpanded} onClick={() => setExpanded((current) => ({ ...current, [item.id]: !current[item.id] }))}>
                  {isExpanded ? 'Hide ranked breakdown' : 'View ranked breakdown'} <span className={isExpanded ? 'chevron chevron-up' : 'chevron'} />
                </button>
                {isExpanded && (
                  <div className="history-breakdown">
                    {results.map((role, index) => (
                      <div className="breakdown-row" key={role.id || role.title}>
                        <span className="breakdown-rank">#{index + 1}</span>
                        <strong>{role.title}</strong>
                        <div className="breakdown-track"><span style={{ width: `${Math.min(100, Math.max(0, Number(role.similarity_score) || 0))}%` }} /></div>
                        <b>{Number(role.similarity_score || 0).toFixed(1)}%</b>
                      </div>
                    ))}
                    <div className="disclaimer compact-disclaimer"><span className="disclaimer-mark">i</span><p>{DISCLAIMER}</p></div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return stored?.user_id != null && stored?.username ? stored : null;
    } catch {
      return null;
    }
  });
  const [tab, setTab] = useState('matches');

  function login(nextUser) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
    setTab('matches');
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }

  if (!user) return <LoginScreen onLogin={login} />;

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand app-brand" href="#" aria-label="CareerMatch home" onClick={() => setTab('matches')}>
          <span className="brand-mark"><Icon name="spark" size={21} /></span>
          <span>career<span className="brand-light">match</span></span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <button type="button" className={tab === 'matches' ? 'nav-tab active' : 'nav-tab'} onClick={() => setTab('matches')}><Icon name="spark" size={17} /> Find your matches</button>
          <button type="button" className={tab === 'history' ? 'nav-tab active' : 'nav-tab'} onClick={() => setTab('history')}><Icon name="clock" size={17} /> Match history</button>
        </nav>
        <div className="user-tools"><span className="avatar">{user.username.slice(0, 1).toUpperCase()}</span><span className="username">{user.username}</span><span className="user-divider" /><button type="button" className="logout-button" onClick={logout}>Log out</button></div>
      </header>
      <main className="app-main">
        <div className="page-intro"><div><p className="eyebrow">A LITTLE MORE DIRECTION</p><h1>{tab === 'matches' ? 'Find a role that fits.' : 'Keep track of your matches.'}</h1></div><p>Thoughtful matches for wherever you’re headed next.</p></div>
        {tab === 'matches' ? <MatchScreen user={user} /> : <HistoryScreen user={user} />}
      </main>
      <footer className="app-footer"><span>career<span className="brand-light">match</span></span><span>Explore with curiosity. Decide with confidence.</span></footer>
    </div>
  );
}

export default App;
