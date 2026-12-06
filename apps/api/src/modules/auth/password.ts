import argon2 from "argon2";

const OPTS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export const hashPassword = (pw: string): Promise<string> => argon2.hash(pw, OPTS);

export async function verifyPassword(hash: string, pw: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, pw);
  } catch {
    return false;
  }
}

let dummy: Promise<string> | undefined;
/** Verifies against a throwaway hash so unknown-email logins take about as long as wrong-password ones. */
export async function burnVerifyTime(pw: string): Promise<void> {
  dummy ??= hashPassword("dummy-password-for-timing-equalisation");
  await verifyPassword(await dummy, pw);
}
