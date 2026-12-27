import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const run = (command, args, allowFailure = false) => {
  try {
    return { status: 0, output: execFileSync(command, args, { cwd: root, encoding: 'utf8', stdio: 'pipe' }) };
  } catch (error) {
    const result = { status: error.status ?? 1, output: `${error.stdout ?? ''}${error.stderr ?? ''}` };
    if (!allowFailure) throw new Error(`${command} ${args.join(' ')} failed:\n${result.output}`);
    return result;
  }
};
const bundleHash = () => {
  const directory = path.join(root, 'dist', 'assets');
  const hash = createHash('sha256');
  for (const file of readdirSync(directory).filter((name) => name.endsWith('.js')).sort()) {
    hash.update(file);
    hash.update(readFileSync(path.join(directory, file)));
  }
  return hash.digest('hex');
};

const mutations = [
  {
    name: 'RANDU multiplier 65539 → 65541',
    file: 'src/generators/randu.ts',
    anchor: 'export const RANDU_MULTIPLIER = 65539n;',
    replacement: 'export const RANDU_MULTIPLIER = 65541n;',
    testFile: 'src/generators/randu.test.ts',
    testName: 'seed 1 produces the eight independently supplied outputs',
  },
  {
    name: 'RANDU identity coefficient 6 → 5',
    file: 'src/generators/randu.ts',
    anchor: 'export const RANDU_IDENTITY_SECOND = 6n;',
    replacement: 'export const RANDU_IDENTITY_SECOND = 5n;',
    testFile: 'src/generators/randu.test.ts',
    testName: 'the two-output identity predicts the independently generated third output',
  },
  {
    name: 'Java increment 0xB → 0xA',
    file: 'src/generators/javaRandom.ts',
    anchor: 'export const JAVA_INCREMENT = 0xBn;',
    replacement: 'export const JAVA_INCREMENT = 0xAn;',
    testFile: 'src/generators/javaRandom.test.ts',
    testName: 'seed 42 matches the four independently supplied signed outputs',
  },
  {
    name: 'Edge-on direction swapped',
    file: 'src/generators/geometry.ts',
    anchor: 'export const EDGE_ON_DIRECTION = [2, 3, 0] as const;',
    replacement: 'export const EDGE_ON_DIRECTION = [3, 2, 0] as const;',
    testFile: 'src/generators/geometry.test.ts',
    testName: 'the edge-on direction is perpendicular to the sheet normal',
  },
];

run('npm', ['run', 'test:unit', '--', '--retry=0']);
run('npm', ['run', 'build']);
const baselineHash = bundleHash();
console.log(`Baseline: unit suite green; bundle ${baselineHash}`);
const observed = [];

for (const mutation of mutations) {
  const file = path.join(root, mutation.file);
  const original = readFileSync(file, 'utf8');
  const occurrences = original.split(mutation.anchor).length - 1;
  if (occurrences !== 1) throw new Error(`${mutation.name}: anchor occurs ${occurrences} times, expected exactly once`);
  const patched = original.replace(mutation.anchor, mutation.replacement);
  if (patched === original) throw new Error(`${mutation.name}: patch produced no source diff`);
  writeFileSync(file, patched);
  let killed = false;
  try {
    if (readFileSync(file, 'utf8') === original) throw new Error(`${mutation.name}: source did not change on disk`);
    run('npm', ['run', 'build']);
    const mutatedHash = bundleHash();
    if (mutatedHash === baselineHash) throw new Error(`${mutation.name}: bundle hash did not move; not a kill`);
    const failing = run('npx', ['vitest', 'run', mutation.testFile, '-t', mutation.testName, '--retry=0'], true);
    if (failing.status === 0) throw new Error(`${mutation.name}: owning test stayed green; SURVIVOR`);
    if (/Failed to load|Transform failed|Build failed|ERR_CONNECTION_REFUSED/.test(failing.output)) {
      throw new Error(`${mutation.name}: red run was infrastructure/build failure, not an owning assertion:\n${failing.output}`);
    }
    killed = true;
    observed.push({ mutation: mutation.name, sourceDiff: true, build: 'passed', baselineHash, mutatedHash, owningTest: mutation.testName, result: 'killed' });
    console.log(`KILLED: ${mutation.name}; ${mutation.testName} went red; bundle moved ${baselineHash.slice(0, 12)} → ${mutatedHash.slice(0, 12)}`);
  } finally {
    writeFileSync(file, original);
    if (readFileSync(file, 'utf8') !== original) throw new Error(`${mutation.name}: restore failed`);
  }
  run('npm', ['run', 'build']);
  if (bundleHash() !== baselineHash) throw new Error(`${mutation.name}: restored bundle hash differs from baseline`);
  run('npx', ['vitest', 'run', mutation.testFile, '-t', mutation.testName, '--retry=0']);
  console.log(`RESTORED GREEN: ${mutation.name}`);
}

console.log(JSON.stringify({ baseline: 'passed', mutations: observed }, null, 2));
console.log(`Mutation result: ${observed.filter((entry) => entry.result === 'killed').length}/${mutations.length} killed; all restored green.`);
