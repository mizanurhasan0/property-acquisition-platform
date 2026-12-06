import type { AdminDto, AuthSessionDto } from "@huurbaken/shared";
import { isoOpt } from "../../utils/dates";
import { AppError } from "../../utils/app-error";
import { AdminModel } from "./admin.model";
import { burnVerifyTime, hashPassword, verifyPassword } from "./password";
import { csrfTokenFor, signSession } from "./tokens";

interface AdminLike {
  _id: unknown;
  name: string;
  email: string;
  role: AdminDto["role"];
  lastLoginAt?: Date | null;
}

const toAdminDto = (a: AdminLike): AdminDto => {
  const last = isoOpt(a.lastLoginAt);
  return {
    _id: String(a._id),
    name: a.name,
    email: a.email,
    role: a.role,
    ...(last ? { lastLoginAt: last } : {}),
  };
};

export async function login(
  email: string,
  password: string,
): Promise<{ session: AuthSessionDto; token: string }> {
  const admin = await AdminModel.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  const valid = admin
    ? await verifyPassword(admin.passwordHash, password)
    : (await burnVerifyTime(password), false);
  if (!admin || !valid || !admin.isActive) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
  admin.lastLoginAt = new Date();
  await admin.save();
  return {
    token: signSession(String(admin._id), admin.sessionVersion),
    session: {
      admin: toAdminDto(admin),
      csrfToken: csrfTokenFor(String(admin._id), admin.sessionVersion),
    },
  };
}

/** Server-side invalidation: bumps sessionVersion so all existing JWTs/CSRF tokens stop working. */
export async function invalidateSessions(adminId: string): Promise<void> {
  await AdminModel.updateOne({ _id: adminId }, { $inc: { sessionVersion: 1 } });
}

export async function getSession(adminId: string): Promise<AuthSessionDto> {
  const admin = await AdminModel.findById(adminId).lean();
  if (!admin) throw AppError.unauthorized();
  return {
    admin: toAdminDto(admin),
    csrfToken: csrfTokenFor(String(admin._id), admin.sessionVersion),
  };
}

/**
 * Verifies the current password, stores the new argon2id hash and bumps sessionVersion so every other
 * session (and its CSRF token) dies. Returns a fresh token + csrf token for the calling session.
 * Wrong current password -> generic 400 INVALID_CREDENTIALS (never 401, so the UI does not treat it as an expired session).
 */
export async function changePassword(
  adminId: string,
  currentPassword: string,
  newPassword: string,
): Promise<{ token: string; csrfToken: string }> {
  const admin = await AdminModel.findById(adminId).select("+passwordHash");
  if (!admin || !admin.isActive) throw AppError.unauthorized();
  if (!(await verifyPassword(admin.passwordHash, currentPassword))) {
    throw AppError.badRequest("INVALID_CREDENTIALS", "Current password is incorrect", {
      currentPassword: ["validation.passwordIncorrect"],
    });
  }
  if (currentPassword === newPassword) {
    throw AppError.badRequest("VALIDATION_ERROR", "Validation failed", {
      newPassword: ["validation.passwordSame"],
    });
  }
  const passwordHash = await hashPassword(newPassword);
  // Optimistic: only if no concurrent logout/password change happened since we read the document.
  const updated = await AdminModel.findOneAndUpdate(
    { _id: admin._id, sessionVersion: admin.sessionVersion },
    { $set: { passwordHash }, $inc: { sessionVersion: 1 } },
    { new: true },
  ).select("sessionVersion");
  if (!updated) throw AppError.conflict("SESSION_CHANGED", "Session changed, please sign in again");
  const id = String(admin._id);
  return {
    token: signSession(id, updated.sessionVersion),
    csrfToken: csrfTokenFor(id, updated.sessionVersion),
  };
}
