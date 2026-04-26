import prisma from '../lib/prisma.js';

// Parse + validate positive integers
function parsePositiveInt(value) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

// Convert DB shape to API shape
function toLogResponse(log) {
  return {
    id: log.id,
    user_id: log.userId,
    workout_id: log.workoutId,
    duration_min: log.durationMin,
    notes: log.notes,
    completed_at: log.completedAt,
    created_at: log.createdAt,
    updated_at: log.updatedAt,
  };
}

// POST /api/logs (USER only)
export async function createLog(req, res) {
  const { workout_id, duration_min, notes, completed_at } = req.body ?? {};

  const workoutId = parsePositiveInt(workout_id);
  const durationMin = parsePositiveInt(duration_min);
  const completedAt = new Date(completed_at);

  if (!workoutId || !durationMin || Number.isNaN(completedAt.getTime())) {
    return res.status(400).json({
      error: 'workout_id, duration_min, and completed_at are required and must be valid',
    });
  }

  // Ensure referenced workout exists
  const workout = await prisma.workout.findUnique({ where: { id: workoutId } });
  if (!workout) {
    return res.status(404).json({ error: 'Workout not found' });
  }

  const created = await prisma.log.create({
    data: {
      userId: req.user.id,
      workoutId,
      durationMin,
      notes: notes == null ? null : String(notes).trim(),
      completedAt,
    },
  });

  return res.status(201).json(toLogResponse(created));
}

// GET /api/logs (USER only, own logs)
export async function listLogs(req, res) {
  const query = req.query ?? {};
  const allowedKeys = new Set(['workout_id', 'from', 'to']);

  // Catch malformed / unsupported query keys
  for (const key of Object.keys(query)) {
    if (!allowedKeys.has(key)) {
      return res.status(400).json({ error: `Unsupported query parameter: ${key}` });
    }
  }

  const where = { userId: req.user.id };

  if (query.workout_id !== undefined) {
    const workoutId = parsePositiveInt(query.workout_id);
    if (!workoutId) {
      return res.status(400).json({ error: 'workout_id must be a positive integer' });
    }
    where.workoutId = workoutId;
  }

  if (query.from !== undefined || query.to !== undefined) {
    where.completedAt = {};

    if (query.from !== undefined) {
      const from = new Date(query.from);
      if (Number.isNaN(from.getTime())) {
        return res.status(400).json({ error: 'from must be a valid date' });
      }
      where.completedAt.gte = from;
    }

    if (query.to !== undefined) {
      const to = new Date(query.to);
      if (Number.isNaN(to.getTime())) {
        return res.status(400).json({ error: 'to must be a valid date' });
      }
      where.completedAt.lte = to;
    }
  }

  const logs = await prisma.log.findMany({
    where,
    orderBy: { id: 'asc' },
  });

  return res.status(200).json(logs.map(toLogResponse));
}

// GET /api/logs/:id (owner only)
export async function getLogById(req, res) {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'id must be a positive integer' });
  }

  const log = await prisma.log.findUnique({ where: { id } });
  if (!log) {
    return res.status(404).json({ error: 'Log not found' });
  }

  if (log.userId !== req.user.id) {
    return res.status(403).json({ error: 'You can only access your own logs' });
  }

  return res.status(200).json(toLogResponse(log));
}

// PUT /api/logs/:id (owner only)
export async function updateLogById(req, res) {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'id must be a positive integer' });
  }

  const existing = await prisma.log.findUnique({ where: { id } });
  if (!existing) {
    return res.status(404).json({ error: 'Log not found' });
  }

  if (existing.userId !== req.user.id) {
    return res.status(403).json({ error: 'You can only update your own logs' });
  }

  const { duration_min, notes, completed_at } = req.body ?? {};
  const data = {};

  if (duration_min !== undefined) {
    const durationMin = parsePositiveInt(duration_min);
    if (!durationMin) {
      return res.status(400).json({ error: 'duration_min must be a positive integer' });
    }
    data.durationMin = durationMin;
  }

  if (notes !== undefined) {
    data.notes = notes == null ? null : String(notes).trim();
  }

  if (completed_at !== undefined) {
    const completedAt = new Date(completed_at);
    if (Number.isNaN(completedAt.getTime())) {
      return res.status(400).json({ error: 'completed_at must be a valid date' });
    }
    data.completedAt = completedAt;
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({
      error: 'At least one field (duration_min, notes, completed_at) is required',
    });
  }

  const updated = await prisma.log.update({
    where: { id },
    data,
  });

  return res.status(200).json(toLogResponse(updated));
}

// DELETE /api/logs/:id (owner only)
export async function deleteLogById(req, res) {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'id must be a positive integer' });
  }

  const existing = await prisma.log.findUnique({ where: { id } });
  if (!existing) {
    return res.status(404).json({ error: 'Log not found' });
  }

  if (existing.userId !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own logs' });
  }

  const deleted = await prisma.log.delete({ where: { id } });
  return res.status(200).json(toLogResponse(deleted));
}