import { z } from "zod";
import { BRIEF_BUDGETS, BRIEF_FORMATS, BRIEF_OBJECTIVES } from "./brief";
import { dateOnly } from "./domain";

// A date, with a revision suffix when the notice changes again on the same day.
export const PRIVACY_VERSION = "2026-12-01-r2";
// "transit" and "3d-experience" are kept so that enquiries saved before v12 still read correctly.
export const enquiryServices = ["hoardings", "digital", "station", "train", "street", "atl-btl", "several", "transit", "3d-experience", "moment", "other"] as const;
const briefText = (max: number) => z.string().trim().max(max).optional().transform(value => value || undefined);
/** v34: a one-time message on a digital screen ("Book a Moment"), carried in the enquiry's brief. */
export const momentInput = z.object({
  ref: z.string().regex(/^IN-[A-Z0-9]{6}$/), template: z.enum(["birthday", "anniversary", "launch", "shoutout"]),
  message: z.string().trim().min(2).max(60), from: z.string().trim().max(60).optional().transform(value => value || undefined),
  screen: z.string().trim().max(60).optional(), screenTitle: z.string().trim().max(150).optional(),
  date: dateOnly, window: z.enum(["morning", "afternoon", "evening", "night"]),
}).strict();
/** The optional campaign brief. Nothing in it is required, and nothing is inferred when it is left out. */
export const briefInput = z.object({
  company: briefText(150), audience: briefText(200), areas: briefText(200),
  objective: z.enum(BRIEF_OBJECTIVES).optional(), budget: z.enum(BRIEF_BUDGETS).optional(),
  formats: z.array(z.enum(BRIEF_FORMATS)).max(BRIEF_FORMATS.length).optional().transform(value => value?.length ? BRIEF_FORMATS.filter(format => value.includes(format)) : undefined),
  startDate: dateOnly.optional(), endDate: dateOnly.optional(), moment: momentInput.optional(),
}).strict().refine(value => !value.startDate || !value.endDate || value.endDate >= value.startDate, { message: "The end date must be on or after the start date", path: ["endDate"] });
export const enquiryInput = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().max(254).email().transform(email => email.toLowerCase()),
  phone: z.string().trim().max(30).refine(value => value === "" || (/^[+\d\s().-]+$/.test(value) && value.replace(/\D/g, "").length >= 7 && value.replace(/\D/g, "").length <= 15), "Enter a valid phone number").nullable().optional().transform(value => value || null),
  service: z.enum(enquiryServices),
  message: z.string().trim().min(20).max(3000),
  brief: briefInput.optional(),
  privacyConsent: z.literal(true, { errorMap: () => ({ message: "Please acknowledge the privacy notice to send an enquiry" }) }),
  website: z.string().max(0, "Please leave the website field empty").optional().default(""),
}).strict();

export const enquiryCursor = z.object({ createdAt: z.string().datetime(), id: z.string().uuid() }).strict();
export function encodeEnquiryCursor(value: { createdAt: string; id: string }) {
  return btoa(JSON.stringify(value));
}
export function decodeEnquiryCursor(value: string) {
  if (value.length > 300) throw new Error("Invalid cursor");
  return enquiryCursor.parse(JSON.parse(atob(value)));
}
