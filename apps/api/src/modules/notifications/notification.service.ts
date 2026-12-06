import type { Locale, PropertyType } from "@huurbaken/shared";
import { env } from "../../config/env";
import { logger } from "../../config/logger";
import { escapeHtml as h } from "../../utils/html";
import { sendEmail } from "./email.service";

export interface NewLeadNotification {
  id: string;
  leadNumber: string;
  propertyType: PropertyType;
  city: string;
  ownerFirstName: string;
  ownerLastName: string;
  ownerEmail: string;
  locale: Locale;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const PROPERTY_LABEL: Record<Locale, Record<PropertyType, string>> = {
  nl: {
    apartment: "Appartement",
    house: "Woning",
    multi_family: "Meergezinswoning",
    other: "Overig",
  },
  en: {
    apartment: "Apartment",
    house: "House",
    multi_family: "Multi-family property",
    other: "Other",
  },
};

/**
 * Accessible, client-safe layout: lang attribute, semantic headings, 16px+ text, high contrast (#1f2a24 on white),
 * presentation tables, preheader text and no images (nothing to alt-text, nothing blocked by mail clients).
 */
function layout(lang: Locale, title: string, preheader: string, body: string): string {
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${h(title)}</title></head>
<body style="margin:0;padding:0;background:#f4f1ea;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${h(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ea;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;">
<tr><td style="padding:24px 28px 8px;font-family:Arial,Helvetica,sans-serif;font-size:14px;letter-spacing:.04em;color:#1f4d3a;font-weight:bold;">HUURBAKEN</td></tr>
<tr><td style="padding:8px 28px 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#1f2a24;">${body}</td></tr>
</table></td></tr></table></body></html>`;
}

const row = (label: string, value: string): string =>
  `<tr><th scope="row" align="left" style="padding:4px 16px 4px 0;font-weight:bold;white-space:nowrap;">${h(label)}</th><td style="padding:4px 0;">${h(value)}</td></tr>`;

const adminLink = (id: string): string =>
  `${env.WEB_BASE_URL.replace(/\/$/, "")}/admin/leads/${encodeURIComponent(id)}`;

/** Admin notification (English). Reference, type, city, owner name and a link only: no phone, e-mail, files or message. */
export function renderAdminLeadEmail(n: NewLeadNotification): RenderedEmail {
  const link = adminLink(n.id);
  const type = PROPERTY_LABEL.en[n.propertyType];
  const owner = `${n.ownerFirstName} ${n.ownerLastName}`.trim();
  return {
    subject: `New lead ${n.leadNumber} (${n.city})`,
    html: layout(
      "en",
      "New lead received",
      `New lead ${n.leadNumber} in ${n.city}`,
      `
      <h1 style="font-size:20px;margin:0 0 12px;">New lead received</h1>
      <table role="presentation" cellpadding="0" cellspacing="0" style="font-size:16px;">
        ${row("Reference", n.leadNumber)}${row("Property type", type)}${row("City", n.city)}${row("Owner", owner)}
      </table>
      <p style="margin:20px 0;"><a href="${h(link)}" style="background:#1f4d3a;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;display:inline-block;font-weight:bold;">Open lead in admin</a></p>
      <p style="font-size:14px;color:#4a5750;margin:0;">Button not working? Copy this link: ${h(link)}</p>`,
    ),
    text: `New lead received\n\nReference: ${n.leadNumber}\nProperty type: ${type}\nCity: ${n.city}\nOwner: ${owner}\n\nOpen in admin: ${link}\n`,
  };
}

/** Confirmation to the property owner in the lead's locale. Reference number only: no data echo, no promises. */
export function renderOwnerLeadEmail(n: NewLeadNotification): RenderedEmail {
  const name = n.ownerFirstName;
  const ref = n.leadNumber;
  if (n.locale === "en") {
    return {
      subject: `We received your request (${ref})`,
      html: layout(
        "en",
        "We received your request",
        `Your reference number is ${ref}`,
        `
        <h1 style="font-size:20px;margin:0 0 12px;">We received your request</h1>
        <p style="margin:0 0 12px;">Dear ${h(name)},</p>
        <p style="margin:0 0 12px;">Thank you for submitting your property details. Your reference number is <strong>${h(ref)}</strong>.</p>
        <p style="margin:0 0 12px;">We will review your submission and get back to you using your preferred contact method. This confirmation is not an offer and does not create any obligation.</p>
        <p style="margin:0 0 12px;">Please keep your reference number for any correspondence. If you did not submit this request, you can ignore this message.</p>
        <p style="margin:0;">Kind regards,<br>Huurbaken</p>`,
      ),
      text: `Dear ${name},\n\nThank you for submitting your property details. Your reference number is ${ref}.\n\nWe will review your submission and get back to you using your preferred contact method. This confirmation is not an offer and does not create any obligation.\n\nPlease keep your reference number for any correspondence. If you did not submit this request, you can ignore this message.\n\nKind regards,\nHuurbaken\n`,
    };
  }
  return {
    subject: `Wij hebben uw aanvraag ontvangen (${ref})`,
    html: layout(
      "nl",
      "Wij hebben uw aanvraag ontvangen",
      `Uw referentienummer is ${ref}`,
      `
      <h1 style="font-size:20px;margin:0 0 12px;">Wij hebben uw aanvraag ontvangen</h1>
      <p style="margin:0 0 12px;">Beste ${h(name)},</p>
      <p style="margin:0 0 12px;">Bedankt voor het indienen van de gegevens van uw woning. Uw referentienummer is <strong>${h(ref)}</strong>.</p>
      <p style="margin:0 0 12px;">Wij beoordelen uw aanvraag en nemen contact met u op via uw gewenste contactmethode. Deze bevestiging is geen aanbod en brengt geen verplichtingen met zich mee.</p>
      <p style="margin:0 0 12px;">Bewaar uw referentienummer voor eventuele correspondentie. Heeft u deze aanvraag niet zelf ingediend, dan kunt u dit bericht negeren.</p>
      <p style="margin:0;">Met vriendelijke groet,<br>Huurbaken</p>`,
    ),
    text: `Beste ${name},\n\nBedankt voor het indienen van de gegevens van uw woning. Uw referentienummer is ${ref}.\n\nWij beoordelen uw aanvraag en nemen contact met u op via uw gewenste contactmethode. Deze bevestiging is geen aanbod en brengt geen verplichtingen met zich mee.\n\nBewaar uw referentienummer voor eventuele correspondentie. Heeft u deze aanvraag niet zelf ingediend, dan kunt u dit bericht negeren.\n\nMet vriendelijke groet,\nHuurbaken\n`,
  };
}

export interface ContactNotification {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
}

function renderAdminContactEmail(m: ContactNotification): RenderedEmail {
  const link = `${env.WEB_BASE_URL.replace(/\/$/, "")}/admin/contact`;
  const subject = m.subject.replace(/[\r\n]+/g, " ").slice(0, 120);
  return {
    subject: `Contact form: ${subject}`,
    html: layout(
      "en",
      "New contact message",
      `Contact message from ${m.name}`,
      `
      <h1 style="font-size:20px;margin:0 0 12px;">New contact message</h1>
      <table role="presentation" cellpadding="0" cellspacing="0" style="font-size:16px;">${row("From", `${m.name} <${m.email}>`)}${row("Subject", m.subject)}</table>
      <p style="margin:16px 0 4px;font-weight:bold;">Message</p>
      <p style="margin:0 0 20px;white-space:pre-wrap;">${h(m.message)}</p>
      <p style="margin:0;"><a href="${h(link)}" style="color:#1f4d3a;font-weight:bold;">Open the contact inbox</a></p>
      <p style="font-size:14px;color:#4a5750;margin:12px 0 0;">You can reply directly to this e-mail.</p>`,
    ),
    text: `New contact message\n\nFrom: ${m.name} <${m.email}>\nSubject: ${m.subject}\n\n${m.message}\n\nInbox: ${link}\n`,
  };
}

/** Fire-and-forget: call without await. Never throws. */
export function notifyNewLead(n: NewLeadNotification): void {
  void (async () => {
    try {
      if (env.ADMIN_NOTIFY_EMAIL) {
        await sendEmail({ to: env.ADMIN_NOTIFY_EMAIL, ...renderAdminLeadEmail(n) }, "lead-admin");
      } else {
        logger.info({ tag: "lead-admin" }, "email skipped (ADMIN_NOTIFY_EMAIL not set)");
      }
      await sendEmail({ to: n.ownerEmail, ...renderOwnerLeadEmail(n) }, "lead-owner");
    } catch (err) {
      logger.error({ err }, "notifyNewLead failed");
    }
  })();
}

export function notifyContactMessage(m: ContactNotification): void {
  void (async () => {
    try {
      if (!env.ADMIN_NOTIFY_EMAIL) {
        logger.info({ tag: "contact-admin" }, "email skipped (ADMIN_NOTIFY_EMAIL not set)");
        return;
      }
      await sendEmail(
        { to: env.ADMIN_NOTIFY_EMAIL, replyTo: m.email, ...renderAdminContactEmail(m) },
        "contact-admin",
      );
    } catch (err) {
      logger.error({ err }, "notifyContactMessage failed");
    }
  })();
}
