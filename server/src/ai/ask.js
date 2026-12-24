import { Ball } from '../models.js';
import { scoreboardFrom } from '../scoreboard.js';
import { generate } from '../llm.js';

// Build a factual snapshot from stored data. The LLM may only reformat these numbers.
export async function buildMatchFacts(matchId) {
  const balls = await Ball.find({ matchId }).lean();
  const sb = scoreboardFrom(balls);

  const batters = new Map(); // name -> {runs, balls}
  const bowlers = new Map(); // name -> {wickets, runsConceded, legalBalls}
  for (const b of balls) {
    if (b.batter) {
      const e = batters.get(b.batter) ?? { runs: 0, balls: 0 };
      e.runs += b.runs ?? 0;
      if (b.legal) e.balls += 1;
      batters.set(b.batter, e);
    }
    if (b.bowler) {
      const e = bowlers.get(b.bowler) ?? { wickets: 0, runsConceded: 0, legalBalls: 0 };
      e.runsConceded += b.runs ?? 0;
      if (b.wicket) e.wickets += 1;
      if (b.legal) e.legalBalls += 1;
      bowlers.set(b.bowler, e);
    }
  }
  const topBatters = [...batters.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.runs - a.runs).slice(0, 5);
  const topBowlers = [...bowlers.entries()]
    .map(([name, v]) => ({ name, overs: `${Math.floor(v.legalBalls/6)}.${v.legalBalls%6}`, ...v }))
    .sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded).slice(0, 5);

  return {
    scoreboard: sb,
    totalBalls: balls.length,
    topBatters,
    topBowlers,
    recent: balls.slice(-6).map(b => ({ over: `${b.over}.${b.ballInOver}`, batter: b.batter, bowler: b.bowler, runs: b.runs, wicket: b.wicket, legal: b.legal })),
  };
}

const REFUSAL = "I can only answer from this match's live data. I don't have that.";

export async function askMatch(matchId, question) {
  const facts = await buildMatchFacts(matchId);
  if (facts.totalBalls === 0) return { answer: "No balls have been bowled yet.", grounded: true };

  const system = `You answer questions about one live cricket match. You will receive a JSON block of facts and a question.
Rules:
- Use ONLY the numbers and names from the facts block.
- Never invent players, scores, overs, or history.
- If the facts don't contain the answer, reply exactly: "${REFUSAL}"
- Keep the answer to one or two short sentences.`;

  const user = `FACTS:\n${JSON.stringify(facts)}\n\nQUESTION: ${question}`;
  const answer = await generate({ system, user, temperature: 0.2, maxTokens: 160 });
  if (!answer) return { answer: localAnswer(facts, question), grounded: true };
  return { answer: answer.trim(), grounded: !answer.includes(REFUSAL) };
}

// No-LLM fallback: handle a handful of common questions deterministically.
function localAnswer(facts, q) {
  const t = q.toLowerCase();
  if (/top scorer|highest scor|most runs/.test(t)) {
    const b = facts.topBatters[0];
    return b ? `${b.name} is the top scorer with ${b.runs} off ${b.balls}.` : REFUSAL;
  }
  if (/top bowler|most wicket|best bowler/.test(t)) {
    const b = facts.topBowlers[0];
    return b ? `${b.name} leads with ${b.wickets}/${b.runsConceded} in ${b.overs} overs.` : REFUSAL;
  }
  if (/score|total|how many runs/.test(t)) {
    const s = facts.scoreboard[1];
    return `Innings 1: ${s.runs}/${s.wickets} in ${s.overs} overs (RR ${s.runRate}).`;
  }
  return REFUSAL;
}
