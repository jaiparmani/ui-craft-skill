# Finance and data products

Legal notes are prompts to check the user's market, not advice. Checked 2026-12-27; WCAG numbers: https://www.w3.org/TR/WCAG22/

Contents: financial apps · banking dashboards · investment trackers · analytics dashboards · enterprise software.
Charts: use the dataviz skill if present. States: `references/foundations/states.md`.

Shared rules: money in integer minor units or decimal types, never binary floats; format with `Intl.NumberFormat` (`en-IN` groups 1,23,45,678); tabular figures, right-aligned; sign and words, not colour alone; every figure has a currency, a period and an "as of".

## Financial apps (personal money)
- **Job:** daily 10-second check ("can I spend this"), weekly tidy-up, monthly reckoning.
- **First:** what is left until the next income, then what changed since last visit, then anything needing a decision.
- **Interaction:** logging in one line or one tap; category is guessed and correctable, and the correction is learned; edit in place; every delete undoable.
- **Refuse:** total balance card, donut of categories, recent list, FAB.
- **Only here:** running balance like a passbook; upcoming bills drawn onto the future of the balance line; "safe to spend" with its arithmetic visible on tap.
- **Costs trust:** transfers counted as spending, duplicates after bank sync, pending and posted summed, advice stated as fact, a number the user cannot trace to entries.
- **States that decide:** bank link expired (what is stale since when), syncing, uncategorised, negative balance, refund, shared expense, first month with no comparison.
- **Journey:** first entry or link → daily check → correction → month close → export.
- **Experts expect:** pending marked, transaction date vs posting date, user-defined month start (salary day), financial year per country (April–March in India).

## Banking dashboards
- **Job:** balances, "did it arrive / leave", pay someone, occasionally freeze a card or dispute.
- **First:** available balance (ledger balance labelled separately), recent movements, pay/transfer, security alerts.
- **Interaction:** payment is form → review (payee name as verified, amount in figures and words if large, date, fee) → authenticate → receipt with reference. No optimistic UI for money: show "processing" until the server confirms. Card freeze is one tap and reversible.
- **Refuse:** a KPI grid where the payment action is three clicks deep.
- **Only here:** a payment's life as a visible track (sent, clearing, received); payee history at the moment of paying again.
- **Costs money:** double submission, amount field that accepts locale-ambiguous input ("1,500"), similar payees indistinguishable, silent session timeout mid-transfer, account numbers fully exposed on shoulder-surfable screens.
- **States that decide:** pending, held for review, rejected with reason and next step, scheduled, returned, limit exceeded, step-up authentication failed, maintenance window.
- **Experts expect:** masked numbers with last 4, value date, cut-off times, reference IDs copyable, paste allowed in password and code fields (WCAG 3.3.8), review or reversal for financial submissions (WCAG 3.3.4).

## Investment trackers
- **Job:** glance daily or compulsively, decide rarely. Design should not reward panic.
- **First:** value with as-of time, change over a user-chosen period separated into money added vs market movement, allocation against the target.
- **Interaction:** range switching keeps the crosshair; holdings table sortable with the numbers that drive decisions; benchmark overlay opt-in.
- **Refuse:** big green percentage with a glowing area chart.
- **Only here:** contributions and growth stacked so effort and luck are distinct; drift from target as the action list; cost of fees over the holding period.
- **Costs money:** simple return shown as annualised, deposits counted as gains, stale or delayed prices unmarked, splits and dividends ignored, currency effect hidden.
- **States that decide:** market closed, price delayed or missing for one holding (total flagged partial), corporate action pending, lot-level cost unknown.
- **Experts expect:** XIRR or money-weighted vs time-weighted named; NAV date; realised vs unrealised; tax lots; absolute return for periods under a year; "past performance" wording where required. Do not give personalised buy or sell calls.

## Analytics dashboards
- **Job:** "is anything wrong, and why", daily or on alert; occasional deep question.
- **First:** the few measures someone owns, each against a target or expected range, with the exception highlighted. Name the question in the page title.
- **Interaction:** one global time range and filter set, reflected in the URL; click a mark to drill into the rows behind it; compare periods of equal length; every chart has a table and export.
- **Refuse:** twelve equal tiles, green/red arrows with no baseline.
- **Only here:** annotations (deploys, campaigns, outages) on the timeline; a written diff of what moved and which segment explains it, computed, not invented.
- **Costs trust:** today's partial bucket drawn as a drop, truncated bar axes, mixed time zones, averages hiding the tail (show p50 and p95), numbers that disagree between two views.
- **States that decide:** loading per panel, one panel failed, no data vs zero (a gap, not a line to zero), sampled, too many series (top N plus "other"), permission hides rows (say totals are filtered).
- **Experts expect:** time zone shown, metric definition on demand, percentage points vs percent, sample size beside rates, data freshness.

## Enterprise software
- **Job:** hours a day, same tasks repeated, by trained people who care about throughput; plus rare users who need guidance.
- **First:** the work queue: what is mine, what is overdue, what is blocked.
- **Interaction:** dense tables with saved views, column control, keyboard navigation, bulk actions with a preview of what will change; edit without leaving the list; URLs for every record and filter.
- **Refuse:** consumer-style cards with huge padding showing four records per screen.
- **Only here:** audit trail as first-class UI; impact preview ("this changes 1,204 invoices"); role-aware views that explain what is hidden and who can grant it.
- **Costs money:** silent partial failure in bulk actions, last-write-wins on shared records, losing a long form, "select all" meaning only this page without saying.
- **States that decide:** read-only by role, locked by another user, approval pending, import with row errors (downloadable), job running in background, archived vs deleted.
- **Journey:** import → configure → daily queue → exception → approval → report → audit.
- **Experts expect:** ISO-unambiguous dates (27 Dec 2026), effective-from dates, fiscal periods, who/when on every change, retention rules, SSO and session policy behaviour.
