# Gatehouse

A sign-up, sign-in and sign-out system with a protected dashboard. The pages are plain HTML, CSS and JavaScript. The security decisions are made on the server with Node.js, Express and SQLite.

Part of the OASIS INFOBYTE Web Development Level 2 internship (OIBSIP).

## Overview

Visitors register with a name, email and password, sign in, see a dashboard with their own details, and sign out. The dashboard is guarded by the server: its HTML is not sent without a valid session. Sessions are stored in SQLite, so users stay signed in across reloads and server restarts until the session expires.

## Architecture

```
Browser (HTML, CSS, JavaScript, fetch)
   |
   |  HTTP and an HttpOnly session cookie
   v
Express app (backend/src/app.js)
   security headers, static public pages
   JSON-only and same-origin checks
   session middleware  <-->  sessions table
   rate limiter
   routes -> controller -> service -> repository -> SQLite
   authentication middleware (requireAuth, requireAuthPage)
```

Frontend, then the Express API, then the authentication middleware, then the database.

- Routes map URLs to controllers and choose the middleware that runs first.
- Controllers read the request, call the service and decide the response.
- The service holds the account rules (register, check credentials) and knows nothing about HTTP.
- The repository contains all SQL, always with `?` placeholders.
- Middleware holds the checks that run before the handlers.
- Express serves the frontend itself. Pages and API share one address, so the session cookie works without CORS settings and the server can guard the dashboard page.

## Features

- Registration with full name, email, password and confirmation
- Sign in, sign out and `GET /api/auth/me`
- Dashboard with name, email, member-since date and a sign-out button, for signed-in users only
- Validation in the browser and again on the server
- Loading states, success and error messages, expired session handling, lost connection handling
- Password rules: at least 8 characters, at least one number, at most 72 bytes (the limit bcrypt can use)
- Duplicate emails are refused, whatever the letter case
- Sessions in SQLite, extended by activity, ended after a period of inactivity

## Technologies

| Part | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, vanilla JavaScript (`fetch`) |
| Backend | Node.js 22.13 or newer, Express 5 |
| Database | SQLite through the built-in `node:sqlite` module |
| Passwords | bcrypt |
| Sessions | `express-session` with a SQLite session store in `backend/src/db/` |

Only three packages are installed: `express`, `express-session` and `bcrypt`. Environment loading, the session store, the rate limiter and the security headers are small modules in this project.

`node:sqlite` needs no compiling, but it requires Node.js 22.13 or newer and Node prints an experimental warning at start. All database code is in `backend/src/db/` and `backend/src/repositories/`, so moving to another SQLite library means changing only those files.

## Folder structure

```
WebDev-L2-AuthenticationSystem/
  frontend/
    public/
      login.html
      register.html
      favicon.svg
      css/styles.css
      js/
        api.js
        validation.js
        ui.js
        login.js
        register.js
        dashboard.js
    protected/
      dashboard.html
  backend/
    package.json
    src/
      server.js
      app.js
      config/env.js
      db/
      repositories/
      services/
      controllers/
      routes/
      middleware/
      utils/
    tests/
  database/
    migrations/
    data/
  docs/
    screenshots/
  .env.example
  .gitignore
  README.md
```

The dashboard is in `frontend/protected/`, outside the public folder. The static file server only serves `frontend/public/`, so the dashboard can only be reached through the guarded `/dashboard` route.

## Installation requirements

- Node.js 22.13 or newer (`node --version`)
- npm, which comes with Node.js
- No separate database server

## Backend setup

```bash
cd backend
npm install
```

## Frontend setup

There is nothing to install or build. Express serves the files in `frontend/`. Do not open the HTML files directly or use a separate live-reload server: the pages need the API, and the session cookie only works when pages and API share one address.

## Environment variables

Copy the example file into the project folder (next to `README.md`, not into `backend/`):

```bash
cp .env.example .env
```

Generate a secret and set it as `SESSION_SECRET` in `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The server will not start if `SESSION_SECRET` is missing or shorter than 32 characters.

| Variable | Default | Meaning |
| --- | --- | --- |
| `SESSION_SECRET` | none | Signs the session cookie. At least 32 random characters. Never commit it. |
| `NODE_ENV` | `development` | Use `production` when deployed. Turns on secure cookies and HSTS. |
| `PORT` | `3000` | Port to listen on |
| `SESSION_NAME` | `gatehouse.sid` | Name of the session cookie |
| `SESSION_MAX_AGE_MINUTES` | `60` | Idle time before a session expires; each request extends it |
| `COOKIE_SECURE` | true in production, otherwise false | Send the cookie only over HTTPS |
| `COOKIE_SAMESITE` | `lax` | `lax` or `strict` (`none` needs `COOKIE_SECURE=true`) |
| `TRUST_PROXY` | `0` | Number of reverse proxies in front of the app |
| `BCRYPT_ROUNDS` | `12` | bcrypt cost; higher is slower and safer |
| `DATABASE_PATH` | `database/data/auth.sqlite` | SQLite file, relative to the project folder |
| `LOGIN_MAX_FAILED_ATTEMPTS` | `5` | Failed sign-ins allowed per email and IP in the window |
| `LOGIN_LOCKOUT_MINUTES` | `15` | Length of that window |

## Database initialisation

The tables are created from the SQL files in `database/migrations/`. The server applies missing migrations every time it starts, and they can also be run on their own:

```bash
cd backend
npm run db:init
```

Each migration runs once, inside a transaction, and is recorded in a `schema_migrations` table, so running it again does nothing.

`users` table:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | INTEGER | Primary key |
| `full_name` | TEXT | Required |
| `email` | TEXT | Required, unique, compared without regard to letter case |
| `password` | TEXT | The bcrypt hash, never the plain password |
| `created_at` | TEXT | Set automatically (UTC) |
| `updated_at` | TEXT | Set automatically and refreshed by a trigger |

The `sessions` table (`sid`, `data`, `expires_at`) belongs to the session store.

## How to run

```bash
cd backend
npm start
```

Open http://localhost:3000. `npm run dev` restarts the server when files change.

## API

All bodies are JSON. Every `POST` must be sent with `Content-Type: application/json`. Responses are never cached.

### POST /api/auth/register

```json
{
  "fullName": "Ada Lovelace",
  "email": "ada@example.com",
  "password": "analytical1",
  "confirmPassword": "analytical1"
}
```

| Status | Meaning |
| --- | --- |
| 201 | Account created. The user is not signed in yet. Body: `{ "message", "user": { "id", "fullName", "email", "createdAt" } }` |
| 400 | Validation failed. Body: `{ "message", "errors": { "email": "..." } }` |
| 409 | Email already registered. Same body shape as 400 |
| 429 | Too many sign-up attempts from this address |

### POST /api/auth/login

```json
{ "email": "ada@example.com", "password": "analytical1" }
```

| Status | Meaning |
| --- | --- |
| 200 | Signed in, session cookie set. Body: `{ "message", "user": { ... } }` |
| 400 | Email or password missing |
| 401 | Wrong email or wrong password, with the same message for both: `Incorrect email or password.` |
| 429 | Too many failed attempts. A `Retry-After` header is included |

### POST /api/auth/logout

Send `{}`. Always answers 200. The session is deleted on the server and the cookie is cleared. Calling it while signed out does no harm.

### GET /api/auth/me

| Status | Meaning |
| --- | --- |
| 200 | Signed in. Body: `{ "user": { "id", "fullName", "email", "createdAt" } }` |
| 401 | No session, or it expired. Body: `{ "message", "code": "UNAUTHENTICATED" }` |

### Other responses

| Status | When |
| --- | --- |
| 400 | The body is not valid JSON |
| 403 | The request came from another site |
| 413 | The body is larger than 10 KB |
| 415 | A `POST` was not sent as JSON |
| 500 | Server error. The body is always `{ "message": "Something went wrong on our side. Please try again." }`; details go to the server log |

### Pages

| Address | Behaviour |
| --- | --- |
| `/` | Redirects to `/dashboard` when signed in, otherwise to `/login.html` |
| `/login.html`, `/register.html` | Public |
| `/dashboard` | The dashboard when signed in, otherwise a redirect to `/login.html?reason=signin` |
| `/dashboard.html` | Does not exist (404) |

## Security

- Passwords are hashed with bcrypt, with a random salt for each one. Plain passwords are never stored, logged or returned.
- The server validates every field again. The browser checks are for convenience only.
- Wrong email and wrong password give the same answer. For an unknown email the server still runs a password check against a throwaway hash, so the response time does not give the account away.
- The session cookie holds only a random, signed ID. It is `HttpOnly`, `SameSite=Lax` by default and `Secure` in production.
- A new session ID is created at every sign-in, which prevents session fixation.
- Logout deletes the session row on the server, so a copied cookie stops working.
- Sessions expire after a period of inactivity, and expired sessions are never accepted.
- `requireAuthPage` runs before any dashboard HTML is sent, and `requireAuth` protects the API.
- Failed sign-ins are limited per IP and email (5 in 15 minutes by default) and per IP overall (four times that). Attempts are counted when the request arrives, so many simultaneous requests cannot get past the limit. A successful sign-in resets the count. Sign-ups are limited to 10 per hour per IP.
- CSRF: `SameSite` cookies, JSON-only `POST` requests, and rejection of requests whose `Origin` or `Sec-Fetch-Site` header points to another site.
- Headers: a strict Content-Security-Policy (no inline scripts or styles, nothing from other sites), `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, HSTS in production, `Cache-Control: no-store` for the API and the dashboard, and no `X-Powered-By`.
- SQL always uses placeholders. The pages insert user data with `textContent`, never `innerHTML`.
- Errors return fixed messages. Stack traces, SQL and secrets only reach the server log.
- Secrets come from environment variables. `.env` is git-ignored, and the server refuses to start without a strong `SESSION_SECRET`.

### Limits

- The rate limiter keeps its counts in memory. They reset when the server restarts and are not shared between server processes. A larger deployment would use a shared store such as Redis.
- Registration tells the visitor when an email is already registered. A stricter design would send a confirmation email instead.
- There is no email verification, password reset, multi-factor authentication or account deletion.
- CSRF protection relies on `SameSite` cookies and the JSON and origin checks, not on per-form tokens.
- `node:sqlite` is marked experimental by Node.js.
- A real deployment must use HTTPS: set `NODE_ENV=production` and `COOKIE_SECURE=true`, and `TRUST_PROXY` if behind a proxy.

## Example usage

In the browser:

1. Open http://localhost:3000/register.html and create an account. You are sent to the sign-in page.
2. Sign in. You arrive on the dashboard.
3. Open http://localhost:3000/dashboard in a private window. You are sent to the sign-in page.
4. Sign out, then press the browser's Back button. The dashboard is not shown again.

With curl (`-c` saves cookies to a file, `-b` sends them back):

```bash
curl -i -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Ada Lovelace","email":"ada@example.com","password":"analytical1","confirmPassword":"analytical1"}'

curl -i -c cookies.txt -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ada@example.com","password":"analytical1"}'

curl -i -b cookies.txt http://localhost:3000/api/auth/me

curl -i http://localhost:3000/dashboard
curl -i -b cookies.txt http://localhost:3000/dashboard

curl -i -b cookies.txt -c cookies.txt -X POST http://localhost:3000/api/auth/logout \
  -H "Content-Type: application/json" -d '{}'

curl -i -b cookies.txt http://localhost:3000/api/auth/me
```

The last request returns 401, because the session was deleted at logout.

## Tests

```bash
cd backend
npm install
npm test
```

The unit tests use only Node and a real in-memory SQLite database: validation rules (and that the browser rules match the server rules), configuration, migrations, the unique email constraint, the session store, the rate limiter and the account service.

`tests/integration.test.js` starts the app on a random port with a real in-memory database and sends requests over HTTP. It covers registration and duplicates, validation, sign-in and the generic error, cookie flags, `/me`, the protected dashboard, session persistence across a restart, expiry, forged cookies, session fixation, logout, the brute-force limit, JSON-only and cross-site rules, security headers and safe 500 responses. These tests need the packages from `npm install`.

### Checking by hand

| Check | Expected |
| --- | --- |
| Register with valid details | Redirect to sign-in with an "Account created" message |
| Register the same email again, with different capitals | Message under the email field, no second user |
| Password `abcdefgh` | "Include at least one number." |
| Password of 7 characters | "Use at least 8 characters." |
| Different confirmation | "Passwords do not match." |
| Sign in correctly | Dashboard with your name and email |
| Wrong password, then unknown email | The same message both times |
| `/dashboard` in a private window | Redirect to sign-in |
| Developer tools, Application, Cookies | `gatehouse.sid` is HttpOnly and SameSite Lax; `document.cookie` in the console does not list it |
| Reload; restart the server and reload | Still signed in |
| Sign out, then Back | The dashboard is not shown |
| Five failed sign-ins, then the right password | "Too many attempts" for about 15 minutes |
| `SESSION_MAX_AGE_MINUTES=1`, sign in, wait 90 seconds, reload | Redirect to sign-in |
| `curl -X POST localhost:3000/api/auth/register -H "Content-Type: application/json" -d '{"email":5}'` | 400 with field errors, nothing saved |
| The `password` column in the database | Long hashes, never the real password |

## Troubleshooting

- "SESSION_SECRET is missing or too short": create `.env` in the project folder and set a long random value.
- Errors about `node:sqlite`: Node.js is older than 22.13. Install a newer version.
- "ExperimentalWarning: SQLite is an experimental feature" is expected and harmless.
- `bcrypt` fails to install: use a current Node.js LTS release. On Windows you may need the C++ build tools. Alternatively install `bcryptjs` and change `require('bcrypt')` to `require('bcryptjs')` in `backend/src/utils/passwordHasher.js`.
- Signed out right after signing in on a deployed copy: with `COOKIE_SECURE=true` the browser keeps the cookie only over HTTPS, and behind a proxy `TRUST_PROXY=1` is also needed.
- Port already in use: set another `PORT` in `.env`.

## Screenshots

![Sign in page](docs/screenshots/login.png)

![Register page](docs/screenshots/register.png)

![Dashboard](docs/screenshots/dashboard.png)

## Learning outcomes

- Layering a backend into routes, controllers, services, repositories and middleware
- Hashing passwords with bcrypt, and why salts, cost factors and the 72-byte limit matter
- How cookie sessions work, and what `HttpOnly`, `SameSite` and `Secure` protect against
- Preventing session fixation, guarding pages on the server and ending sessions properly
- Defending against brute force, CSRF, SQL injection and cross-site scripting
- Giving generic error messages and similar response times so accounts cannot be probed
- Using SQLite with migrations, constraints and triggers
- Validating in the browser and on the server, and testing that both agree
