# Glow Beauty Salon Booking Frontend

React 19 + Vite customer booking website for the full stack Glow Beauty Salon system. The complete setup, API, environment, deployment, and admin handoff guide is in the [backend repository README](https://github.com/zarlalaYousafzai510/glow-salon-api#readme).

## Live website and API

- Website: https://glow-beauty-salon-booking.vercel.app/
- API: https://glow-salon-api.wasmer.app/api
- Backend source and full system documentation: https://github.com/zarlalaYousafzai510/glow-salon-api

## Local frontend setup

Requirements: Node.js 20.19+ or 22.12+ and npm. Start the Laravel API locally first (see the backend README), then:

```bash
npm install
```

Create `.env.local`:

```dotenv
VITE_API_URL=http://127.0.0.1:8000/api
```

Start the dev server:

```bash
npm run dev
```

Open the address Vite prints, usually `http://localhost:5173`. To create an optimized production bundle, run `npm run build`.

The live build uses the Wasmer API URL configured in `src/api.js`; `VITE_API_URL` is used for local development.
