import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';

// Middleware: requires a valid Bearer token
export async function requireAuth(req, res, next) {
  try {
    // Read Authorization header (expected: "Bearer <token>")
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });
    }

    // Extract token after "Bearer "
    const token = authHeader.slice(7).trim();

    // Verify JWT signature + expiration
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // payload.sub = user id from token
    const userId = Number(payload.sub);
    if (!userId) {
      return res.status(401).json({ error: 'Invalid token payload' });
    }

    // Load current user from DB (ensures user still exists)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'Token user not found' });
    }

    // Attach user to request for downstream handlers
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Middleware factory: restrict endpoint to certain roles
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    next();
  };
}