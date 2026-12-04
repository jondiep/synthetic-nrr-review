import { DISCLOSURE } from './Header';

const LINKEDIN_URL = 'https://www.linkedin.com/in/jondiep100/';
const REPO_URL = 'https://github.com/jondiep/synthetic-nrr-review';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <p className="disclosure footer-disclosure">{DISCLOSURE}</p>
        <p className="footer-note">
          180 accounts from 2025-Q1 through 2026-Q1. Seeded generator in scripts/generate-data.ts.
          Static build, no backend, no tracking.
        </p>
        <p className="footer-links">
          <a href={REPO_URL} rel="noopener noreferrer" target="_blank">
            Source on GitHub
          </a>
          <a href={LINKEDIN_URL} rel="noopener noreferrer" target="_blank">
            Connect on LinkedIn
          </a>
        </p>
      </div>
    </footer>
  );
}
