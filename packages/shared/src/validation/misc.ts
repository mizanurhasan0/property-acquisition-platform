import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().min(1, "validation.required").email("validation.email"),
  password: z.string().min(1, "validation.required").max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const contactMessageSchema = z.object({
  name: z.string().trim().min(1, "validation.required").max(120, "validation.tooLong"),
  email: z
    .string()
    .trim()
    .min(1, "validation.required")
    .email("validation.email")
    .max(254, "validation.tooLong"),
  subject: z.string().trim().min(1, "validation.required").max(160, "validation.tooLong"),
  message: z.string().trim().min(10, "validation.messageTooShort").max(4000, "validation.tooLong"),
  privacyAccepted: z.literal(true, { errorMap: () => ({ message: "validation.privacyRequired" }) }),
  website: z.string().max(0).optional(),
});
export type ContactMessageInput = z.infer<typeof contactMessageSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "validation.required").max(200),
  newPassword: z.string().min(12, "validation.passwordTooShort").max(200),
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const updateContactStatusSchema = z.object({ status: z.enum(["new", "read", "answered"]) });
export const listContactQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["new", "read", "answered"]).optional(),
});
export type ListContactQuery = z.infer<typeof listContactQuerySchema>;
