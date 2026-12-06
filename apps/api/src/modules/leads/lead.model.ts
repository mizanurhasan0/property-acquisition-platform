import { Schema, model, type InferSchemaType } from "mongoose";
import {
  CONTACT_METHODS,
  LEAD_SOURCES,
  LEAD_STATUSES,
  LOCALES,
  OWNER_TYPES,
  PROPERTY_CONDITIONS,
  PROPERTY_TYPES,
  UPLOAD_KINDS,
} from "@huurbaken/shared";

const fileSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    kind: { type: String, enum: UPLOAD_KINDS, required: true },
    originalName: { type: String, required: true, maxlength: 255 },
    mimeType: { type: String, required: true, maxlength: 100 },
    size: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const noteSchema = new Schema(
  {
    text: { type: String, required: true, maxlength: 2000 },
    isFollowUp: { type: Boolean, default: false },
    authorName: { type: String, required: true },
    authorId: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const statusHistorySchema = new Schema(
  {
    from: { type: String, enum: [...LEAD_STATUSES, null], default: null },
    to: { type: String, enum: LEAD_STATUSES, required: true },
    changedBy: { type: String, required: true },
    note: { type: String, maxlength: 2000 },
    at: { type: Date, default: Date.now, required: true },
  },
  { _id: false },
);

const leadSchema = new Schema(
  {
    leadNumber: { type: String, required: true, unique: true },
    status: { type: String, enum: LEAD_STATUSES, default: "new", required: true },
    source: { type: String, enum: LEAD_SOURCES, default: "website", required: true },
    property: {
      type: { type: String, enum: PROPERTY_TYPES, required: true },
      address: {
        street: { type: String, required: true },
        houseNumber: { type: String, required: true },
        postalCode: { type: String, required: true },
        city: { type: String, required: true },
        country: { type: String, required: true },
      },
      livingArea: { type: Number, required: true },
      unitCount: { type: Number, required: true },
      constructionYear: { type: Number, required: true },
      condition: { type: String, enum: PROPERTY_CONDITIONS, required: true },
      description: { type: String },
    },
    rental: {
      isRented: { type: Boolean, required: true },
      tenantCount: { type: Number },
      monthlyRent: { type: Number },
      agreementInformation: { type: String },
    },
    owner: {
      type: { type: String, enum: OWNER_TYPES, required: true },
      firstName: { type: String, required: true },
      lastName: { type: String, required: true },
      email: { type: String, required: true, lowercase: true },
      phone: { type: String, required: true },
      preferredContactMethod: { type: String, enum: CONTACT_METHODS, required: true },
    },
    message: { type: String },
    files: { type: [fileSchema], default: [] },
    notes: { type: [noteSchema], default: [] },
    consents: {
      privacyAccepted: { type: Boolean, required: true },
      marketingAccepted: { type: Boolean, default: false },
      acceptedAt: { type: Date, required: true },
    },
    statusHistory: { type: [statusHistorySchema], default: [] },
    /** Never exposed in API responses. Unique sparse: replays of a POST resolve to the stored lead. */
    idempotencyKey: { type: String, select: false },
    locale: { type: String, enum: LOCALES, default: "nl" },
  },
  { timestamps: true },
);

leadSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
leadSchema.index({ "owner.email": 1 });
leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ createdAt: -1 });
leadSchema.index({ "property.address.city": 1 });
leadSchema.index({ "property.type": 1 });
leadSchema.index({ source: 1 });

export type LeadAttrs = InferSchemaType<typeof leadSchema>;
export const LeadModel = model("Lead", leadSchema, "leads");
