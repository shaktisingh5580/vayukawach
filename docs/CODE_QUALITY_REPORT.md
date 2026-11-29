# Maintainer verification report

Baseline commit: `53d62b8`. All results below are measured engineering checks, not Hack2Skill grades.

| Check | Baseline | Recovery patch | Full-strength upgrade |
| --- | ---: | ---: | ---: |
| Complexity violations (Oxlint, max 20) | 10 | 8 | 0 |
| Nested conditional expression warnings (Oxlint) | 38 | 18 | 0 |
| Passing Vitest tests | 316 | 331 | 380 |
| Passing Vitest files | 81 | 82 | 87 |
| Production line coverage (expanded scope) | 92.35% | 92.46% | 93.09% |
| Browser tests verified locally | Not measured | Not measured | 10/10 |

The final run achieved 90.55% statements, 81.75% branches, 86.44% functions and 93.09% lines. Coverage includes all production TS/TSX (including pages, hooks and canvas helpers), excluding declarations and test infrastructure. Global thresholds are 90/80/85/92, with additional critical-module thresholds in `vitest.config.ts`.

Typecheck, standard lint, strict production lint, module size gate, coverage and production build all passed. The strict gate enforces six rules, rejects warnings and limits non-test production modules to 200 lines (96 modules checked; largest 197 lines). The dependency audit returned no known vulnerabilities at verification time; it is not proof of absolute security. No runtime dependencies were added.

## Public comparison

Reference: [Vinay Bhadane's AeroGuard AI](https://github.com/vinaybhadane/Promptwar-6), commit `be058f0`. Applying the same Oxlint complexity and nested-ternary checks (using the local config, excluding tests) to its src, server and server.ts reported 1 complexity violation and 11 nested-ternary warnings. This comparison is limited to those rules; the competitor's evaluation breakdown and actual deployed state were not verified. Its README's stated quality target is not an independent grade. Two other public challenge projects, [PranaGrid](https://github.com/Khaloud-AI09/pranagrid-urban-air) and [AirAware AI](https://github.com/sornambiga-7/AirAware-AI), informed the focus on deterministic calculations, AI fallback and source attribution. Their leaderboard identities/scores were not verified.

## Verification and reproducibility

```sh
npm ci
npm run typecheck
npm run lint
npm run lint:quality
npm run test:coverage
npm run build
npm audit --audit-level high
npx playwright install chromium
npx playwright test
```

The 10 browser tests passed with synthetic upstream fixtures in actual headless Chromium (a temporary executable override was used in the validation environment). Eight routes had no serious or critical axe violations. Keyboard forecast selection and AI-provider failure were also verified. This is not a full WCAG certification, and live providers were not exercised. No deployment or push was performed.

For the rationale and trade-offs, see [architecture decisions](DECISIONS.md).
