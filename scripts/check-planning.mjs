import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname, relative, sep } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const read = (file) => readFileSync(resolve(root, file), 'utf8');
const state = JSON.parse(read('project-state.json'));
const prd = read('docs/PRD.md');
const ids = new Set(state.features.map(f => f.id));
assert.equal(ids.size, state.features.length, 'IDs de features duplicados');
assert.ok(ids.size >= 5, 'Mínimo de cinco features');
assert.equal(state.phase, 'planning');
assert.equal(state.implementationAuthorized, false);
assert.equal(state.publicationAuthorized, false);
assert.equal(state.productGate, 'blocked_not_implemented');
const byId = new Map(state.features.map(f => [f.id, f]));
const coveredRules = new Set();
const criteria = new Set();
let edges = 0;
for (const f of state.features) {
  assert.equal(f.status, 'specified', `${f.id}: implementação não autorizada`);
  assert.equal(f.latestEvaluation, null, `${f.id}: não pode inventar avaliação`);
  for (const file of [f.spec, f.plan, f.contract]) assert.ok(existsSync(file), file);
  const contract = read(f.contract);
  for (const criterion of f.criteria) {
    assert.ok(!criteria.has(criterion.id), `Critério duplicado: ${criterion.id}`);
    criteria.add(criterion.id);
    assert.ok(prd.includes(`| ${criterion.id} |`), `${criterion.id} ausente no PRD`);
    assert.ok(contract.includes(`| ${criterion.id} |`), `${criterion.id} ausente no contrato`);
    for (const rule of criterion.rules) {
      assert.ok(state.rules.includes(rule), `Regra desconhecida: ${rule}`);
      coveredRules.add(rule);
    }
  }
  for (const dep of f.dependsOn) {
    edges++;
    assert.ok(ids.has(dep), `Dependência desconhecida: ${dep}`);
    assert.ok(byId.get(dep).wave < f.wave, `Grafo cíclico ou wave incorreta: ${dep} -> ${f.id}`);
    assert.ok(state.crossFeature.some(cf => cf.provider === dep && cf.consumer === f.id), `Aresta sem CF: ${dep} -> ${f.id}`);
  }
}
assert.deepEqual([...coveredRules].sort(), Array.from({ length: 13 }, (_, i) => `R${String(i + 1).padStart(2, '0')}`));
const crossIds = new Set();
for (const cf of state.crossFeature) {
  assert.ok(!crossIds.has(cf.id), `CF duplicado: ${cf.id}`);
  crossIds.add(cf.id);
  const f = byId.get(cf.consumer);
  assert.ok(f?.dependsOn.includes(cf.provider), `CF sem aresta: ${cf.id}`);
  assert.ok(f.criteria.some(c => c.id === cf.criterion), `CF sem AC consumidor: ${cf.id}`);
  assert.ok(prd.includes(`| ${cf.id} |`), `${cf.id} ausente no PRD`);
  assert.ok(read(f.contract).includes(`| ${cf.id} |`), `${cf.id} ausente no contrato`);
}
assert.ok(state.parallelWave.features.length >= 2);
for (const id of state.parallelWave.features) {
  assert.equal(byId.get(id).wave, state.parallelWave.wave);
  assert.ok(!byId.get(id).dependsOn.some(d => state.parallelWave.features.includes(d)));
}
assert.deepEqual(state.parallelWave.pullRequests, []);

const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', 'test-results'].includes(entry.name)) continue;
    const p = resolve(dir, entry.name);
    if (entry.isDirectory()) walk(p); else files.push(p);
  }
}
walk(root);
let links = 0;
for (const file of files.filter(f => f.endsWith('.md'))) {
  const body = readFileSync(file, 'utf8');
  for (const match of body.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const url = match[1].split('#')[0];
    if (!url || /^(https?:|mailto:)/.test(url)) continue;
    const target = resolve(dirname(file), url);
    assert.ok(!relative(root, target).startsWith(`..${sep}`), `Link fora do projeto: ${url}`);
    assert.ok(existsSync(target), `Link quebrado em ${relative(root, file)}: ${url}`);
    links++;
  }
}
for (const file of files.filter(f => f.endsWith('.mjs'))) {
  const checked = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  assert.equal(checked.status, 0, checked.stderr);
}
assert.equal(existsSync('.env'), false, '.env não é necessário nesta fase; manter segredos fora da imagem');
console.log(JSON.stringify({ scope: 'planning_only', features: ids.size, criteria: criteria.size,
  rules: coveredRules.size, dependencies: edges, crossFeatureCriteria: crossIds.size,
  localLinksChecked: links, productApproved: false, result: 'PASS' }, null, 2));
