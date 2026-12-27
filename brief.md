# Build prompt: Random, Until You Turn It

Build a new 3D teaching model called "Random, Until You Turn It".

You already built the 3D model in `systemslibrarian/crypto-lab-structured-vs-unstructured-lattices`. Reuse what works there: Three.js + Vite, OrbitControls, keyboard camera controls, Overview/Reset, reduced-motion handling. This is a separate lab in its own repo. Do not change the lattice repo.

## Read first

- https://raw.githubusercontent.com/systemslibrarian/crypto-lab/main/audits/_MASTER-TEMPLATE.md
  This is the binding spec for build, teaching, look, accessibility, README and deploy.
- https://raw.githubusercontent.com/systemslibrarian/crypto-lab/main/audits/kickoff.md

If this brief and the template conflict on anything except the math, follow the template and tell me.

## New demo brief

- **Repo name:** `crypto-lab-random-planes`
- **Short name (H1):** Random Planes
- **Subtitle:** RANDU · java.util.Random · Web Crypto
- **One-liner:** Plots three number generators as 3D point clouds, turns RANDU until its points line up in 15 flat sheets, then predicts the next number.
- **Concept to teach:** "Looks random" is not "unpredictable". A hidden rule can be invisible from one angle and obvious from another, and a generator with no visible pattern can still be fully predictable.
- **Primitives/spec:** RANDU (`x -> 65539x mod 2^31`); java.util.Random (Java SE 21 API); `crypto.getRandomValues`
- **Accent (`--accent`):** propose a hex; check it against neighbouring catalog cards
- **Favicon emoji:** propose one; check that it is not already taken
- **In scope:** the three generators, the 3D view, a leading-bit balance readout, prediction
- **Non-goals:** other generators, a general spectral test, NIST test suites, entropy estimation, and the Python Challenge panel (leave a seam for it; no callout yet)

## The student's path

1. **Look.** RANDU opens at an angle where it looks like a shapeless cloud. Show the share of 1s in the leading bit, close to 50%. Ask: "Does this look random to you?" Record yes or no.
2. **Turn.** The student drags the cloud, or uses a slider labelled "Turn the cloud". At one angle it collapses into 15 thin lines, which are the sheets seen edge-on. This is the main moment of the lab. Never auto-play it: the student must cause it. Once it is found, offer "Colour each sheet".
3. **Why.** In plain words: "Each number is built from the two before it." Then show the rule with the student's own three numbers filled in: `third = 6 x second - 9 x first (mod 2^31)`.
4. **Predict.** Show two outputs. The student works out or reveals the third, then sees the generator produce that exact number.
5. **Compare.** Switch to java.util.Random at the same angle. No sheets are visible. Ask: "So is this one safe?" Then recover its hidden state from two outputs and predict the third exactly.
6. **Control.** Switch to the browser's generator. No sheets are visible, and this page has no prediction method for it. Say plainly that this is not proof of security. A picture can expose a bad generator; it can never certify a good one.
7. **Explain.** End with: "Why wasn't looking at the cloud enough?" and a short model answer to reveal. Link the idea to one-time pads: a pad has to be unpredictable, not just balanced.

## Exact math

These facts were checked independently. Do not change them to make a test pass.

### RANDU

- `x_next = 65539 * x mod 2^31`. The seed must be odd. The first output is the value AFTER the seed.
- Use BigInt, or prove that no product exceeds 2^53.
- Identity: `x[n+2] = 6*x[n+1] - 9*x[n] (mod 2^31)`, because `65539 = 2^16 + 3`.
- Points are NON-overlapping triples (x, y, z), each value divided by 2^31.
- Sheet number `k = 9x - 6y + z`. It is always a whole number from -5 to 9, so 15 sheets.
- Sheet normal `(9, -6, 1)`. Spacing `1/sqrt(118)`, about 0.0921 of the cube's side.
- Be honest that RANDU outputs its whole state, so ONE output already gives the next one. The two-output rule is shown because it is what creates the sheets.
- With an odd seed every output is odd, so the LAST bit is always 1. Label the balance readout "leading bit" and mention this in the detail panel.

### java.util.Random

- `state = (seed XOR 0x5DEECE66D) mod 2^48`; then for each output `state = (state * 0x5DEECE66D + 0xB) mod 2^48`. `nextInt()` is the top 32 bits of the new state. Use BigInt. Plot the unsigned value / 2^32.
- Recovery: the first output gives the top 32 bits of the state. Try all 65,536 values for the low 16 bits and keep those that reproduce the second output. Return a LIST of candidates; do not assume there is exactly one. If several remain, say so and use another output to separate them.
- It has sheets too. One family, with integer normal `(43587, 36586, 15843)`, is only about 0.000017 of the cube's side apart, far too fine to see. Say this. Never say it has no structure.

### Browser

- `crypto.getRandomValues` with `Uint32Array`, divided by 2^32. Never substitute `Math.random`.

## 3D requirements

- Use an ORTHOGRAPHIC camera. This was tested: with a perspective camera only the middle sheets line up and the outer ones smear, which ruins the reveal.
- Centre the cube on the origin and map the data axes directly to x, y, z, with z up.
- Edge-on view direction: `(2, 3, 0)` normalised. It is perpendicular to the sheet normal.
- Opening view direction: about `(0.9575, 0.2823, 0.0592)`, 40 degrees away from edge-on.
- The slider rotates between those two directions and slightly past the reveal. The sheets start to show within roughly 10 degrees and are crisp at 0. Do not snap or fake the alignment.
- 5,000 points by default, adjustable from 400 to 10,000. Small round points, no glow, no fog.
- All three generators use the same camera, point size and colour, so the comparison is fair.
- "Colour each sheet" uses the computed `k`. Also show the sheet count as text.
- Full keyboard path: slider, arrow keys, zoom, Overview, Reset. Works by touch at 360 px wide.
- If WebGL is missing, draw the same orthographic projection on a 2D canvas. The lesson, slider and predictions must all still work.
- Announce the result in text, for example "15 separate sheets, seen edge-on".

## Required tests

Write expected values from this list, not from your code's output.

- RANDU seed 1: `65539, 393225, 1769499, 7077969, 26542323, 95552217, 334432395, 1146624417`
- RANDU seed 12345, 5,000 non-overlapping triples: points per sheet for k = -5 to 9 are exactly `51, 147, 251, 338, 401, 478, 572, 548, 564, 508, 415, 342, 224, 122, 39`
- java.util.Random seed 42, `nextInt()`: `-1170105035, 234785527, -1360544799, 205897768`
- java.util.Random seed 0, `nextInt()`: `-1155484576, -723955400, 1033096058`
- Recovery from the first two seed-42 outputs yields a candidate that predicts `-1360544799`
- `43587 + 36586a + 15843a^2 = 0 (mod 2^48)`, where `a = 0x5DEECE66D`
- The edge-on direction is perpendicular to `(9, -6, 1)`
- Even, zero, blank and non-numeric RANDU seeds are refused with a clear message, not silently fixed
- Altering either output given to the Java recovery must not display a "predicted correctly" result
- Changing generator, seed or point count clears old predictions and verdicts
- Prediction verdicts compare against a value produced separately by the generator, never against the predictor's own output

**Mutation checks:** break the mechanism, not the displayed flag. Change `65539` to `65541`, change `6` to `5` in the identity, change Java's `0xB` to `0xA`, and swap the edge-on direction. Each must fail a test. Undo each one afterwards.

## Wording rules

- Write for someone who has never studied cryptography. No unexplained jargon on the main path; put formulas and derivations in "More detail".
- Never write that the browser's generator is "truly random", "proven" or "passes".
- Never claim this is the first or only model of its kind.
- State in the page and README that this is a teaching model, not a randomness test.

## Sources to cite

Open each one and confirm it before citing.

- G. Marsaglia, "Random numbers fall mainly in the planes", PNAS 61(1), 1968, 25-28, doi:10.1073/pnas.61.1.25
- R documentation for the "randu" dataset, which describes the 15 planes
- Java SE 21 API documentation for java.util.Random
- W3C Web Cryptography API, getRandomValues

## Related labs to link

Confirm each URL loads: Next Number, Good Randomness, Noise to Numbers, and https://shannonpad.app/model/

## Workflow

- Commit and push straight to main. No branches and no pull requests for this build.
- Do not edit the crypto-lab catalog repo. Its own session adds the card.
- Do not put my name or email in any script or request sent to an outside service.
- Never weaken, skip or delete a test to get a passing run. If something fails, leave it and tell me.
- Before you finish, look at real screenshots at desktop and 360 px width: opening view, halfway, edge-on, and Java at the same edge-on angle. The opening view must look patternless, and the edge-on view must show 15 separate lines.

## Report back with

1. The live URL.
2. The test count, and the result of each mutation check.
3. Those four views as screenshots.
4. Your proposed accent and emoji.
5. Anything in this brief you could not do, or believe is wrong.
