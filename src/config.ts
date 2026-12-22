
import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: Number(process.env.PORT) || 3000,

  databaseUrl: process.env.DATABASE_URL || "",

  redisUrl:
    process.env.REDIS_URL || "redis://localhost:6379",

  jwtSecret: process.env.JWT_SECRET || ""
};

if (!config.databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

if (!config.jwtSecret) {
  throw new Error("JWT_SECRET is required");
}
