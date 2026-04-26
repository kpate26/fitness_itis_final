import prisma from '../lib/prisma.js';

// Shared shape for basic workout response
function toWorkoutSummary(workout) {
  return {
    id: workout.id,
    name: workout.name,
    description: workout.description,
    created_by: workout.createdBy,
    created_at: workout.createdAt,
    updated_at: workout.updatedAt,
  };
}

// Parse and validate positive integer IDs
function parsePositiveId(value) {
  const id = Number.parseInt(value, 10);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// Verify workout exists and belongs to current trainer
async function assertWorkoutOwner(workoutId, userId) {
  const workout = await prisma.workout.findUnique({
    where: { id: workoutId },
  });

  if (!workout) {
    return { error: { status: 404, message: 'Workout not found' } };
  }

  if (workout.createdBy !== userId) {
    return {
      error: {
        status: 403,
        message: 'Only the trainer who created this workout may modify it',
      },
    };
  }

  return { workout };
}

// POST /api/workouts (TRAINER only)
export async function createWorkout(req, res) {
  const { name, description, exercises } = req.body ?? {};

  if (!name || !description) {
    return res.status(400).json({ error: 'name and description are required' });
  }

  // Optional nested exercises list
  const inputExercises = Array.isArray(exercises) ? exercises : [];
  if (exercises !== undefined && !Array.isArray(exercises)) {
    return res.status(400).json({ error: 'exercises must be an array when provided' });
  }

  // Validate nested exercise entries and order uniqueness
  const parsedExercises = [];
  const usedOrders = new Set();

  for (let i = 0; i < inputExercises.length; i += 1) {
    const item = inputExercises[i];

    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return res.status(400).json({ error: `exercises[${i}] must be an object` });
    }

    const exerciseId = parsePositiveId(item.exercise_id);
    const order = parsePositiveId(item.order);

    if (!exerciseId) {
      return res.status(400).json({ error: `exercises[${i}].exercise_id must be a positive integer` });
    }
    if (!order) {
      return res.status(400).json({ error: `exercises[${i}].order must be a positive integer` });
    }
    if (usedOrders.has(order)) {
      return res.status(400).json({ error: 'exercise order values must be unique within a workout' });
    }
    usedOrders.add(order);

    const sets = item.sets == null ? null : parsePositiveId(item.sets);
    const reps = item.reps == null ? null : parsePositiveId(item.reps);
    const durationSec = item.duration_sec == null ? null : parsePositiveId(item.duration_sec);

    if (item.sets != null && !sets) {
      return res.status(400).json({ error: `exercises[${i}].sets must be a positive integer` });
    }
    if (item.reps != null && !reps) {
      return res.status(400).json({ error: `exercises[${i}].reps must be a positive integer` });
    }
    if (item.duration_sec != null && !durationSec) {
      return res.status(400).json({ error: `exercises[${i}].duration_sec must be a positive integer` });
    }

    parsedExercises.push({ exerciseId, order, sets, reps, durationSec });
  }

  // Ensure all exercise IDs exist
  if (parsedExercises.length > 0) {
    const ids = [...new Set(parsedExercises.map((e) => e.exerciseId))];
    const existing = await prisma.exercise.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });

    if (existing.length !== ids.length) {
      return res.status(400).json({ error: 'one or more exercise_id values do not exist' });
    }
  }

  // Create workout + junction rows in one transaction
  const created = await prisma.$transaction(async (tx) => {
    const workout = await tx.workout.create({
      data: {
        name: String(name).trim(),
        description: String(description).trim(),
        createdBy: req.user.id,
      },
    });

    if (parsedExercises.length > 0) {
      await tx.workoutExercise.createMany({
        data: parsedExercises.map((e) => ({
          workoutId: workout.id,
          exerciseId: e.exerciseId,
          sets: e.sets,
          reps: e.reps,
          durationSec: e.durationSec,
          order: e.order,
        })),
      });
    }

    return tx.workout.findUnique({
      where: { id: workout.id },
      include: {
        workoutExercises: {
          orderBy: { order: 'asc' },
          include: {
            exercise: {
              select: {
                id: true,
                name: true,
                muscleGroup: true,
                difficulty: true,
              },
            },
          },
        },
      },
    });
  });

  return res.status(201).json({
    ...toWorkoutSummary(created),
    exercises: created.workoutExercises.map((x) => ({
      order: x.order,
      sets: x.sets,
      reps: x.reps,
      duration_sec: x.durationSec,
      exercise: {
        id: x.exercise.id,
        name: x.exercise.name,
        muscle_group: x.exercise.muscleGroup,
        difficulty: x.exercise.difficulty,
      },
    })),
  });
}

// GET /api/workouts
export async function listWorkouts(_req, res) {
  const workouts = await prisma.workout.findMany({
    orderBy: { id: 'asc' },
  });

  return res.status(200).json(workouts.map(toWorkoutSummary));
}

// GET /api/workouts/:id
export async function getWorkoutById(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'id must be a positive integer' });
  }

  const workout = await prisma.workout.findUnique({
    where: { id },
    include: {
      workoutExercises: {
        orderBy: { order: 'asc' },
        include: {
          exercise: {
            select: {
              id: true,
              name: true,
              muscleGroup: true,
              difficulty: true,
            },
          },
        },
      },
    },
  });

  if (!workout) {
    return res.status(404).json({ error: 'Workout not found' });
  }

  return res.status(200).json({
    ...toWorkoutSummary(workout),
    exercises: workout.workoutExercises.map((x) => ({
      order: x.order,
      sets: x.sets,
      reps: x.reps,
      duration_sec: x.durationSec,
      exercise: {
        id: x.exercise.id,
        name: x.exercise.name,
        muscle_group: x.exercise.muscleGroup,
        difficulty: x.exercise.difficulty,
      },
    })),
  });
}

// PUT /api/workouts/:id (TRAINER owner only)
export async function updateWorkout(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'id must be a positive integer' });
  }

  const ownership = await assertWorkoutOwner(id, req.user.id);
  if (ownership.error) {
    return res.status(ownership.error.status).json({ error: ownership.error.message });
  }

  const { name, description } = req.body ?? {};
  const data = {};

  // Allow updating name/description only
  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'name must be a non-empty string' });
    }
    data.name = name.trim();
  }

  if (description !== undefined) {
    if (typeof description !== 'string' || !description.trim()) {
      return res.status(400).json({ error: 'description must be a non-empty string' });
    }
    data.description = description.trim();
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ error: 'At least one field (name/description) is required' });
  }

  const updated = await prisma.workout.update({
    where: { id },
    data,
  });

  return res.status(200).json(toWorkoutSummary(updated));
}

// DELETE /api/workouts/:id (TRAINER owner only)
export async function deleteWorkout(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'id must be a positive integer' });
  }

  const ownership = await assertWorkoutOwner(id, req.user.id);
  if (ownership.error) {
    return res.status(ownership.error.status).json({ error: ownership.error.message });
  }

  const deleted = await prisma.workout.delete({
    where: { id },
  });

  return res.status(200).json(toWorkoutSummary(deleted));
}