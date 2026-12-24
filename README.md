# Scalable AI-Powered Adaptive Mock Interview System

A full-stack starter implementation for the assignment. It uses Next.js App Router + TypeScript, Gemini API, PostgreSQL + Prisma, adaptive follow-up questions, answer scoring, session persistence, and a k6 concurrency simulation.

## Features
- Personalized first question from candidate skills, target role and difficulty.
- Gemini-based answer evaluation: correctness, depth, relevance, total score, feedback.
- Adaptive next question: deeper follow-up for strong answers; simpler follow-up for weak answers.
- Separate persistent interview sessions in PostgreSQL.
- Final score and question-by-question report.
- Input validation, server-side API key, timeout, retry handling and error responses.
- Health endpoint and k6 load-test script.

## Requirements
- Node.js 20.9+ (Node 22 LTS recommended)
- PostgreSQL 14+
- Gemini API key from Google AI Studio
- Optional: k6 for load testing

## Setup (Windows / VS Code)

1. Open Terminal → New Terminal.
2. Install packages:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env.local`.
   ```powershell
   Copy-Item .env.example .env.local
   ```
4. Edit `.env.local` and add:
   - `DATABASE_URL`: your PostgreSQL connection string.
   - `GEMINI_API_KEY`: your Gemini API key.
   Keep this file private. Never commit it to GitHub.
5. Create a PostgreSQL database named `mock_interview` (or update DATABASE_URL to an existing database).
6. Generate Prisma client and create tables:
   ```bash
   npx prisma generate
   npx prisma db push
   ```
7. Start the app:
   ```bash
   npm run dev
   ```
8. Open http://localhost:3000.

## PostgreSQL example
If PostgreSQL is installed locally and the user is `postgres`, a typical URL is:
`postgresql://postgres:YOUR_PASSWORD@localhost:5432/mock_interview?schema=public`

If your database is hosted, use the provider's pooled connection string where available. For production/serverless deployment, use a managed PostgreSQL provider and connection pooling. Do not expose database credentials in frontend code.

## API endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/interviews` | Create session and generate first question |
| GET | `/api/interviews/:id` | Fetch session and question history |
| POST | `/api/interviews/:id/answer` | Evaluate answer and generate adaptive next question |
| POST | `/api/interviews/:id/finish` | Complete session and calculate final score |

### Create interview body
```json
{
  "studentName": "Demo Student",
  "skills": "Java, React, SQL",
  "targetRole": "Full Stack Developer",
  "difficulty": "INTERMEDIATE"
}
```

### Submit answer body
```json
{
  "questionId": "question-id-from-session",
  "answer": "My answer..."
}
```

## Sample interview (illustrative)
Candidate: Demo Student  
Skills: Java, React, SQL  
Role: Full Stack Developer  
Difficulty: Intermediate

1. AI question: What are the four pillars of object-oriented programming in Java?
2. Example answer: Encapsulation, inheritance, polymorphism and abstraction.
3. Illustrative evaluation: Correctness 90, Depth 75, Relevance 95; total 87.
4. Adaptive next question: Explain how runtime polymorphism is achieved using method overriding in Java.
5. Final report: Overall score is calculated from answered questions. Strengths and improvement feedback are stored per answer and shown in the report.

The scores above are examples for documentation only; live scores are produced by Gemini.

## Load test — 500 virtual users
The included `loadtest/interview.js` simulates 500 concurrent virtual users against `/api/health`. It validates that the web service can receive concurrent requests without invoking Gemini 500 times (which may exceed provider quotas and incur cost).

Install k6, start the app, then run:
```bash
k6 run -e BASE_URL=http://localhost:3000 -e VUS=500 -e DURATION=1m loadtest/interview.js
```

This is a basic concurrency simulation, not proof of 500 full AI interviews. To test full interview throughput, add a staged test against a dedicated test environment, control Gemini quotas/cost, and use seeded test accounts. Record actual k6 output in your submission.

## Architecture and 500-user design notes
- Stateless Next.js API routes can be horizontally scaled behind a load balancer.
- Interview state is persisted in PostgreSQL; each request loads and updates only the requested session.
- Add a managed connection pool / PgBouncer and tune database pool size for the deployment platform.
- AI requests are external network calls. The implementation uses request timeouts and bounded retries. For higher production reliability, move Gemini work to a durable queue (for example Redis + BullMQ or a managed task queue) and return a job ID, then poll or stream status.
- Respect Gemini RPM/TPM quotas. Apply a shared distributed rate limiter and queue AI calls; do not rely on per-process in-memory limits when running multiple instances.
- Add authentication/authorization, per-user rate limits, audit logging, and data-retention controls before production use.
- Avoid holding database transactions open while waiting for Gemini. The current implementation does not wrap the AI call in a transaction.
- Use idempotency keys / answer-submission state locking in a production deployment to protect against duplicate concurrent submissions.

## Basic adaptive test cases
See [`docs/test-cases.md`](docs/test-cases.md) for 10 acceptance test cases covering strong/weak adaptation, session isolation, invalid requests, final report and concurrency.

## Testing checklist
- [ ] Start the app and verify `/api/health`.
- [ ] Create an interview with valid fields.
- [ ] Verify a question appears.
- [ ] Submit an answer and verify evaluation scores.
- [ ] Verify next question adapts based on score.
- [ ] Finish and verify final report.
- [ ] Try invalid input and confirm a readable error.
- [ ] Run k6 and save the terminal output.

## Important limitations
This is a functional assignment starter, not a certified production system. Actual support for 500 simultaneous AI interview sessions depends on hosting capacity, PostgreSQL connection pooling, Gemini API quotas, rate limiting, and queue infrastructure. Run and document real load tests before claiming the target has been achieved.

## Screenshots

### ScreenShots

![Screenshot 1](./screenshots/Screenshot.jpeg)

![Screenshot 2](./screenshots/Screenshot1.jpeg)

![Screenshot 3](./screenshots/Screenshot2.jpeg)

![Screenshot 4](./screenshots/Screenshot3.jpeg)

![Screenshot 5](./screenshots/Screenshot4.jpeg)

![Screenshot 6](./screenshots/Screenshot5.jpeg)


