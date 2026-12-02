// v34: "Book a Moment": a one-time message on a digital screen (a birthday, an anniversary, a shop opening, a thank-you).
// Pure data and helpers shared by the home page, the booking page, the request tracker and the tests.
// Nothing here books anything: a request goes to AD Media, who confirm the slot and the price.
export const MOMENT_TEMPLATES = ['birthday', 'anniversary', 'launch', 'shoutout'] as const;
export type MomentTemplate = (typeof MOMENT_TEMPLATES)[number];
export const MOMENT_LABEL: Record<MomentTemplate, string> = { birthday: 'Birthday', anniversary: 'Anniversary', launch: 'Shop launch', shoutout: 'Shout-out' };
/** Example wording for each design. Shown as a placeholder and on the screen until the visitor types. */
export const MOMENT_SAMPLE: Record<MomentTemplate, { message: string; from: string }> = {
  birthday: { message: 'Happy birthday, Riya!', from: 'from Kabir, Meera and the whole gang' },
  anniversary: { message: 'Happy 25th, Maa & Papa', from: 'with love, from all of us' },
  launch: { message: 'Now open. Come say hello!', from: 'your shop’s name and street' },
  shoutout: { message: 'Thank you, night shift!', from: 'from everyone on the day shift' },
};
export const MESSAGE_MAX = 60, FROM_MAX = 60;
export const isTemplate = (value: unknown): value is MomentTemplate => MOMENT_TEMPLATES.includes(value as MomentTemplate);

/** Parts of the day a visitor can ask for. Digital screens are not run after 11 pm. */
export const MOMENT_WINDOWS = [
  { id: 'morning', label: 'Morning', hours: '7 am to 11 am' },
  { id: 'afternoon', label: 'Afternoon', hours: '11 am to 4 pm' },
  { id: 'evening', label: 'Evening', hours: '4 pm to 8 pm' },
  { id: 'night', label: 'Night', hours: '8 pm to 11 pm' },
] as const;
export type MomentWindow = (typeof MOMENT_WINDOWS)[number]['id'];
export const windowLabel = (id: string) => { const found = MOMENT_WINDOWS.find(item => item.id === id); return found ? `${found.label}, ${found.hours}` : id; };

/** What happens after a request is sent: the same six steps on the home page, the booking page and the tracker. */
export const AFTER_STEPS: ReadonlyArray<{ title: string; text: string }> = [
  { title: 'Request sent', text: 'Your design, the screen and the date go to AD Media. Nothing is charged.' },
  { title: 'AD Media checks', text: 'The team checks the slot, the screen’s rules and the wording.' },
  { title: 'Approved, with time and price', text: 'You get the exact time and the price. Until then, nothing is booked.' },
  { title: 'Pay by link', text: 'AD Media sends a payment link. This website takes no payment.' },
  { title: 'It plays', text: 'Your design runs in its slot on the screen.' },
  { title: 'Proof on WhatsApp', text: 'A photo or a clip of the screen with your design on it.' },
];

/** What AD Media does not run. The team checks every design before it is approved. */
export const NOT_RUN = ['Political or religious messages', 'Alcohol, tobacco, betting or anything illegal to advertise', 'Hate, insults or anything that targets a person', 'Phone numbers or photos of someone without their permission', 'Flashing designs or video: a moment is one still design'];

// ---- requests kept on this device (the tracker) ----
export type MomentRequest = {
  ref: string; createdAt: string; via: 'inbox' | 'whatsapp';
  template: MomentTemplate; message: string; from: string;
  screen: string | null; screenTitle: string | null; date: string; window: string;
};
const KEY = 'admedia.moments.v1', LIMIT = 20;
export function readRequests(): MomentRequest[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || '[]') as unknown;
    return Array.isArray(value) ? value.filter((item): item is MomentRequest => Boolean(item && typeof item === 'object' && typeof (item as MomentRequest).ref === 'string' && typeof (item as MomentRequest).message === 'string')) : [];
  } catch { return []; }
}
/** Adds a request to this device's list. False when the browser will not store it (private mode, storage full). */
export function saveRequest(request: MomentRequest): boolean {
  try { localStorage.setItem(KEY, JSON.stringify([request, ...readRequests().filter(item => item.ref !== request.ref)].slice(0, LIMIT))); return true; } catch { return false; }
}
export function forgetRequest(ref: string) { try { localStorage.setItem(KEY, JSON.stringify(readRequests().filter(item => item.ref !== ref))); } catch { /* nothing was stored */ } }

/** A short reference a visitor can read out on the phone: "IN-7K2M9Q". Letters and digits that are not easily confused. */
export function newReference(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', picks = new Uint8Array(6);
  crypto.getRandomValues(picks);
  return `IN-${[...picks].map(value => letters[value % letters.length]).join('')}`;
}

export type MomentContact = { name: string; phone: string; email: string };
/** The request as plain text: what the team reads in the inbox and what WhatsApp opens with. */
export function momentText(request: Omit<MomentRequest, 'createdAt' | 'via'>, contact: MomentContact): string {
  return [
    `Instant request ${request.ref}: a moment on a digital screen.`,
    `On screen: “${request.message}”${request.from ? ` / ${request.from}` : ''}`,
    `Design: ${MOMENT_LABEL[request.template]}`,
    `Screen: ${request.screenTitle ? `${request.screenTitle}${request.screen ? ` (${request.screen})` : ''}` : 'Please suggest one'}`,
    `Date: ${request.date}, ${windowLabel(request.window)}`,
    `Name: ${contact.name}`, `Phone: ${contact.phone}`,
    ...(contact.email ? [`Email: ${contact.email}`] : []),
    'I am 18 or older and have the permission of anyone named. Please confirm the slot and the price.',
  ].join('\n');
}

/** The booking page's address, with a design and wording already chosen. */
export function momentHref(base: string, prefill: { template?: MomentTemplate; message?: string; from?: string; screen?: string } = {}) {
  const query = new URLSearchParams();
  if (prefill.template) query.set('t', prefill.template);
  if (prefill.message) query.set('m', prefill.message.slice(0, MESSAGE_MAX));
  if (prefill.from) query.set('f', prefill.from.slice(0, FROM_MAX));
  if (prefill.screen) query.set('screen', prefill.screen);
  const text = query.toString();
  return `${base}${text ? `?${text}` : ''}`;
}
export function momentFromSearch(search: string): { template: MomentTemplate | null; message: string; from: string; screen: string | null } {
  const query = new URLSearchParams(search), template = query.get('t');
  return { template: isTemplate(template) ? template : null, message: (query.get('m') ?? '').slice(0, MESSAGE_MAX), from: (query.get('f') ?? '').slice(0, FROM_MAX), screen: query.get('screen') };
}
