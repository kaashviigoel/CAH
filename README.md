# Afterdark

An adults-only multiplayer party card game with private hands, anonymous submissions, rotating judges, and room codes for friends.

## Run locally

```sh
npm install
npm run dev
```

The room API uses Upstash Redis. Configure the Upstash REST environment variables before running the serverless API locally or deploying it.

## Deploy

The project is built with Vite and deployed on Vercel. The `api/` directory contains the room and round endpoints; shared room state is stored in Upstash Redis.
