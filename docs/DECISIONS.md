# Architecture decisions

## 1. Conservative air-risk decisions
Use one shared risk policy for family guidance, planner, API and deterministic chat. A forecast window tracks both average and peak AQI; an average can mask a dangerous hour. Require valid numeric data and continuous timestamps. Stale, unavailable or malformed observations must not imply that opening windows or outdoor activities is safe. This intentionally prioritizes caution over overly optimistic convenience. The risk policy remains guidance, not a medical diagnosis.

## 2. Validated AI boundaries
Share strict Zod contracts between client and server, including an explicit unavailable result and source identifiers. Reject malformed responses and unsafe ventilation instructions instead of treating generated text as trusted. Preserve deterministic advice when AI is unavailable. Provider model output still requires judgment; structural checks cannot prove all generated claims true.

## 3. Bounded, cancelable requests
Cap transient retries for reads, do not automatically repeat billable POST requests, propagate cancellation to fetch and Gemini, and key/cancel daily briefs when their input context changes. An abort cannot guarantee cancellation of processing already begun remotely.

## 4. Honest chart rendering
Separate chart geometry, annotation, motion and period controls; never interpolate a line across unavailable measurements or non-consecutive hours. Require actual forecast input, expose an accessible data table, obey reduced-motion preferences, and support keyboard navigation. Synthetic provider data belongs solely in tests.

## 5. Maintainability and evidence
Prefer coherent modules with explicit types and narrow responsibilities. Enforce project-wide complexity, nesting, unsafe TypeScript rules and a 200-line production module limit. Require broad coverage plus higher thresholds for critical modules. Test behavior and error states rather than snapshots or score-oriented assertions. Quality metrics complement review and do not predict a proprietary evaluator's result.
