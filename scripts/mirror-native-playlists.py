import json,shutil,unicodedata,hashlib,os,uuid
from pathlib import Path
from pyrekordbox.onelibrary import OneLibrary
from sqlalchemy import text
source=Path('/Volumes/KETAMIND/PIONEER/rekordbox/exportLibrary.db');stage=Path('work/native-cue-stage/exportLibrary.db');backuproot=Path(json.load(open('../outputs/native-cue-writeback-report.json'))['backup']);originalhash=hashlib.sha256(source.read_bytes()).hexdigest();assert source.read_bytes()==(backuproot/'PIONEER/rekordbox/exportLibrary.db').read_bytes();shutil.copy2(source,stage)
normal=lambda p:unicodedata.normalize('NFC',p.replace('\\','/').lstrip('/')).lower()
lists=json.load(open('work/native-one-library-playlists.json'))
def snapshot(db):
 with db.engine.connect()as c:
  tables=[r[0]for r in c.execute(text("select name from sqlite_master where type='table'"))]
  return {t:hashlib.sha256(repr(sorted(c.execute(text('SELECT * FROM "'+t+'"')).fetchall(),key=repr)).encode()).hexdigest()for t in tables if t not in ['playlist','playlist_content']}
with OneLibrary(stage)as db:
 before=snapshot(db)
 with db.engine.connect()as c:
  assert c.execute(text('select count(*) from playlist')).scalar()==0
  assert c.execute(text('select count(*) from playlist_content')).scalar()==0
  contents={normal(path):id for id,path in c.execute(text('select content_id,path from content'))}
 assert all(normal(path)in contents for p in lists for path in p['paths'])
 ids={0:0};todo=list(lists)
 while todo:
  ready=[p for p in todo if p['parent']in ids];assert ready
  for p in ready:
   row=db.add_playlist_folder(p['name'],seq=p['order'],parent_id=ids[p['parent']])if p['folder']else db.add_playlist(p['name'],seq=p['order'],parent_id=ids[p['parent']]);ids[p['id']]=row.playlist_id
   for i,path in enumerate(p['paths'],1):db.add_playlist_content(row.playlist_id,contents[normal(path)],seq=i)
   todo.remove(p)
 db.commit();assert snapshot(db)==before
 with db.engine.connect()as c:
  assert c.execute(text('pragma integrity_check')).scalar()=='ok'
  assert c.execute(text('select count(*) from playlist')).scalar()==len(lists)
  assert c.execute(text('select count(*) from playlist_content')).scalar()==sum(len(p['paths'])for p in lists)
  for p in lists:
   actual=c.execute(text('select c.path from playlist_content pc join content c on c.content_id=pc.content_id where playlist_id=:id order by sequenceNo'),{'id':ids[p['id']]}).scalars().all();assert [normal(v)for v in actual]==[normal(v)for v in p['paths']]
assert hashlib.sha256(source.read_bytes()).hexdigest()==originalhash
# Native backup was taken before any cue write; the original DB remains there.
temp=source.with_name(source.name+'.womp-'+uuid.uuid4().hex+'.tmp')
try:
 with temp.open('wb')as out:out.write(stage.read_bytes());out.flush();os.fsync(out.fileno())
 os.replace(temp,source)
 with OneLibrary(source)as db:
  assert snapshot(db)==before
  with db.engine.connect()as c:assert c.execute(text('pragma integrity_check')).scalar()=='ok'
except BaseException:
 shutil.copy2(backuproot/'PIONEER/rekordbox/exportLibrary.db',source);raise
finally:
 if temp.exists():temp.unlink()
report={'playlistsMirrored':len(lists),'entries':sum(len(p['paths'])for p in lists),'allOtherTablesUnchanged':True,'integrity':'ok','backup':str(backuproot)};Path('../outputs/native-playlist-mirror-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
