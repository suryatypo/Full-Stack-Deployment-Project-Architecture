# Northstar Market

A full-stack e-commerce capstone built with React, Vite, React Router, Express, and PostgreSQL.

## Live demo

[View the hosted Northstar Market on Render](https://full-stack-deployment-project-dab7.onrender.com/)

## Run locally

```bash
npm install
npm run dev
```

The frontend runs on Vite's port (normally 5173) and proxies `/api` to Express on port 3001.

## Production

```bash
npm run build
npm start
```

Express serves the built frontend and API from one process. Set `DATABASE_URL` to a PostgreSQL connection string for persistent orders. Without it, orders are stored in memory for local development.

## Deploy to Render

1. Push the project to GitHub.
2. Create a new Blueprint on Render and select this repository.
3. Render reads `render.yaml`, provisions PostgreSQL, builds the Vite app, and starts Express.
4. Open the generated public URL.

The project also supports standard Node hosting. Ensure `npm run build` runs before `npm start`.

## Fake payment gateway

Checkout uses `POST /api/payments/fake`. It is a simulated gateway for demos only and does not process real money.

- Success card: `4242 4242 4242 4242`
- Declined card: any card beginning with `4000`
- Use any future expiry and any 3–4 digit CVV.
