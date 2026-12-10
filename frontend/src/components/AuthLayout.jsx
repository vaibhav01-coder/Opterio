export default function AuthLayout({ title, description, children }) {
  return (
    <main className="register-shell">
      <div className="register-shell__grid">
        <section className="register-shell__copy">
          <div className="register-shell__eyebrow">Create your access</div>
          <h1 className="register-shell__title">Launch a cleaner training experience without losing security rigor.</h1>
          <p className="auth-shell__description">
            Opterio gives security teams separate admin and learner entry points,
            making it easier to run awareness programs with structure and clear
            accountability.
          </p>
          <div className="register-shell__signals">
            <span className="register-shell__signal">Bold black-and-gold product system</span>
            <span className="register-shell__signal">Separate admin and learner portals</span>
            <span className="register-shell__signal">Shared auth flow, cleaner experience</span>
          </div>
        </section>

        <section className="auth-card auth-card--register">
          <div className="auth-card__brand">
            <div className="auth-card__mark" />
            <div className="auth-card__brand-text">
              <h1>Opterio</h1>
              <p>Security readiness platform</p>
            </div>
          </div>

          <h2 className="auth-card__heading">{title}</h2>
          <p className="auth-card__subheading">{description}</p>
          {children}
        </section>
      </div>
    </main>
  )
}
