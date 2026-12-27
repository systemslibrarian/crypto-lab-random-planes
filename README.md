# Random Planes

## What It Is

Random Planes is a browser teaching model of RANDU, Java SE 21 `java.util.Random.nextInt()`, and `crypto.getRandomValues`. It plots non-overlapping output triples in an orthographic 3D cube, lets the reader turn RANDU until its 15 sheets appear edge-on, and predicts later outputs from the real recurrences. The point is that “looks random” is not “unpredictable”.

RANDU and Java arithmetic use `BigInt`; browser values come only from `crypto.getRandomValues(new Uint32Array(...))`. Sheet labels use the exact integer relation `k = 9x − 6y + z`. Java recovery enumerates all 65,536 possible low halves and returns every candidate. No result is simulated, no generator is substituted, and no picture is treated as a security proof.

**Not production crypto — a teaching demo and not a randomness test.** It does not run a general spectral test, NIST suite, entropy estimate, certification, or proof of Web Crypto security. Other generators and a Python Challenge panel are outside this version’s scope.

## Exhibits

1. **Look & turn.** Start with 5,000 RANDU points forty degrees away from edge-on, record a first impression, inspect the leading-bit share, then drag or use the keyboard/slider to find the 15 sheets. Colour them using their computed `k` values. Point count adjusts from 400 to 10,000.
2. **Why & predict.** Fill in `third = 6 × second − 9 × first (mod 2^31)` with the current seed’s outputs, make a prediction, and compare it with a separately advanced RANDU generator. The detail panel explains why one exposed RANDU state is already enough.
3. **Java comparison.** Keep the same camera and recover Java’s 48-bit state candidates from two signed `nextInt()` outputs. Predict the third only when one candidate remains, and compare against an independent generator. Java’s much finer sheet family is stated explicitly.
4. **Browser control.** Switch to Web Crypto at the same angle. There is no prediction method on this page and no security certificate from the absence of visible sheets.
5. **Explain.** Reveal a short model answer and connect unpredictability to one-time-pad requirements.

## When to Use It

Use it to teach the difference between statistical appearance, visible structure, and unpredictability, or to demonstrate why changing viewpoint can expose a linear recurrence.

Do **not** use it to certify a generator, estimate entropy, generate keys, choose a production RNG, or claim that Web Crypto has been proven secure by this page. Do not use RANDU or `java.util.Random` for security-sensitive values.

## Live Demo

https://systemslibrarian.github.io/crypto-lab-random-planes/

Drag the cloud or focus it and use arrow keys. Use **Turn the cloud**, **Overview**, **Reset**, and the zoom buttons for a complete non-drag path. The page works with touch and has a Canvas 2D fallback when WebGL is unavailable.

## What Can Go Wrong

- A balanced leading bit can hide an always-odd last bit or a fully public recurrence.
- A patternless view can hide sheets that are visible from another angle or too fine to see at the current scale.
- Java recovery can return multiple candidates. The page reports the full list and refuses a unique prediction rather than choosing silently.
- Altered observations, settings, or inputs retire earlier verdicts. A success message compares a prediction with an independently advanced generator, never with the predictor’s own output alone.
- Web Crypto availability does not turn this visualization into a randomness or security test.

## Real-World Usage

Use established cryptographic random interfaces for secrets: Web Crypto in browsers and `SecureRandom` in Java. Java’s own API says `Random` is not cryptographically secure. One-time pads require unpredictable, independent, secret pad bytes in addition to equal length and no reuse; [ShannonPad’s one-time-pad model](https://shannonpad.app/model/) shows those byte-level mechanics.

## How to Run Locally

Requires Node.js 22 or a compatible current Node release.

```sh
npm ci
npm run dev
```

Open the local Vite URL. For the production build:

```sh
npm run build
npm run preview
```

## Build & Verify

```sh
npm test                 # 30 Vitest correctness tests
npm run mutations        # four concrete source mutations, each must be killed and restored
npm run build            # reading consistency + TypeScript + Vite
npx playwright install chromium
npm run test:a11y        # desktop and 380px WCAG A/AA gate
npm run test:claims      # 8 truth/negative-claim/retirement tests
npm run test:e2e         # 5 Chromium + 5 mobile interaction tests
```

Known-answer fixtures are in `src/generators/*.test.ts`: the eight RANDU seed-1 values, exact seed-12345 per-sheet counts, Java seed-42 and seed-0 outputs, Java recovery, the modulo-2^48 sheet-normal identity, edge-on perpendicularity, and strict seed parsing. Expected values come from the supplied independently checked list, not from implementation output.

The four mutation patches change RANDU’s multiplier, the identity’s coefficient 6, Java’s increment `0xB`, and the edge-on direction. The harness requires a clean baseline, a non-empty source patch, a successful changed build, a moved production bundle hash, a named failing test, and a restored green baseline.

The Playwright gate runs against the production build on port 4267 with `--strictPort`, verifies lab identity, uses real controls, checks dark-theme desktop and narrow layouts, and includes axe plus contrast, non-text contrast, overflow, focus, and scroll-region checks.

## Performance

The default view contains 5,000 points in one `THREE.Points` object plus one cube-edge line object. There is no idle animation loop: rendering happens on camera, data, or resize changes. The 10,000-point maximum remains one point object. Canvas 2D fallback projects the same points with the same orthographic camera on each interaction.

## Further reading

<!-- BEGIN GENERATED FURTHER READING -->

The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.

- **The planes phenomenon.** George Marsaglia. RANDOM NUMBERS FALL MAINLY IN THE PLANES. Proceedings of the National Academy of Sciences 61(1), pp. 25–28, 1968. [doi:10.1073/pnas.61.1.25](https://doi.org/10.1073/pnas.61.1.25). The original paper naming the general planes problem for congruential generators; the lab’s exact RANDU sheet relation is separately derived and tested, not inferred from a picture.
- **RANDU’s fifteen planes.** R Core Team. Random Numbers from Congruential Generator RANDU. R datasets documentation, package datasets 4.6.0. [Official R documentation](https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/randu.html). States that three-dimensional RANDU triples fall on 15 parallel planes and gives the recurrence used by the lab; its sample triples are spaced five apart, unlike this lab’s non-overlapping consecutive triples.
- **Java SE 21 generator specification.** Oracle. Class Random. Java SE 21 API, java.util.Random. [Java SE 21 API](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Random.html). Specifies the 48-bit seed scrambling, the (state × 0x5DEECE66D + 0xB) update, nextInt() as next(32), and explicitly says that Random is not cryptographically secure.
- **Browser random-value interface.** W3C. Web Cryptography Level 2. W3C First Public Working Draft, 22 April 2025. [W3C Web Cryptography API](https://www.w3.org/TR/WebCryptoAPI/#Crypto-method-getRandomValues). Defines crypto.getRandomValues for filling an integer array, including the 65,536-byte request limit respected by the browser generator module.

<!-- END GENERATED FURTHER READING -->

## Related demos

<!-- BEGIN GENERATED RELATED DEMOS -->

- [Next Number](https://systemslibrarian.github.io/crypto-lab-next-number/)
- [Good Randomness](https://systemslibrarian.github.io/crypto-lab-good-randomness/)
- [Noise to Numbers](https://systemslibrarian.github.io/crypto-lab-noise-to-numbers/)
- [Structured vs Unstructured Lattices](https://systemslibrarian.github.io/crypto-lab-structured-vs-unstructured-lattices/)

<!-- END GENERATED RELATED DEMOS -->

---

*One of the browser demos in the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*
