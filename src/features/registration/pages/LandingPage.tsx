import { Link } from "react-router-dom";

export default function LandingPage() {
  return (
    <div className="app-shell">
      <div className="hero">
        <h1>Student Demo</h1>
        <p>
          This is a realistic registration flow. Some data is loaded from APIs
          (simulated). After the page finishes loading, you’ll see how long it
          took.
        </p>
      </div>

      <div style={{ marginTop: 14, display: "grid", gap: 14 }}>
        <div className="panel">
          <div className="panel-body" style={{ display: "grid", gap: 10 }}>
            <h2 className="section-title">Create an account</h2>
            <div className="muted" style={{ fontSize: 13 }}>
              Start the registration. You can move through different
              implementations using Next/Previous.
            </div>

            <div style={{ display: "grid", gap: 10, marginTop: 4 }}>
              <Link className="btn" to="/pattern-1">
                Start
              </Link>
              <div className="muted" style={{ fontSize: 13 }}>
                Instructor shortcut: press <span className="kbd">S</span> on the
                registration page to reveal the explanation.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
