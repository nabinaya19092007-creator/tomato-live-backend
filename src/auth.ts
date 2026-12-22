
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import {
  Request,
  Response,
  NextFunction
} from "express";
import { config } from "./config";

export type UserRole =
  | "CUSTOMER"
  | "RESTAURANT"
  | "RIDER"
  | "ADMIN";

export interface AuthRequest extends Request {
  userId?: string;
  userRole?: UserRole;
}

export function generateToken(
  userId: string,
  role: UserRole
): string {
  return jwt.sign(
    { userId, role },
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
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication token required"
    });
  }

  const token = header.split(" ")[1];

  try {
    const decoded = jwt.verify(
      token,
      config.jwtSecret
    ) as {
      userId: string;
      role: UserRole;
    };

    if (!decoded.userId || !decoded.role) {
      return res.status(401).json({
        message: "Invalid token payload"
      });
    }

    req.userId = decoded.userId;
    req.userRole = decoded.role;

    next();
  } catch {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
}

export function authorize(...roles: UserRole[]) {
  return (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) => {
    if (!req.userRole || !roles.includes(req.userRole)) {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    next();
  };
}
