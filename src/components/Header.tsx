export const DISCLOSURE =
  'Synthetic data. Built to show how I run the analysis, not to represent any real company.';

export function Header() {
  return (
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
  );
}
