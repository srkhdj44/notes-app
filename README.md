# Notes App

A full-stack notes manager built for the Intern Full Stack Web Developer pre-task. Users can create, view, search, edit and delete text notes, each in a colour of their choice.

**Live app:** https://notes-app-nine-inky.vercel.app
**Live API:** https://notes-app-production-e66f936d.up.railway.app/api/notes

<img width="1358" height="674" alt="image" src="https://github.com/user-attachments/assets/ee7ef0bf-5f68-4bc7-bfd5-7e0ed29b5981" />

> The API runs on Railway's free plan, which sleeps after a few minutes without traffic. The first request after a quiet spell can take a few seconds.

## Features

- Create a note with a title, content and colour
- View all notes in a responsive card grid (1 column on phones, up to 3 on desktop)
- Edit a note in place, including its colour
- Delete a note, with a confirmation prompt
- Search notes by title or content as you type
- Validation on both frontend and backend, with clear error messages
- Loading, error and empty states
- Pin a note to keep it at the top
- Keyboard shortcuts: Ctrl + Enter to save, Esc to cancel
- Toast messages after saving, updating, deleting and pinning

## Tech stack

| Part | Technology |
|---|---|
| Frontend | Vue 3 (Composition API, `<script setup>`), Vite, Tailwind CSS |
| Backend | Node.js, Express 5 |
| Database | SQLite, using Node's built-in `node:sqlite` module |
| Deployment | Vercel (frontend), Railway with a persistent volume (backend) |

## Project structure

```
notes-app/
├── backend/
│   ├── server.js          # Express app, CORS, JSON parsing, routes
│   ├── db.js              # SQLite connection, table creation, migration
│   └── routes/notes.js    # CRUD routes and input validation
└── frontend/
    ├── src/App.vue        # The whole UI: list, editor, search, colours
    ├── .env.development   # API URL for local development
    └── .env.production    # API URL for the deployed app
```

## Run it locally

**Requirements:** Node.js 24 or newer (the backend uses the built-in `node:sqlite` module), and Git.

**1. Clone the repo**

```
git clone https://github.com/srkhdj44/notes-app.git
cd notes-app
```

**2. Start the backend** (in one terminal)

```
cd backend
npm install
npm run dev
```

The API runs at http://localhost:3000. A `notes.db` file is created on first start.

**3. Start the frontend** (in a second terminal)

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The frontend reads the API address from `frontend/.env.development`, which points to `http://localhost:3000`.

## API

Base URL: `/api/notes`. All bodies are JSON.

| Method | Endpoint | Body | Success | Errors |
|---|---|---|---|---|
| GET | `/api/notes` | none | 200, list of notes, newest first | |
| GET | `/api/notes/:id` | none | 200, one note | 404 not found |
| POST | `/api/notes` | `{ title, content, color }` | 201, the created note | 400 invalid input |
| PUT | `/api/notes/:id` | `{ title, content, color }` | 200, the updated note | 400 invalid input, 404 not found |
| DELETE | `/api/notes/:id` | none | 204, no content | 404 not found |
| PATCH | `/api/notes/:id/pin` | `{ pinned: true }` or `{ pinned: false }` | 200, the updated note | 400 invalid input, 404 not found |

**Rules:** `title` is required and can't be empty. `content` is optional text. `color` is one of `yellow`, `orange`, `purple`, `cyan`, `lime`, and defaults to `yellow`.

**Example note:**

```json
{
  "id": 1,
  "title": "Groceries",
  "content": "Milk, eggs, bread",
  "color": "lime",
  "created_at": "2026-12-08 14:30:00",
  "updated_at": "2026-12-08 14:30:00"
}
```

Times are stored in UTC and shown in the viewer's local time.

## Design decisions

- **Express and SQLite** instead of Spring Boot and MySQL. I hadn't used either backend before, and with four days, one language across the whole app was the safer choice. SQLite needs no separate database server.
- **Node's built-in SQLite** instead of a library like `better-sqlite3`, which needs native compilation and often fails on Windows with new Node versions.
- **Parameterised queries** (`?` placeholders) everywhere, to prevent SQL injection.
- **A small migration** in `db.js` adds the `color` column to databases created before it existed, so adding the feature didn't lose any live data.
- **Client-side search**, since all notes are already loaded. For thousands of notes, I'd move search to the API.
- **A Railway volume** keeps the SQLite file between restarts and redeploys.

## Development process

I used AI assistants (Claude, and Railway's built-in diagnosis) throughout. Three examples:

### 1. Planning the four days

- **Prompt:** I shared the task PDF and asked: "Let's plan first how to complete this in 4 days."
- **AI output:** A day-by-day plan (backend, then frontend, then polish and README), and a recommendation to use Express and SQLite since I hadn't used Spring Boot.
- **What I did:** I asked whether Spring Boot was really that hard. The AI gave a fairer comparison, and said Spring Boot is not that complicated for a small app. I still chose Express. I also checked the deadline myself: the AI first said Thursday 4 December, but it was a Friday. I tracked the plan in a spreadsheet.
- **Why:** I had no experience with either framework and only four days, so one language for the whole app was the lower-risk choice.

### 2. Fixing a failed deployment

- **Prompt / input:** My first Railway deploy failed with "Railpack failed to prepare the build." Railway's AI diagnosis said the `engines` block was nested inside `scripts` in `package.json`.
- **AI output:** The diagnosis, and a "Fix" button that would change the code for me.
- **What I did:** I didn't use the Fix button. I moved `engines` to the top level myself, ran the server locally to confirm the JSON was valid, then committed and pushed.
- **Why:** I wanted to understand the error instead of letting a tool change my code unseen, and fixing it locally kept my laptop and GitHub in sync.

### 3. Designing the interface

- **Prompt:** I shared several Dribbble designs and asked for previews of my app in each style, then asked: "Can you add the side dot like the one I attached?"
- **AI output:** Clickable HTML previews of each design. For the colour dots, it pointed out that decorative dots would confuse users, and that making them work needed a `color` column in the database, a migration and validation.
- **What I did:** Compared the previews, chose the Docket-style layout, and dropped parts that didn't fit my app (folders, tags, an activity panel). Added the backend change, tested that the migration kept my existing live notes, then asked for a search bar and made small layout fixes myself, such as aligning the sidebar with the search bar and replacing the sidebar label with an icon.
- **Why:** I wanted the dots to work like the original, not just look like it. I skipped features the brief didn't ask for to keep CRUD solid.

## Possible improvements

- User accounts, so each person sees only their own notes
- Server-side search and pagination for large numbers of notes
- Automated tests for the API
- A Dockerfile for one-command setup

## Author

Sara Khadeja
