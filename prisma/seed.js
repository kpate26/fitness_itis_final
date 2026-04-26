import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import prismaPkg from '@prisma/client';

const { PrismaClient, Role, MuscleGroup, Difficulty } = prismaPkg;

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  // 1) Reset all tables + IDs (deterministic)
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE "Log", "WorkoutExercise", "Workout", "Exercise", "User"
    RESTART IDENTITY CASCADE;
  `);

  // 2) Fixed credentials
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const trainer1 = await prisma.user.create({
    data: { name: 'Trainer One', email: 'trainer1@example.com', passwordHash, role: Role.TRAINER },
  });
  const trainer2 = await prisma.user.create({
    data: { name: 'Trainer Two', email: 'trainer2@example.com', passwordHash, role: Role.TRAINER },
  });
  const user1 = await prisma.user.create({
    data: { name: 'User One', email: 'user1@example.com', passwordHash, role: Role.USER },
  });
  const user2 = await prisma.user.create({
    data: { name: 'User Two', email: 'user2@example.com', passwordHash, role: Role.USER },
  });

  // 3) Exercises
  const ex1 = await prisma.exercise.create({
    data: {
      name: 'Bench Press',
      description: 'Chest compound lift',
      muscleGroup: MuscleGroup.CHEST,
      difficulty: Difficulty.INTERMEDIATE,
      createdBy: trainer1.id,
    },
  });
  const ex2 = await prisma.exercise.create({
    data: {
      name: 'Bodyweight Squat',
      description: 'Leg movement',
      muscleGroup: MuscleGroup.LEGS,
      difficulty: Difficulty.BEGINNER,
      createdBy: trainer1.id,
    },
  });

  // 4) Workouts
  const w1 = await prisma.workout.create({
    data: { name: 'Upper Body Blast', description: 'Upper body session', createdBy: trainer1.id },
  });
  const w2 = await prisma.workout.create({
    data: { name: 'Leg Day Basics', description: 'Leg focused session', createdBy: trainer2.id },
  });

  await prisma.workoutExercise.createMany({
    data: [
      { workoutId: w1.id, exerciseId: ex1.id, order: 1, sets: 4, reps: 10, durationSec: null },
      { workoutId: w1.id, exerciseId: ex2.id, order: 2, sets: 3, reps: 12, durationSec: null },
      { workoutId: w2.id, exerciseId: ex2.id, order: 1, sets: 4, reps: 15, durationSec: null },
    ],
  });

  // 5) Logs
  const l1 = await prisma.log.create({
    data: {
      userId: user1.id,
      workoutId: w1.id,
      durationMin: 45,
      notes: 'Good session',
      completedAt: new Date('2026-04-26T10:00:00.000Z'),
    },
  });

  // 6) Print canonical IDs for testing plan
  console.log({
    users: { trainer1: trainer1.id, trainer2: trainer2.id, user1: user1.id, user2: user2.id },
    exercises: { ex1: ex1.id, ex2: ex2.id },
    workouts: { w1: w1.id, w2: w2.id },
    logs: { l1: l1.id },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });