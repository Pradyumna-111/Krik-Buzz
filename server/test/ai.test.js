import { test } from 'node:test';
import assert from 'node:assert/strict';

// Moderation local path blocks slurs/profanity without the LLM.
test('moderation blocks profanity locally', async () => {
  const { moderate } = await import('../src/ai/moderation.js');
  const v = await moderate('you are a bitch');
  assert.equal(v.blocked, true);
});

test('moderation passes clean text when no LLM key', async () => {
  const { moderate } = await import('../src/ai/moderation.js');
  const v = await moderate('what a cracking cover drive');
  assert.equal(v.blocked, false);
});
