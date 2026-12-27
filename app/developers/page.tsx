import Link from "next/link";
import "./developers.css";

const services = [
  {
    number: "01",
    title: "Scripture API",
    description: "A unified interface for approved Bible translations, passages, references, search, and Scripture display data for worship and gospel broadcasting software.",
    status: "Licensing first",
  },
  {
    number: "02",
    title: "Content API",
    description: "Give eligible Bible apps, devotional publishers, churches, worship presentation tools and gospel broadcasters access to approved OrPath content and Scripture integrations.",
    status: "Content roadmap",
  },
  {
    number: "03",
    title: "Organization access",
    description: "Separate organizations, applications, credentials, permissions, and usage records.",
    status: "Foundation routes added",
  },
];

const steps = [
  ["01", "Create an organization", "Register your ministry, software company, publisher, or application team."],
  ["02", "Register an application", "Create a separate project for each integration."],
  ["03", "Receive approved access", "Use scoped credentials after identity and licence checks."],
  ["04", "Integrate and monitor", "Follow the API reference and monitor requests and errors."],
];

export default function DevelopersPage() {
  return (
    <main className="dev-page">
      <header className="dev-nav">
        <Link className="dev-brand" href="/">
          <span className="dev-brand-mark"><img src="/icon.svg" alt="OrPath logo"/></span>
          <span>orpath<span className="dev-brand-dot">.</span><small>LET THE WORD LEAD</small></span>
        </Link>
        <nav aria-label="Developer navigation">
          <a href="#services">Services</a>
          <a href="#integration">Integration</a>
          <a href="#status">API status</a>
          <a href="/developers/docs">Documentation</a>
        </nav>
        <div className="dev-nav-actions"><a className="dev-bible-cta" href="https://or-path.vercel.app" target="_blank" rel="noreferrer">Open Bible App ↗</a><a className="dev-nav-cta" href="/developers/portal">Partner portal <span>↗</span></a></div>
      </header>

      <section className="dev-hero">
        <div className="dev-hero-glow" />
        <div className="dev-eyebrow"><span /> THE SCRIPTURE TECHNOLOGY PLATFORM</div>
        <h1>Build with Scripture.<br /><em>Connect with purpose.</em></h1>
        <p>Reliable Scripture infrastructure for Bible apps, devotional publishers, churches, worship presentation tools, and gospel broadcasting software — including future integrations for platforms such as EasyWorship and Plumux Studio.</p>
        <div className="dev-hero-actions">
          <a className="dev-primary" href="#services">Explore API services <span>↗</span></a>
          <a className="dev-secondary" href="/openapi/orpath-api-v1.json">View OpenAPI contract</a>
        </div>
        <div className="dev-hero-foot">
          <span><i /> ORPATH API · VERSION 1 FOUNDATION</span>
          <span>ONE ECOSYSTEM. MANY EXPERIENCES.</span>
        </div>
      </section>

      <section className="dev-section" id="services">
        <div className="dev-section-heading">
          <div><div className="dev-kicker">BUILT FOR THE ECOSYSTEM</div><h2>One foundation.<br /><em>Many ways to serve.</em></h2></div>
          <p>OrPath provides a consistent integration layer while keeping content permissions, partner access, and operational controls explicit.</p>
        </div>
        <div className="dev-service-grid">
          {services.map((service) => (
            <article className="dev-service-card" key={service.number}>
              <div className="dev-card-top"><span>{service.number}</span><span className="dev-status">{service.status}</span></div>
              <div className="dev-card-symbol">{service.number === "01" ? "⌘" : service.number === "02" ? "✧" : "◈"}</div>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="dev-integration" id="integration">
        <div>
          <div className="dev-kicker">A CLEAR PATH TO INTEGRATION</div>
          <h2>From first request<br /><em>to meaningful impact.</em></h2>
          <p>OrPath is free to use as a Bible app. API access is a separate partner service; availability, pricing and permissions depend on integration purpose, provider licensing and the access plan approved by OrPath.</p><div className="dev-integration-types"><span>Bible apps</span><span>Devotional platforms</span><span>Church management</span><span>Worship presentation</span><span>Gospel broadcasting</span><small>Potential integration targets include EasyWorship and Plumux Studio; each requires technical and licensing review.</small></div>
        </div>
        <div className="dev-steps">
          {steps.map(([number, title, description]) => (
            <div className="dev-step" key={number}>
              <span>{number}</span><div><h3>{title}</h3><p>{description}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="dev-status-section" id="access"><div className="dev-status-panel"><div><div className="dev-kicker">SIMPLE, CONTROLLED ACCESS</div><h2>Start with one.<br /><em>Unlock more as you grow.</em></h2><p>Base API access includes one Bible translation. Additional translations and other API capabilities are premium, assigned and governed by OrPath Super Admin. Commercial prices will be announced after the subscription model is finalised.</p></div><div className="dev-status-list"><div><span>Base entitlement</span><b className="dev-live">One Bible translation</b></div><div><span>Additional translations</span><b>Premium</b></div><div><span>Other API capabilities</span><b>Premium access</b></div><div><span>Partner approvals & billing</span><b>OrPath Super Admin</b></div></div></div></section>

      <section className="dev-status-section" id="status">
        <div className="dev-status-panel">
          <div><div className="dev-kicker">PLATFORM FOUNDATION</div><h2>Built with care.<br /><em>Opened responsibly.</em></h2><p>Organization, application, and credential-management foundations are being implemented in a preview branch. Database setup and security verification are still required. Scripture distribution and commercial access remain disabled until provider licensing and operational controls are approved.</p></div>
          <div className="dev-status-list">
            <div><span>API discovery</span><b className="dev-live">Foundation route</b></div>
            <div><span>Health endpoint</span><b className="dev-live">Foundation route</b></div>
            <div><span>Scripture delivery</span><b>Pending licence review</b></div>
            <div><span>Organization & application routes</span><b>Foundation implemented</b></div>
            <div><span>API key lifecycle</span><b>Issue, list & revoke routes</b></div>
            <div><span>Partner key verification</span><b>Diagnostic endpoint added</b></div>
            <div><span>Usage and billing</span><b>Planned</b></div>
          </div>
        </div>
      </section>

      <footer className="dev-footer">
        <Link className="dev-brand" href="/"><span className="dev-brand-mark"><img src="/icon.svg" alt="OrPath logo"/></span><span>orpath<span className="dev-brand-dot">.</span><small>LET THE WORD LEAD</small></span></Link>
        <span>Scripture. Connected. Everywhere.</span>
        <a href="/developers/portal">Partner workspace ↗</a>
        <span>© {new Date().getFullYear()} OrPath</span>
      </footer>
    </main>
  );
}
