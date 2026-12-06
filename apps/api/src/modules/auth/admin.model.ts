import { Schema, model } from "mongoose";
import { ADMIN_ROLES } from "@huurbaken/shared";

const adminSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ADMIN_ROLES, default: "admin", required: true },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    /** Incremented on logout / password change: invalidates every previously issued JWT. */
    sessionVersion: { type: Number, default: 0, required: true },
  },
  { timestamps: true },
);

export const AdminModel = model("Admin", adminSchema, "admins");
