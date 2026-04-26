# Final Project Template

This repository provides the **folder structure** for your team’s final project. All implementation is left to students.

# Fitness ITIS API
 
REST API for fitness/workout tracking

 
---
 
## Features
 
- JWT authentication (`signup`, `login`, `me`)
- Role-based authorization (`TRAINER`, `USER`)
- Full CRUD for:
  - Exercises
  - Workouts
  - Logs
- Ownership checks for protected updates/deletes
- Query filtering + validation
- Error handling for `400`, `401`, `403`, `404`, `409`
- Swagger/OpenAPI documentation
 
---
 
## Tech Stack
 
- Node.js + Express
- PostgreSQL
- Prisma ORM
- JWT (`jsonwebtoken`)
- Password hashing (`bcryptjs`)
- Swagger UI (`swagger-ui-express`)
 
---
 
## Local Setup
 
### 1) Install dependencies
 
```bash
npm install

2) Create .env

PORT=3000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:1234@localhost:5432/fitness_itis_db
JWT_SECRET=<your-long-random-secret>
JWT_EXPIRES_IN=1h

3) Generate Prisma client + sync DB
npx prisma generate
npx prisma db push

4) Seed test data
npm run prisma:seed

5) Run server
npm run dev

API: http://localhost:3000
Swagger: http://localhost:3000/api-docs
Health: http://localhost:3000/health

Deployment (Render)

Build Command
npm install && npm run migrate:deploy && npx prisma generate && npm run seed:prod

Start Command
npm start

Required Environment Variables (Render)
DATABASE_URL
JWT_SECRET
JWT_EXPIRES_IN=1h
NODE_ENV=production

Scripts
"scripts": {
  "dev": "node --env-file=.env --watch src/server.js",
  "start": "node src/server.js",
  "prisma:generate": "prisma generate",
  "prisma:seed": "prisma db seed",
  "migrate:deploy": "prisma migrate deploy",
  "seed:prod": "prisma db seed"
}

Seeded Test Accounts
trainer1@example.com / Password123! (trainer owner)
trainer2@example.com / Password123! (trainer non-owner)
user1@example.com / Password123! (user owner)
user2@example.com / Password123! (user non-owner)

Testing Notes
Use Swagger (/api-docs) for endpoint testing.

Required coverage includes:
Success + error paths for auth, exercises, workouts, logs
Auth/role checks (401 no token, 403 forbidden)
ID validation (400), not-found (404)
Duplicate user signup (409)
Malformed GET query structure returns 400
Example:
/api/exercises?difficulty[level]=BEGINNER
/api/logs?from[date]=2026-01-01

API Groups
/api/auth
/api/exercises
/api/workouts
/api/logs
