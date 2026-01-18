import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Spinner from '../Spinner';
import {
  fetchCountries,
  fetchGenders,
  fetchMobileCountryCodes,
  type OptionItem,
} from '../fakeApi';
import { PatternDiagram, type PatternKey } from '../diagrams';

type LoadState = {
  countries: boolean;
  genders: boolean;
  codes: boolean;
};

function patternMeta(pattern: PatternKey) {
  if (pattern === 'sequential-global') {
    return {
      systematicName: 'Sequential requests + Global loading',
    };
  }
  if (pattern === 'parallel-global') {
    return {
      systematicName: 'Promise.all + Global loading',
    };
  }
  return {
    systematicName: 'Promise.all + Local loading',
  };
}

function explanationFor(pattern: PatternKey) {
  if (pattern === 'sequential-global') {
    return {
      bullets: [
        'Simple control flow: one call after the other.',
        'Slowest total time: 3 × 2s ≈ ~6s before the user can interact.',
        'Feels “waterfall-ish”: each dependency blocks the next.',
      ],
      tip: 'Ask: do we actually have dependencies, or just chose an order?',
    };
  }
  if (pattern === 'parallel-global') {
    return {
      bullets: [
        'Fastest backend strategy: total time ≈ max(2s,2s,2s) = ~2s.',
        'Still blocks the entire UI (global overlay), so the experience remains “wait then use”.',
        'Good example of performance improvement that may not improve UX proportionally.',
      ],
      tip: 'Ask: if it’s faster, why does it still feel slow?',
    };
  }
  return {
    bullets: [
      'Same backend time as Pattern 2 (~2s), but better perceived performance.',
      'The user sees the form instantly, and each dropdown communicates its own progress.',
      'Feels “agile”: ship a usable slice early, then progressively enhance.',
    ],
    tip: 'Ask: which UI communicates progress most clearly?',
  };
}

type Props = {
  pattern: PatternKey;
};

export default function PatternDemoPage({ pattern }: Props) {
  const meta = useMemo(() => patternMeta(pattern), [pattern]);
  const navigate = useNavigate();

  // A short boot overlay to demonstrate “global loading before anything renders”.
  const [bootLoading, setBootLoading] = useState(true);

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
    email: '',
    password: '',
    country: '',
    gender: '',
    code: '',
    mobile: '',
    agree: false,
  });

  const [insightsOpen, setInsightsOpen] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);

  const patternRoutes = useMemo(
    () =>
      [
        'sequential-global',
        'parallel-global',
        'parallel-local',
      ] satisfies PatternKey[],
    [],
  );
  const currentIdx = patternRoutes.indexOf(pattern);
  const prevPattern =
    patternRoutes[
      (currentIdx + patternRoutes.length - 1) % patternRoutes.length
    ];
  const nextPattern = patternRoutes[(currentIdx + 1) % patternRoutes.length];

  const toPath = (p: PatternKey) => {
    if (p === 'sequential-global') return '/pattern-1';
    if (p === 'parallel-global') return '/pattern-2';
    return '/pattern-3';
  };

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

    const safeSet = (fn: () => void) => {
      if (runId !== runIdRef.current) return;
      fn();
    };

    const markDone = (key: keyof LoadState) => {
      setLoads((prev) => ({ ...prev, [key]: false }));
    };

    const handleError = (e: unknown) => {
      safeSet(() => {
        setGlobalLoading(false);
        setError(e instanceof Error ? e.message : 'Something went wrong');
      });
    };

    if (pattern === 'sequential-global') {
      setGlobalLoading(true);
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
          setTimeToReadyMs(performance.now() - startTimeRef.current);
        });
      })().catch(handleError);

      return;
    }

    if (pattern === 'parallel-global') {
      setGlobalLoading(true);

      Promise.all([fetchCountries(), fetchGenders(), fetchMobileCountryCodes()])
        .then(([c, g, p]) => {
          safeSet(() => {
            setCountries(c);
            setGenders(g);
            setCodes(p);
            setLoads({ countries: false, genders: false, codes: false });
            setGlobalLoading(false);
            setTimeToReadyMs(performance.now() - startTimeRef.current);
          });
        })
        .catch(handleError);

      return;
    }

    // parallel-local
    setGlobalLoading(false);

    // UI should be visible immediately in Pattern 3; capture first-paint time in ms.
    requestAnimationFrame(() => {
      safeSet(() => {
        setTimeToInteractiveMs(performance.now() - startTimeRef.current);
      });
    });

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
  };

  useEffect(() => {
    const t = window.setTimeout(() => setBootLoading(false), 900);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key?.toLowerCase();

      // Avoid hijacking typing inside inputs.
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTypingTarget =
        tag === 'input' || tag === 'textarea' || tag === 'select';
      if (isTypingTarget) return;

      if (key === 's') {
        setInsightsOpen(true);
      }

      if (key === 'escape') {
        setInsightsOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    resetAndRun();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pattern]);

  const isFullyReady = useMemo(
    () =>
      !loads.countries &&
      !loads.genders &&
      !loads.codes &&
      countries.length > 0 &&
      genders.length > 0 &&
      codes.length > 0,
    [loads, countries, genders, codes],
  );

  const showGlobalOverlay =
    globalLoading &&
    (pattern === 'sequential-global' || pattern === 'parallel-global');

  const isBlockingLoading = bootLoading || showGlobalOverlay;

  const counterText = useMemo(() => {
    if (pattern === 'parallel-local') {
      if (timeToInteractiveMs == null) return null;
      return `UI rendered in ${timeToInteractiveMs.toFixed(0)}ms`;
    }

    if (timeToReadyMs == null) return null;
    return `Fully ready in ${timeToReadyMs.toFixed(0)}ms`;
  }, [pattern, timeToReadyMs, timeToInteractiveMs]);

  const slides = useMemo(() => {
    const exp = explanationFor(pattern);
    return [
      {
        key: 'diagram',
        title: 'Diagram',
        content: <PatternDiagram pattern={pattern} />,
      },
      {
        key: 'explain',
        title: 'Explanation',
        content: (
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ fontWeight: 850 }}>What students should notice</div>
            <ul
              className="muted"
              style={{
                fontSize: 13,
                margin: 0,
                paddingLeft: 18,
                display: 'grid',
                gap: 6,
              }}
            >
              {exp.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <div className="muted" style={{ fontSize: 13 }}>
              Teaching tip: <span className="kbd">{exp.tip}</span>
            </div>
          </div>
        ),
      },
    ];
  }, [pattern]);

  return (
    <div className="app-shell">
      {isBlockingLoading && (
        <div
          className="overlay fullscreen minimal"
          aria-label="Global loading overlay"
        >
          <div className="loading-minimal">
            <Spinner size={22} label="Loading" />
            <div>Loading</div>
          </div>
        </div>
      )}

      <div
        className={isBlockingLoading ? 'page-hidden' : undefined}
        aria-hidden={isBlockingLoading}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <Link className="btn ghost" to="/">
            Back
          </Link>
          <div className="muted" style={{ fontSize: 13 }}>
            Having trouble? Press <span className="kbd">S</span>.
          </div>
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          <div className="panel" aria-label="Registration panel">
            <div className="panel-body">
              <h2 className="section-title">Create your account</h2>
              <p className="muted" style={{ marginTop: 0 }}>
                Please fill in your details to create an account.
              </p>
              {isFullyReady && counterText && (
                <div
                  className="corner-metric"
                  role="status"
                  aria-label="Load time"
                >
                  <span className="label">Load time</span>
                  <span className="kbd">{counterText}</span>
                </div>
              )}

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
                    <label className="label" htmlFor="email">
                      Email
                    </label>
                    <input
                      id="email"
                      className="input"
                      placeholder="name@example.com"
                      inputMode="email"
                      value={form.email}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, email: e.target.value }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="password">
                      Password
                    </label>
                    <input
                      id="password"
                      className="input"
                      type="password"
                      placeholder="••••••••"
                      value={form.password}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, password: e.target.value }))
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
                  <div style={{ display: 'grid', gap: 8 }}>
                    <label
                      className="muted"
                      style={{
                        fontSize: 13,
                        display: 'flex',
                        gap: 8,
                        alignItems: 'center',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={form.agree}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, agree: e.target.checked }))
                        }
                      />
                      I agree to the Terms and Privacy Policy
                    </label>
                    <div className="muted" style={{ fontSize: 12 }}>
                      Tip: use “Previous/Next pattern” to experience different
                      loading strategies.
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: 10,
                      flexWrap: 'wrap',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => navigate(toPath(prevPattern))}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={resetAndRun}
                    >
                      Reload
                    </button>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => navigate(toPath(nextPattern))}
                    >
                      Next
                    </button>
                    <button
                      type="submit"
                      className="btn"
                      disabled={!isFullyReady || !form.agree}
                    >
                      Create account
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>

        {insightsOpen && !isBlockingLoading && (
          <div
            className="modal"
            role="dialog"
            aria-label="Instructor notes"
            onMouseDown={() => setInsightsOpen(false)}
          >
            <div
              className="modal-card"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div style={{ display: 'grid', gap: 2 }}>
                  <div style={{ fontWeight: 900, letterSpacing: '-0.01em' }}>
                    Instructor notes
                  </div>
                  <div className="muted" style={{ fontSize: 13 }}>
                    Press <span className="kbd">Esc</span> to close.
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setInsightsOpen(false)}
                  aria-label="Close"
                >
                  Close
                </button>
              </div>

              <div className="modal-body">
                <div className="carousel">
                  <div
                    className="carousel-controls"
                    style={{ marginBottom: 10 }}
                  >
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() =>
                        setCarouselIndex(
                          (i) => (i + slides.length - 1) % slides.length,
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
                        setCarouselIndex((i) => (i + 1) % slides.length)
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
                      {slides.map((s, idx) => (
                        <button
                          key={s.key}
                          type="button"
                          className="dot"
                          aria-current={idx === carouselIndex}
                          aria-label={`Go to ${s.title}`}
                          onClick={() => setCarouselIndex(idx)}
                        />
                      ))}
                    </div>

                    <div
                      className="muted"
                      style={{ fontSize: 13, marginLeft: 'auto' }}
                    >
                      Strategy:{' '}
                      <span className="kbd">{meta.systematicName}</span>
                    </div>
                  </div>

                  {slides[carouselIndex].content}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
