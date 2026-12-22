import assert from 'node:assert/strict';
const {scannerMotionAt,projectorTarget,playbackTimeAt}=await import('../src/lib/local-audio/scanner-motion.ts');
const phase=t=>scannerMotionAt(t,120,[30,60],.35,'build',1);
for(const at of [26,30,56,60])assert.ok(Math.abs(phase(at-1e-6).phase-phase(at+1e-6).phase)<.0001,'phase must not jump at build/drop boundaries');
const speed=t=>(phase(t+.001).phase-phase(t).phase)/.001;
assert.ok(speed(30)>speed(20)*3);assert.ok(phase(31).sway>phase(20).sway);assert.equal(phase(31).phase,phase(31).phase);
assert.equal(scannerMotionAt(45,120,[30],0,'surge',2).phase,0);
assert.equal(scannerMotionAt(45,120,[30],1,'fixed',0).phase,90);
for(let x=-100;x<=100;x+=5)for(let y=-100;y<=100;y+=10){const p=projectorTarget(2,4,-10,x,y,-10);assert.ok(p.every(Number.isFinite));assert.ok(p[2]>-10);assert.ok(Math.abs((p[0]-2)/(p[2]+10))<=Math.tan(50*Math.PI/180));assert.ok(Math.abs((p[1]-4)/(p[2]+10))<=Math.tan(35*Math.PI/180));}
assert.equal(playbackTimeAt({time:10,sampledAt:1000,advancing:true},0,1100,true,200,0),10.1);
assert.equal(playbackTimeAt({time:10,sampledAt:1000,advancing:true},0,5000,true,200,0),11.5);
assert.equal(playbackTimeAt({time:10,sampledAt:1000,advancing:false},0,5000,true,200,0),10);
assert.equal(playbackTimeAt({time:30,sampledAt:1000,advancing:true},0,1000,true,200,.02),29.98);
console.log('PASS: continuous deterministic build/drop motion, stronger drop sway, zero-speed freeze, forward bounded projector scans, stale-sample hold and exact pause/seek timing.');
const {activeDropAt,transitionBlend}=await import('../src/lib/local-audio/scanner-motion.ts');
assert.equal(activeDropAt(30,120,[20,30],8),30);assert.equal(activeDropAt(29.999,120,[20,30],8),20);assert.equal(activeDropAt(80,120,[20,30],4),undefined);
const settle=(fps)=>{let value=0;for(let n=0;n<fps;n++)value+=(1-value)*transitionBlend(1/fps,false,.5);return value;};assert.ok(Math.abs(settle(30)-settle(120))<1e-9);assert.ok(transitionBlend(1/60,true,0)>transitionBlend(1/60,false,1));
assert.ok(scannerMotionAt(30.001,120,[30],1,'build',1).sway<.001);
console.log('PASS: latest overlapping drop triggers on its leading edge; 30/120 Hz transitions match; soft sway attack and faster drop settling.');
