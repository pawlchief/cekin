# Cekin: Course Attendance System

> Campus attendance, made easy.

A web application for recording and summarizing student attendance. Built by **Team A5** as the final project for the Web Application Development course. The design follows the Figma file "Sistem Presensi Perkuliahan - Kelompok A5".

## Features

**For all users**
- Log in with a **student ID (NIM), lecturer ID (NIP), or username** (email is also accepted)
- Role-based dashboard and profile, profile editing, and password change
- Password recovery with a one-time code (**OTP**) sent by email (valid for 5 minutes, up to 5 attempts)
- Responsive layout: sidebar on desktop, bottom bar on mobile

**Admin**
- Approve or reject lecturer registrations
- Create, deactivate/reactivate, reset the password of, and delete accounts
- View and delete class data from all lecturers

**Lecturer**
- Manage courses and classes, with a **random 6-character join code** (regenerate it, open or close enrollment)
- Manage class schedules with **schedule conflict checks**
- Monitor class participants, view the **attendance percentage summary**, and generate **attendance reports** (per session, class, and period, filterable by class, date, and status)
- **Export reports** to CSV and Excel (formatted for both Excel and WPS Office)

**Student**
- Join a class with a join code
- View the class schedule, enrolled classes, and their own attendance summary
- View their **personal attendance history**

## Tech Stack

| Area | What we use |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS (single-page application) |
| Backend | Node.js, Express (REST API) |
| Database | MySQL 8.4 |
| Authentication | Cookie-based sessions (stored in MySQL), passwords hashed with bcrypt |
| Authorization | RBAC (admin, lecturer, student) plus data ownership checks |
| Deployment | Docker and Docker Compose, Caddy reverse proxy for HTTPS |

```
Browser --> Express (API + built React app) --> MySQL
```

## Run with Docker

Requires Docker Desktop (or Docker Engine on a server).

```bash
git clone https://github.com/pawlchief/cekin.git
cd cekin
cp .env.example .env        # then fill in the values (see the table below)
docker compose up -d --build
docker compose ps           # app and db should be running, app "healthy"
```

Open **http://localhost:8080**. Application logs: `docker compose logs -f app`.

Key variables in `.env`:

| Variable | Value |
|---|---|
| `SESSION_SECRET` | A random string of at least 32 characters: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD` | MySQL configuration (use strong passwords) |
| `ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` | The first admin account (password: at least 8 characters, letters and numbers) |
| `SMTP_*`, `MAIL_FROM` | Optional. If empty, the OTP code is printed in the server log |
| `COOKIE_SECURE`, `TRUST_PROXY` | Set to `true` once you are behind HTTPS with Caddy/Nginx |

Never commit the `.env` file.

**First admin:** `npm run db:init` (run automatically when the app container starts) creates the admin from `ADMIN_*` if no admin exists yet. Log in with the username set in `ADMIN_USERNAME`. If the admin was not created, promote a registered account with SQL:

```sql
UPDATE users SET role = 'admin', status = 'aktif' WHERE email = 'that-account-email';
```

## Run for development

Requires Node.js 20 or newer.

```bash
cp .env.example .env
docker compose up -d db     # database only
npm install
npm run db:init             # creates or updates tables (safe to repeat)
npm run dev                 # API and React
```

Open **http://localhost:5174**.

| Service | Address |
|---|---|
| App (Docker) | http://localhost:8080 |
| React (dev mode) | http://localhost:5174 |
| API (dev mode) | http://localhost:3001 |
| MySQL | 127.0.0.1:3308 |

After every `git pull` that adds new tables, run `npm run db:init`. In Docker mode, `docker compose up -d --build` is enough.

## Roles and Permissions

| Role | How to get an account | Permissions |
|---|---|---|
| Admin | Created from server configuration or by another admin; cannot self-register | Manage accounts, view and delete all data |
| Lecturer | Self-registers, then **waits for admin approval** | Manage **their own** courses, classes, and schedules |
| Student | Self-registers, active immediately | View and join classes, and see their own schedule and summary |

Permissions are enforced on the server (`requireRole`), not just hidden in the interface.

## Security

- Passwords are hashed with bcrypt (cost 12) and never stored as plain text
- Server-side sessions (`sessions` table), `httpOnly` and `SameSite=Strict` cookies, regenerated on login
- Access is revoked immediately when an account is deactivated, rejected, deleted, or its password changes
- CSRF token on every state-changing request, security headers via Helmet, and login attempt limits
- Parameterized queries (no string concatenation) and server-side input validation
- Secrets live only in `.env` (kept out of Git and the Docker image), and the database port is only exposed on `127.0.0.1`

## Project Structure

```
cekin/
├── server/            Express API (routes, middleware, lib, config)
├── client/            React + Vite + Tailwind (src/pages, src/components)
├── database/          schema.sql
├── scripts/           migrate.js (prepares tables and the first admin)
├── docs/              deployment.md, testing.md
├── Dockerfile
├── compose.yaml
├── .dockerignore
├── .env.example
├── .gitignore
└── README.md
```

## Documentation

- [Deployment guide: Docker, VPS, domain, HTTPS](docs/deployment.md)
- [Test scenarios](docs/testing.md)

## Team Workflow

- One branch per issue (`feat/<number>-<name>`); commits and Pull Requests reference the issue number (`Closes #11`)
- The `main` branch is protected: changes go through Pull Requests and review
- Before starting work: `git pull origin main`

## Team A5

| Name | Student ID (NIM) |
|---|---|
| Erlita | [FILL IN NIM] |
| Adi Satria Permana | [FILL IN NIM] |
| Faiz | [FILL IN NIM] |
| Adi Karunia | [FILL IN NIM] |
| Alya | [FILL IN NIM] |
| [FILL IN other member] | [FILL IN NIM] |

---

Built as a final project (UAS) for the Web Application Development course.
