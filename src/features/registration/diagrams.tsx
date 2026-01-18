import type { ReactNode } from 'react';

export type PatternKey =
  | 'sequential-global'
  | 'parallel-global'
  | 'parallel-local';

type DiagramProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

function DiagramFrame({ title, subtitle, children }: DiagramProps) {
  return (
    <div className="diagram">
      <div style={{ display: 'grid', gap: 4, marginBottom: 10 }}>
        <div style={{ fontWeight: 750, letterSpacing: '-0.01em' }}>{title}</div>
        <div className="muted" style={{ fontSize: 13 }}>
          {subtitle}
        </div>
      </div>
      {children}
    </div>
  );
}

function SvgBox({
  x,
  y,
  w,
  h,
  label,
  fill,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  fill: string;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="10"
        fill={fill}
        stroke="rgba(255,255,255,0.18)"
      />
      <text
        x={x + w / 2}
        y={y + h / 2 + 5}
        textAnchor="middle"
        fill="rgba(255,255,255,0.9)"
        fontSize="13"
        fontWeight="700"
      >
        {label}
      </text>
    </g>
  );
}

function Arrow({
  x1,
  y1,
  x2,
  y2,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}) {
  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="2"
      />
      <polygon
        points={`${x2},${y2} ${x2 - 8},${y2 - 5} ${x2 - 8},${y2 + 5}`}
        fill="rgba(255,255,255,0.35)"
      />
    </g>
  );
}

export function PatternDiagram({ pattern }: { pattern: PatternKey }) {
  if (pattern === 'sequential-global') {
    return (
      <DiagramFrame
        title="Pattern 1 — Sequential calls + global loading"
        subtitle="Total time ≈ 3 calls × 2000ms each = ~6000ms; user sees nothing until the end."
      >
        <svg
          viewBox="0 0 740 220"
          role="img"
          aria-label="Sequential timeline diagram"
        >
          <SvgBox
            x={20}
            y={80}
            w={150}
            h={60}
            label="Countries"
            fill="rgba(99,102,241,0.30)"
          />
          <Arrow x1={170} y1={110} x2={220} y2={110} />
          <SvgBox
            x={220}
            y={80}
            w={150}
            h={60}
            label="Gender"
            fill="rgba(99,102,241,0.22)"
          />
          <Arrow x1={370} y1={110} x2={420} y2={110} />
          <SvgBox
            x={420}
            y={80}
            w={180}
            h={60}
            label="Phone Codes"
            fill="rgba(99,102,241,0.18)"
          />
          <Arrow x1={600} y1={110} x2={720} y2={110} />
          <text
            x="720"
            y="115"
            textAnchor="end"
            fill="rgba(255,255,255,0.85)"
            fontSize="13"
            fontWeight="700"
          >
            UI shown
          </text>

          <text x="20" y="40" fill="rgba(255,255,255,0.72)" fontSize="12">
            Global spinner blocks the whole page
          </text>
          <rect
            x="20"
            y="50"
            width="580"
            height="14"
            rx="7"
            fill="rgba(0,0,0,0.25)"
            stroke="rgba(255,255,255,0.12)"
          />
          <rect
            x="20"
            y="50"
            width="580"
            height="14"
            rx="7"
            fill="rgba(236,72,153,0.22)"
          />
        </svg>

        <div
          style={{
            marginTop: 20,
            padding: 14,
            background: 'rgba(0,0,0,0.25)',
            borderRadius: 12,
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div
            style={{
              fontWeight: 700,
              marginBottom: 8,
              color: 'rgba(255,255,255,0.9)',
            }}
          >
            Coupling & Cohesion Analysis
          </div>
          <pre
            style={{
              fontSize: 11,
              lineHeight: 1.5,
              margin: 0,
              color: 'rgba(255,255,255,0.75)',
              fontFamily: 'ui-monospace, monospace',
              overflowX: 'auto',
            }}
          >{`┌─────────────────────────────────────────────┐
│         Frontend (UI) [BLOCKED]             │
└──────────────────┬──────────────────────────┘
                   │ Sequential dependency chain
                   │
          ┌────────▼────────┐
          │  API: Countries │ (2000ms)
          └────────┬────────┘
                   │ waits for completion
                   │
          ┌────────▼────────┐
          │  API: Genders   │ (2000ms)
          └────────┬────────┘
                   │ waits for completion
                   │
          ┌────────▼────────┐
          │  API: Codes     │ (2000ms)
          └────────┬────────┘
                   ▼
           [UI finally renders]
           Total: ~6000ms`}</pre>
          <div style={{ marginTop: 12, fontSize: 13, lineHeight: 1.6 }}>
            <div className="muted">
              <strong style={{ color: 'rgba(236,72,153,0.9)' }}>
                Coupling:
              </strong>{' '}
              <span style={{ color: 'rgba(236,72,153,0.9)' }}>
                Extremely High
              </span>{' '}
              — UI and each API are interdependent in a waterfall chain. Each
              API call cannot start until the previous one completes.
            </div>
            <div className="muted" style={{ marginTop: 6 }}>
              <strong style={{ color: 'rgba(251,191,36,0.9)' }}>
                Cohesion:
              </strong>{' '}
              <span style={{ color: 'rgba(251,191,36,0.9)' }}>Low</span> — The
              three APIs are unrelated to each other but artificially
              serialized, creating unnecessary dependencies.
            </div>
          </div>
        </div>
      </DiagramFrame>
    );
  }

  if (pattern === 'parallel-global') {
    return (
      <DiagramFrame
        title="Pattern 2 — Promise.all + global loading"
        subtitle="Total time ≈ max(2000ms, 2000ms, 2000ms) = ~2000ms; still blocks the whole page."
      >
        <svg
          viewBox="0 0 740 240"
          role="img"
          aria-label="Parallel global timeline diagram"
        >
          <SvgBox
            x={30}
            y={70}
            w={180}
            h={60}
            label="Countries"
            fill="rgba(20,184,166,0.26)"
          />
          <SvgBox
            x={30}
            y={140}
            w={180}
            h={60}
            label="Gender"
            fill="rgba(20,184,166,0.20)"
          />
          <SvgBox
            x={30}
            y={10}
            w={180}
            h={60}
            label="Phone Codes"
            fill="rgba(20,184,166,0.18)"
          />

          <Arrow x1={210} y1={100} x2={680} y2={100} />
          <Arrow x1={210} y1={170} x2={680} y2={170} />
          <Arrow x1={210} y1={40} x2={680} y2={40} />

          <text
            x="710"
            y="110"
            textAnchor="end"
            fill="rgba(255,255,255,0.85)"
            fontSize="13"
            fontWeight="700"
          >
            UI shown
          </text>

          <text x="30" y="228" fill="rgba(255,255,255,0.72)" fontSize="12">
            Faster backend strategy, same UX strategy (global block)
          </text>
          <rect
            x="300"
            y="210"
            width="380"
            height="14"
            rx="7"
            fill="rgba(0,0,0,0.25)"
            stroke="rgba(255,255,255,0.12)"
          />
          <rect
            x="300"
            y="210"
            width="380"
            height="14"
            rx="7"
            fill="rgba(236,72,153,0.18)"
          />
          <text x="300" y="206" fill="rgba(255,255,255,0.65)" fontSize="11">
            Global spinner
          </text>
        </svg>

        <div
          style={{
            marginTop: 20,
            padding: 14,
            background: 'rgba(0,0,0,0.25)',
            borderRadius: 12,
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div
            style={{
              fontWeight: 700,
              marginBottom: 8,
              color: 'rgba(255,255,255,0.9)',
            }}
          >
            Coupling & Cohesion Analysis
          </div>
          <pre
            style={{
              fontSize: 11,
              lineHeight: 1.5,
              margin: 0,
              color: 'rgba(255,255,255,0.75)',
              fontFamily: 'ui-monospace, monospace',
              overflowX: 'auto',
            }}
          >{`┌─────────────────────────────────────────────┐
│         Frontend (UI) [BLOCKED]             │
└────┬──────────────┬──────────────┬──────────┘
     │ Parallel     │ Parallel     │ Parallel
     │              │              │
┌────▼──────┐  ┌───▼────────┐  ┌──▼──────────┐
│Countries  │  │  Genders   │  │    Codes    │
│ (2000ms)  │  │  (2000ms)  │  │  (2000ms)   │
└────┬──────┘  └───┬────────┘  └──┬──────────┘
     │             │              │
     └─────────────┴──────────────┘
                   │
                   ▼
          [UI finally renders]
          Total: ~2000ms`}</pre>
          <div style={{ marginTop: 12, fontSize: 13, lineHeight: 1.6 }}>
            <div className="muted">
              <strong style={{ color: 'rgba(251,146,60,0.9)' }}>
                Coupling:
              </strong>{' '}
              <span style={{ color: 'rgba(251,146,60,0.9)' }}>Medium-High</span>{' '}
              — UI still waits for all APIs to complete, but they run
              independently in parallel. Better than Pattern 1, but still blocks
              the user.
            </div>
            <div className="muted" style={{ marginTop: 6 }}>
              <strong style={{ color: 'rgba(251,191,36,0.9)' }}>
                Cohesion:
              </strong>{' '}
              <span style={{ color: 'rgba(251,191,36,0.9)' }}>Medium</span> —
              APIs are independent of each other, but the UI treats them as a
              single atomic unit (all-or-nothing).
            </div>
          </div>
        </div>
      </DiagramFrame>
    );
  }

  return (
    <DiagramFrame
      title="Pattern 3 — Promise.all + local loading per dropdown"
      subtitle="UI renders in milliseconds (~0ms). APIs load in background (~2s total)."
    >
      <svg
        viewBox="0 0 740 250"
        role="img"
        aria-label="Parallel local timeline diagram"
      >
        <SvgBox
          x={40}
          y={40}
          w={250}
          h={60}
          label="Form renders immediately"
          fill="rgba(255,255,255,0.10)"
        />
        <Arrow x1={290} y1={70} x2={690} y2={70} />
        <text
          x="710"
          y="76"
          textAnchor="end"
          fill="rgba(255,255,255,0.85)"
          fontSize="13"
          fontWeight="700"
        >
          Fully ready
        </text>

        <SvgBox
          x={40}
          y={130}
          w={200}
          h={48}
          label="Countries (spinner)"
          fill="rgba(99,102,241,0.22)"
        />
        <SvgBox
          x={260}
          y={130}
          w={200}
          h={48}
          label="Gender (spinner)"
          fill="rgba(20,184,166,0.18)"
        />
        <SvgBox
          x={480}
          y={130}
          w={210}
          h={48}
          label="Phone codes (spinner)"
          fill="rgba(236,72,153,0.16)"
        />

        <text x="40" y="210" fill="rgba(255,255,255,0.72)" fontSize="12">
          Perceived performance improves: the page exists, parts load
          progressively.
        </text>
        <text x="40" y="228" fill="rgba(255,255,255,0.72)" fontSize="12">
          This is a UX design decision, not only a performance decision.
        </text>
      </svg>

      <div
        style={{
          marginTop: 20,
          padding: 14,
          background: 'rgba(0,0,0,0.25)',
          borderRadius: 12,
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div
          style={{
            fontWeight: 700,
            marginBottom: 8,
            color: 'rgba(255,255,255,0.9)',
          }}
        >
          Coupling & Cohesion Analysis
        </div>
        <pre
          style={{
            fontSize: 11,
            lineHeight: 1.5,
            margin: 0,
            color: 'rgba(255,255,255,0.75)',
            fontFamily: 'ui-monospace, monospace',
            overflowX: 'auto',
          }}
        >{`┌─────────────────────────────────────────────┐
│   Frontend (UI) [RENDERS IMMEDIATELY]      │
│                                             │
│ ┌───────────┐  ┌───────────┐  ┌──────────┐│
│ │Country ▼  │  │ Gender ▼  │  │ Code  ▼  ││
│ │[loading…] │  │[loading…] │  │[loading…]││
│ └─────┬─────┘  └─────┬─────┘  └────┬─────┘│
└───────┼──────────────┼─────────────┼───────┘
        │ Independent  │ Independent │ Independent
        │              │             │
   ┌────▼─────┐   ┌───▼──────┐  ┌──▼────────┐
   │Countries │   │ Genders  │  │   Codes   │
   │ (2000ms) │   │ (2000ms) │  │ (2000ms)  │
   └────┬─────┘   └───┬──────┘  └──┬────────┘
        │             │             │
        └─────────────┴─────────────┘
        Each dropdown updates independently
        UI render time: ~0-50ms
        APIs complete: ~2000ms (in background)`}</pre>
        <div style={{ marginTop: 12, fontSize: 13, lineHeight: 1.6 }}>
          <div className="muted">
            <strong style={{ color: 'rgba(34,197,94,0.9)' }}>Coupling:</strong>{' '}
            <span style={{ color: 'rgba(34,197,94,0.9)' }}>Low</span> — Each
            dropdown is loosely coupled to its own API. The UI doesn't wait;
            components are independent. No interdependencies between APIs or
            between UI and all APIs.
          </div>
          <div className="muted" style={{ marginTop: 6 }}>
            <strong style={{ color: 'rgba(34,197,94,0.9)' }}>Cohesion:</strong>{' '}
            <span style={{ color: 'rgba(34,197,94,0.9)' }}>High</span> — Each
            component independently manages its own loading state and data.
            Clear separation of concerns; each part is self-contained.
          </div>
          <div
            className="muted"
            style={{
              marginTop: 8,
              padding: 8,
              background: 'rgba(34,197,94,0.1)',
              borderRadius: 6,
            }}
          >
            <strong>⚡ Key Benefit:</strong> UI renders in milliseconds (not
            seconds). The user can start filling out name and mobile fields
            immediately while dropdowns load in the background. Perceived
            performance is drastically improved.
          </div>
        </div>
      </div>
    </DiagramFrame>
  );
}
