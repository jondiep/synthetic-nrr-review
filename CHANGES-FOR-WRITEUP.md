# Changes the portfolio write-up needs

The page changed in four ways that the write-up quotes directly: the cohort panel now uses a 12 month window, the strict NRR figures moved, the repository is public and linked, and the recommendation block moved. The repository, the live page and the case study are all in place as of 2026-12-04: the page is at https://jondiep-portfolio.vercel.app/work/nrr/ and the case study links both it and the repo.

Where the external write-up phrases a claim differently, match on the numbers and the direction of the argument, not on the exact wording. There is a search list at the end.

## 1. The cohort panel is a 12 month window, not a 90 day one

Current sentence, if your write-up carries it: any claim that cohort churn is measured "inside the first 90 days" or that "no account churns before day 92".

Replacement: "Cohort churn is measured over each account's first 12 months. Three of the five signup cohorts have a full year of observation: 2025-Q1 churns 22.5 percent, 2025-Q2 21.1 percent and 2025-Q3 16.7 percent. 2025-Q4 and 2026-Q1 are short of a year and show n/a rather than an estimate."

Do not describe the panel as "all cohorts at 0.0 percent" or as "0.0 to 8.8 percent". Both describe datasets the page no longer shows.

## 2. The mixed window caveat now points the other way

If an older draft says: "On the 116 accounts with a full 12 months of observation the same calculation gives 101.1 percent, with Growth at 89.2 and still the lowest tier, so the mixed windows flatter the headline and understate the leak."

Replacement: "On the 114 accounts with a full 12 months of observation the same calculation gives 101.7 percent, with Growth at 90.6 and still the lowest tier, so the mixed windows flatter the headline and understate the leak."

If your text says the blend "pulls the headline down relative to a strict 12 month figure", replace that clause with "flatters the headline relative to a strict 12 month figure". The direction reversed when the strict read was computed: 105.5 blended against 101.7 strict.

The page now carries both figures in the KPI card note and the method disclosure, so a reader can check them without the write-up repeating them.

## 3. The repository is public, so the link goes back in

Current sentence, if your write-up carries the private-repo wording: "Every figure below comes from that dataset and is reproducible from the seeded generator. The repository is private, so there is no public link."

Replacement: "Every figure below comes from that dataset and is reproducible from the generator in the [repo](https://github.com/jondiep/synthetic-nrr-review), and the page itself is live at [jondiep-portfolio.vercel.app/work/nrr/](https://jondiep-portfolio.vercel.app/work/nrr/)."

Verified 2026-12-04: the repository is public and `https://github.com/jondiep/synthetic-nrr-review` returns 200 to an unauthenticated request, as does `https://nrr-case-study.vercel.app`. That standalone deployment was retired on 2026-12-04; the page is now served only from `https://jondiep-portfolio.vercel.app/work/nrr/`. The page footer links the source next to the author's LinkedIn profile, and the case study's guide line links the repo ("Read the source on GitHub") next to the live analysis.

## 4. Layout, if the write-up describes the order of the page

The recommendation now sits as its own block directly above the accounts table, not inside "The read" panel. Wording is unchanged, including the "What I am choosing not to do" paragraph. Only change this if the write-up lists the page sections.

## 5. Figures that did not change and should stay as they are

These are asserted by `tests/data-invariants.test.mjs` against the committed seed, so the write-up and the page cannot drift silently:

- blended NRR 105.5 percent
- tier NRR 94.5 Starter, 93.6 Growth, 113.6 Enterprise, Growth lowest
- 24 Enterprise, 60 Growth, 96 Starter; 29 churned of 180
- Enterprise 59.5 percent and Growth 34.8 percent of starting MRR
- 0-2 band 26 of 111 churned (23.4 percent), 3-5 4.4 percent, 6+ 4.2 percent
- all 13 churned Growth accounts at two or fewer integrations with four or more tickets
- all 15 churned Starter accounts above 21 days to first value
- the cut reconciliation: 13 Growth plus 13 of 15 Starter at two or fewer integrations, with the remainder two Starter at 3-5 and one Enterprise at 6+

## 6. Claims the page does not support

An earlier draft of the case study carried four specifics that are not in the page, the tests or the repository:

- **A queue at day 14.** The recommendation names a milestone with an owner and a primary onboarding metric. It states no timeline, no queue and no triggered step. Do not reintroduce one without adding it to the page first.
- **Three guardrails with targets.** The word guardrail does not appear in the page source or the tests. The recommendation makes three moves, not three guardrails, and it states no targets.
- **"seats, logins or licenses".** The recommendation says "instead of seats or logins". The dataset has no licence count.
- **"the tier that looked smallest held every churner".** Growth is the middle tier by account count (60 of 180) and by revenue share (34.8 percent), and it held 13 of the 29 churners; Starter held 15. The Growth fact that holds is narrower: all 13 of its churners sat at two or fewer integrations. State that instead.

## 7. Three page interactions the write-up may not mention

The page gained three controls after the earlier draft, none of which changes a figure:

- The method note now sits behind a disclosure labelled "How these numbers are calculated", under the KPI cards. A write-up that says the calculation is spelled out under the cards is still correct; a write-up that quotes the paragraph can say it is one click away.
- The filters write to the URL, so a view can be linked: `/?tier=Growth&band=0-2` is a Growth account view on the 0-2 integration band. The URL updates without adding history entries, and unknown values fall back to all.
- The accounts table has a "Download CSV" button that exports the current view, in the order on screen, with raw values rather than the formatted ones. The filename names the active filters.

## Search list

Search the write-up for these strings and fix only the ones that appear:

- `90 day`, `90-day`, `first 90`
- `0.0`, `0.0 to 8.8`, `8.8`
- `116 accounts`, `101.1`, `89.2`
- `pulls the headline down`
- `github.com/jondiep/synthetic-nrr-review` (confirm the link is present and points to the public repo)
- `day 14`, `queue`
- `guardrail`, `targets`
- `every churner`, `smallest`, `licenses`

Anything not on this list is unchanged by the page corrections.
