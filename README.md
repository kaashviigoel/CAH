# Afterdark

An adults-only multiplayer party card game for friends. Create a room, share its link or code, and play prompt rounds with private hands, anonymous answers, and a rotating judge.

Afterdark is an independent party-game prototype and is not affiliated with Cards Against Humanity or its publisher.

## Features

- Private rooms with shareable invite links and short room codes
- Player names entered by the people joining the room
- Six unique answer cards in each player's hand
- Anonymous answers shown to the judge after everyone has submitted
- A new judge each round: the previous round's winner
- The played card is replaced in the next round
- 3, 5, 8, or 10 round games, with a ranked final scoreboard and tie handling
- Rematches with the same players; the player who restarts becomes the first judge
- 80 prompts and 412 distinct answer cards
- Room state shared through Upstash Redis and expired after 24 hours

The card content is intended for adults (18+).

## How a game works

1. A player creates a room, chooses the round count, and shares the room link or code.
2. Friends join the lobby with their own names.
3. The judge starts the game. Everyone else privately chooses one card from their hand.
4. Once all answers are in, the judge sees the cards without player names and picks a favorite.
5. The winner earns a point and becomes the judge for the next round. A played card is replaced for the player who submitted it.
6. At the end, the game shows the winner, any co-winners, and everyone's scores. Anyone can start a rematch with the same crew.

## Tech stack

- React and Vite for the browser client
- Vercel Functions for the room API (`api/game.js`)
- Upstash Redis for shared room state
- Vercel for hosting and deployment

## Run locally

You need Node.js, a Vercel account, and an Upstash Redis database. The Vite-only `npm run dev` command serves the frontend but does not run the room API; use the Vercel development server for a complete local game.

```sh
npm install
npx vercel login
npx vercel link
npx vercel env pull .env.local
npx vercel dev
```

If this project is already linked and its environment variables are available locally, start at `npx vercel dev`. The generated `.env.local` file contains secrets and is ignored by Git.

The API uses these Upstash Redis variables (the Upstash SDK accepts either naming pair):

| Preferred | Vercel KV alias |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | `KV_REST_API_URL` |
| `UPSTASH_REDIS_REST_TOKEN` | `KV_REST_API_TOKEN` |

Set the variables in the Vercel project or your local `.env.local`. Never commit their values.

## Useful commands

```sh
npm run dev       # Vite frontend only; the room API is not included
npx vercel dev    # Full local app, including /api/game
npm run build     # Build the production frontend into dist/
npm run preview   # Preview the built frontend locally
npx vercel --prod # Deploy to the linked Vercel project
```

## API overview

The client sends JSON `POST` requests to `/api/game`. The `action` field selects the operation:

| Action | Purpose |
| --- | --- |
| `create` | Create a room and receive its code and player token |
| `join` | Join an open lobby with a name and room code |
| `state` | Fetch the current room state for one player |
| `start` | Start the first round from the lobby |
| `submit` | Lock a card from the player's hand |
| `pick` | Have the judge select the winning anonymous answer |
| `next` | Reveal the winner and begin the next round or finish the game |
| `restart` | Reset scores and return the same crew to a fresh lobby |

## Project layout

```text
api/
  deck.js       Prompts and answer cards
  game.js       Room, round, scoring, and rematch API
src/
  main.jsx      React app and game screens
  styles.css    Main visual styles
  rounds.css    Round selector and final scoreboard styles
index.html      Vite entry point
```
