import {desc,inArray} from 'drizzle-orm';
import {getDb} from '../../../db';
import {files} from '../../../db/schema';
import {authenticated,json,route} from '../../lib/http';
import {DOCUMENT_MIMES} from '../../lib/uploads';
export const dynamic='force-dynamic';
export async function GET(){return route(async()=>{
 await authenticated();
 const rows=await getDb().select().from(files).where(inArray(files.mimeType,DOCUMENT_MIMES)).orderBy(desc(files.createdAt)).all();
 return json({documents:rows.map(({id,name,mimeType,size})=>({id,name,url:`/api/files/${id}`,mimeType,size}))});
});}
