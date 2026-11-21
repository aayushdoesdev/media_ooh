// v19: phones download smaller photographs. Each catalogue and concept photograph has a 600-pixel thumbnail,
// an 800-pixel copy and the 1600-pixel original; the browser picks the smallest that is sharp enough for the card.
// Paths keep the form they came in (with or without a leading slash). Uploaded photographs keep their single source.
const KNOWN=/^(\/?)(inventory\/photos|visuals\/full)\/([^/?#]+)\.(?:webp|jpe?g|png)$/i;
/** srcSet for a catalogue or concept photograph; empty for any other picture. */
// v29: the cards that use this give phones a size hint of 64vw (it was 86 to 92vw), so a phone takes the 800 px copy
// (60 to 100 KB) and not the 1600 px original (150 to 325 KB). The card is about 380 px wide there.
export function photoSet(url?:string|null):{srcSet?:string}{
 const m=url?.match(KNOWN);if(!m)return {};
 const [,slash,folder,name]=m,base=folder.toLowerCase()==='visuals/full'?`${slash}visuals`:`${slash}inventory/photos`;
 return {srcSet:`${base}/thumb/${name}.webp 600w, ${base}/w800/${name}.webp 800w, ${url} 1600w`};
}
