# AuthLab — Authentication Playground

AuthLab is a full-stack learning project that demonstrates two common authentication approaches in a React application: **server-side sessions** and **JSON Web Tokens (JWT)**.

The frontend is built with React and Vite. The backend uses Node.js, Express, MongoDB, Mongoose, bcrypt, express-session, connect-mongo, and jsonwebtoken.

> **Project status:** Authentication works in local development. Production deployment is the next milestone.

## Features

- User registration and login
- Password hashing with bcryptjs (12 salt rounds)
- Session-based authentication with MongoDB-backed sessions
- JWT-based authentication with signed, expiring tokens
- Protected current-user endpoints for both authentication methods
- Session persistence across page refreshes
- Logout for both authentication methods
- React dashboard showing the authenticated user
- Environment-based API URL, CORS origin, and production cookie settings

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 6, CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose |
| Password security | bcryptjs |
| Session authentication | express-session, connect-mongo |
| Token authentication | jsonwebtoken |
| API communication | Fetch API, JSON, CORS |

## Project structure

```text
authlab/
├── index.html
├── package.json
├── package-lock.json
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    └── backend/
        ├── .env.example
        ├── package.json
        ├── package-lock.json
        ├── server.js
        ├── config/
        │   └── db.js
        ├── models/
        │   └── User.js
        └── routes/
            ├── authMiddleware.js
            ├── authRoutes.js
            └── tokenRoutes.js
```

## Run locally

You need Node.js and npm, plus a MongoDB Atlas database (or a compatible MongoDB instance).

### 1. Clone and install the frontend

```bash
git clone https://github.com/Khanjan2805/authlab.git
cd authlab
npm install
```

### 2. Configure the backend

In PowerShell:

```powershell
Copy-Item src/backend/.env.example src/backend/.env
```

Edit `src/backend/.env` and set real values for:

- `MONGO_URI`: your MongoDB connection string, using the `authlab` database
- `SESSION_SECRET`: a long, random secret used by express-session
- `JWT_SECRET`: a different long, random secret used to sign JWTs
- `PORT`: local backend port (defaults to 5000)
- `CLIENT_ORIGIN`: local frontend origin (defaults to `http://localhost:5173`)

Never commit the real `.env` file or publish database credentials and signing secrets.

Install backend dependencies:

```bash
cd src/backend
npm install
```

### 3. Start the backend

From `src/backend`:

```bash
npm run dev
```

The API runs on `http://localhost:5000`.

### 4. Start the frontend

Open a second terminal at the repository root:

```bash
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

## API endpoints

### Session authentication

Base path: `/api/auth`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/register` | Create a user account |
| POST | `/login` | Verify credentials and create a server session |
| GET | `/me` | Return the current session user |
| POST | `/logout` | Destroy the server session and clear its cookie |

Session requests from the browser must include credentials so the session cookie is sent and accepted.

### JWT authentication

Base path: `/api/token`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/register` | Create a user account |
| POST | `/login` | Verify credentials and return a signed JWT |
| GET | `/me` | Validate the bearer token and return the current user |

For the protected JWT endpoint, send:

```http
Authorization: Bearer <your-jwt>
```

Both authentication methods use the same MongoDB `users` collection.

## Authentication flow

### Session-based

1. The client submits email and password.
2. The backend checks the password against the stored bcrypt hash.
3. Express creates a session and stores its data in MongoDB.
4. The browser receives an HttpOnly session cookie.
5. The browser sends the cookie with later requests to `/api/auth/me`.
6. Logout destroys the server-side session.

### JWT-based

1. The client submits email and password.
2. The backend verifies the password hash.
3. The backend signs a JWT with a one-hour expiry.
4. The client sends the token as a Bearer token to protected endpoints.
5. The backend verifies the signature and expiry before returning user data.

## Deploy on Render

The repository includes a `render.yaml` Blueprint for a single-service deployment. Render builds the Vite frontend and starts the Express server, which serves both the frontend and API from the same origin. MongoDB Atlas remains the persistent database.

### Create the service

1. Sign in to Render and choose **New → Blueprint**.
2. Connect the GitHub repository `Khanjan2805/authlab`.
3. Select the `main` branch and allow Render to read `render.yaml`.
4. Review the service named `authlab` and create it.
5. In the Render service environment settings, add `MONGO_URI` with your MongoDB Atlas connection string. Keep the database username/password private. The Blueprint generates independent `SESSION_SECRET` and `JWT_SECRET` values.
6. Confirm that MongoDB Atlas Network Access allows the Render service to connect. For a quick learning deployment, a broad allowlist may work, but a restricted network policy is preferable where supported.
7. Wait for the first deployment to finish. The `/health` endpoint should return JSON with `status: "ok"`.

The Blueprint sets `NODE_ENV=production`, builds the React app and serves it from the Express service. The frontend uses the same-origin `/api` path in production, so no separate frontend API host is required. Production session cookies are HttpOnly, Secure, and SameSite=Lax.

### Build and start commands

- Build: `npm install && npm --prefix src/backend install && npm run build`
- Start: `npm --prefix src/backend start`
- Health check: `/health`

For local development, the frontend defaults to `http://localhost:5000/api`; the backend remains at `http://localhost:5000` and Vite runs at `http://localhost:5173`.

## Security notes and learning scope

- Passwords are hashed before storage; plain-text passwords are never stored by this application.
- Session cookies are HttpOnly. In production they use Secure and SameSite=None so a separately hosted frontend can send them cross-site over HTTPS.
- Keep `MONGO_URI`, `SESSION_SECRET`, and `JWT_SECRET` in private environment settings only.
- The learning frontend currently stores JWTs in browser localStorage. This is convenient for demonstrating bearer tokens, but it increases exposure if an application has an XSS vulnerability. Production authentication should use a carefully designed token-storage strategy, robust XSS defenses, HTTPS, rate limiting, validation, and other security controls.
- This project is an educational authentication demonstration, not a security-audited identity provider.

## Useful checks

- Backend health endpoint: `GET /health`
- Backend root endpoint: `GET /`
- Frontend production build: `npm run build` from the repository root

## License

No license has been added yet. All rights remain with the project author unless a license is explicitly added.
