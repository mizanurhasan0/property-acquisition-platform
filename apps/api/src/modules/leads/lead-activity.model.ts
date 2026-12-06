import { Schema, model } from "mongoose";
import { LEAD_ACTIVITY_ACTIONS, LEAD_STATUSES } from "@huurbaken/shared";

const activitySchema = new Schema(
  {
    leadId: { type: Schema.Types.ObjectId, ref: "Lead", required: true, index: true },
    action: { type: String, enum: LEAD_ACTIVITY_ACTIONS, required: true },
    previousStatus: { type: String, enum: LEAD_STATUSES },
    newStatus: { type: String, enum: LEAD_STATUSES },
    note: { type: String, maxlength: 2000 },
    performedBy: { type: String, required: true },
    performedById: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
activitySchema.index({ leadId: 1, createdAt: -1 });

export const LeadActivityModel = model("LeadActivity", activitySchema, "leadActivities");
