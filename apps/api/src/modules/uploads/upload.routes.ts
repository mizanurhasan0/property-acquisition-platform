import { Router } from "express";
import multer from "multer";
import { UPLOAD_LIMITS } from "@huurbaken/shared";
import { asyncHandler } from "../../middleware/async-handler";
import { uploadLimiter } from "../../middleware/rate-limit";
import * as c from "./upload.controller";

// Memory storage only: files are streamed to Cloudinary and never touch disk or Mongo.
const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: UPLOAD_LIMITS.maxFileBytes, files: 1, fields: 5, fieldSize: 1024, parts: 8 },
});

export const uploadRouter = Router();
uploadRouter.post("/", uploadLimiter, parser.single("file"), asyncHandler(c.upload));
