Import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { Request, Response, NextFunction } from "express";
import { config } from "./config";

export function generateToken(userId: string): string {
  return jwt.sign(
    { userId },
    config.jwtSecret,
    { expiresIn: "7d" }
  );
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(
  password: string,
  hashedPassword: string
) {
  return bcrypt.compare(password, hashedPassword);
}

export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication token required"
    });
  }

  const token = header.split(" ")[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as {
      userId: string;
    };

    (req as any).userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
}
