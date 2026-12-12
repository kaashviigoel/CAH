import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './rounds.css';

const api = async (payload) => {
  const response = await fetch('/api/game', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
};

function App() {
  const query = new URLSearchParams(location.search);
  const version = useRef(-1);
  const canResume = query.get('play') === '1' && sessionStorage.getItem('afterdark-token');
  const [page, setPage] = useState(canResume ? 'room' : query.get('room') ? 'join' : 'home');
  const [name, setName] = useState(sessionStorage.getItem('afterdark-name') || '');
  const [rounds, setRounds] = useState(5);
  const [code, setCode] = useState(query.get('room') || '');
  const [token, setToken] = useState(sessionStorage.getItem('afterdark-token') || '');
  const [room, setRoom] = useState(null);
  const [error, setError] = useState('');

  const acceptRoom = (nextRoom) => {
    if (nextRoom.version !== version.current) {
      version.current = nextRoom.version;
      setRoom(nextRoom);
    }
  };

  const refresh = async () => {
    if (!code || !token) return;
    try {
      acceptRoom(await api({ action: 'state', code, token }));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (page === 'room') refresh();
  }, [page, code, token]);

  useEffect(() => {
    if (page !== 'room') return;
    const interval = setInterval(refresh, 1600);
    return () => clearInterval(interval);
  }, [page, code, token]);

  const enterRoom = async (create) => {
    try {
      const result = create
        ? await api({ action: 'create', name, rounds })
        : await api({ action: 'join', code, name });
      setCode(result.code);
      setToken(result.token);
      sessionStorage.setItem('afterdark-name', name);
      sessionStorage.setItem('afterdark-token', result.token);
      version.current = -1;
      history.replaceState({}, '', `?room=${result.code}&play=1`);
      setPage('room');
    } catch (err) {
      setError(err.message);
    }
  };

  const call = (action, extra = {}) =>
    api({ action, code, token, ...extra })
      .then((result) => {
        acceptRoom(result);
        setError('');
      })
      .catch((err) => setError(err.message));

  if (page === 'home') {
    return (
      <main className="home">
        <nav><b>AFTER<span>DARK</span></b><button onClick={() => setPage('join')}>ENTER A ROOM</button></nav>
        <section className="hero">
          <small>A LATE-NIGHT VOTING GAME <i>18+</i></small>
          <h1>MAKE IT<br /><em>WEIRD.</em></h1>
          <p>Private hands. Rotating judges. Real rooms for real friends.</p>
          <button className="primary" onClick={() => setPage('setup')}>START A ROOM ✦</button>
        </section>
        <footer>PRIVATE HANDS <span>•</span> ANONYMOUS ANSWERS <span>•</span> ROTATING JUDGES</footer>
      </main>
    );
  }

  if (page === 'setup' || page === 'join') {
    const creating = page === 'setup';
    return (
      <main className="entry">
        <button className="close" onClick={() => setPage('home')}>×</button>
        <section>
          <b>AFTER<span>DARK</span></b>
          <small>{creating ? 'OPEN THE DOOR' : 'YOU’VE BEEN SUMMONED'}</small>
          <h2>{creating ? 'BUILD THE ROOM.' : 'ENTER THE ROOM.'}</h2>
          <label>WHAT DO OTHERS CALL YOU?<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label>
          {creating ? <>
            <label>HOW MANY ROUNDS?</label>
            <div className="rounds">{[3, 5, 8, 10].map((count) => <button className={rounds === count ? 'on' : ''} onClick={() => setRounds(count)} key={count}>{count}<small> ROUNDS</small></button>)}</div>
            <p className="selected">✓ {rounds} rounds selected</p>
          </> : <label>ROOM CODE<input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="FIVE LETTERS" /></label>}
          {error && <p className="error">{error}</p>}
          <button className="primary full" disabled={!name.trim() || (!creating && !code.trim())} onClick={() => enterRoom(creating)}>{creating ? 'CREATE THE ROOM' : 'JOIN THE ROOM'} ✦</button>
        </section>
      </main>
    );
  }

  if (!room) {
    return <main className="entry"><section><p>Connecting to room…</p>{error && <p className="error">{error}</p>}</section></main>;
  }

  if (room.phase === 'lobby') {
    const inviteLink = `${location.origin}${location.pathname}?room=${room.code}`;
    return (
      <main className="lobby">
        <nav><b>AFTER<span>DARK</span></b><small>ROOM {room.code}</small></nav>
        <section>
          <small>{room.rounds} ROUNDS · {room.players.length} PLAYERS</small>
          <h2>THE NIGHT IS<br /><em>YOUNG.</em></h2>
          <div className="share"><span>{inviteLink}</span><button onClick={() => navigator.clipboard?.writeText(inviteLink)}>COPY LINK</button></div>
          {room.players.map((player) => <div className="player" key={player.name}><b>{player.name[0]}</b><span><strong>{player.name}</strong><small>{player.host ? 'host · judge first' : 'ready'}</small></span><i /></div>)}
          {room.me.judge
            ? <button className="primary" disabled={room.players.length < 2} onClick={() => call('start')}>{room.players.length < 2 ? 'WAITING FOR A FRIEND' : 'START ROUND 1'} ✦</button>
            : <aside>The host starts when everyone is here.</aside>}
        </section>
      </main>
    );
  }

  if (room.phase === 'finished') {
    const standings = [...room.players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    const highScore = standings[0]?.score ?? 0;
    const winners = standings.filter((player) => player.score === highScore);
    const tied = winners.length > 1;
    return (
      <main className="final">
        <nav><b>AFTER<span>DARK</span></b><small>ROOM {room.code} · FINAL TALLY</small></nav>
        <section className="final-content">
          <small className="final-kicker">THAT’S A WRAP · {room.rounds} ROUNDS PLAYED</small>
          <div className="winner-stamp">{tied ? 'TIE GAME' : 'NIGHT CHAMPION'}</div>
          <h1>{tied ? <>A DEAD<br /><em>HEAT.</em></> : <><em>{winners[0].name}</em><br />TAKES IT.</>}</h1>
          <p className="winner-summary">{tied ? `${winners.map((player) => player.name).join(' & ')} share the win` : `${winners[0].name} takes the crown`} · {highScore} {highScore === 1 ? 'point' : 'points'}</p>
          <div className="scoreboard" aria-label="Final player scores">
            <div className="scoreboard-heading"><span>FINAL STANDINGS</span><span>ROUNDS WON</span></div>
            {standings.map((player, index) => (
              <div className={`score-row${player.score === highScore ? ' champion' : ''}`} key={`${player.name}-${index}`}>
                <span className="score-rank">{String(index + 1).padStart(2, '0')}</span>
                <span className="score-name">{player.name}{player.score === highScore && <i>{tied ? 'CO-WINNER' : 'WINNER'}</i>}</span>
                <strong className="score-value">{player.score}</strong>
              </div>
            ))}
          </div>
          <button className="primary final-home" onClick={() => call('restart')}>REMATCH WITH THIS CREW ✦</button>
          <button className="final-back" onClick={() => { setRoom(null); setPage('home'); }}>BACK TO AFTERDARK</button>
        </section>
      </main>
    );
  }

  return (
    <main className="game">
      <header><b>AFTER<span>DARK</span></b><small>ROUND <em>{room.round} / {room.rounds}</em> · JUDGE: {room.judge.toUpperCase()}</small><small className="red">♢ ANONYMOUS MODE</small></header>
      <section>
        <small>{room.me.judge ? 'YOU ARE THE JUDGE' : 'YOUR PRIVATE HAND'}</small>
        <article>
          <label>TONIGHT’S QUESTION</label>
          <h2>{room.prompt.split('______')[0]}<mark>__________</mark>{room.prompt.split('______')[1]}</h2>
          <footer>{room.me.judge ? 'WAITING FOR EVERYONE TO ANSWER' : 'PICK ONE. ONLY THAT CARD REPLACES NEXT ROUND.'}</footer>
        </article>
        {room.phase === 'answering' && room.me.judge
          ? <div className="locked"><h3>HOLD TIGHT.</h3><p>{room.players.filter((player) => player.answered).length} / {room.players.length - 1} answers are in.</p></div>
          : room.phase === 'answering' && room.me.submitted
            ? <div className="locked"><label>ANSWER LOCKED</label><h3>YOU’RE IN.</h3><p>{room.me.hand[0]}</p></div>
            : room.phase === 'answering'
              ? <div className="cards">{room.me.hand.map((card, index) => <button onClick={() => call('submit', { index })} key={index}>{card}<i>✦</i></button>)}</div>
              : room.phase === 'judging' && room.me.judge
                ? <div className="cards">{room.answers.map((answer) => <button onClick={() => call('pick', { card: answer.card })} key={answer.id}>{answer.card}<i>CHOOSE</i></button>)}</div>
                : room.phase === 'judging'
                  ? <div className="locked"><h3>THE JUDGE IS DECIDING.</h3></div>
                  : <div className="locked"><label>WINNER REVEALED</label><h3>{room.winner} WINS.</h3>{room.winner === room.me.name ? <button className="primary" onClick={() => call('next')}>START NEXT ROUND ✦</button> : <p>Waiting for {room.winner}…</p>}</div>}
        {error && <p className="error">{error}</p>}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
