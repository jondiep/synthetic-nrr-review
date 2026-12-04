# AGENTS.md

Project-specific rules only. General conventions do not belong here.

## Look

- Palette, as defined in `src/styles.css`: navy `#0B1A2A`, brass `#E8B04A`, muted `#6B7C8E`, paper `#F7F8FA`, and white `#FFFFFF` for text on navy, card surfaces and the print background. One derived tone sits alongside them: brass-strong `#D79A2F`, used only on hover for `.chart-bar`, `.band-fill` and `.tier-bar`. Hairlines and borders are navy at 14% and 7% (`--line`, `--line-soft`), and the print badges outline navy at 45%. No colours or tokens beyond these.
- One sans family at weights 400 and 600. Max content width 1100px. No gradients, no stock art.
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
