import json,hashlib,shutil,os,uuid,datetime
from pathlib import Path
root=Path('/Volumes/KETAMIND');stage=Path('work/native-cue-stage');m=json.loads((stage/'manifest.json').read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ');backup=root/'.womp/backups'/('native-cues-'+stamp);backup.mkdir(parents=True)
databases=[root/'PIONEER/rekordbox'/name for name in ['export.pdb','exportExt.pdb','exportLibrary.db']];dbhash={str(p.relative_to(root)):sha(p)for p in databases};
for f in m['files']:
 p=root/f['path'];assert p.resolve().is_relative_to(root/'PIONEER/USBANLZ');assert sha(p)==f['before'];assert sha(stage/f['path'])==f['after']
for p in databases:
 b=backup/p.relative_to(root);b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,b)
for f in m['files']:
 b=backup/f['path'];b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/f['path'],b);assert sha(b)==f['before']
journal={'status':'backed-up','backup':str(backup),'files':m['files'],'databases':dbhash};journalfile=backup/'transaction.json';journalfile.write_text(json.dumps(journal,indent=2));written=[]
try:
 for i,f in enumerate(m['files']):
  p=root/f['path'];assert sha(p)==f['before'];temp=p.with_name(p.name+'.womp-'+uuid.uuid4().hex+'.tmp')
  try:
   with temp.open('wb')as out:out.write((stage/f['path']).read_bytes());out.flush();os.fsync(out.fileno())
   os.replace(temp,p);written.append(f);assert sha(p)==f['after']
  finally:
   if temp.exists():temp.unlink()
  if (i+1)%200==0:print('Native files written',i+1,flush=True)
 for p,hash in dbhash.items():assert sha(root/p)==hash
 journal['status']='committed';journal['tracks']=len(m['tracks']);journal['newCues']=sum(t['added']for t in m['tracks']);journal['skippedNotExported']=len(m['skipped']);journalfile.write_text(json.dumps(journal,indent=2));Path('../outputs/native-cue-writeback-report.json').write_text(json.dumps({k:v for k,v in journal.items()if k!='files'},indent=2));print(json.dumps({'status':'committed','files':len(written),'tracks':journal['tracks'],'newCues':journal['newCues'],'backup':str(backup),'databasesUnchanged':True}),flush=True)
except BaseException:
 for f in reversed(written):shutil.copy2(backup/f['path'],root/f['path']);assert sha(root/f['path'])==f['before']
 journal['status']='rolled-back';journalfile.write_text(json.dumps(journal,indent=2));raise
