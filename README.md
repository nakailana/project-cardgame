Original term project completed with commit: *Phase 4: Task 3* made on Mar 24, 2026. 

# Cards Against Boredom
An extended version of my CPSC 210 term project.

**Live:** [click against boredom](https://vercel.com/nakailanas-projects/project-cardgame)

## About 🃏
As a university student (and workaholic), I sometimes find myself wondering what to do as soon as the occasional day off rolls around. **Cards Against Boredom** helps with this by randomly generating user-made activity cards.  
The inspiration for my app comes from a pouch I found while doing a deep clean of my closet. When I was little—before I had infinite screen access—I wrote the names of various activities on paper slips and put them in the pouch. When I was bored, I would pull out a paper slip and do that activity.  
**Cards Against Boredom** follows this simple idea, where users can make their own prompt/activity cards. Cards are organized into themed decks, so users can create decks such as “wellness” or “date night ideas”. The flexibility of card and deck making makes **Cards Against Boredom** compatible for anyone who has difficulty deciding what to do, or just needs a little spontaneity in their life!

## Features
- Create an account and log in; each user only sees their own decks
- Create and delete themed decks
- Add activity cards (with a description and an indoor/outdoor tag) and delete them
- Draw a random card from a deck: any card, or only indoor / only outdoor activities

## Tech stack
| Part | Tech |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Backend | Spring Boot 3.5 (Java 21), Spring Data JPA, Spring Security |
| Database | H2 file database locally, Postgres in production |
| Hosting | Vercel (frontend), Render (backend, Docker), Neon (Postgres) |

The backend's `Deck` and `Card` classes come almost directly from the original Java term project in [`legacy/`](legacy).

## How it fits together
```
browser ──/api/*──▶ Next.js (Vercel) ──rewrite──▶ Spring Boot (Render) ──▶ Postgres (Neon)
```
- The browser only ever talks to the Next.js site. `next.config.ts` forwards `/api/*` to the backend, so the browser sees one origin: no CORS setup is needed and the login cookie is sent automatically.
- Logins use a server-side session (`JSESSIONID` cookie: `HttpOnly`, `SameSite=Strict`, and `Secure` in production). Passwords are hashed with BCrypt.
- The user's decks live in React state in `src/app/page.tsx` (modal and form state stays in each component). After a create or delete, the UI updates from the server's response instead of refetching.

### API
All routes except register, login, and `me` require a logged-in session.

| Method | Path | Result |
|---|---|---|
| POST | `/api/auth/register` | Create an account and log in |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | Who is logged in (401 if nobody) |
| GET | `/api/decks` | The user's decks, with their cards |
| POST | `/api/decks` | Create a deck (201) |
| DELETE | `/api/decks/{id}` | Delete a deck and its cards (204) |
| GET | `/api/decks/{id}/cards` | Cards in a deck |
| POST | `/api/decks/{id}/cards` | Add a card (201, or 409 if the deck already has it) |
| DELETE | `/api/decks/{id}/cards/{cardId}` | Delete a card (204) |
| GET | `/api/decks/{id}/draw?outdoor=true\|false` | A random card (404 if none match) |

## Running locally
Needs Java 21 and Node.js.

```bash
# 1. backend, on http://localhost:8080 (data is saved in backend/data/)
cd backend
./mvnw spring-boot:run

# 2. frontend, on http://localhost:3000 (in a second terminal, from the repo root)
npm install
npm run dev
```
Other commands: `npm run lint`, `npm run build`, and `./mvnw test` in `backend/`.

## Known limitations
- **Slow first load:** Render's free tier sleeps after 15 minutes without traffic, and waking takes about a minute. If the first request times out, refresh.
- **Logins don't survive restarts:** sessions are kept in the backend's memory, so a sleep, restart, or redeploy logs everyone out. Storing sessions in the database (Spring Session JDBC) would fix this.
- **No editing:** cards and decks can be created and deleted, but not renamed or edited.
- **Schema changes** use Hibernate's `ddl-auto=update` instead of migrations (Flyway/Liquibase), which is fine for a small project but can't rename or drop columns safely.

## Ideas for later
- Get AI suggestions for cards to add to my current deck
- Edit cards and rename decks
- Share a deck with another user
