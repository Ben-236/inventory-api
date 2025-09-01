import type { Request, Response, NextFunction } from "express";
import * as jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";
import config from "../config/config";
import prisma from "../../prisma";
import type { User } from "@prisma/client";
import { AppError } from "../util/error";
import codes from "../util/statusCode";

declare global {
  namespace Express {
    interface Request {
      user: User;
    }
  }
}

const User = prisma.user;
const jwtSecret = config.jwtSecret;
const jwtExpiration = config.jwtExpires;

export const generateUserToken = <T extends { id: string }>(user: T) => {
  return jwt.sign({ id: user.id }, jwtSecret, {
    expiresIn: jwtExpiration || "1d",
  });
};

export const authenticateUserToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    throw new AppError(codes.unAuthorized, "Invalid token");
  }

  const token = authHeader.split(" ")[1];

  if (!token) {
        throw new AppError(codes.unAuthorized, "You are not logged in!");
      }

  try {
    const decoded = jwt.verify(token, jwtSecret);

    if (typeof decoded !== "object" || !("id" in decoded)) {
      throw new AppError(codes.forbidden, "Invalid token payload");
    }

    const user = await User.findUnique({
      where: {
        id: (decoded as JwtPayload & { id: string }).id,
      },
    });

    if (!user) {
      throw new AppError(codes.notFound, "User not found");
    }

    req.user = user;
    next();
  } catch {
    throw new AppError(codes.forbidden, "Unauthorized");
  }
};
