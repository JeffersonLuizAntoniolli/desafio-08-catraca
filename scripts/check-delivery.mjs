import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const state = JSON.parse(await readFile('project-state.json', 'utf8'));
const repository = 'JeffersonLuizAntoniolli/desafio-08-catraca';
const head = process.env.CATRACA_GIT_HEAD;
const history = new Map((process.env.CATRACA_GIT_HISTORY || '').trim().split('\n').map(line => {
  const [sha, date, tree, parents] = line.split('|');
  return [sha, { date, tree, parents: (parents || '').split(' ') }];
}));
async function github(path) {
  const response = await fetch(`https://api.github.com/repos/${repository}/${path}`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'catraca-delivery-gate' },
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(response.status, 200, `GitHub ${path}: HTTP ${response.status}`);
  return response.json();
}
try {
  assert.equal(state.publicationAuthorized, true);
  assert.equal(state.platformSubmissionAuthorized, false);
  assert.match(head || '', /^[a-f0-9]{40}$/);
  assert.ok(history.has(head), 'Histórico completo da main necessário');
  const main = await github('branches/main');
  assert.equal(main.commit.sha, head, 'O clone deve corresponder à main publicada');
  assert.equal(state.parallelWave.pullRequests.length, 2);
  const prs = [];
  for (const expected of state.parallelWave.pullRequests) {
    const pr = await github(`pulls/${expected.number}`);
    assert.equal(pr.html_url, expected.url);
    assert.equal(pr.merged, true);
    assert.equal(pr.base.ref, 'main');
    assert.equal(pr.head.ref, `feature/${expected.feature.toLowerCase()}`);
    assert.equal(pr.merge_commit_sha, expected.mergeCommit);
    assert.ok(pr.commits >= 2, 'PR precisa conter ao menos dois commits reais');
    assert.ok(history.has(pr.merge_commit_sha), 'Merge do PR deve pertencer à main');
    prs.push({ number: pr.number, url: pr.html_url, mergedAt: pr.merged_at, mergeCommit: pr.merge_commit_sha });
  }
  assert.equal(new Set(prs.map(pr => pr.number)).size, 2);
  const windows = state.parallelWave.implementations.map(item => {
    const first = history.get(item.initialCommit), last = history.get(item.implementationCommit);
    assert.ok(first && last, 'Commits originais precisam estar na main');
    for (const commit of [first, last]) {
      assert.ok(commit.parents[0] && history.has(commit.parents[0]));
      assert.notEqual(commit.tree, history.get(commit.parents[0]).tree, 'Commit vazio não comprova trabalho');
    }
    assert.equal(first.date, item.startedAt);
    assert.equal(last.date, item.finishedAt);
    return { start: Date.parse(first.date), end: Date.parse(last.date) };
  });
  assert.equal(windows.length, 2);
  assert.ok(windows[0].start < windows[1].end && windows[1].start < windows[0].end, 'Trabalho deve ter sobreposição temporal real');
  for (const feature of state.features) {
    assert.ok(feature.latestEvaluation, `${feature.id}: relatório ausente`);
    assert.ok((await readFile(feature.latestEvaluation, 'utf8')).includes(feature.evaluatedCommit));
    assert.ok(feature.id === 'F07' || feature.status === 'completed');
  }
  console.log(JSON.stringify({ step: 18, result: 'PASS', commit: head, repository, pullRequests: prs,
    overlapSeconds: (Math.min(...windows.map(w => w.end)) - Math.max(...windows.map(w => w.start))) / 1000,
    note: 'Main publicada, PRs e rastreabilidade verificados. Aprovação independente é registrada em relatório próprio.' }));
} catch (error) {
  console.error(`GATE DE ENTREGA BLOQUEADO: ${error.message}`);
  process.exitCode = 2;
}
