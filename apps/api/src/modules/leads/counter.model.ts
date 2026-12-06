import { Schema, model } from "mongoose";

const counterSchema = new Schema(
  { _id: { type: String, required: true }, seq: { type: Number, default: 0 } },
  { versionKey: false },
);
const CounterModel = model<{ _id: string; seq: number }>("Counter", counterSchema, "counters");

/** Atomically increments and returns the next value of a named counter. */
export async function nextSequence(name: string): Promise<number> {
  const doc = await CounterModel.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, new: true },
  ).lean();
  return doc!.seq;
}
