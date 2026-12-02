# EventSphere Management

A web app for running expos and trade shows. **Admins** create expos, booths and sessions. **Exhibitors** set up a company profile and book booths. **Attendees** reserve a free pass, browse exhibitors and build their own session schedule.

| | Link |
|---|---|
| Live website | https://event-sphere-frontend-one.vercel.app |
| Live API | https://eventsphere-backend-orcin.vercel.app/api |
| Frontend repo (this one) | https://github.com/Haya2409c/EventSphere |
| Backend repo | https://github.com/Haya2409c/eventsphere-backend |

User guide + FAQ: [`docs/user-guide.md`](docs/user-guide.md) · Database backup: [`docs/backup.md`](docs/backup.md)

## Tech stack

- **Frontend:** React 19, Vite, Tailwind CSS, React Router, Axios, Three.js (3D hero), GSAP
- **Backend:** Node.js, Express 5, Mongoose, JWT, bcrypt, Multer
- **Database:** MongoDB Atlas
- **Services:** Cloudinary (logo + document uploads), Nodemailer + Gmail (password-reset email)
- **Hosting:** Vercel (2 projects: frontend + backend)
- **Tests:** Jest + Supertest + mongodb-memory-server (backend)

## Folder layout

The project uses **2 git repos**, as the teacher asked (it makes the 2 Vercel deploys simple):

```
EventSphere/            ← this repo (frontend)
├── Frontend/           React app (Vercel root directory = Frontend)
├── docs/               user guide, backup guide
└── backend/            ← separate repo "eventsphere-backend" (ignored here)
    ├── config/         database connection
    ├── controllers/    request logic
    ├── middleware/     login check (JWT) + role check
    ├── models/         Mongoose schemas (User, Expo, Booth, Session, Feedback, Message)
    ├── routes/         API routes
    ├── tests/          Jest tests
    └── seed.js         demo data
```

## Run it on your computer

You need **Node.js 20+** and a **MongoDB Atlas** database (the free tier is fine).

```bash
# 1. Get both repos (backend goes inside the frontend folder)
git clone https://github.com/Haya2409c/EventSphere.git
cd EventSphere
git clone https://github.com/Haya2409c/eventsphere-backend.git backend

# 2. Backend  →  http://localhost:5000
cd backend
npm install
cp .env.example .env      # then fill in the values (see the table below)
npm run seed              # adds the demo users, expos, booths and sessions
npm run dev

# 3. Frontend  →  http://localhost:5173   (in a second terminal)
cd Frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm run dev
```

### Environment variables

Never commit a real `.env` file. Each app has a `.env.example` to copy.

**Backend (`backend/.env`)**

| Name | What it is |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Long random string used to sign login tokens |
| `PORT` | API port (default `5000`) |
| `NODE_ENV` | `development` or `production` |
| `CLIENT_URL` | Frontend URL(s) allowed by CORS, comma-separated, no trailing `/` |
| `SEED_PASSWORD` | Password for all demo accounts made by `npm run seed` (min 8 characters) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary keys for uploads |
| `SMTP_USER`, `SMTP_PASS` | Gmail address + Gmail App Password for reset emails |

**Frontend (`Frontend/.env`)**

| Name | What it is |
|---|---|
| `VITE_API_URL` | Backend URL, **must end in `/api`** (e.g. `http://localhost:5000/api`) |

### Demo logins

`npm run seed` creates these accounts. It only deletes and re-creates its own `@eventsphere.test` data.

| Role | Email |
|---|---|
| Admin | `admin@eventsphere.test` |
| Exhibitor (approved) | `exhibitor1@eventsphere.test` |
| Exhibitor (waiting for approval) | `exhibitor2@eventsphere.test` |
| Attendee | `attendee@eventsphere.test` |

More demo users (same password): exhibitors `codecraft@`, `chaiwala@`, `edustar@`, `pixelprint@` (pending) and attendees `bilal@`, `hira@`, `omar@`, `mahnoor@` — all `@eventsphere.test`.

The seed makes 3 expos (Karachi tech, Lahore food, Islamabad education), 15 booths, 9 sessions, 6 feedback items and 8 messages. Expo dates are counted from the day you run it, so run it again before a demo.

**Password:** the value of `SEED_PASSWORD`. For the live site, the password is in the submission documents (it is not written here because this repo is public).

New users can sign up as **attendee** or **exhibitor**. Admin accounts can't be made by sign-up.

## Tests

```bash
cd backend
npm test        # Jest, runs on an in-memory MongoDB (your real data is not touched)

cd Frontend
npm run build   # production build
npm run lint    # oxlint
```

## API list

Base URL: `/api`. **Auth** column: `—` = public, `login` = any logged-in user, otherwise the role that is allowed.
Send the token as `Authorization: Bearer <token>`.

### Auth — `/api/auth`

| Method | Path | Auth | What it does |
|---|---|---|---|
| POST | `/auth/register` | — | Sign up (attendee or exhibitor; `consent: true` required) |
| POST | `/auth/login` | — | Log in, returns a JWT (valid 7 days) |
| GET | `/auth/me` | login | The logged-in user's profile |
| POST | `/auth/forgot-password` | — | Email a reset link (valid 30 minutes) |
| POST | `/auth/reset-password/:token` | — | Set a new password |

### Users — `/api/users`

| Method | Path | Auth | What it does |
|---|---|---|---|
| PUT | `/users/profile` | login | Update my profile (exhibitors: company, logo, documents, products) |
| GET | `/users` | admin | List all users |
| PATCH | `/users/:id/status` | admin | Approve / reject an exhibitor, suspend a user |

### Expos

| Method | Path | Auth | What it does |
|---|---|---|---|
| GET | `/expos` | — | All expos (`?search=` and `?theme=` filters) |
| GET | `/expos/:id` | — | One expo |
| POST | `/expos` | admin | Create an expo |
| PUT | `/expos/:id` | admin | Edit an expo |
| DELETE | `/expos/:id` | admin | Delete an expo with its booths, sessions and feedback |

### Booths

| Method | Path | Auth | What it does |
|---|---|---|---|
| GET | `/booths/expo/:expoId` | — | Booths of one expo (floor plan) |
| POST | `/booths/:id/view` | — | Count one view of a booth |
| POST | `/booths` | admin | Create a booth |
| PUT | `/booths/:id` | admin | Edit a booth or give it to an exhibitor |
| DELETE | `/booths/:id` | admin | Delete a booth |
| PATCH | `/booths/:boothId/approve` | admin | Approve or reject a booth request |
| GET | `/booths/mine` | exhibitor | My booths |
| PUT | `/booths/:boothId/request` | exhibitor | Request a free booth (approved exhibitors only) |
| PUT | `/booths/:id/details` | exhibitor | Edit products + staff of my booth |

### Exhibitors

| Method | Path | Auth | What it does |
|---|---|---|---|
| GET | `/exhibitors/search` | — | Search approved exhibitors (`?keyword=`) |
| GET | `/exhibitors/:id` | — | Public exhibitor profile + booked booths |

### Sessions and attendee portal

| Method | Path | Auth | What it does |
|---|---|---|---|
| GET | `/sessions` | — | Sessions (`?topic=` and `?search=` filters) |
| POST | `/sessions` | admin | Create a session |
| PUT | `/sessions/:id` | admin | Edit a session |
| DELETE | `/sessions/:id` | admin | Delete a session |
| POST | `/attendee/register-expo/:expoId` | attendee | Reserve a free pass for an expo |
| GET | `/attendee/my-expos` | attendee | My passes |
| POST | `/attendee/bookmark-session/:sessionId` | attendee | Add a session to my schedule |
| DELETE | `/attendee/bookmark-session/:sessionId` | attendee | Remove a session from my schedule |
| GET | `/attendee/my-schedule` | attendee | My schedule + recommended sessions |

### Feedback — `/api/feedback`

| Method | Path | Auth | What it does |
|---|---|---|---|
| POST | `/feedback` | login | Send feedback / a support question |
| GET | `/feedback/mine` | login | My feedback + admin replies |
| GET | `/feedback` | admin | All feedback |
| PATCH | `/feedback/:id/reply` | admin | Reply to feedback |

### Messages — `/api/messages` (all need login)

Exhibitors can message anyone; attendees and admins can message exhibitors.

| Method | Path | What it does |
|---|---|---|
| POST | `/messages` | Send a message |
| GET | `/messages/threads` | My conversations |
| GET | `/messages/contacts` | People I'm allowed to message |
| GET | `/messages/with/:userId` | One conversation |

### Uploads and admin

| Method | Path | Auth | What it does |
|---|---|---|---|
| POST | `/upload` | exhibitor | Upload a logo or document to Cloudinary (image/PDF, max 2 MB) |
| GET | `/admin/analytics` | admin | Dashboard numbers (users, passes, booths, ratings) |

## Security notes

- Passwords are hashed with bcrypt; logins use JWT.
- Every role is checked on the server, not only in the UI.
- CORS only allows the frontend URL(s) in `CLIENT_URL`.
- User text is escaped before it is used in a database search.
- Uploads accept only images and PDFs up to 2 MB.
- Sign-up needs privacy-policy consent; the time is saved on the server.
