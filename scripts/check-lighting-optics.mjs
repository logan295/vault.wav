import assert from 'node:assert/strict';
import {LIGHT_OPTICS,lightOpticAt,smokeEnvelope,smokeParticleAt} from '../src/lib/local-audio/lighting-optics.ts';
assert.equal(LIGHT_OPTICS.length,16);
for(let i=1;i<LIGHT_OPTICS.length;i++)for(const beat of [0,100,10000])assert.equal(lightOpticAt(LIGHT_OPTICS[i],beat,3,.8),i-1,'manual optics stay independent of music and movement');
assert.notEqual(lightOpticAt('Music auto',20,null,.8),lightOpticAt('Music auto',20,0,0),'build and drop get distinct optics');
assert.notEqual(lightOpticAt('Music auto',20,0,0),lightOpticAt('Music auto',28,8,0),'drop optics progress on musical phrases');
assert.equal(smokeEnvelope(-.001),0);assert.equal(smokeEnvelope(5),0);assert(smokeEnvelope(.15)>.9);assert(smokeEnvelope(3)<smokeEnvelope(.5));
for(const age of [-1,0,.1,.5,1,3,5,100])for(let i=0;i<32;i++){const p=smokeParticleAt(age,i,6.5);assert(Object.values(p).every(Number.isFinite));assert(p.opacity>=0&&p.opacity<=1);assert(p.y>=0&&p.y<=6.5);assert.deepEqual(p,smokeParticleAt(age,i,6.5),'seeks reproduce the same cloud');}
console.log('PASS:15 independent optical families; source-clock build/drop changes; smoke onset, decay, finite fixed-pool particles and deterministic seeking.');
