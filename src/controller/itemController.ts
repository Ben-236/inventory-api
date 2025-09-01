import prisma from "../../prisma";
import { AppError } from "../util/error";
import config from "../config/config";
import type { Request, Response } from "express";
import uploadImageToCloudinary from "../service/imageUploadService";
import codes from "../util/statusCode";

interface MulterRequest extends Request {
  file: Express.Multer.File;
  files: Express.Multer.File[];
}

const uploadHandler = (req: MulterRequest, res: Response) => {
  console.log(req.file);
};

const Item = prisma.item;
const Log = prisma.log;
const User = prisma.user;

export const createItem = async (req: Request, res: Response) => {
  const userId = req.user.id;
  const { name, price, quantity, categoryId, storeId } = req.body as {
    name: string;
    price: string;
    quantity: string;
    categoryId: string;
    storeId: string;
  };

  let imageUrl: string | null = null;
  if (req.file) {
    imageUrl = await uploadImageToCloudinary(req.file);
  }

  const item = await Item.create({
    data: {
      name,
      price: parseFloat(price),
      quantity: parseInt(quantity, 10),
      categoryId: String(categoryId),
      storeId: String(storeId),
      imageUrl,
    },
  });

  export const getAllItems = async (req: Request, res: Response) => {
    const userId = req.user.id;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(codes.forbidden, "Unauthorized");

    const items = await prisma.item.findMany();
    res.status(codes.success).json({ status: "success", items });
  };

  export const updateItemQuantity = async (req: Request, res: Response) => {
    const userId = req.user.id;
    const { id } = req.params;
    const { quantity } = req.body;

    const user = await User.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(codes.forbidden, "Unauthorized");

    if (!id) {
      throw new AppError(codes.badRequest, "Item ID is required");
    }

    const item = await prisma.item.findUnique({ where: { id } });
    if (!item) throw new AppError(codes.notFound, "Item not found");

    const updatedItem = await Item.update({
      where: { id },
      data: { quantity },
    });

    await prisma.log.create({
      data: {
        action: "UPDATE",
        details: `Updated quantity of item: ${item.name}`,
        itemId: id,
        storeId: item.storeId,
        quantity,
      },
    });

    res.status(codes.success).json({ status: "success", updatedItem });
  };

  export const sellItem = async (req: Request, res: Response) => {
    const userId = req.user.id;
    const { id } = req.params;
    const { quantitySold, purchaser } = req.body;

    const user = await User.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(codes.forbidden, "Unauthorized");

    if (!id) {
      throw new AppError(codes.badRequest, "Item ID is required");
    }

    const item = await Item.findUnique({ where: { id } });
    if (!item) throw new AppError(codes.notFound, "Item not found");

    if (item.quantity < quantitySold) {
      throw new AppError(
        codes.badRequest,
        "Insufficient quantity. Kindly restock."
      );
    }

    const updatedItem = await Item.update({
      where: { id },
      data: { quantity: item.quantity - quantitySold },
    });

    await Log.create({
      data: {
        action: "SELL",
        details: `Sold ${quantitySold} of ${item.name} to ${purchaser}`,
        itemId: id,
        storeId: item.storeId,
        quantity: quantitySold,
        purchaser,
      },
    });

    res.status(codes.success).json({ status: "success", updatedItem });
  };

  export const swapItem = async (req: Request, res: Response) => {
    const userId = req.user.id;
    const { itemId, quantity, fromStoreId, toStoreId, direction } = req.body;

    const user = await User.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(codes.forbidden, "Unauthorized");

    const item = await Item.findUnique({ where: { id: itemId } });
    if (!item) throw new AppError(codes.notFound, "Item not found");

    if (direction === "outgoing") {
      if (item.storeId !== fromStoreId) {
        throw new AppError(
          codes.badRequest,
          "Item does not belong to the store"
        );
      }
      if (item.quantity < quantity) {
        throw new AppError(codes.badRequest, "Insufficient quantity");
      }

      await Item.update({
        where: { id: itemId },
        data: { quantity: item.quantity - quantity },
      });

      const newLog = await Log.create({
        data: {
          action: "SWAP_OUTGOING",
          details: `Transferred ${quantity} of ${item.name} to store ${toStoreId}`,
          itemId,
          storeId: fromStoreId,
          quantity,
          toStoreId,
        },
      });

      return res.status(codes.success).json({
        status: "success",
        message: "Product transferred to another store",
        data: { newLog },
      });
    }

    if (direction === "incoming") {
      await prisma.item.update({
        where: { id: itemId },
        data: { quantity: item.quantity + quantity },
      });

      const newLog = await Log.create({
        data: {
          action: "SWAP_INCOMING",
          details: `Received ${quantity} of ${item.name} from store ${fromStoreId}`,
          itemId,
          storeId: toStoreId,
          quantity,
          fromStoreId,
        },
      });

      return res.status(codes.success).json({
        status: "success",
        message: "Product received from another store",
        data: { newLog },
      });
    }

    throw new AppError(
      codes.badRequest,
      "Invalid direction (must be 'incoming' or 'outgoing')"
    );
  };
};
