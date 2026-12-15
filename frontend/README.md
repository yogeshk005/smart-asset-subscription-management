# PayAssured frontend

The React and TypeScript client for PayAssured is served locally with Vite.

```powershell
cd C:\payassured\frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

Set `VITE_API_URL` in `.env.local` when the API is not running at `http://localhost:8000`. See the repository [README](../README.md) for database, backend, and full-stack setup instructions.

Run `npm run lint` and `npm run build` to validate the frontend.
