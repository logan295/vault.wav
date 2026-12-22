import type {ReactNode} from 'react';
/** Static optical schematics: no additional renderer or video decoder per card. */
export function LightingOpticGlyph({name}:{name:string}){
 let drawing:ReactNode;
 const rays=(n:number,vertical=false)=>Array.from({length:n},(_,i)=><path key={i} d={vertical?`M 40 28 L ${40+(i-(n-1)/2)*2} ${3+i*3}`:`M 40 29 L ${8+i*64/(n-1)} 3`}/>);
 if(name==='Music auto')drawing=<><path d="M 18 17 A 12 12 0 0 1 60 12 M 60 12 L 52 9 M 60 12 L 59 5 M 61 20 A 12 12 0 0 1 19 22 M 19 22 L 26 25"/><path d="m 33 15 6 7 10-12"/></>;
 else if(name==='Soft frost wash')drawing=<><path d="M 38 29 8 3 H 72 L 42 29Z" fill="currentColor" opacity=".17"/><path d="M 38 29 8 3 M 42 29 72 3" opacity=".4"/></>;
 else if(name==='Pencil beam')drawing=<><path d="M 39 29 38 2 M 41 29 42 2"/><path d="M 40 29 V 2" strokeWidth="2" opacity=".3"/></>;
 else if(name==='Flat fan'||name==='Vertical fan')drawing=rays(7,name==='Vertical fan');
 else if(name==='Split fan'||name==='Cross fan')drawing=Array.from({length:8},(_,i)=><path key={i} d={name==='Split fan'?`M ${i<4?25:55} 29 L ${i<4?3+i*7:49+(i-4)*9} 3`:`M ${i<4?20:60} 29 L ${i<4?50+i*8:5+(i-4)*8} 3`}/>);
 else if(/facet/.test(name)){const n=name.startsWith('3')?3:8;drawing=Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return <g key={i}><path d={`M 40 16 L ${40+Math.cos(a)*28} ${16+Math.sin(a)*12}`}/><circle cx={40+Math.cos(a)*28} cy={16+Math.sin(a)*12} r="1.5"/></g>;});}
 else if(name==='Flower prism')drawing=Array.from({length:8},(_,i)=><ellipse key={i} cx="40" cy="9" rx="4" ry="8" transform={`rotate(${i*45} 40 16)`}/>);
 else if(name==='Iris bloom')drawing=<>{[4,8,12].map(r=><ellipse key={r} cx="40" cy="16" rx={r*1.8} ry={r}/>)}<path d="M 7 16 H 16 M 64 16 H 73"/></>;
 else if(name==='Cone tunnel')drawing=<>{[0,1,2,3].map(i=><ellipse key={i} cx={40+i*2} cy={23-i*5} rx={4+i*8} ry={2+i*2}/>)}<path d="M 36 25 12 7 M 44 25 72 7" opacity=".5"/></>;
 else if(name==='Gobo spokes')drawing=Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2;return <path key={i} d={`M ${40+Math.cos(a)*5} ${16+Math.sin(a)*3} L ${40+Math.cos(a)*29} ${16+Math.sin(a)*13}`}/>;});
 else if(name==='Breakup dots')drawing=Array.from({length:18},(_,i)=><circle key={i} cx={12+(i%6)*11} cy={5+Math.floor(i/6)*10+(i%2)*2} r={i%3===0?1.8:1} fill="currentColor"/>);
 else if(name==='Bar shutter')drawing=<>{[0,1,2,3].map(i=><rect key={i} x={12+i*16} y="4" width="5" height="24" rx="1" fill="currentColor" opacity=".7"/>)}</>;
 else drawing=<path d="M 40 16 C 48 7 54 22 42 24 C 21 29 17 5 40 3 C 70 0 75 30 42 31"/>;
 return <svg viewBox="0 0 80 32" className="desk-optic-glyph" aria-hidden="true"><g stroke="currentColor" strokeWidth=".85" fill="none">{drawing}</g></svg>;
}
