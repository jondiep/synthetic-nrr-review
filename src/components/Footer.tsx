import { DISCLOSURE } from './Header';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <p className="disclosure footer-disclosure">{DISCLOSURE}</p>
        <p className="footer-note">
          180 accounts from 2025-Q1 through 2026-Q1. Seeded generator in scripts/generate-data.ts.
          Static build, no backend, no tracking.
        </p>
      </div>
    </footer>
  );
}
