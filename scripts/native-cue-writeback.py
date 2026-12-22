"""Conservative ANLZ-only cue writeback. Stage/verify first; never rewrites library DBs."""
import json,struct,hashlib,shutil,sys,os
from pathlib import Path
ROOT=Path('/Volumes/KETAMIND');WORK=Path(__file__).resolve().parents[1]/'work/native-cue-stage';WORK.mkdir(parents=True,exist_ok=True)
INDEX=Path.home()/Path('Library/Application Support/.womp/library/local-library.json')
META=ROOT/'.womp/track-metadata.json'
def u32(b,p):return struct.unpack_from('>I',b,p)[0]
def sections(b):
 assert b[:4]==b'PMAI' and u32(b,8)==len(b)
 i=u32(b,4);out=[]
 while i<len(b):
  n=u32(b,i+8);assert n>=12 and i+n<=len(b);out.append(b[i:i+n]);i+=n
 assert i==len(b);return out

def entries(chunk):
 tag=chunk[:4];offset=24 if tag==b'PCOB' else 20;count=struct.unpack_from('>H',chunk,18 if tag==b'PCOB' else 16)[0];out=[]
 for _ in range(count):
  n=u32(chunk,offset+8);assert n>=48 and offset+n<=len(chunk);raw=chunk[offset:offset+n];out.append(raw);offset+=n
 assert offset==len(chunk);return out

def basic(slot,time):
 b=bytearray(56);struct.pack_into('>4sIIIIIHHBBHII',b,0,b'PCPT',28,56,slot,0,0x00010000,0xffff,0xffff,1,0,1000,time,0xffffffff)
 return bytes(b)
def extended(slot,time,label):
 comment=(label+'\0').encode('utf-16-be');b=bytearray(48+len(comment));struct.pack_into('>4sIII',b,0,b'PCP2',16,len(b),slot);b[16:20]=bytes.fromhex('010003e8');struct.pack_into('>II',b,20,time,0xffffffff);struct.pack_into('>I',b,40,len(comment));b[44:44+len(comment)]=comment
 return bytes(b)
def container(tag,records,old=None):
 n=(24 if tag==b'PCOB' else 20)+sum(map(len,records));b=bytearray(old[:24 if tag==b'PCOB' else 20] if old else struct.pack('>4sIIIHHI',tag,24,n,1,0,len(records),0xffffffff) if tag==b'PCOB' else struct.pack('>4sIIII',tag,20,n,1,0))
 struct.pack_into('>I',b,8,n);struct.pack_into('>H',b,18 if tag==b'PCOB' else 16,len(records));return bytes(b)+b''.join(records)
def sha(b):return hashlib.sha256(b).hexdigest()

def stage():
 index=json.loads(INDEX.read_text());meta=json.loads(META.read_text());manifest={'root':str(ROOT),'files':[],'tracks':[],'skipped':[],'conflicts':[]}
 for track in index['tracks']:
  rb=track.get('rekordbox');m=meta.get(track['relativePath'],{})
  if not rb or not rb.get('analysisPath'):
   manifest['skipped'].append({'id':track['id'],'title':track['title'],'reason':'Not registered in legacy Rekordbox export'});continue
  dat=ROOT/rb['analysisPath'].lstrip('/');files=[p for p in [dat,dat.with_suffix('.EXT')] if p.exists()];assert files
  old={p:p.read_bytes() for p in files};native={b'PCOB':{},b'PCO2':{}}
  for data in old.values():
   for chunk in sections(data):
    if chunk[:4] in native and u32(chunk,12)==1:
     for rec in entries(chunk):native[chunk[:4]].setdefault(u32(rec,12),rec)
  occupied=set(native[b'PCOB'])|set(native[b'PCO2']);new=[]
  for slot,time in enumerate(m.get('hotCues',[]),1):
   if time is None:continue
   ms=round(time*1000)
   if slot in occupied:
    rec=native[b'PCO2'].get(slot) or native[b'PCOB'][slot];at=u32(rec,20 if rec[:4]==b'PCP2' else 32)
    if abs(at-ms)>1:manifest['conflicts'].append({'id':track['id'],'slot':slot,'nativeMs':at,'wompMs':ms})
    continue
   label=(m.get('hotCueLabels')or[None]*8)[slot-1]or chr(64+slot);new.append((slot,ms,label));native[b'PCOB'][slot]=basic(slot,ms);native[b'PCO2'][slot]=extended(slot,ms,label)
  # Preserve every old record byte-for-byte. Fill missing representations of
  # old hot cues using the corresponding native representation when possible.
  for slot in occupied:
   if slot not in native[b'PCOB']:
    rec=native[b'PCO2'][slot];native[b'PCOB'][slot]=basic(slot,u32(rec,20))
   if slot not in native[b'PCO2']:
    rec=native[b'PCOB'][slot];native[b'PCO2'][slot]=extended(slot,u32(rec,32),'')
  if not new:continue
  for path,data in old.items():
   chunks=sections(data);changed=[];seen=set()
   for chunk in chunks:
    tag=chunk[:4]
    if tag in native and u32(chunk,12)==1:
     assert tag not in seen;seen.add(tag);records=entries(chunk);existing={u32(r,12) for r in records};records+= [rec for slot,rec in sorted(native[tag].items())if slot not in existing];changed.append(container(tag,records,chunk))
    else:changed.append(chunk)
   if b'PCOB' not in seen:changed.append(container(b'PCOB',list(native[b'PCOB'].values())))
   if path.suffix=='.EXT' and b'PCO2' not in seen:changed.append(container(b'PCO2',list(native[b'PCO2'].values())))
   header=bytearray(data[:u32(data,4)]);body=b''.join(changed);struct.pack_into('>I',header,8,len(header)+len(body));after=bytes(header)+body
   # Unrelated tags and original cue records must remain exact bytes.
   before_tags=sections(data);after_tags=sections(after)
   unchanged=[c for c in before_tags if c[:4]not in native or u32(c,12)!=1]
   assert unchanged==[c for c in after_tags if c[:4]not in native or u32(c,12)!=1]
   for chunk in before_tags:
    if chunk[:4]in native and u32(chunk,12)==1:
     updated=next(c for c in after_tags if c[:4]==chunk[:4]and u32(c,12)==1)
     for rec in entries(chunk):assert rec in entries(updated)
   dest=WORK/path.relative_to(ROOT);dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(after)
   manifest['files'].append({'path':str(path.relative_to(ROOT)),'before':sha(data),'after':sha(after),'size':len(after)})
  manifest['tracks'].append({'id':track['id'],'title':track['title'],'added':len(new),'analysisPath':rb['analysisPath'],'cues':new})
 (WORK/'manifest.json').write_text(json.dumps(manifest,indent=2));print(json.dumps({'stagedFiles':len(manifest['files']),'tracks':len(manifest['tracks']),'newCues':sum(t['added']for t in manifest['tracks']),'skipped':len(manifest['skipped']),'conflicts':len(manifest['conflicts'])}))
if __name__=='__main__':stage()
