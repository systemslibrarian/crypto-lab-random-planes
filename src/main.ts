import './styles.css';
import { generateCloud, type CloudData, type GeneratorKind } from './generators/cloud';
import { javaOutputs, recoverJavaCandidates } from './generators/javaRandom';
import { parseRanduSeed, RANDU_MODULUS, randuOutputs, predictRanduFromTwo } from './generators/randu';
import { PlaneCloudView } from './scene';
import { watchExhibitStrip } from './exhibit-strip';

const $ = <T extends HTMLElement = HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
const seeds: Record<GeneratorKind, bigint> = { randu: 12345n, java: 42n, browser: 0n };
let kind: GeneratorKind = 'randu';
let pointCount = 5000;
let cloud: CloudData;
let colourSheets = false;

function setVerdict(element: HTMLElement, text: string, state: 'neutral' | 'success' | 'failure' = 'neutral'): void {
  element.textContent = text;
  element.classList.toggle('is-success', state === 'success');
  element.classList.toggle('is-failure', state === 'failure');
  element.dataset.state = state;
}

function clearVerdicts(): void {
  for (const id of ['looks-yes', 'looks-no']) $(`#${id}`).setAttribute('aria-pressed', 'false');
  $('#look-record').textContent = 'No first impression recorded.';
  setVerdict($('#randu-prediction'), 'No RANDU prediction checked.');
  setVerdict($('#java-prediction'), 'No Java recovery run.');
  $('#java-candidates').hidden = true;
  $('#java-candidates').textContent = '';
  $('#worked-rule').hidden = true;
  colourSheets = false;
  view.setColourSheets(false);
  $('#colour-sheets').textContent = 'Colour each sheet';
  $('#colour-sheets').setAttribute('aria-pressed', 'false');
}

function updateView(angle: number): void {
  // Within two degrees each sheet smears less than the gap to the next, so all of them are apart.
  // One pixel of drag turns the cloud about half a degree: a narrower window is missed by hand.
  const crisp = angle <= 2;
  const sheets = cloud ? new Set(cloud.sheets).size : 15;
  const announcement = $('#view-announcement');
  announcement.classList.toggle('is-reveal', crisp && kind === 'randu');
  $('#turn-angle').textContent = `${angle.toFixed(1)}° from edge-on`;
  const slider = $<HTMLInputElement>('#turn');
  if (document.activeElement !== slider) slider.value = Math.min(40, Math.max(0, angle)).toFixed(1);
  if (crisp) {
    announcement.textContent = kind === 'randu'
      ? `${sheets} separate sheets, seen edge-on`
      : 'No sheets visible at this angle · structure is not ruled out';
  } else if (angle <= 10 && kind === 'randu') {
    announcement.textContent = `The sheets begin to appear · ${angle.toFixed(1)}° from edge-on`;
  } else {
    announcement.textContent = `${angle < 1 ? 'Near edge-on' : 'Cloud view'} · ${angle.toFixed(1)}° ${kind === 'randu' ? 'from the sheets' : 'from RANDU’s edge-on angle'}`;
  }
  const offer = crisp && kind === 'randu';
  $('#colour-sheets').hidden = !offer;
  $('#sheet-explanation').textContent = offer
    ? `The points have collapsed into ${sheets} thin lines: the sheets seen edge-on. Colour is computed from k, not guessed from pixels.`
    : kind === 'randu'
      ? 'Keep turning. The reveal is caused only by your camera movement.'
      : kind === 'java'
        ? 'No sheets are visible at this scale. Java has much finer sheet families; this picture cannot rule them out.'
        : 'No sheets are visible. This is not a certificate of unpredictability or security.';
}

const view = new PlaneCloudView(
  $<HTMLCanvasElement>('#cloud-canvas'),
  $('#viewport'),
  updateView,
);

function parseWholeNumber(text: string, label: string): bigint {
  const trimmed = text.trim();
  if (!trimmed) throw new Error(`${label} is blank. Enter a whole number.`);
  if (!/^[+-]?\d+$/.test(trimmed)) throw new Error(`${label} must be a whole number.`);
  return BigInt(trimmed);
}

function parseJavaSeed(text: string): bigint {
  const seed = parseWholeNumber(text, 'The Java seed');
  if (seed < -(1n << 63n) || seed > (1n << 63n) - 1n) throw new Error('The Java seed must fit in a signed 64-bit long.');
  return seed;
}

function updateGeneratorCopy(): void {
  $('#seed-field').hidden = kind === 'browser';
  const label = $<HTMLLabelElement>('label[for="seed"]');
  label.textContent = kind === 'randu' ? 'RANDU seed · positive odd number' : 'Java seed · signed 64-bit whole number';
  $('#seed-help').textContent = kind === 'randu'
    ? 'Even, zero, blank and non-numeric seeds are refused.'
    : 'The same Java seed produces the same nextInt() sequence.';
  $<HTMLInputElement>('#seed').value = seeds[kind].toString();
  $<HTMLSelectElement>('#generator').value = kind;
}

function updatePredictionInputs(): void {
  const [first, second] = randuOutputs(seeds.randu, 2);
  $('#randu-first').textContent = first.toString();
  $('#randu-second').textContent = second.toString();
  const java = javaOutputs(seeds.java, 2);
  $<HTMLInputElement>('#java-first').value = String(java[0]);
  $<HTMLInputElement>('#java-second').value = String(java[1]);
}

function regenerate(clear = true): void {
  if (clear) clearVerdicts();
  for (const id of ['#seed', '#point-count']) $(id).removeAttribute('aria-invalid');
  cloud = generateCloud(kind, pointCount, seeds[kind]);
  view.setData(cloud);
  view.setColourSheets(colourSheets);
  const percentage = 100 * cloud.leadingBitOnes / cloud.sampleCount;
  $('#leading-bit').textContent = `${percentage.toFixed(1)}%`;
  $('#sample-count').textContent = `${cloud.leadingBitOnes.toLocaleString()} of ${cloud.sampleCount.toLocaleString()} outputs`;
  $('#sheet-count').textContent = kind === 'randu' ? String(new Set(cloud.sheets).size) : 'Not visible';
  $('#renderer-used').textContent = `${view.getStats().renderer === 'webgl' ? 'WebGL' : 'Canvas 2D fallback'} · ${pointCount.toLocaleString()} points`;
  $('#settings-message').textContent = `${pointCount.toLocaleString()} non-overlapping triples. Leading-bit count is descriptive, not a randomness test.`;
  $('#structure-note').textContent = kind === 'randu'
    ? 'RANDU’s sheet normal is (9, −6, 1), with spacing 1/√118 ≈ 0.0921 of the cube’s side.'
    : kind === 'java'
      ? 'One Java sheet family has normal (43587, 36586, 15843), with spacing about 0.000017—far too fine to see here.'
      : 'This picture does not measure entropy, prove unpredictability, or certify the browser generator.';
  updatePredictionInputs();
  updateView(view.getAngleDegrees());
}

function applySettings(event?: Event): void {
  event?.preventDefault();
  const seedInput = $<HTMLInputElement>('#seed');
  const countInput = $<HTMLInputElement>('#point-count');
  seedInput.removeAttribute('aria-invalid');
  countInput.removeAttribute('aria-invalid');
  try {
    if (kind === 'randu') seeds.randu = parseRanduSeed(seedInput.value);
    if (kind === 'java') seeds.java = parseJavaSeed(seedInput.value);
    const count = Number(countInput.value);
    if (!Number.isInteger(count) || count < 400 || count > 10000) throw new Error('Point count must be a whole number from 400 to 10,000.');
    pointCount = count;
    regenerate();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    $('#settings-message').textContent = `Refused: ${message} Old predictions and verdicts were retired.`;
    (message.startsWith('Point count') ? countInput : seedInput).setAttribute('aria-invalid', 'true');
  }
}

function setGenerator(next: GeneratorKind): void {
  if (kind === next) return;
  kind = next;
  updateGeneratorCopy();
  // A count that was typed but not applied does not follow the reader to another generator.
  $<HTMLInputElement>('#point-count').value = String(pointCount);
  regenerate();
}

function recordFirstImpression(answer: 'yes' | 'no'): void {
  $('#looks-yes').setAttribute('aria-pressed', String(answer === 'yes'));
  $('#looks-no').setAttribute('aria-pressed', String(answer === 'no'));
  $('#look-record').textContent = answer === 'yes'
    ? 'Recorded: yes, it looked random. Keep that answer in mind as you turn the cloud.'
    : 'Recorded: no, you suspected a pattern. Turning the cloud will make the hidden geometry easier to see.';
}

function revealRanduRule(): void {
  const [first, second] = randuOutputs(seeds.randu, 2);
  const predicted = predictRanduFromTwo(first, second);
  const rule = $('#worked-rule');
  rule.textContent = `third = 6 × ${second} − 9 × ${first} (mod 2³¹) = ${predicted}`;
  rule.hidden = false;
}

function checkRanduPrediction(event: Event): void {
  event.preventDefault();
  const input = $<HTMLInputElement>('#randu-guess');
  try {
    const guess = parseWholeNumber(input.value, 'Your third output');
    if (guess < 0n || guess >= RANDU_MODULUS) throw new Error('Your third output must be from 0 to 2147483647.');
    const [first, second, actual] = randuOutputs(seeds.randu, 3);
    const predicted = predictRanduFromTwo(first, second);
    const correct = predicted === actual && guess === actual;
    setVerdict(
      $('#randu-prediction'),
      `Your answer: ${guess}\nTwo-output rule predicted: ${predicted}\nIndependent generator produced: ${actual}\n${correct ? '✓ EXACT — your prediction matches the separately generated output.' : '✗ NOT EXACT — no correct prediction is claimed.'}`,
      correct ? 'success' : 'failure',
    );
  } catch (error) {
    setVerdict($('#randu-prediction'), `Cannot check: ${error instanceof Error ? error.message : String(error)}`, 'failure');
  }
}

function recoverJava(event: Event): void {
  event.preventDefault();
  const output = $('#java-prediction');
  try {
    const firstText = $<HTMLInputElement>('#java-first').value;
    const secondText = $<HTMLInputElement>('#java-second').value;
    const firstBig = parseWholeNumber(firstText, 'The first output');
    const secondBig = parseWholeNumber(secondText, 'The second output');
    if (firstBig < -2147483648n || firstBig > 2147483647n || secondBig < -2147483648n || secondBig > 2147483647n) {
      throw new Error('Both Java outputs must be signed 32-bit whole numbers.');
    }
    const first = Number(firstBig);
    const second = Number(secondBig);
    const candidates = recoverJavaCandidates(first, second);
    const [actualFirst, actualSecond, actualThird] = javaOutputs(seeds.java, 3);
    const list = $('#java-candidates');
    list.hidden = candidates.length === 0;
    list.setAttribute('tabindex', '0');
    list.setAttribute('role', 'region');
    list.setAttribute('aria-label', 'Recovered Java state candidates');
    list.textContent = candidates.map((candidate, index) => `${index + 1}. state after output 2 = 0x${candidate.stateAfterSecond.toString(16)}; predicted third = ${candidate.predictedThird}`).join('\n');
    if (candidates.length === 0) {
      setVerdict(output, 'No candidate state fits both observations. They may be altered or non-consecutive. No prediction is claimed.', 'failure');
      return;
    }
    if (candidates.length > 1) {
      setVerdict(output, `${candidates.length} candidate states fit both outputs. Another output is needed to separate them; no unique prediction is claimed.`, 'failure');
      return;
    }
    const predicted = candidates[0].predictedThird;
    const observationsMatch = first === actualFirst && second === actualSecond;
    const correct = observationsMatch && predicted === actualThird;
    setVerdict(
      output,
      `1 candidate state after output 2: 0x${candidates[0].stateAfterSecond.toString(16)}\nPredicted third: ${predicted}\nIndependent generator produced: ${actualThird}\n${correct ? '✓ EXACT — hidden state recovered and third output predicted.' : '✗ NO CORRECT PREDICTION — the observations do not match this generator’s consecutive sequence.'}`,
      correct ? 'success' : 'failure',
    );
  } catch (error) {
    setVerdict(output, `Recovery refused: ${error instanceof Error ? error.message : String(error)}`, 'failure');
  }
}

function bindControls(): void {
  $<HTMLSelectElement>('#generator').addEventListener('change', (event) => setGenerator((event.target as HTMLSelectElement).value as GeneratorKind));
  $<HTMLInputElement>('#turn').addEventListener('input', (event) => view.setAngleDegrees(Number((event.target as HTMLInputElement).value)));
  $('#overview').addEventListener('click', () => view.overview());
  $('#zoom-in').addEventListener('click', () => view.zoom('in'));
  $('#zoom-out').addEventListener('click', () => view.zoom('out'));
  $('#looks-yes').addEventListener('click', () => recordFirstImpression('yes'));
  $('#looks-no').addEventListener('click', () => recordFirstImpression('no'));
  $('#colour-sheets').addEventListener('click', () => {
    colourSheets = !colourSheets;
    view.setColourSheets(colourSheets);
    $('#colour-sheets').textContent = colourSheets ? 'Use one colour' : 'Colour each sheet';
    $('#colour-sheets').setAttribute('aria-pressed', String(colourSheets));
  });
  $('#settings-form').addEventListener('submit', applySettings);
  for (const selector of ['#seed', '#point-count', '#randu-guess', '#java-first', '#java-second']) {
    $(selector).addEventListener('input', () => {
      clearVerdicts();
      if (selector === '#seed' || selector === '#point-count') $('#settings-message').textContent = 'Settings changed. Old predictions and verdicts retired; choose Apply settings to regenerate.';
    });
  }
  $('#randu-predict-form').addEventListener('submit', checkRanduPrediction);
  $('#reveal-randu').addEventListener('click', revealRanduRule);
  $('#java-recover-form').addEventListener('submit', recoverJava);
  $('#show-java').addEventListener('click', () => {
    setGenerator('java');
    $('#look').scrollIntoView({ block: 'start' });
  });
  $('#show-browser').addEventListener('click', () => {
    setGenerator('browser');
    $('#look').scrollIntoView({ block: 'start' });
  });
  $('#reset').addEventListener('click', () => {
    kind = 'randu';
    seeds.randu = 12345n;
    seeds.java = 42n;
    pointCount = 5000;
    $<HTMLInputElement>('#point-count').value = String(pointCount);
    $<HTMLInputElement>('#randu-guess').value = '';
    updateGeneratorCopy();
    view.overview();
    regenerate();
  });
}

bindControls();
updateGeneratorCopy();
regenerate(false);
watchExhibitStrip();

window.__seek = (time: number): void => {
  const angle = Number.isFinite(Number(time)) ? Math.max(-5, Math.min(40, Number(time))) : 40;
  $<HTMLInputElement>('#turn').value = String(angle);
  view.setAngleDegrees(angle);
};
window.__RANDOM_PLANES_STATS__ = () => ({ ...view.getStats(), generator: kind, angle: view.getAngleDegrees(), colouredSheets: colourSheets });
window.__SCENE_READY__ = true;
const requestedAngle = new URLSearchParams(window.location.search).get('t');
if (requestedAngle !== null) window.__seek(Number(requestedAngle));

declare global {
  interface Window {
    __seek: (time: number) => void;
    __SCENE_READY__: boolean;
    __RANDOM_PLANES_STATS__: () => Record<string, unknown>;
  }
}
