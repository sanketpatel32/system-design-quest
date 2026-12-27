# Content style guide

Write for developers who can read code but may never have seen this idea before. Edit the JSON under
`scripts/authored/`. The content build assembles it and checks the result with `scripts/audit/style.mjs`.
Set `AUDIT_NOTES=1` when running the audit to see points that need editorial judgement.

## Start with a problem

1. Put a person in a specific situation. “Maya ordered one pizza and got charged twice” gives the reader a reason to care about retries.
2. Show the evidence they need to act. Name the action in ordinary language. Introduce the technical term when it helps explain the outcome.
3. Give each choice a plausible consequence. Point to a changed row, delay, total or destination. If a fix fails, explain what it leaves unresolved.
4. Let the learner try another idea. Change one condition at a time so they can see which assumption matters. A comparison can use only trials they have run.
5. Carry the same example into the explanation. Show a second context when it exposes a limit of the first fix. Label invented performance numbers and examples as illustrative.

The opening problem lives on the topic. Its `labels`, `before` and each action’s `values` use the same row order.
The audit checks that each supplied scenario has a solution that changes the evidence and that feedback differs across actions.
Custom controls such as the dispatch board may also accept multiple equivalent solutions.

## Spelling: British English

The course is written in British English, so keep it consistent.

| Write | Not |
| --- | --- |
| normalise, normalisation, denormalised | normalize, normalization |
| virtualisation, materialised view | virtualization, materialized |
| authorise, authorisation | authorize, authorization |
| towards, levelled, tunnelling, queueing | toward, leveled, tunneling, queuing |
| organise, optimise, analyse, behaviour, centre, product catalogue | -ize, -yze, behavior, center (the database system catalog keeps its name) |

Exceptions keep their published form: OAuth and HTTP terms (`authorization code`, `authorization server`,
the `Authorization` header), OWASP category names, SQL and API identifiers (`normalize()`, `TimeZone`),
product names, and the titles of cited sources.

## Terms

| Write | Not |
| --- | --- |
| PostgreSQL | Postgres |
| trade-off | tradeoff |
| backpressure | back-pressure |
| hot spot (load), Wi-Fi hotspot | hotspot (load) |
| data centre | datacentre |
| LSM-tree | LSM tree |
| presigned URL | pre-signed URL |
| lifecycle, username, cooldown | life cycle, user name, cool-down |
| WebSocket, CDN, Tatkal | websocket, cdn, tatkal |

Latency percentiles are lower case (p50, p99). Units take a space (`200 ms`, `5 GB`, `40 ms`), except CSS
values (`16px`, `1.5rem`). Numbers of four digits or more take
international commas (`2,000`, `120,000`). Rupee amounts are written `₹8,000`; in diagrams, where the hand-drawn font has no ₹ glyph, write `Rs`.

## Punctuation

- Curly quotes and apostrophes in prose: `it’s`, `the user’s`, `“load more”`. Use ‘single’ quotes only inside
  “double” ones. Code, JSON, SQL, headers and HTML keep straight quotes.
- Avoid a spaced em dash. Use a comma or start a new sentence.
- The ellipsis character `…`, not three full stops.
- One space between sentences and words.

## Cards and questions

- Give each card a unique, descriptive title. “Which replicas have the new value?” invites a prediction. Follow it with the evidence needed to check.
- Keep the main point short enough to read on a phone. Put longer reasoning in the worked example or optional walkthrough. Use each step for a new action or a consequence.
- An experiment should change a visible result. A rehearsal needs a concrete example answer and a short checklist the learner can use to assess their own attempt.
- Options in a question share grammar: all noun phrases or all clauses, of similar length. Never use
  “all of the above”, “none of the above” or “both of the above”; write the concrete answer.
- The prompt must not give the answer away: if two distinctive words appear in the prompt and only in the
  correct option, reword the option (warning).
- Explain the cause. For estimates, include assumptions, units and the calculation. Specify rounding and the accepted margin. Check whether the result makes sense in context.
- In ordering questions, make dependencies clear and list other valid orders when two steps can overlap. Each stable item ID must appear once per order.
- Lessons stay between 600 and 1,800 words of reading (cards plus deep dive); outliers are flagged.

## Sources and links

- Cite only hosts on the allowlist in `scripts/audit/fund.mjs` (`FUND_SOURCE_HOSTS`).
- Every source URL must resolve. Replace a dead link with an allowlisted primary source (an RFC, the
  vendor’s documentation, the paper on dl.acm.org), not a blog mirror.
- “See also” links point at a lesson that teaches the related idea, with a `why` that names the connection.

## Diagrams

`scripts/diagrams/specs.txt` holds every diagram. Use `×` for multiplication, `…` for an ellipsis and
curly apostrophes in labels and alt text; the Virgil font has these glyphs but not `≈`, `→` or `₹`
(the grading audit checks glyph coverage). Run `npm run diagrams` after editing a spec.

## Adding a rule

1. Add the check to `scripts/audit/style.mjs` and document it here. Cover the prose keys and preserve literal code, identifiers and source titles.
2. Read each flagged passage in context and edit its authored source.
3. Run `npm run content:build` twice. The second run should produce identical output.
