import { z } from "zod";
import { dateOnly } from "./domain";

// Public booking enquiries: a date range and a set of sites, saved for the team.
// An enquiry is a request for a quote. It never reserves a site.

export const bookingStatuses = ["new", "contacted", "quoted", "confirmed", "closed"] as const;
const identifier = z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9._:-]+$/);
const MAX_CAMPAIGN_DAYS = 731;

export const bookingInput = z.object({
  name: z.string().trim().min(2).max(100),
  company: z.string().trim().max(200).nullable().optional().transform(value => value || null),
  email: z.string().trim().max(254).email().transform(email => email.toLowerCase()),
  phone: z.string().trim().max(30).refine(value => value === "" || (/^[+\d\s().-]+$/.test(value) && value.replace(/\D/g, "").length >= 7 && value.replace(/\D/g, "").length <= 15), "Enter a valid phone number").nullable().optional().transform(value => value || null),
  startDate: dateOnly, endDate: dateOnly,
  siteIds: z.array(identifier).min(1, "Choose at least one site").max(30, "Choose up to 30 sites per enquiry").refine(ids => new Set(ids).size === ids.length, "Duplicate site"),
  message: z.string().trim().max(3000).optional().default(""),
  privacyConsent: z.literal(true, { errorMap: () => ({ message: "Please acknowledge the privacy notice to send a booking enquiry" }) }),
  website: z.string().max(0, "Please leave the website field empty").optional().default(""),
}).strict().superRefine((value, context) => {
  if (value.endDate < value.startDate) context.addIssue({ code: "custom", path: ["endDate"], message: "End date must be on or after the start date" });
  const days = (Date.parse(`${value.endDate}T00:00:00Z`) - Date.parse(`${value.startDate}T00:00:00Z`)) / 86400000 + 1;
  if (days > MAX_CAMPAIGN_DAYS) context.addIssue({ code: "custom", path: ["endDate"], message: "Choose a campaign of two years or less" });
});

export const bookingUpdateInput = z.object({
  id: z.string().uuid(),
  status: z.enum(bookingStatuses).optional(),
  adminNote: z.string().trim().max(2000).nullable().optional(),
}).strict().refine(value => value.status !== undefined || value.adminNote !== undefined, "Supply a status or a note");

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O/1/I: read aloud over the phone without mistakes
/** A short reference a client can quote, e.g. BK-261118-7F3K2Q. Unique by database constraint. */
export function bookingReference(now = new Date()): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const stamp = new Date(now.getTime() + 5.5 * 3600000).toISOString().slice(2, 10).replaceAll("-", "");
  return `BK-${stamp}-${Array.from(bytes, byte => ALPHABET[byte % ALPHABET.length]).join("")}`;
}
