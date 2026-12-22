import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreboardFrom } from '../src/scoreboard.js';

test('legal balls only advance overs; extras add runs but not balls', () => {
  const sb = scoreboardFrom([
    { innings: 1, legal: true, runs: 1, wicket: false },
    { innings: 1, legal: false, runs: 1, wicket: false }, // wide
    { innings: 1, legal: true, runs: 4, wicket: false },
    { innings: 1, legal: true, runs: 0, wicket: true },
  ]);
  assert.equal(sb[1].runs, 6);
  assert.equal(sb[1].wickets, 1);
  assert.equal(sb[1].legalBalls, 3);
  assert.equal(sb[1].overs, '0.3');
});

test('run rate is per legal over', () => {
  const balls = Array.from({ length: 12 }, () => ({ innings: 1, legal: true, runs: 1, wicket: false }));
  const sb = scoreboardFrom(balls);
  assert.equal(sb[1].overs, '2.0');
  assert.equal(sb[1].runRate, 6);
});
