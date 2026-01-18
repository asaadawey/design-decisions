import { useEffect, useMemo, useRef, useState } from 'react';
import Spinner from './Spinner';
import {
  fetchCountries,
  fetchGenders,
  fetchMobileCountryCodes,
  type OptionItem,
} from './fakeApi';
import { PatternDiagram, type PatternKey } from './diagrams';

type PatternMeta = {
  key: PatternKey;
  tabTitle: string;
  systematicName: string;
  strategySummary: string;
};

const PATTERNS: PatternMeta[] = [
  {
    key: 'sequential-global',
    tabTitle: 'Pattern 1',
    systematicName: 'Sequential requests + Global page loading',
    strategySummary:
      'Await each API call in order; UI is blocked until all data arrives.',
  },
  {
    key: 'parallel-global',
    tabTitle: 'Pattern 2',
    systematicName: 'Parallel requests (Promise.all) + Global page loading',
    strategySummary:
      'Run all API calls in parallel; UI is still blocked until all data arrives.',
  },
  {
    key: 'parallel-local',
    tabTitle: 'Pattern 3',
    systematicName:
      'Parallel requests (Promise.all) + Local loading per dropdown',
    strategySummary:
      'Run all API calls in parallel; form renders immediately; each dropdown shows its own loading.',
  },
];

type LoadState = {
  countries: boolean;
  genders: boolean;
  codes: boolean;
};

function allDone(state: LoadState) {
  return !state.countries && !state.genders && !state.codes;
}

export default function RegistrationPage() {
  const [bootLoading, setBootLoading] = useState(true);
  const [pattern, setPattern] = useState<PatternKey>('sequential-global');

  const meta = useMemo(
    () => PATTERNS.find((p) => p.key === pattern)!,
    [pattern],
  );

  const [countries, setCountries] = useState<OptionItem[]>([]);
  const [genders, setGenders] = useState<OptionItem[]>([]);
  const [codes, setCodes] = useState<OptionItem[]>([]);

  const [loads, setLoads] = useState<LoadState>({
    countries: false,
    genders: false,
    codes: false,
  });
  const [globalLoading, setGlobalLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [timeToReadyMs, setTimeToReadyMs] = useState<number | null>(null);
  const [timeToInteractiveMs, setTimeToInteractiveMs] = useState<number | null>(
    null,
  );
  const startTimeRef = useRef<number>(0);

  const runIdRef = useRef(0);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    country: '',
    gender: '',
    code: '',
    mobile: '',
  });

  const [showFormInGlobalPatterns, setShowFormInGlobalPatterns] =
    useState(false);

  const [insightsOpen, setInsightsOpen] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);

  const resetAndRun = () => {
    setCountries([]);
    setGenders([]);
    setCodes([]);
    setError(null);
    setTimeToReadyMs(null);
    setTimeToInteractiveMs(null);

    setLoads({ countries: true, genders: true, codes: true });

    startTimeRef.current = performance.now();
    runIdRef.current += 1;
    const runId = runIdRef.current;

    const markDone = (key: keyof LoadState) => {
      setLoads((prev) => ({ ...prev, [key]: false }));
    };

    const safeSet = (fn: () => void) => {
      if (runId !== runIdRef.current) return;
      fn();
    };

    const handleError = (e: unknown) => {
      safeSet(() => {
        setGlobalLoading(false);
        setShowFormInGlobalPatterns(true);
        setError(e instanceof Error ? e.message : 'Something went wrong');
      });
    };

    if (pattern === 'sequential-global') {
      setGlobalLoading(true);
      setShowFormInGlobalPatterns(false);
      (async () => {
        const c = await fetchCountries();
        safeSet(() => {
          setCountries(c);
          markDone('countries');
        });

        const g = await fetchGenders();
        safeSet(() => {
          setGenders(g);
          markDone('genders');
        });

        const p = await fetchMobileCountryCodes();
        safeSet(() => {
          setCodes(p);
          markDone('codes');
          setGlobalLoading(false);
          setShowFormInGlobalPatterns(true);
          setTimeToReadyMs(performance.now() - startTimeRef.current);
        });
      })().catch(handleError);

      return;
    }

    if (pattern === 'parallel-global') {
      setGlobalLoading(true);
      setShowFormInGlobalPatterns(false);

      Promise.all([fetchCountries(), fetchGenders(), fetchMobileCountryCodes()])
        .then(([c, g, p]) => {
          safeSet(() => {
            setCountries(c);
            setGenders(g);
            setCodes(p);
            setLoads({ countries: false, genders: false, codes: false });
            setGlobalLoading(false);
            setShowFormInGlobalPatterns(true);
            setTimeToReadyMs(performance.now() - startTimeRef.current);
          });
        })
        .catch(handleError);

      return;
    }

    // parallel-local
    setGlobalLoading(false);
    setShowFormInGlobalPatterns(true);

    const pc = fetchCountries()
      .then((c) => safeSet(() => setCountries(c)))
      .then(() => safeSet(() => markDone('countries')));

    const pg = fetchGenders()
      .then((g) => safeSet(() => setGenders(g)))
      .then(() => safeSet(() => markDone('genders')));

    const pp = fetchMobileCountryCodes()
      .then((p) => safeSet(() => setCodes(p)))
      .then(() => safeSet(() => markDone('codes')));

    Promise.all([pc, pg, pp])
      .then(() => {
        safeSet(() => {
          setTimeToReadyMs(performance.now() - startTimeRef.current);
        });
      })
      .catch(handleError);

    // no need to call finish() because we want per-select completion
  };

  useEffect(() => {
    const t = window.setTimeout(() => setBootLoading(false), 900);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    resetAndRun();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pattern]);

  useEffect(() => {
    const index = PATTERNS.findIndex((p) => p.key === pattern);
    if (index >= 0) setCarouselIndex(index);
  }, [pattern]);

  // Capture time to interactive for Pattern 3 (when form actually renders)
  useEffect(() => {
    if (pattern === 'parallel-local' && showFormInGlobalPatterns) {
      // Use requestAnimationFrame to ensure the DOM has been painted
      requestAnimationFrame(() => {
        const renderTime = performance.now() - startTimeRef.current;
        setTimeToInteractiveMs(renderTime);
      });
    }
  }, [pattern, showFormInGlobalPatterns]);

  const isFullyReady = useMemo(
    () =>
      allDone(loads) &&
      countries.length > 0 &&
      genders.length > 0 &&
      codes.length > 0,
    [loads, countries, genders, codes],
  );

  const showGlobalOverlay =
    globalLoading &&
    (pattern === 'sequential-global' || pattern === 'parallel-global');

  const globalOverlaySubtitle = useMemo(() => {
    if (pattern === 'sequential-global') {
      if (loads.countries) return 'Loading countries (2s)…';
      if (loads.genders) return 'Loading gender list (2s)…';
      if (loads.codes) return 'Loading mobile country codes (2s)…';
      return 'Finishing…';
    }

    if (pattern === 'parallel-global') {
      const done = [
        { label: 'Countries', done: !loads.countries },
        { label: 'Gender', done: !loads.genders },
        { label: 'Phone Codes', done: !loads.codes },
      ];
      const remaining = done.filter((d) => !d.done).map((d) => d.label);
      return remaining.length
        ? `Waiting for: ${remaining.join(', ')} (2s each)…`
        : 'Finishing…';
    }

    return 'Loading…';
  }, [pattern, loads]);

  const counterText = useMemo(() => {
    if (timeToReadyMs != null)
      return `Time to fully ready: ${timeToReadyMs.toFixed(0)}ms`;
    const liveMs = performance.now() - startTimeRef.current;
    return `Loading… ${liveMs.toFixed(0)}ms`;
  }, [timeToReadyMs]);

  return (
    <div className="app-shell">
      {bootLoading && (
        <div
          className="overlay fullscreen"
          aria-label="Initial global loading overlay"
        >
          <div className="overlay-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Spinner size={22} />
              <div style={{ fontWeight: 850, letterSpacing: '-0.01em' }}>
                Bootstrapping the demo
              </div>
            </div>
            <div className="muted" style={{ fontSize: 13 }}>
              Showing a global loading state before anything renders.
            </div>
          </div>
        </div>
      )}

      <div className="hero">
        <h1>Design Decisions Lab: Registration Page</h1>
        <p>
          Same feature, three implementations. You’ll see how a design decision
          changes user experience and perceived performance. Each “API call” is
          a fake 2-second request.
        </p>

        <div className="pill-row" style={{ marginTop: 6 }}>
          <span className="pill">
            Method: <span className="kbd">{meta.systematicName}</span>
          </span>
          <span className="pill">
            {pattern === 'parallel-local' ? 'UI rendered in:' : 'Fully Ready:'}{' '}
            <span className="kbd">
              {pattern === 'parallel-local'
                ? timeToInteractiveMs != null
                  ? `${timeToInteractiveMs.toFixed(0)}ms`
                  : 'loading…'
                : isFullyReady
                  ? `${(timeToReadyMs || 0).toFixed(0)}ms`
                  : 'loading…'}
            </span>
          </span>
          {pattern === 'parallel-local' && timeToInteractiveMs !== null && (
            <span
              className="pill"
              style={{
                background: 'rgba(34,197,94,0.15)',
                borderColor: 'rgba(34,197,94,0.3)',
              }}
            >
              UI Render Time:{' '}
              <span className="kbd">{timeToInteractiveMs.toFixed(0)}ms</span>
            </span>
          )}
          <span className="pill">
            Counter: <span className="kbd">{counterText}</span>
          </span>
        </div>

        <div className="tabs" role="tablist" aria-label="Patterns">
          {PATTERNS.map((p) => (
            <button
              key={p.key}
              className="tab"
              role="tab"
              aria-selected={p.key === pattern}
              onClick={() => setPattern(p.key)}
              type="button"
            >
              {p.tabTitle}
            </button>
          ))}
        </div>
      </div>

      <div className="grid">
        <div className="panel" aria-label="Registration panel">
          <div className="panel-body">
            <h2 className="section-title">Registration Form</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              {meta.strategySummary}
            </p>

            {error && (
              <div
                style={{
                  marginTop: 10,
                  padding: 12,
                  borderRadius: 14,
                  border: '1px solid rgba(255,255,255,0.16)',
                  background: 'rgba(236,72,153,0.10)',
                }}
              >
                <div style={{ fontWeight: 750 }}>Error</div>
                <div className="muted" style={{ marginTop: 4 }}>
                  {error}
                </div>
              </div>
            )}

            {showFormInGlobalPatterns ? (
              <form className="form" onSubmit={(e) => e.preventDefault()}>
                <div className="row">
                  <div className="field">
                    <label className="label" htmlFor="firstName">
                      First name
                    </label>
                    <input
                      id="firstName"
                      className="input"
                      placeholder="e.g., Sara"
                      value={form.firstName}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, firstName: e.target.value }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="lastName">
                      Last name
                    </label>
                    <input
                      id="lastName"
                      className="input"
                      placeholder="e.g., Ali"
                      value={form.lastName}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, lastName: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="row">
                  <div className="field">
                    <label className="label" htmlFor="country">
                      Country
                    </label>
                    <div className="select-wrap">
                      <select
                        id="country"
                        className="select"
                        value={form.country}
                        disabled={loads.countries}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, country: e.target.value }))
                        }
                      >
                        <option value="">Select country…</option>
                        {countries.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      {pattern === 'parallel-local' && loads.countries && (
                        <Spinner
                          className="spinner-inline"
                          size={18}
                          label="Loading countries"
                        />
                      )}
                    </div>
                  </div>

                  <div className="field">
                    <label className="label" htmlFor="gender">
                      Gender
                    </label>
                    <div className="select-wrap">
                      <select
                        id="gender"
                        className="select"
                        value={form.gender}
                        disabled={loads.genders}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, gender: e.target.value }))
                        }
                      >
                        <option value="">Select gender…</option>
                        {genders.map((g) => (
                          <option key={g.value} value={g.value}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                      {pattern === 'parallel-local' && loads.genders && (
                        <Spinner
                          className="spinner-inline"
                          size={18}
                          label="Loading genders"
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div className="row">
                  <div className="field">
                    <label className="label" htmlFor="code">
                      Mobile country code
                    </label>
                    <div className="select-wrap">
                      <select
                        id="code"
                        className="select"
                        value={form.code}
                        disabled={loads.codes}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, code: e.target.value }))
                        }
                      >
                        <option value="">Select code…</option>
                        {codes.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      {pattern === 'parallel-local' && loads.codes && (
                        <Spinner
                          className="spinner-inline"
                          size={18}
                          label="Loading country codes"
                        />
                      )}
                    </div>
                  </div>

                  <div className="field">
                    <label className="label" htmlFor="mobile">
                      Mobile number
                    </label>
                    <input
                      id="mobile"
                      className="input"
                      placeholder="e.g., 555 123 4567"
                      value={form.mobile}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, mobile: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="actions">
                  <div className="muted" style={{ fontSize: 13 }}>
                    Fake APIs: 3 endpoints × 2 seconds
                    {pattern === 'parallel-local' &&
                      timeToInteractiveMs !== null && (
                        <div
                          style={{
                            marginTop: 4,
                            color: 'rgba(34,197,94,0.9)',
                            fontWeight: 600,
                          }}
                        >
                          ✓ UI rendered in {timeToInteractiveMs.toFixed(0)}ms
                          (instant!)
                        </div>
                      )}
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={resetAndRun}
                    >
                      Re-run loading
                    </button>
                    <button
                      type="submit"
                      className="btn"
                      disabled={!isFullyReady}
                    >
                      Register
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="muted" style={{ padding: 10 }}>
                Waiting to render the form…
              </div>
            )}
          </div>

          {showGlobalOverlay && (
            <div className="overlay" aria-label="Global loading overlay">
              <div className="overlay-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Spinner size={20} />
                  <div style={{ fontWeight: 800, letterSpacing: '-0.01em' }}>
                    Loading registration dependencies
                  </div>
                </div>
                <div className="muted" style={{ fontSize: 13 }}>
                  {globalOverlaySubtitle}
                </div>
                <div className="muted" style={{ fontSize: 13 }}>
                  Elapsed:{' '}
                  <span className="kbd">
                    {(performance.now() - startTimeRef.current).toFixed(0)}ms
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="panel" aria-label="Explanation panel">
          <div className="panel-body">
            <div className="carousel">
              <div className="carousel-top">
                <div>
                  <h2 className="section-title" style={{ marginBottom: 4 }}>
                    Diagrams & explanation
                  </h2>
                  <div className="muted" style={{ fontSize: 13 }}>
                    Hidden by default — expand the carousel to explore.
                  </div>
                </div>

                <button
                  type="button"
                  className={`btn ${insightsOpen ? 'ghost' : ''}`}
                  onClick={() => setInsightsOpen((v) => !v)}
                >
                  {insightsOpen ? 'Collapse carousel' : 'Expand carousel'}
                </button>
              </div>

              {insightsOpen && (
                <div
                  className="collapse"
                  role="region"
                  aria-label="Insights carousel"
                >
                  <div
                    className="carousel-controls"
                    style={{ marginBottom: 10 }}
                  >
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() =>
                        setCarouselIndex(
                          (i) => (i + PATTERNS.length - 1) % PATTERNS.length,
                        )
                      }
                      aria-label="Previous slide"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() =>
                        setCarouselIndex((i) => (i + 1) % PATTERNS.length)
                      }
                      aria-label="Next slide"
                    >
                      Next
                    </button>

                    <div
                      className="dots"
                      aria-label="Slides"
                      style={{ marginLeft: 6 }}
                    >
                      {PATTERNS.map((p, idx) => (
                        <button
                          key={p.key}
                          type="button"
                          className="dot"
                          aria-current={idx === carouselIndex}
                          aria-label={`Go to ${p.tabTitle}`}
                          onClick={() => setCarouselIndex(idx)}
                        />
                      ))}
                    </div>

                    <div
                      className="muted"
                      style={{ fontSize: 13, marginLeft: 'auto' }}
                    >
                      Slide:{' '}
                      <span className="kbd">
                        {PATTERNS[carouselIndex].systematicName}
                      </span>
                    </div>
                  </div>

                  <PatternDiagram pattern={PATTERNS[carouselIndex].key} />

                  <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 800, marginBottom: 6 }}>
                        Why this matters (Agile vs Waterfall angle)
                      </div>
                      <div className="muted" style={{ fontSize: 13 }}>
                        This demo is not about “right or wrong.” It shows how
                        design choices shape the user’s experience.
                      </div>
                    </div>

                    <div
                      className="muted"
                      style={{ fontSize: 13, display: 'grid', gap: 8 }}
                    >
                      <div>
                        <span className="kbd">Sequential</span> resembles a
                        waterfall-style dependency chain: each step waits for
                        the previous. It’s simple to reason about, but increases
                        total wait time.
                      </div>
                      <div>
                        <span className="kbd">Parallel + global loading</span>{' '}
                        improves engineering performance, but UX still blocks
                        the user.
                      </div>
                      <div>
                        <span className="kbd">Parallel + local loading</span> is
                        closer to iterative/agile UX: ship the page shell early,
                        then progressively enhance parts as data arrives.
                      </div>
                    </div>

                    <div className="muted" style={{ fontSize: 13 }}>
                      Teaching tip: ask students which pattern feels fastest and
                      why — even when the backend time is identical.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
