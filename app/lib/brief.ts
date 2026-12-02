// The campaign brief a visitor can add to an enquiry on the Contact page.
// Pure data and labels, shared by the form, the server and the administrator's inbox.
// Every brief field is optional: a visitor who only wants to say hello still can.

export const BRIEF_FORMATS = ["hoardings", "digital", "station", "train", "street", "atl-btl", "unsure"] as const;
export type BriefFormat = (typeof BRIEF_FORMATS)[number];
export const BRIEF_FORMAT_LABEL: Record<BriefFormat, string> = {
  hoardings: "Outdoor hoardings", digital: "Digital outdoor", station: "Railway station media", train: "Train media",
  street: "Bus shelters and street media", "atl-btl": "ATL / BTL support", unsure: "Help me choose",
};

export const BRIEF_OBJECTIVES = ["launch", "awareness", "footfall", "offer", "event", "other"] as const;
export type BriefObjective = (typeof BRIEF_OBJECTIVES)[number];
export const BRIEF_OBJECTIVE_LABEL: Record<BriefObjective, string> = {
  launch: "Launch a product or project", awareness: "Build brand awareness", footfall: "Bring people to a store or site",
  offer: "Promote an offer or sale", event: "Promote an event", other: "Something else",
};

// Total campaign budget, as a rough range. A planning hint, never a quote.
export const BRIEF_BUDGETS = ["undecided", "under-1l", "1l-5l", "5l-20l", "over-20l"] as const;
export type BriefBudget = (typeof BRIEF_BUDGETS)[number];
export const BRIEF_BUDGET_LABEL: Record<BriefBudget, string> = {
  undecided: "Not decided yet", "under-1l": "Under ₹1 lakh", "1l-5l": "₹1 lakh to ₹5 lakh",
  "5l-20l": "₹5 lakh to ₹20 lakh", "over-20l": "Over ₹20 lakh",
};

/** v34: a one-time message on a digital screen, sent from "Book a Moment". */
export type MomentBrief = { ref: string; template: string; message: string; from?: string; screen?: string; screenTitle?: string; date: string; window: string };
const MOMENT_TEMPLATE_LABEL: Record<string, string> = { birthday: "Birthday", anniversary: "Anniversary", launch: "Shop launch", shoutout: "Shout-out" };
const MOMENT_WINDOW_LABEL: Record<string, string> = { morning: "Morning, 7 am to 11 am", afternoon: "Afternoon, 11 am to 4 pm", evening: "Evening, 4 pm to 8 pm", night: "Night, 8 pm to 11 pm" };

export type Brief = {
  company?: string; objective?: string; audience?: string; areas?: string;
  formats?: string[]; budget?: string; startDate?: string; endDate?: string; moment?: MomentBrief;
};

/** The enquiry's single "service" value, kept for the inbox badge and for older records. */
export function serviceFor(formats: readonly string[]): string {
  const chosen = formats.filter(format => format !== "unsure");
  if (chosen.length === 1) return chosen[0];
  return chosen.length > 1 ? "several" : "other";
}

const label = (map: Record<string, string>, value: string | undefined) => value ? map[value] ?? value : undefined;

/** Label and value pairs for display, in a fixed order. Empty fields are left out. */
export function describeBrief(brief: Brief | null | undefined): Array<[string, string]> {
  if (!brief) return [];
  const formats = (brief.formats ?? []).map(format => label(BRIEF_FORMAT_LABEL, format)!).join(", ");
  const dates = brief.startDate && brief.endDate ? `${brief.startDate} to ${brief.endDate}` : brief.startDate ? `From ${brief.startDate}` : brief.endDate ? `Until ${brief.endDate}` : "";
  const rows: Array<[string, string | undefined]> = [
    ["Company", brief.company], ["Objective", label(BRIEF_OBJECTIVE_LABEL, brief.objective)], ["Audience", brief.audience],
    ["Areas", brief.areas], ["Formats", formats], ["Budget", label(BRIEF_BUDGET_LABEL, brief.budget)], ["Dates", dates],
    // v34: a moment request, in the order the team needs it.
    ["Reference", brief.moment?.ref], ["Design", label(MOMENT_TEMPLATE_LABEL, brief.moment?.template)], ["On screen", brief.moment?.message], ["Second line", brief.moment?.from],
    ["Screen", brief.moment ? (brief.moment.screenTitle ? `${brief.moment.screenTitle}${brief.moment.screen ? ` (${brief.moment.screen})` : ""}` : "To be suggested by AD Media") : undefined],
    ["Day", brief.moment ? `${brief.moment.date}, ${label(MOMENT_WINDOW_LABEL, brief.moment.window)}` : undefined],
  ];
  return rows.filter((row): row is [string, string] => Boolean(row[1]));
}

/** Drops empty fields; null when nothing is left. */
export function compactBrief(brief: Brief | null | undefined): Brief | null {
  if (!brief) return null;
  const entries = Object.entries(brief).filter(([, value]) => Array.isArray(value) ? value.length > 0 : Boolean(value));
  return entries.length ? Object.fromEntries(entries) as Brief : null;
}

/** The brief as plain text lines, for places that can only hold a message. */
export function briefAsText(brief: Brief | null | undefined): string {
  return describeBrief(brief).map(([name, value]) => `${name}: ${value}`).join("\n");
}
