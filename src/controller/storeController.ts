import config from "../config/config";
import type { Request, Response } from "express";
import { AppError } from "../util/error";
import prisma from "../../prisma";
import { boolean } from "joi";
import codes from "../util/statusCode";

export const createStore = async (req: Request, res: Response) => {
  const { name, address } = req.body;
  if (![name, address].every(Boolean)) {
    throw new AppError(codes.badRequest, "All fields required");
  }
  const newStore = await prisma.store.create({
    data: { name, address },
  });
  return res.status(201).json({
    status: "success",
    message: "store created",
    data: { newStore },
  });
};

export const getStore = async (req: Request, res: Response) => {
  const { id } = req.params;

  if (!id) {
    throw new AppError(codes.badRequest, "Store ID is required");
  }

  const store = await prisma.store.findUnique({
    where: { id },
    include: { users: true, items: true, categories: true, logs: true },
  });
  if (!store) {
    throw new AppError(codes.notFound, "Store not found");
  }
  return res.status(codes.success).json({
    status: "success",
    data: { store },
  });
};

export const updateStore = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, address } = req.body;
  if (![name, address].every(Boolean)) {
    throw new AppError(codes.badRequest, "All fields required");
  }

  if (!id) {
    throw new AppError(codes.badRequest, "Store ID is required");
  }

  const updatedStore = await prisma.store.update({
    where: { id },
    data: { name, address },
  });
  return res.status(codes.success).json({
    status: "success",
    message: "store updated",
    data: { updatedStore },
  });
};

export const deleteStore = async (req: Request, res: Response) => {
  const { id } = req.params;

  if (!id) {
    throw new AppError(codes.badRequest, "Store ID is required");
  }

  await prisma.store.delete({ where: { id } });
  return res.status(codes.noContent).json({
    status: "success",
    message: "store deleted",
  });
};

export const getAllStores = async (req: Request, res: Response) => {
  const stores = await prisma.store.findMany({
    include: { users: true, items: true, categories: true, logs: true },
  });
  return res.status(codes.success).json({
    status: "success",
    data: { stores },
  });
};
