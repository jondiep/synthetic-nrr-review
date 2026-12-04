export const DISCLOSURE =
  'Synthetic data. Built to show how I run the analysis, not to represent any real company.';

const PORTFOLIO_URL = '/';
const RESUME_URL = '/resume.html';
const EMAIL_URL = 'mailto:jon.dang100@gmail.com';

export function Header() {
  return (
    <>
      <div className="identity-bar">
        <div className="wrap identity-inner">
          <a className="identity-name" href={PORTFOLIO_URL}>
            <span className="identity-title">Jon Diep</span>
            <span className="identity-role">Product Manager, Montréal</span>
          </a>
          <nav className="identity-nav" aria-label="Portfolio links">
            <a href={PORTFOLIO_URL}>Portfolio</a>
            <a href={RESUME_URL}>Resume</a>
            <a href={EMAIL_URL}>Email Jon</a>
          </nav>
        </div>
      </div>
      <header className="site-header">
        <div className="wrap">
          <p className="eyebrow">Revenue review / B2B SaaS</p>
          <h1>The average hides the leak.</h1>
          <p className="lede">
            A revenue review of 180 accounts, 2025-Q1 through 2026-Q1. Net revenue retention clears
            100%, then splits apart by integration depth, tier and cohort.
          </p>
          <p className="disclosure">{DISCLOSURE}</p>
        </div>
      </header>
    </>
  );
}
