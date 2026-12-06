import { Resend } from "resend";
import { env } from "../../config/env";
import { logger } from "../../config/logger";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

let client: Resend | null | undefined;
const getClient = (): Resend | null => {
  if (client === undefined) client = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
  return client;
};

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
/** Base delays for the retries (2 retries); +-20 % jitter is applied. */
const RETRY_DELAYS_MS = [500, 2000];
const jitter = (ms: number): number => Math.round(ms * (0.8 + Math.random() * 0.4));

/**
 * Outbox-lite: delivery outcomes per tag since process start (in memory). Failures are additionally logged at
 * `error` level with `emailFailure: true` so they can be alerted on / replayed by hand from the logs + DB.
 */
const emailStats = { sent: 0, failed: 0, skipped: 0, lastFailureAt: null as string | null };

/** Header-injection guard: no CR/LF in anything that ends up in a header. */
const oneLine = (s: string): string => s.replace(/[\r\n]+/g, " ").trim();

/**
 * Sends an email. NEVER throws: failures are logged and returned as `false`.
 * Without RESEND_API_KEY the email is skipped (and logged without recipient details).
 * Recipient addresses are never logged (personal data); only the tag.
 */
export async function sendEmail(msg: EmailMessage, tag: string): Promise<boolean> {
  const resend = getClient();
  if (!resend) {
    emailStats.skipped++;
    logger.info({ tag }, "email skipped (not configured)");
    return false;
  }
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      const { error } = await resend.emails.send({
        from: env.EMAIL_FROM,
        to: msg.to,
        subject: oneLine(msg.subject),
        html: msg.html,
        ...(msg.text ? { text: msg.text } : {}),
        ...(msg.replyTo ? { replyTo: oneLine(msg.replyTo) } : {}),
      });
      if (!error) {
        emailStats.sent++;
        logger.info({ tag, attempt }, "email sent");
        return true;
      }
      logger.warn({ tag, attempt, err: error.message }, "email send failed");
    } catch (err) {
      logger.warn(
        { tag, attempt, err: err instanceof Error ? err.message : String(err) },
        "email send threw",
      );
    }
    const delay = RETRY_DELAYS_MS[attempt];
    if (delay === undefined) break;
    await sleep(jitter(delay));
  }
  emailStats.failed++;
  emailStats.lastFailureAt = new Date().toISOString();
  logger.error(
    { tag, emailFailure: true, failedTotal: emailStats.failed },
    "email failed after retries",
  );
  return false;
}
