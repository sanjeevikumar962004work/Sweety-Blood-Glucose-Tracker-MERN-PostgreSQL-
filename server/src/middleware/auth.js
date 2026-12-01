import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { getDb } from '../db/index.js';

export async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({
      error: 'Access denied. No authentication token provided.',
    });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({
      error: 'Malformed authorization header. Expected "Bearer <token>".',
    });
  }

  const token = parts[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const db = getDb();
    const userResult = await db.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [decoded.id]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        error: 'Invalid or expired authentication session. Please log in again.',
      });
    }

    req.user = userResult.rows[0];
    return next();
  } catch (err) {
    return res.status(401).json({
      error: 'Invalid or expired authentication session. Please log in again.',
    });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({
        error: `Access denied. ${role.charAt(0).toUpperCase() + role.slice(1)} account required.`,
      });
    }
    return next();
  };
}
