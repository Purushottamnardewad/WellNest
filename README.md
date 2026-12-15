# WellNest

A clinic app for patients, doctors and the staff who run the clinic. Patients book visits
for themselves and their family. Doctors work through a queue. Moderators approve doctors
and watch the clinic's numbers.

**[Try the live demo](https://purushottamnardewad.com/wellnest)** ·
[API docs](https://purushottamnardewad.com/wellnest/api-docs) ·
[Reference](docs/reference.md)

No sign-up is needed. Pick Patient, Doctor or Moderator on the login page. The first visit
at night can take about a minute because the free server goes to sleep.

![Doctor queue](docs/images/queue.jpg)
*The doctor's queue for today. Call Next Patient finishes one visit and starts the next.*

![Patient dashboard](docs/images/patient.jpg)
*The patient's dashboard: upcoming visits, unpaid bills and their place in the queue.*

![Moderator overview](docs/images/moderator.jpg)
*The moderator's overview: doctors waiting for approval, visits and payments per day.*

## The problem

A small clinic runs on phone calls and a paper register. Two people get the same time. A
patient in the waiting room can't tell how long is left. A parent's file and a child's
file get mixed up. The person at the front desk can read everyone's diagnosis.

WellNest puts booking, the queue, prescriptions, bills and records in one place for three
kinds of user. The hard part is not the screens. It is who may see what and what happens
when two requests arrive at the same moment.

## Constraints

- **It costs nothing to run.** Vercel, Render, MongoDB Atlas and Cloudflare, all on free
  plans.
- **The free API server sleeps after 15 quiet minutes.** Reminder emails can't go out while
  it sleeps. Render gives 750 free hours a month.
- **The free database is small.** Uploads are capped at 5 MB and at most 100 demo clinics
  exist at once.
- **No real money.** Payments run in Razorpay's test mode.
- **Visitors must be able to try every role without an account** and without seeing each
  other's changes.

## How it works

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

One booking, from click to queue:

1. **Load.** The Worker serves the React app from Vercel under `/wellnest`. After that the
   browser talks to the API directly.
2. **Check the caller.** Each request passes a rate limit, then a token check that looks
   the account up in the database, then a role check, then a Zod schema.
3. **Check the slot.** The API refuses times outside the doctor's working hours, days on
   approved leave and times in the past. All of it is in Indian time.
4. **Save.** The appointment is inserted. A unique index on doctor, day and time lets one
   request through and the rest get a 409.
5. **Tell people.** The doctor gets a notification over Socket.IO. Once they accept, the
   visit joins today's queue and both queue pages pick it up.

## Key decisions

- **The database decides who gets a slot.** Checking for a free slot in code and then
  saving lets two requests both pass the check. A unique index can't be raced. Cancelled
  and rejected visits drop out of the index so the slot is free again
  ([appointment.model.js](Backend/src/modules/appointment/appointment.model.js)).
- **Every request looks the account up.** Trusting the token until it expires is cheaper.
  It also leaves a suspended user logged in for up to 7 days. The lookup makes a
  suspension or a password change end open sessions and live connections at once
  ([verifyToken.js](Backend/src/middleware/verifyToken.js)).
- **Records belong to a person, not an account.** Filing a child's visits under the
  parent's login is simpler. It would let the child's doctor open the parent's history.
  Each family member has their own records and a doctor sees them only after accepting
  the visit ([person.service.js](Backend/src/modules/users/person.service.js)).
- **The server sets the amount and checks Razorpay's signature.** The browser saying
  "paid" is not proof. A retry looks up the earlier order first so a payment that went
  through before the window closed is found, not charged again
  ([payments.controller.js](Backend/src/modules/payments/payments.controller.js)).
- **Every demo visitor gets a private clinic.** One shared demo login would let visitors
  see and break each other's data. Each demo is about 480 made-up records with its own id
  on them. It is deleted after 24 hours
  ([demo.service.js](Backend/src/modules/demo/demo.service.js)).
- **Moderators never get medical details.** Hiding them in the UI would still send them
  to the browser. The API leaves out the reason for a visit, the diagnosis and what a
  bill was for.

## Results

There is no load test and no speed measurement of the live site yet. What is measured is
correctness. These are from a run on my laptop on 15 December 2026. GitHub runs the same
tests on every pull request.

| What was measured | Result |
|---|---|
| API tests | 173 of 173 pass in about 10 seconds |
| Access rules | 68 routes, each called with no token, a bad token and all 3 roles |
| Ten requests racing for one slot | 1 booked, 9 refused |
| Browser tests in Chrome | 27 of 27 pass in 2.4 minutes |
| Pages checked with axe for WCAG 2.1 AA | 32 pages in light, dark and at phone width. 0 violations |
| Pages that scroll sideways at 375 px | 0 of 32 |
| Starting a demo clinic of about 480 records | 47 to 97 ms over six runs, local MongoDB |
| Main script | 121 KB gzipped. Charts and PDF code load only on pages that use them |

The tests are in [Backend/test/api.test.js](Backend/test/api.test.js) and
[e2e/wellnest.spec.js](e2e/wellnest.spec.js). A test fails if a new route is added
without an entry in the access table.

## What broke

- **The server still sleeps from 1 AM to 6 AM Indian time.** The Worker calls it every 10
  minutes for the rest of the day. That uses about 600 of the 750 free hours. A night
  visitor waits about a minute and reminders due in those hours go out late.
- **The queue is not pushed.** The patient's page asks again every 10 seconds and the
  doctor's every 15. Only notifications arrive over the socket.
- **A payment can sit unrecorded.** If the browser closes after paying, the bill stays
  unpaid until the patient opens it and tries again. There is no Razorpay webhook.
- **The login token is in localStorage.** A script injected into the page could read it.
- **Rate limits live in the server's memory.** They reset on every restart and would not
  hold across two servers.
- **Video and phone visits are only a label.** They can be booked. There is no call.
- **Two small UI bugs are open.** Keyboard focus does not return to the button that
  opened most dialogs. "Match my device" reads the system theme only when the page loads.

## What I'd change next

- **Push queue changes over the socket** that already carries notifications.
- **Add a Razorpay webhook** so a payment is recorded without the patient coming back.
- **Move the token to an httpOnly cookie.**
- **Send reminders from a scheduled job** that does not depend on the server being awake.
- **Put uploads in object storage** and keep only their details in MongoDB.
- **Load test the booking path** and measure the live site.

## Run it yourself

You need Node.js 20.19 or newer and MongoDB running locally.

```bash
git clone https://github.com/Purushottamnardewad/WellNest.git && cd WellNest

cd Backend && npm ci
cp .env.example .env          # then set JWT_SECRET in it
npm run dev                   # the API on http://localhost:5002

# in a second terminal, from the WellNest folder
cd Frontend && npm ci
cp .env.example .env
npm run dev                   # the app on http://localhost:5173/wellnest/
```

The demo buttons on the login page work straight away. Your own accounts, test commands,
keys and the folder layout are in [docs/reference.md](docs/reference.md).

## License

[MIT](LICENSE)
