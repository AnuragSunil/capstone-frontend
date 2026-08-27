1 — Start MongoDB + the server
# terminal 1 — start the backend
cd backend
npm run dev

2 — Seed test data (one time)
# terminal 2
cd backend

4 — Generate a dev JWT
npx tsx src/scripts/generate-token.ts

5 — Test with Postman
Import postman_collection.json
Go to the collection → Variables tab
Paste your token into accessToken current value → Save
Every request in the collection now sends Authorization: Bearer <your-token> automatically