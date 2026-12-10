import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const prompts = [
  'My new superpower is ______, but only on Tuesdays.',
  'The school talent show was cancelled after ______.',
  'In my backpack you will always find ______.',
  'The secret ingredient in Grandma’s cookies is ______.',
  'Mission control, we have a problem: ______ is in space.'
];
const answers = [
  'a disco-dancing dinosaur', '42 glittery pigeons', 'an aggressively polite robot',
  'tiny socks for every occasion', 'a marshmallow meteor', 'my pet rock’s podcast',
  'invisible confetti', 'a banana with big dreams', 'the world’s loudest whisper',
  'a wizard who only knows one spell'
];

function App() {
  const [prompt, setPrompt] = useState(0);
  const [hand, setHand] = useState(answers.slice(0, 6));
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(6);
  const [toast, setToast] = useState('Pick the funniest card in your hand!');
  const play = (card) => {
    setPicked(card); setScore(v => v + 1); setToast('✨ Legendary combo! +1 Giggle Point');
  };
  const nextRound = () => {
    setPrompt(v => (v + 1) % prompts.length);
    setHand(prev => prev.map((c, i) => answers[(answers.indexOf(c) + i + 3) % answers.length]));
    setPicked(null); setToast('Fresh prompt! Your turn to make it weird.');
  };
  return <main>
    <div className="sparkles">✦ ✧ ✦ ✧ ✦</div>
    <header>
      <div className="logo"><span>✹</span> PROMPT <b>PARTY!</b></div>
      <div className="room">ROOM <strong>FIZZ-POP</strong> <button onClick={() => setToast('Room code copied! (Pretend it did.)')}>⧉</button></div>
      <div className="score"><span>YOUR GIGGLES</span><strong>{score}</strong><i>★</i></div>
    </header>
    <section className="stage">
      <aside className="players"><p>PARTY PALS</p><div className="pal you"><span>😎</span><b>You</b><em>{score}</em></div><div className="pal"><span>🦄</span><b>Sprinkle</b><em>8</em></div><div className="pal"><span>👽</span><b>Zorp</b><em>7</em></div><div className="pal"><span>🤖</span><b>Beep</b><em>5</em></div><button className="invite" onClick={() => setToast('Invite link copied — bring more chaos!')}>+ Invite a pal</button></aside>
      <div className="center">
        <div className="round"><span>ROUND 4</span><div className="dots">● ● ○ ○ ○ ○ ○ ○</div><span>YOU’RE THE JUDGE</span></div>
        <div className="prompt-card"><div className="card-badge">SILLY SENTENCE</div><p>{prompts[prompt].split('______')[0]}<mark>{picked || '______'}</mark>{prompts[prompt].split('______')[1]}</p><div className="card-corner">☻</div></div>
        <div className="toast">{toast}</div>
        <button className="next" onClick={nextRound}>NEW PROMPT <span>✦</span></button>
      </div>
      <aside className="vibes"><p>VIBE METER</p><div className="meter"><div></div></div><strong>MAXIMUM GOOFY</strong><div className="tip"><span>💡</span><p><b>PRO PARTY TIP</b>There are no wrong answers. Only legendary ones.</p></div></aside>
    </section>
    <section className="hand"><div className="hand-title"><span>YOUR HAND</span><small>Choose one answer card to play</small></div><div className="cards">{hand.map((card, i) => <button key={i} onClick={() => play(card)} className={'answer-card c'+i+(picked === card ? ' selected' : '')}><span>{card}</span><i>✦</i></button>)}</div></section>
    <footer>FAMILY-FRIENDLY MAYHEM <span>•</span> MADE FOR GIGGLES <span>•</span> NO ACTUAL PIGEONS WERE GLITTERED</footer>
  </main>
}
createRoot(document.getElementById('root')).render(<App />);
