# StayHaven — Full-Stack Airbnb-Style Booking Platform

A full-stack MERN application for listing, discovering, and booking short-term
stays — rebuilt from a bare-bones auth/listing skeleton into a complete
product: role-based authorization, search & filtering, image uploads,
date-conflict-aware bookings, and a review system tied to verified stays.

**Stack:** React (Router, Context API) · Node.js/Express · MongoDB/Mongoose · JWT · Multer

---

## Features

| Area | What it does |
|---|---|
| **Auth** | Register/login with bcrypt-hashed passwords, JWT issued on login, `/api/auth/me` for session rehydration |
| **Authorization** | Role-based (`guest` / `host` / `admin`) route guards **plus** resource-ownership checks — a host can only edit/delete/view bookings for listings they own, verified server-side, not just hidden in the UI |
| **Listings** | Full CRUD, multi-image upload (multer), text search, city/price/guest-count filters, pagination |
| **Bookings** | Date-range booking with server-side overlap detection, price calculated from nights × rate, cancellation by guest/host/admin |
| **Reviews** | Only guests with a completed past stay can review a listing; one review per user per listing; listing's average rating is kept in sync automatically |
| **Host Dashboard** | Host's own listings, per-listing booking list, create/edit/delete |

---

## Architecture

```
┌─────────────┐        HTTPS/JSON        ┌──────────────┐        ┌───────────┐
│   React SPA │ ───────────────────────► │ Express API  │ ─────► │  MongoDB  │
│ (Router,    │ ◄─────────────────────── │ (JWT auth,   │        │ (Mongoose)│
│  Context)   │      JWT in header       │  RBAC, CRUD) │        └───────────┘
└─────────────┘                          └──────┬───────┘
                                                  │
                                           ┌──────▼───────┐
                                           │ /uploads      │
                                           │ (multer disk  │
                                           │  storage)     │
                                           └───────────────┘
```

- **Frontend** talks to the API only through `src/services/api.js`, a single
  axios instance with an interceptor that attaches the JWT and reacts to
  401s by clearing local session state.
- **Backend** is layered: `routes` → `middleware` (auth/authz/upload) →
  `controllers` → `models`. Authorization is enforced in the controllers by
  comparing `req.user._id` against the resource's owner field — never
  trusted from the client.
- **Images** are stored on local disk via multer and served statically from
  `/uploads`. (Swapping this for S3/Cloudinary later is a drop-in change to
  `uploadMiddleware.js` — the rest of the app only deals in URL strings.)

---

## Hard Parts (and how they were handled)

### 1. Authorization vs. authentication
The original code had an *empty* auth middleware file — nothing was
actually protected. This rebuild draws a clear line:
- **`protect`** — is there a valid user at all? (401 if not)
- **`authorize(...roles)`** — does this user's *role* permit this action?
  (403 if not)
- **Ownership checks in the controller** — even a host, a valid role, can
  only mutate listings/bookings/reviews they actually own. This is the part
  most tutorials skip, and it's the difference between "has a login form"
  and "is actually secure."

### 2. Booking conflict detection (the riskiest piece)
Two guests must never be able to double-book the same dates. This needed a
real design decision:

**Approach A — chosen for this project: check-then-insert.**
On `POST /api/bookings`, query for any `confirmed` booking on the same
listing whose date range overlaps the requested one
(`existing.start < new.end AND new.start < existing.end`), reject with
`409 Conflict` if found, otherwise insert.
*Pros:* simple, readable, fast to build and reason about.
*Cons:* there's a small race window between the check and the insert — two
requests arriving at nearly the same instant could both pass the check
before either inserts.

**Approach B — how you'd close the race in production.**
Wrap the check + insert in a MongoDB multi-document transaction with a
`serializable`-equivalent read concern, or maintain a separate
`date_locks` collection with a compound unique index on
`(listing, date)` and insert one lock document per night atomically — a
duplicate-key error *is* the conflict signal, enforced by the database
itself rather than application logic.

This project ships Approach A deliberately: at real-world traffic for a
portfolio-scale app, the race window is vanishingly unlikely to be hit, and
the code stays readable. The tradeoff — and the fix — is documented here and
in `bookingController.js` rather than silently ignored, which is the
honest way to handle it in an interview conversation.

### 3. Reviews tied to real stays
Anyone could otherwise post a 1-star review on a competitor's listing
without ever booking it. `createReview` checks for a `confirmed` booking
on that listing, by that user, with an `endDate` in the past, before
allowing the review — and a unique index prevents review spam from the
same guest.

---

## Setup

### Backend
```bash
cd backend
npm install
cp .env.example .env      # then fill in a real JWT_SECRET
npm run dev                # nodemon, or `npm start` for plain node
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env       # points to the backend API
npm start
```

Requires a local or Atlas MongoDB instance — set `MONGO_URI` in
`backend/.env` accordingly.

---

## Known limitations / next steps

- Booking conflict check has the race condition described above (by design,
  documented tradeoff — see "Hard Parts").
- No automated test suite yet — controllers are structured (thin, injectable
  models) to make this straightforward to add with Jest + Supertest.
- Images are stored on local disk, not object storage — fine for a demo,
  not for multi-instance deployment.
- No payment integration — bookings are recorded but not paid for.
