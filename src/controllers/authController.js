// Password hashing library
import bcrypt from 'bcryptjs';

// JWT library for auth tokens
import jwt from 'jsonwebtoken';

// Shared Prisma client
import prisma from '../lib/prisma.js';

// Builds a JWT + safe user payload (without passwordHash)
function buildAuthResponse(user) {
  const token = jwt.sign(
    { sub: user.id, role: user.role }, // token payload
    process.env.JWT_SECRET, // secret from .env
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' } // token lifetime
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

// POST /api/auth/signup
export async function signup(req, res, next) {
  try {
    const { name, email, password, role } = req.body ?? {};

    // Basic request validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'name, email, and password are required' });
    }

    // Very simple email format check
    if (!String(email).includes('@')) {
      return res.status(400).json({ error: 'invalid email format' });
    }

    // Keep a minimum password policy
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'password must be at least 6 characters' });
    }

    // Hash password before storing in DB
    const passwordHash = await bcrypt.hash(String(password), 10);

    // Create user in DB (default role USER if not provided)
    const user = await prisma.user.create({
      data: {
        name: String(name).trim(),
        email: String(email).trim().toLowerCase(),
        passwordHash,
        role: role === 'TRAINER' ? 'TRAINER' : 'USER',
      },
    });

    return res.status(201).json(buildAuthResponse(user));
  } catch (error) {
    // Prisma unique constraint violation for duplicate email
    if (error?.code === 'P2002') {
      return res.status(409).json({ error: 'email already exists' });
    }
    next(error);
  }
}

// POST /api/auth/login
export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};

    // Require email/password
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: String(email).trim().toLowerCase() },
    });

    // Do not leak whether email exists
    if (!user) {
      return res.status(401).json({ error: 'invalid email or password' });
    }

    // Compare incoming password to stored hash
    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'invalid email or password' });
    }

    return res.status(200).json(buildAuthResponse(user));
  } catch (error) {
    next(error);
  }
}

// GET /api/auth/me
// Returns currently authenticated user from req.user (set by requireAuth middleware)
export async function me(req, res) {
  return res.status(200).json({ user: req.user });
}