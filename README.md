# Clicker

## Docker

Run everything with:
`docker compose up`

Services:

- App: `http://localhost:3010`
- PostgreSQL: `localhost:55432`

The app container is built on Alpine Linux via [Dockerfile](/Users/ihojae/My-Projects/Clicker/Dockerfile).

## Local setup

1. Start PostgreSQL:
   `docker compose up -d postgres`
2. Fill social login credentials in `server/.env`.
3. Start the server:
   `cd server && npm install && npm start`
4. Start the client:
   `cd client && npm install && npm run dev`

## OAuth callback URLs

Docker deployment:

- Google: `http://localhost:3010/api/auth/google/callback`
- GitHub: `http://localhost:3010/api/auth/github/callback`

Local Vite dev:

- Google: `http://localhost:5173/api/auth/google/callback`
- GitHub: `http://localhost:5173/api/auth/github/callback`

## Notes

- Game saves are stored locally and synced to PostgreSQL after login.
- If both local and cloud saves exist, the newer `lastActiveAt` wins.
- The bundled PostgreSQL container is exposed on `localhost:55432`.
- In Docker deployment, the frontend and backend are served together on `3010`, so a separate public `8090` API port is not required.
