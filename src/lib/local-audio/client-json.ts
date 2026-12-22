'use client';
type Entry={etag:string|null;value:unknown};
const snapshots=new Map<string,Entry>();
const pending=new Map<string,Promise<unknown>>();
/** Coalesce simultaneous readers and preserve object identity on an unchanged response. */
export function readLocalJson<T>(url:string):Promise<T>{
 const current=pending.get(url);if(current)return current as Promise<T>;
 const previous=snapshots.get(url);
 const task=(async()=>{
  const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000),headers:previous?.etag?{'If-None-Match':previous.etag}:undefined});
  if(response.status===304&&previous)return previous.value as T;
  const body=await response.json();
  if(!response.ok)throw new Error(body.error||`Request failed (${response.status}).`);
  snapshots.set(url,{etag:response.headers.get('etag'),value:body});
  if(snapshots.size>16)snapshots.delete(snapshots.keys().next().value!);
  return body as T;
 })();
 pending.set(url,task);void task.finally(()=>{if(pending.get(url)===task)pending.delete(url);}).catch(()=>{});
 return task;
}
