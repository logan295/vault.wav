import 'server-only';
import {createHash} from 'node:crypto';

/** Serialize once; unchanged polling responses avoid transferring the entire catalog. */
export function conditionalJson(request:Request,value:unknown){
 const body=JSON.stringify(value);
 const etag=`"${createHash('sha256').update(body).digest('hex').slice(0,24)}"`;
 const headers={'etag':etag,'cache-control':'private, no-cache','content-type':'application/json; charset=utf-8'};
 const matches=request.headers.get('if-none-match')?.split(',').some(tag=>tag.trim().replace(/^W\//,'')===etag||tag.trim()==='*');
 return new Response(matches?null:body,{status:matches?304:200,headers});
}
