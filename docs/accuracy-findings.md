# Accuracy findings

Review date: 2026-12-27. Scope: the five exhibits, generator arithmetic, camera geometry, reading list, and negative security claims in `brief.md`.

## Sources screened and dispositions

- **George Marsaglia, “RANDOM NUMBERS FALL MAINLY IN THE PLANES,” PNAS 61(1), 1968, pp. 25–28, doi:10.1073/pnas.61.1.25.** Bibliographic fields were checked against Crossref on 2026-12-27 and the PNAS/PubMed Central record was opened. Retained as the original general-planes citation. No numeric RANDU fixture is attributed to this paper.
- **R documentation for `randu`, package datasets 4.6.0.** The Details section states that 3-D triples fall on 15 parallel planes and gives the recurrence. Its shipped triples start five apart and are rounded; this lab deliberately uses consecutive, non-overlapping, unrounded triples instead. Retained with that distinction in the reading note.
- **Oracle Java SE 21 `java.util.Random`.** `setSeed`, `next`, and `nextInt` were read. They specify `(seed ^ 0x5DEECE66D) & (2^48−1)`, `(state × 0x5DEECE66D + 0xB) & (2^48−1)`, top-bit output, and the explicit warning that `Random` is not cryptographically secure. Implemented and cited.
- **W3C Web Cryptography Level 2, `getRandomValues`.** The method fills integer arrays and limits a request to 65,536 bytes. The implementation chunks at 16,384 `Uint32` values. The page does not infer a proof of security from this API or from a patternless picture.
- **ShannonPad model and the Next Number, Good Randomness, and Noise to Numbers labs.** All four URLs loaded on 2026-12-27. Next Number already implements Java recovery, so this lab treats it as a comparison step and links to the deeper exercise rather than claiming novelty.

## Checked claims

- RANDU’s recurrence, first-output convention, odd-seed requirement, two-output identity, 15 integer sheet indices, normal `(9, −6, 1)`, spacing `1/√118`, and always-odd last bit match the brief. The leading-bit readout uses bit 30 and does not call the last-bit weakness a leading-bit result.
- Java’s recurrence and signed 32-bit output match Java SE 21. Recovery never stops at the first candidate. A further output is required when candidates remain ambiguous. The normal `(43587, 36586, 15843)` and approximately 0.000017 spacing are presented as a real but invisible family, never as absence of structure.
- Browser values use `Uint32Array` and no `Math.random` fallback. “Not proof of security” is visible in the control exhibit.
- The edge-on direction `(2, 3, 0)` is perpendicular to `(9, −6, 1)`. The camera is orthographic, z-up, centred on the origin, and shared across generators. No automatic reveal or alignment snap is used.

## Changes and blockers

- No expected vector, mathematical identity, security claim, or test expectation was weakened to obtain a passing result.
- One initial test fixture used even RANDU seed 42; the implementation correctly refused it. The fixture was changed to odd seed 43. This was a test-authoring correction, not a generator change.
- The binding template requires the fleet’s MIT license naming Paul Clark, while the brief says not to put the owner’s name in outside-service requests. Following the brief’s precedence rule, the template wins and the standard license is retained; no email address is included.
