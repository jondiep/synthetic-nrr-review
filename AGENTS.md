# AGENTS.md

Project-specific rules only. General conventions do not belong here.

## Look

- Palette, as defined in `src/styles.css`: ink `#23251F` for text, dark `#292B25` for the identity strip, header and footer, paper `#F7F5EF`, warm white `#FDFCF8` for card surfaces, muted `#55584F`, olive `#DCE9A2` for the KPI band and links on dark, and slate `#3B4F63` for charts, highlights and accents. Supporting tones: rust `#914542` for the at-risk badge, slate-strong `#2F4152` for hover on `.chart-bar`, `.band-fill` and `.tier-bar`, and ink focus `#174A7E`. Hairlines are `#D2D0C6` and ink at 9% (`--line`, `--line-soft`). Print keeps white backgrounds and ink outlines.
- Arial and Helvetica for body text, Georgia for headings and KPI values. Max content width 1100px. No gradients, no stock art.
- No em dashes. Never use "passionate", "results-driven", "leveraged" or "seamless".

## Copy that must not change

- Disclosure, verbatim: Synthetic data. Built to show how I run the analysis, not to represent any real company.
- Recommendation paragraph, byte-identical: The leak is in Growth accounts that never connected a third integration. They file more tickets and they leave. I would stop discounting Starter to fill the funnel, make the third integration a milestone inside onboarding with an owner, and measure time-to-third-integration as the primary onboarding metric instead of seats or logins.
- "What I am choosing not to do" paragraph, byte-identical: What I am choosing not to do: a win-back campaign for churned Starter accounts. They left before first value, so the cost per recovery is higher than the cost per activated account, and it fixes the symptom.

Both paragraphs live in `src/lib/read.ts`. Edit them only when asked to.

## Data and code

- Every figure shown derives from `src/data/accounts.json`. Never hardcode a number in a component.
- Regenerate with `npm run generate` from the committed seed; do not hand-edit the JSON.
- No new dependencies. Use what `package.json` already has; the tests are Node's built-in runner.
- Run `npm test` before any claim about the data or figures, and `npm run build` after a source change.
