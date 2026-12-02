'use client';
// v34: the visitor's design on a flat canvas, drawn by public/journey/creative.js (a plain module with no 3D code in it).
// Used wherever a design is shown: the home page's preview screen (v37: it replaced the 3D city's giant screen, and shows
// the campaign design too), the booking page's preview, the home page's "Book a moment" band and the request tracker.
import { useEffect, useRef } from 'react';
import { MOMENT_LABEL, type MomentTemplate } from './moments';

/** A design: one of the moment designs, or the campaign design (the brand's words with AD Media's spectrum, v35). */
export type Design = MomentTemplate | 'campaign';
export type CreativeOptions = { template: Design; message: string; from?: string; caret?: boolean; chip?: boolean; standby?: boolean };
/** Draws one design; creative.js returns where a text cursor after the message would go, as shares of the size. */
type Draw = (context: CanvasRenderingContext2D, width: number, height: number, options: CreativeOptions) => { caret?: number[] } | void;

/** Where the drawing module lives. It is fetched by its full address, which the site's bundler leaves as it is (a
 *  path like /journey/… would be taken for one of the app's own modules in development). The static copy of the site
 *  swaps its own address in. */
const CREATIVE_MODULE = '/journey/creative.js?v=35';
let loading: Promise<Draw | null> | null = null;
/** The drawing function, fetched once, with the two typefaces it uses already loaded. Null when it cannot be fetched. */
export function loadCreative(): Promise<Draw | null> {
  loading ??= (async () => {
    try {
      const [module] = await Promise.all([
        import(/* @vite-ignore */ /* webpackIgnore: true */ /* turbopackIgnore: true */ new URL(CREATIVE_MODULE, location.href).href) as Promise<{ drawCreative: Draw }>,
        document.fonts?.load('900 48px Archivo').catch(() => null), document.fonts?.load('600 24px "DM Sans"').catch(() => null),
      ]);
      return typeof module.drawCreative === 'function' ? module.drawCreative : null;
    } catch { return null; }
  })();
  return loading;
}

/** Plain wording on a dark panel, for the rare browser that cannot fetch the drawing module. */
function drawPlain(context: CanvasRenderingContext2D, width: number, height: number, options: CreativeOptions): void {
  context.fillStyle = '#17120E'; context.fillRect(0, 0, width, height);
  context.fillStyle = '#F3E8D8'; context.textAlign = 'center'; context.textBaseline = 'middle';
  let size = Math.round(height * .2); context.font = `800 ${size}px Archivo, Arial, sans-serif`;
  const text = (options.message || '').toUpperCase();
  while (size > 14 && context.measureText(text).width > width * .88) { size -= 2; context.font = `800 ${size}px Archivo, Arial, sans-serif`; }
  context.fillText(text, width / 2, height * .46);
  if (options.from) { context.fillStyle = '#A8988A'; context.font = `500 ${Math.round(height * .07)}px "DM Sans", Arial, sans-serif`; context.fillText(options.from, width / 2, height * .72, width * .9); }
}

const designName = (template: Design) => template === 'campaign' ? 'campaign' : MOMENT_LABEL[template].toLowerCase();

/** `aspect` is the screen's width divided by its height (2 for a wide screen). `onCaret` hears, after each drawing, where a
 *  text cursor after the message goes (shares of the width and height), or null; the home page's preview blinks one there. */
export default function CreativeCanvas({ template, message, from = '', aspect = 2, chip = true, className = '', onCaret }: { template: Design; message: string; from?: string; aspect?: number; chip?: boolean; className?: string; onCaret?: (rect: number[] | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), caretTo = useRef(onCaret);
  useEffect(() => { caretTo.current = onCaret; }, [onCaret]);
  const shape = Math.min(6, Math.max(.5, aspect || 2));
  const width = shape >= 1 ? 1200 : Math.round(1200 * shape), height = shape >= 1 ? Math.round(1200 / shape) : 1200;
  useEffect(() => {
    let live = true;
    loadCreative().then(draw => {
      const canvas = ref.current, context = canvas?.getContext('2d');
      if (!live || !canvas || !context) return;
      const options: CreativeOptions = { template, message, from, chip, caret: false, standby: !message };
      let drawn: ReturnType<Draw> = undefined;
      try { drawn = (draw ?? drawPlain)(context, canvas.width, canvas.height, options); } catch { drawPlain(context, canvas.width, canvas.height, options); }
      caretTo.current?.(message && drawn && Array.isArray(drawn.caret) && drawn.caret.length === 4 ? drawn.caret : null);
    });
    return () => { live = false; };
  }, [template, message, from, chip, width, height]);
  return <canvas ref={ref} className={`in-creative ${className}`.trim()} width={width} height={height} role="img" aria-label={message ? `Preview of your ${designName(template)} design: “${message}”${from ? `, ${from}` : ''}` : `Preview of the ${designName(template)} design, with no message yet`}/>;
}
