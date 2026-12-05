# AuthLab — React frontend prototype

This is the frontend-only first milestone for learning authentication.

## Requirements

- Node.js (LTS recommended)
- npm
- VS Code (recommended)

## Run locally

1. Extract this ZIP file.
2. Open the `auth-playground-frontend` folder in VS Code.
3. Open the VS Code terminal: **Terminal → New Terminal**.
4. Run:

   ```bash
   npm install
   npm run dev
   ```

5. Open the local URL printed by Vite, usually `http://localhost:5173`.

## What currently works

- Switch between Sign in and Create account views.
- Select Session-based or JWT mode.
- Enter form details and see basic frontend validation.
- Submit to display a simulated signed-in dashboard.
- Log out to return to the login screen.

## Important: not real authentication yet

This project does **not** connect to a backend or database. It does not verify a real password, hash passwords, create a server session, issue a JWT, or securely persist login state. The submit handler only simulates a successful response so that we can learn the React interface first.

Never use this frontend-only demo to protect real data. The next milestone is to create the Express backend and connect the forms to real registration/login APIs.

## Main files

- `src/main.jsx`: React entry point; mounts the App component.
- `src/App.jsx`: UI, form state, view switching and simulated login/logout.
- `src/index.css`: page layout, colors, typography and responsive styles.
- `index.html`: browser page into which React is mounted.
- `package.json`: dependencies and run/build scripts.
