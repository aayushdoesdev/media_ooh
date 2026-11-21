import {getChatGPTUser,chatGPTSignInPath} from '../chatgpt-auth';
import {driveHtml} from '../../lib/drive-html';
export const dynamic='force-dynamic';
export async function GET(request:Request){const user=await getChatGPTUser();if(!user)return Response.redirect(new URL('/login?next=drive',request.url),302);return new Response(driveHtml,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store'}});}
