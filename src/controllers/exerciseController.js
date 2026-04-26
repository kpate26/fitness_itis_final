// import prisma from '../lib/prisma.js';

// // Allowed enum values for validation
// const ALLOWED_MUSCLE_GROUPS = new Set([
//   'CHEST',
//   'BACK',
//   'LEGS',
//   'SHOULDERS',
//   'ARMS',
//   'CORE',
//   'CARDIO',
// ]);

// const ALLOWED_DIFFICULTIES = new Set(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);

// // Convert DB shape -> API response shape
// function toExerciseResponse(exercise) {
//   return {
//     id: exercise.id,
//     name: exercise.name,
//     description: exercise.description,
//     muscle_group: exercise.muscleGroup,
//     difficulty: exercise.difficulty,
//     created_by: exercise.createdBy,
//     created_at: exercise.createdAt,
//     updated_at: exercise.updatedAt,
//   };
// }

// // Parse and validate :id params
// function parsePositiveId(value) {
//   const id = Number.parseInt(value, 10);
//   if (!Number.isInteger(id) || id <= 0) return null;
//   return id;
// }

// // POST /api/exercises (TRAINER only)
// export async function createExercise(req, res) {
//   const { name, description, muscle_group, difficulty } = req.body ?? {};

//   if (!name || !description || !muscle_group || !difficulty) {
//     return res.status(400).json({
//       error: 'name, description, muscle_group, and difficulty are required',
//     });
//   }

//   if (!ALLOWED_MUSCLE_GROUPS.has(muscle_group)) {
//     return res.status(400).json({ error: 'invalid muscle_group value' });
//   }

//   if (!ALLOWED_DIFFICULTIES.has(difficulty)) {
//     return res.status(400).json({ error: 'invalid difficulty value' });
//   }

//   const created = await prisma.exercise.create({
//     data: {
//       name: String(name).trim(),
//       description: String(description).trim(),
//       muscleGroup: muscle_group,
//       difficulty,
//       createdBy: req.user.id, // ownership
//     },
//   });

//   return res.status(201).json(toExerciseResponse(created));
// }

// // GET /api/exercises (authenticated users)
// export async function listExercises(req, res) {
//   const query = req.query ?? {};
//   const allowedKeys = new Set(['muscle_group', 'difficulty']);

//   // Reject unsupported/malformed query keys
//   for (const key of Object.keys(query)) {
//     if (!allowedKeys.has(key)) {
//       return res.status(400).json({ error: `Unsupported query parameter: ${key}` });
//     }
//   }

//   const where = {};

//   if (query.muscle_group !== undefined) {
//     if (
//       typeof query.muscle_group !== 'string' ||
//       !ALLOWED_MUSCLE_GROUPS.has(query.muscle_group)
//     ) {
//       return res.status(400).json({ error: 'invalid muscle_group query parameter' });
//     }
//     where.muscleGroup = query.muscle_group;
//   }

//   if (query.difficulty !== undefined) {
//     if (
//       typeof query.difficulty !== 'string' ||
//       !ALLOWED_DIFFICULTIES.has(query.difficulty)
//     ) {
//       return res.status(400).json({ error: 'invalid difficulty query parameter' });
//     }
//     where.difficulty = query.difficulty;
//   }

//   const exercises = await prisma.exercise.findMany({
//     where,
//     orderBy: { id: 'asc' },
//   });

//   return res.status(200).json(exercises.map(toExerciseResponse));
// }

// // GET /api/exercises/:id
// export async function getExerciseById(req, res) {
//   const id = parsePositiveId(req.params.id);
//   if (!id) {
//     return res.status(400).json({ error: 'id must be a positive integer' });
//   }

//   const exercise = await prisma.exercise.findUnique({ where: { id } });
//   if (!exercise) {
//     return res.status(404).json({ error: 'Exercise not found' });
//   }

//   return res.status(200).json(toExerciseResponse(exercise));
// }

// // PUT /api/exercises/:id (TRAINER + owner only)
// export async function updateExerciseById(req, res) {
//   const id = parsePositiveId(req.params.id);
//   if (!id) {
//     return res.status(400).json({ error: 'id must be a positive integer' });
//   }

//   const existing = await prisma.exercise.findUnique({ where: { id } });
//   if (!existing) {
//     return res.status(404).json({ error: 'Exercise not found' });
//   }

//   // Ownership check
//   if (existing.createdBy !== req.user.id) {
//     return res.status(403).json({ error: 'Only the trainer who created this exercise can update it' });
//   }

//   const body = req.body ?? {};
//   const data = {};

//   // Optional update fields (partial update in PUT for simplicity)
//   if (Object.hasOwn(body, 'name')) {
//     if (!body.name || typeof body.name !== 'string') {
//       return res.status(400).json({ error: 'name must be a non-empty string' });
//     }
//     data.name = body.name.trim();
//   }

//   if (Object.hasOwn(body, 'description')) {
//     if (!body.description || typeof body.description !== 'string') {
//       return res.status(400).json({ error: 'description must be a non-empty string' });
//     }
//     data.description = body.description.trim();
//   }

//   if (Object.hasOwn(body, 'muscle_group')) {
//     if (!ALLOWED_MUSCLE_GROUPS.has(body.muscle_group)) {
//       return res.status(400).json({ error: 'invalid muscle_group value' });
//     }
//     data.muscleGroup = body.muscle_group;
//   }

//   if (Object.hasOwn(body, 'difficulty')) {
//     if (!ALLOWED_DIFFICULTIES.has(body.difficulty)) {
//       return res.status(400).json({ error: 'invalid difficulty value' });
//     }
//     data.difficulty = body.difficulty;
//   }

//   if (Object.keys(data).length === 0) {
//     return res.status(400).json({ error: 'At least one updatable field is required' });
//   }

//   const updated = await prisma.exercise.update({
//     where: { id },
//     data,
//   });

//   return res.status(200).json(toExerciseResponse(updated));
// }

// // DELETE /api/exercises/:id (TRAINER + owner only)
// export async function deleteExerciseById(req, res) {
//   const id = parsePositiveId(req.params.id);
//   if (!id) {
//     return res.status(400).json({ error: 'id must be a positive integer' });
//   }

//   const existing = await prisma.exercise.findUnique({ where: { id } });
//   if (!existing) {
//     return res.status(404).json({ error: 'Exercise not found' });
//   }

//   // Ownership check
//   if (existing.createdBy !== req.user.id) {
//     return res.status(403).json({ error: 'Only the trainer who created this exercise can delete it' });
//   }

//   const deleted = await prisma.exercise.delete({ where: { id } });
//   return res.status(200).json(toExerciseResponse(deleted));
// }


import prisma from '../lib/prisma.js';

// Allowed enum values for validation
const ALLOWED_MUSCLE_GROUPS = new Set([
  'CHEST',
  'BACK',
  'LEGS',
  'SHOULDERS',
  'ARMS',
  'CORE',
  'CARDIO',
]);

const ALLOWED_DIFFICULTIES = new Set(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);

// Convert DB shape -> API response shape
function toExerciseResponse(exercise) {
  return {
    id: exercise.id,
    name: exercise.name,
    description: exercise.description,
    muscle_group: exercise.muscleGroup,
    difficulty: exercise.difficulty,
    created_by: exercise.createdBy,
    created_at: exercise.createdAt,
    updated_at: exercise.updatedAt,
  };
}

// Parse and validate :id params
function parsePositiveId(value) {
  const id = Number.parseInt(value, 10);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// POST /api/exercises (TRAINER only)
export async function createExercise(req, res) {
  const { name, description, muscle_group, difficulty } = req.body ?? {};

  if (!name || !description || !muscle_group || !difficulty) {
    return res.status(400).json({
      error: 'name, description, muscle_group, and difficulty are required',
    });
  }

  if (!ALLOWED_MUSCLE_GROUPS.has(muscle_group)) {
    return res.status(400).json({ error: 'invalid muscle_group value' });
  }

  if (!ALLOWED_DIFFICULTIES.has(difficulty)) {
    return res.status(400).json({ error: 'invalid difficulty value' });
  }

  const created = await prisma.exercise.create({
    data: {
      name: String(name).trim(),
      description: String(description).trim(),
      muscleGroup: muscle_group,
      difficulty,
      createdBy: req.user.id, // ownership
    },
  });

  return res.status(201).json(toExerciseResponse(created));
}

// GET /api/exercises (authenticated users)
export async function listExercises(req, res) {
  const query = req.query ?? {};
  const allowedKeys = new Set(['muscle_group', 'difficulty']);

  // Reject unsupported/malformed query keys
  for (const key of Object.keys(query)) {
    if (!allowedKeys.has(key)) {
      return res.status(400).json({ error: `Unsupported query parameter: ${key}` });
    }
  }

  const where = {};

  if (query.muscle_group !== undefined) {
    if (
      typeof query.muscle_group !== 'string' ||
      !ALLOWED_MUSCLE_GROUPS.has(query.muscle_group)
    ) {
      return res.status(400).json({ error: 'invalid muscle_group query parameter' });
    }
    where.muscleGroup = query.muscle_group;
  }

  if (query.difficulty !== undefined) {
    if (
      typeof query.difficulty !== 'string' ||
      !ALLOWED_DIFFICULTIES.has(query.difficulty)
    ) {
      return res.status(400).json({ error: 'invalid difficulty query parameter' });
    }
    where.difficulty = query.difficulty;
  }

  const exercises = await prisma.exercise.findMany({
    where,
    orderBy: { id: 'asc' },
  });

  return res.status(200).json(exercises.map(toExerciseResponse));
}

// GET /api/exercises/:id
export async function getExerciseById(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'id must be a positive integer' });
  }

  const exercise = await prisma.exercise.findUnique({ where: { id } });
  if (!exercise) {
    return res.status(404).json({ error: 'Exercise not found' });
  }

  return res.status(200).json(toExerciseResponse(exercise));
}

// PUT /api/exercises/:id (TRAINER + owner only)
export async function updateExerciseById(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'id must be a positive integer' });
  }

  const existing = await prisma.exercise.findUnique({ where: { id } });
  if (!existing) {
    return res.status(404).json({ error: 'Exercise not found' });
  }

  // Ownership check
  if (existing.createdBy !== req.user.id) {
    return res.status(403).json({
      error: 'Only the trainer who created this exercise can update it',
    });
  }

  const body = req.body ?? {};
  const data = {};

  // Optional update fields
  if (Object.hasOwn(body, 'name')) {
    if (!body.name || typeof body.name !== 'string') {
      return res.status(400).json({ error: 'name must be a non-empty string' });
    }
    data.name = body.name.trim();
  }

  if (Object.hasOwn(body, 'description')) {
    if (!body.description || typeof body.description !== 'string') {
      return res.status(400).json({ error: 'description must be a non-empty string' });
    }
    data.description = body.description.trim();
  }

  if (Object.hasOwn(body, 'muscle_group')) {
    if (!ALLOWED_MUSCLE_GROUPS.has(body.muscle_group)) {
      return res.status(400).json({ error: 'invalid muscle_group value' });
    }
    data.muscleGroup = body.muscle_group;
  }

  if (Object.hasOwn(body, 'difficulty')) {
    if (!ALLOWED_DIFFICULTIES.has(body.difficulty)) {
      return res.status(400).json({ error: 'invalid difficulty value' });
    }
    data.difficulty = body.difficulty;
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ error: 'At least one updatable field is required' });
  }

  const updated = await prisma.exercise.update({
    where: { id },
    data,
  });

  return res.status(200).json(toExerciseResponse(updated));
}

// DELETE /api/exercises/:id (TRAINER + owner only)
export async function deleteExerciseById(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'id must be a positive integer' });
  }

  const existing = await prisma.exercise.findUnique({ where: { id } });
  if (!existing) {
    return res.status(404).json({ error: 'Exercise not found' });
  }

  // Ownership check
  if (existing.createdBy !== req.user.id) {
    return res.status(403).json({
      error: 'Only the trainer who created this exercise can delete it',
    });
  }

  const deleted = await prisma.exercise.delete({ where: { id } });
  return res.status(200).json(toExerciseResponse(deleted));
}