import { Schema, model } from "mongoose";
import { CONTACT_MESSAGE_STATUSES } from "@huurbaken/shared";

const contactSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, maxlength: 254 },
    subject: { type: String, required: true, maxlength: 160 },
    message: { type: String, required: true, maxlength: 4000 },
    status: { type: String, enum: CONTACT_MESSAGE_STATUSES, default: "new" },
    privacyAcceptedAt: { type: Date, required: true },
  },
  { timestamps: true },
);
contactSchema.index({ createdAt: -1 });
contactSchema.index({ status: 1, createdAt: -1 });

export const ContactMessageModel = model("ContactMessage", contactSchema, "contactMessages");
