
export default function Home() {
  return (
    <main className="kingdom">
      <nav className="navbar">
        <a href="#" className="brand">
          <span className="brand-icon">K</span>
          <span>
            KINGDOM HOST
            <small>YOUR PROJECT. YOUR CLOUD.</small>
          </span>
        </a>

        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#hosting">Hosting</a>
          <a href="#dashboard">Dashboard</a>
        </div>

        <a href="/register" className="nav-btn">
          Get Started ↗
        </a>
      </nav>

      <section className="hero">
        <div className="hero-left">
          <div className="status-pill">
            <span className="green-dot" />
            PLATFORM PREVIEW · RUNNER NOT CONNECTED
          </div>

          <h1>
            Your Projects.
            <br />
            Your Cloud.
            <br />
            <span>Your Kingdom.</span>
          </h1>

          <p className="hero-desc">
            A planned platform for Discord bots, Telegram bots, applications
            and scripts. Save and inspect a project from your dashboard;
            live build and runtime hosting are not available yet.
          </p>

          <div className="hero-buttons">
            <a href="/dashboard" className="primary-btn">
              Explore Dashboard →
            </a>
            <a href="#features" className="secondary-btn">
              Explore Features
            </a>
          </div>

          <div className="hero-note">
            <span>✦</span> Free launch plan · One deployment record per account
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-top">
            <div>
              <span className="tiny-label">KINGDOM CLOUD</span>
              <h3>Project Overview</h3>
            </div>
            <span className="preview-tag">PREVIEW</span>
          </div>

          <div className="visual-project">
            <div className="project-icon">K</div>
            <div>
              <strong>My Discord Bot</strong>
              <p>Node.js · Free Deployment</p>
            </div>
            <span className="stopped">STOPPED</span>
          </div>

          <div className="visual-stats">
            <div className="stat">
              <span>CPU</span>
              <strong>--</strong>
              <div className="stat-line">
                <i style={{ width: "30%" }} />
              </div>
            </div>

            <div className="stat">
              <span>MEMORY</span>
              <strong>--</strong>
              <div className="stat-line">
                <i style={{ width: "50%" }} />
              </div>
            </div>

            <div className="stat">
              <span>STORAGE</span>
              <strong>--</strong>
              <div className="stat-line">
                <i style={{ width: "20%" }} />
              </div>
            </div>
          </div>

          <div className="visual-terminal">
            <div className="terminal-head">
              <span>Deployment Console</span>
              <span>● Preview</span>
            </div>
            <p>
              <span className="terminal-green">$</span> Kingdom Host Dashboard
            </p>
            <p>Project status: Stopped</p>
            <p>Runtime: Node.js</p>
            <p className="terminal-muted">
              Live server logs require a secure runtime worker.
            </p>
          </div>

          <div className="visual-footer">
            <span>FREE PLAN</span>
            <span>1 DEPLOYMENT SLOT</span>
            <span>7 DAY RENEWAL</span>
          </div>
        </div>
      </section>

      <section className="features" id="features">
        <div className="section-heading">
          <span className="tiny-label">BUILT FOR YOUR PROJECTS</span>
          <h2>Everything in one kingdom.</h2>
          <p>
            A simple and organized platform concept for managing your projects.
          </p>
        </div>

        <div className="feature-grid">
          <article className="feature-card">
            <div className="feature-icon">⌘</div>
            <h3>Bot Hosting</h3>
            <p>
              A planned hosting dashboard for Discord and Telegram bots.
            </p>
          </article>

          <article className="feature-card">
            <div className="feature-icon">▤</div>
            <h3>Project Console</h3>
            <p>
              View deployment status and manage project logs from one place.
            </p>
          </article>

          <article className="feature-card">
            <div className="feature-icon">◈</div>
            <h3>Simple Dashboard</h3>
            <p>
              A clean interface designed to make project management easy.
            </p>
          </article>

          <article className="feature-card">
            <div className="feature-icon">⟳</div>
            <h3>7-Day Renewal</h3>
            <p>
              Planned weekly renewal for your single free deployment slot.
            </p>
          </article>
        </div>
      </section>

      <section className="hosting" id="hosting">
        <div className="hosting-content">
          <span className="tiny-label">YOUR FREE DEPLOYMENT</span>
          <h2>One account.<br />One project slot.</h2>
          <p>
            Start with one free deployment. Manage your project
            from your own dashboard with a planned 7-day renewal system.
          </p>
          <div className="hosting-points">
            <div>✓ One deployment per account</div>
            <div>✓ Free-only launch concept</div>
            <div>✓ Simple project management</div>
            <div>✓ Planned renewal system</div>
          </div>
        </div>

        <div className="plan-card">
          <span className="plan-label">KINGDOM FREE</span>
          <h3>Free <small>/ 7 days</small></h3>
          <p>One deployment slot</p>
          <div className="plan-divider" />
          <div className="plan-item">✓ One bot or project</div>
          <div className="plan-item">✓ Dashboard management</div>
          <div className="plan-item">✓ Planned renewals</div>
          <div className="plan-item">✓ No payment required</div>
          <a href="/register" className="primary-btn plan-btn">
            View Dashboard Concept →
          </a>
        </div>
      </section>

      <section className="dashboard-section" id="dashboard">
        <div className="section-heading">
          <span className="tiny-label">CONTROL CENTER</span>
          <h2>Your project. Your control.</h2>
          <p>
            A preview of the planned KINGDOM HOST dashboard.
          </p>
        </div>

        <div className="dashboard-preview">
          <aside className="dash-sidebar">
            <div className="dash-brand">
              <span className="brand-icon">K</span>
              KINGDOM
            </div>
            <div className="side-active">◈ Overview</div>
            <div className="side-link">▣ My Deployment</div>
            <div className="side-link">▤ Console</div>
            <div className="side-link">▧ File Manager</div>
            <div className="side-link">⚙ Settings</div>
            <div className="side-bottom">FREE PLAN</div>
          </aside>

          <div className="dash-main">
            <div className="dash-welcome">
              <div>
                <span className="tiny-label">DASHBOARD PREVIEW</span>
                <h3>Welcome to your Kingdom.</h3>
                <p>Manage your project from one place.</p>
              </div>
              <span className="preview-tag">DEMO UI</span>
            </div>

            <div className="dash-cards">
              <div className="dash-card">
                <span>Deployment Slots</span>
                <strong>0 <small>/ 1</small></strong>
                <p>Free account limit</p>
              </div>
              <div className="dash-card">
                <span>Project Status</span>
                <strong className="status-text">Stopped</strong>
                <p>No active deployment</p>
              </div>
              <div className="dash-card">
                <span>Renewal</span>
                <strong>7 Days</strong>
                <p>Planned hosting cycle</p>
              </div>
            </div>

            <div className="dash-empty">
              <div className="empty-icon">＋</div>
              <h3>No deployment created</h3>
              <p>
                The deployment wizard and backend are still under development.
              </p>
              <span className="secondary-btn disabled-btn">
                Deployment Coming Soon
              </span>
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="brand">
          <span className="brand-icon">K</span>
          <span>
            KINGDOM HOST
            <small>YOUR PROJECT. YOUR CLOUD.</small>
          </span>
        </div>
        <p>Independent hosting platform project.</p>
        <a href="/status" style={{ color: "#8b9cff" }}>Platform Status ↗</a>
        <span className="footer-copy">© 2026 KINGDOM HOST · Project Preview</span>
      </footer>
    </main>
  );
}
