import { Redis } from '@upstash/redis';
import { prompts, deck } from './deck.js';

const redis = Redis.fromEnv();
const key = (code) => `afterdark:${code}`;
const newToken = () => crypto.randomUUID();
const newCode = () => Math.random().toString(36).slice(2, 7).toUpperCase();
const shuffle = (items) => [...items].sort(() => Math.random() - 0.5);
const load = (code) => redis.get(key(code));
const save = (room) => {
  room.version = (room.version || 0) + 1;
  return redis.set(key(room.code), room, { ex: 86400 });
};

function view(room, token) {
  const me = room.players.find((player) => player.token === token);
  const submitted = Boolean(room.submissions?.[me?.token]);
  const result = {
    version: room.version || 0,
    code: room.code,
    rounds: room.rounds,
    round: room.round,
    phase: room.phase,
    prompt: room.prompt,
    judge: room.players.find((player) => player.token === room.judgeToken)?.name,
    players: room.players.map((player) => ({
      name: player.name,
      score: player.score,
      host: player.token === room.judgeToken,
      answered: Boolean(room.submissions?.[player.token]),
    })),
    me: me && {
      name: me.name,
      hand: submitted ? [`✓ LOCKED IN: ${room.submissions[me.token]}`] : me.hand,
      judge: me.token === room.judgeToken,
      submitted,
    },
  };

  if (room.phase === 'judging' && me?.token === room.judgeToken) {
    const order = room.answerOrder?.length ? room.answerOrder : Object.keys(room.submissions || {});
    result.answers = order.map((id) => ({ id, card: room.submissions[id] }));
  }
  if (room.phase === 'reveal') {
    result.winner = room.players.find((player) => player.token === room.winnerToken)?.name;
  }
  return result;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

    if (body.action === 'create') {
      const code = newCode();
      const player = { token: newToken(), name: body.name.slice(0, 18), score: 0, hand: [] };
      const room = {
        code,
        version: 0,
        rounds: Number(body.rounds) || 5,
        round: 0,
        phase: 'lobby',
        players: [player],
        judgeToken: player.token,
        prompt: null,
        submissions: {},
        answerOrder: [],
      };
      await save(room);
      return res.json({ code, token: player.token });
    }

    const room = await load(body.code);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    if (body.action === 'join') {
      if (room.phase !== 'lobby') return res.status(409).json({ error: 'This game has already started' });
      const player = { token: newToken(), name: body.name.slice(0, 18), score: 0, hand: [] };
      room.players.push(player);
      await save(room);
      return res.json({ code: room.code, token: player.token });
    }

    const me = room.players.find((player) => player.token === body.token);
    if (!me) return res.status(403).json({ error: 'Player not found' });
    if (body.action === 'state') return res.json(view(room, body.token));

    if (body.action === 'start') {
      if (me.token !== room.judgeToken) return res.status(403).json({ error: 'Only the host starts' });
      room.round = 1;
      room.phase = 'answering';
      room.prompt = shuffle(prompts)[0];
      const pool = shuffle(deck);
      room.players.forEach((player, index) => { player.hand = pool.slice(index * 6, index * 6 + 6); });
      room.submissions = {};
      room.answerOrder = [];
      await save(room);
      return res.json(view(room, body.token));
    }

    if (body.action === 'submit') {
      if (me.token === room.judgeToken || room.phase !== 'answering' || room.submissions[me.token]) {
        return res.status(409).json({ error: 'Your answer is already locked' });
      }
      const card = me.hand[body.index];
      if (!card) return res.status(400).json({ error: 'Card unavailable' });
      room.submissions[me.token] = card;
      if (Object.keys(room.submissions).length === room.players.length - 1) {
        room.phase = 'judging';
        room.answerOrder = shuffle(Object.keys(room.submissions));
      }
      await save(room);
      return res.json(view(room, body.token));
    }

    if (body.action === 'pick') {
      if (me.token !== room.judgeToken || room.phase !== 'judging') {
        return res.status(403).json({ error: 'Only the judge picks' });
      }
      const winner = Object.entries(room.submissions).find(([, card]) => card === body.card)?.[0];
      if (!winner) return res.status(400).json({ error: 'Answer unavailable' });
      room.winnerToken = winner;
      room.players.find((player) => player.token === winner).score++;
      room.phase = 'reveal';
      await save(room);
      return res.json(view(room, body.token));
    }

    if (body.action === 'next') {
      if (me.token !== room.winnerToken || room.phase !== 'reveal') {
        return res.status(403).json({ error: 'The winner starts the next round' });
      }
      if (room.round >= room.rounds) {
        room.phase = 'finished';
        await save(room);
        return res.json(view(room, body.token));
      }
      room.round++;
      room.judgeToken = room.winnerToken;
      room.prompt = shuffle(prompts)[0];
      room.players.forEach((player) => {
        if (player.token !== room.judgeToken && room.submissions[player.token]) {
          player.hand = player.hand.filter((card) => card !== room.submissions[player.token]);
          player.hand.push(shuffle(deck.filter((card) => !player.hand.includes(card)))[0]);
        }
      });
      room.submissions = {};
      room.answerOrder = [];
      room.phase = 'answering';
      await save(room);
      return res.json(view(room, body.token));
    }

    if (body.action === 'restart') {
      if (room.phase !== 'finished') return res.status(409).json({ error: 'The game is not finished yet' });
      room.round = 0;
      room.phase = 'lobby';
      room.judgeToken = me.token;
      room.prompt = null;
      room.winnerToken = null;
      room.players.forEach((player) => { player.score = 0; player.hand = []; });
      room.submissions = {};
      room.answerOrder = [];
      await save(room);
      return res.json(view(room, body.token));
    }

    return res.status(400).json({ error: 'Unknown action' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Game server error' });
  }
}
