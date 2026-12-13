# WellNest

[![Tests](https://github.com/Purushottamnardewad/WellNest/actions/workflows/tests.yml/badge.svg)](https://github.com/Purushottamnardewad/WellNest/actions/workflows/tests.yml)

A clinic management app for patients, doctors and moderators. Patients book visits for themselves and their family, doctors run their day from a live queue, and moderators keep the clinic in order.

**[Try it](https://purushottamnardewad.com/wellnest)** without signing up: pick **Patient**, **Doctor** or **Moderator** on the login page. You get a private clinic with two months of made-up data, and you can switch between the three roles at any time. It's deleted after 24 hours.

The first visit at night can take about a minute, because the free server goes to sleep.

![Moderator overview](docs/images/moderator.jpg)

| Patient | Doctor |
| --- | --- |
| ![Patient dashboard](docs/images/patient.jpg) | ![Doctor queue](docs/images/queue.jpg) |

<p align="center">
  <img src="docs/images/phone-patient.jpg" alt="Patient dashboard on a phone" width="240">
  <img src="docs/images/phone-doctors.jpg" alt="Find a doctor on a phone" width="240">
  <img src="docs/images/phone-menu.jpg" alt="Menu on a phone" width="240">
</p>

## What it does

**Patients**
- Find a doctor by name or specialty, and book one of their free times
- Book and keep separate records for up to 10 family members
- See their place in today's queue as it moves
- Read visit notes and prescriptions, and upload reports
- Pay bills with Razorpay (test mode, no real money)
- Get reminders by email the day before a visit, and in the app for medicines

**Doctors**
- Set working hours and request leave
- Accept appointments and call in the next patient
- Write visit notes, prescriptions (as PDFs) and bills
- See earnings and reviews

**Moderators**
- Check and approve new doctors, suspend accounts, decide on leave
- See appointments, payments and reviews across the clinic
- Send announcements, and see who did what in the activity log

## How it fits together

```mermaid
flowchart LR
    B[Browser] -->|/wellnest| W[Cloudflare Worker]
    W --> V[React app on Vercel]
    B -->|REST and Socket.IO| A[Express API on Render]
    A --> M[(MongoDB Atlas)]
    A --> R[Razorpay]
    A --> E[Brevo email]
    W -.->|keeps it awake by day| A
```

| Part | Built with |
| --- | --- |
| Website | React 19, TypeScript, Vite, Tailwind CSS, Radix UI, Recharts |
| API | Node.js, Express, MongoDB with Mongoose, Zod, Socket.IO |
| Tests | Node's test runner, Playwright, axe |
| Hosting | Vercel, Render, MongoDB Atlas, Cloudflare |

## Some decisions worth a look

- **Two people can't book the same time.** A unique index in the database decides, so it holds even when both click at the same moment ([appointment.model.js](Backend/src/modules/appointment/appointment.model.js)).
- **Care belongs to a person, not an account.** A doctor treating a child can't open the parent's records, and allergies and contact details stay hidden until the doctor accepts the visit ([person.service.js](Backend/src/modules/users/person.service.js)).
- **Moderators don't see medical details.** Why someone booked, their diagnosis and what a bill was for are left out of everything they can open.
- **Nobody pays twice.** The server sets the amount and checks Razorpay's signature. If a payment went through but the browser closed, the next try finds it instead of charging again ([payments.controller.js](Backend/src/modules/payments/payments.controller.js)).
- **Losing access takes effect at once.** Every request checks the account, so suspending someone or changing a password ends their open sessions too.
- **The clinic runs on Indian time,** whatever timezone the server or the visitor is in ([clinicTime.js](Backend/src/utils/clinicTime.js)).
- **Every demo is its own clinic.** Visitors can change anything without seeing or affecting anyone else ([demo.service.js](Backend/src/modules/demo/demo.service.js)).

## Run it yourself

You need Node.js 20.19 or newer and MongoDB running locally.

```bash
git clone https://github.com/Purushottamnardewad/WellNest.git
cd WellNest

# API, on http://localhost:5002
cd Backend
npm ci
cp .env.example .env    # then set JWT_SECRET
npm run dev

# Website, in a second terminal, on http://localhost:5173/wellnest/
cd Frontend
npm ci
cp .env.example .env
npm run dev
```

The demo buttons work straight away. To use your own accounts, sign up on the website and create a moderator from the terminal. Moderators can't sign up on the website.

```bash
cd Backend
npm run create-moderator -- "Full Name" email@example.com
```

Payments need Razorpay test keys. Emails need a Brevo key, and are printed in the terminal without one. Both are explained in [Backend/.env.example](Backend/.env.example).

## API

All routes are documented at `/api/docs`, where you can also try them: [live](https://purushottamnardewad.com/wellnest/api-docs) or [on your computer](http://localhost:5002/api/docs/). The docs are built from the same schemas that check each request, and a test fails if a route is missing or lists the wrong roles.

## Tests

```bash
cd Backend && npm test              # API: access rules, booking, payments, privacy
cd deploy/cloudflare && npm test    # Cloudflare Worker
cd e2e && npm ci && npm test        # every page in Chrome, on desktop and phone
```

The browser tests start their own servers and database. They also check every page for accessibility problems and sideways scrolling. GitHub runs everything on each pull request.

## Folders

```
Backend/    API, with one folder per feature in src/modules
Frontend/   Website, with one folder per role in src/features
deploy/     Cloudflare Worker for purushottamnardewad.com/wellnest
e2e/        Browser tests
```

## Credits

WellNest started as a college project by [Purushottam Nardewad](https://github.com/Purushottamnardewad) and [Yash Sahane](https://github.com/yashsahane-eng). Purushottam later finished and rebuilt it.
