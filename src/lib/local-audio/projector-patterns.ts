export const ARENA_PATTERNS = ["Fan sweep", "Cross lattice", "Vertical wave", "Scissor", "Ripple chase", "Parallel sheet", "Center burst", "Split wings", "Twin tunnels", "Diamond cage", "Canopy arch", "Low horizon", "Clockwise fan", "Counterclockwise fan", "Counter-rotating wings", "Orbit tunnel", "Butterfly wings", "Tilted blades", "Woven rings", "Radial crown", "Wide fan", "Ceiling fan", "Vertical fan", "Static fan", "Vertical columns", "Mirrored ceiling fans", "Balcony lattice", "Parallel rake", "Crossfire canopy", "Liquid curtain", "Double helix", "Expanding iris", "Wave ribbons", "Prism blossom", "Slow pendulum", "House silk fans", "House rolling canopy", "House diamond glide", "House horizon breathe", "Undertow sine curtain", "Crossed figure eight", "Rotating clover cone"] as const;

/** Coordinated scanner planes: each projector keeps one origin and every ray is straight. */
export function projectorPatternTarget(pattern:number,x:number,floor:boolean,fan:number,phase:number,spread:number,motion:number,row=0):[number,number,number]{
 const side=x<0?-1:1;const width=5+Math.max(0,Math.min(1.5,spread))*7;const movement=Math.max(0,Math.min(1.5,motion));
 const t=phase*.16;let roll=0,pan=0,lift=0,reach=width;
 const base=floor?5.8:8.2;
 if (pattern >= 39 && pattern <= 41) {
   // Sample the two scanner axes on a common projection plane. A closed
   // trace samples one revolution; the travelling curtain has two open ends.
   const sweep = phase * .42 * movement;
   const angle = Math.PI * fan;
   const center = x * .68;
   const height = floor ? 5.2 : 8.4;
   if (pattern === 39) {
     const ripple = Math.sin(angle * 1.35 - side * sweep + row * .32);
     return [center + width * fan, height + width * .31 * ripple, 24];
   }
   const spin = side * .28 * Math.sin(sweep + row * .27);
   const a = angle + sweep * .28;
   let dx = Math.sin(a) * width * .86;
   let dy = Math.sin(2 * a) * width * .32;
   if (pattern === 41) {
     const radius = width * (.62 + .21 * Math.cos(3 * a - sweep));
     dx = Math.cos(a) * radius;
     dy = Math.sin(a) * radius * .68;
   }
   return [center + dx * Math.cos(spin) - dy * Math.sin(spin),
     height + dx * Math.sin(spin) + dy * Math.cos(spin), 24];
 }
 if(pattern===35){roll=Math.sin(t*.28)*.22;pan=Math.sin(t*.22)*3*movement;lift=Math.cos(t*.3)*.65*movement;}
 if(pattern===36){roll=side*.17+Math.sin(t*.32+row*.35)*.14;pan=Math.sin(t*.24)*2*movement;lift=Math.sin(t*.35+row*.4)*1.2*movement;}
 if(pattern===37){const a=fan*Math.PI;return[x*.45+Math.cos(a)*width*.65,8+Math.sin(a)*width*.3+Math.sin(t*.25)*movement,28];}
 if(pattern===38){reach=width*(.75+.12*Math.sin(t*.3));lift=Math.sin(t*.22)*.7*movement;pan=side*Math.sin(t*.2)*movement;}

 if(pattern===29){roll=Math.sin(t*.65+row*.2)*.24;pan=Math.sin(t*.45)*2*movement;lift=Math.cos(t*.55+side*.2)*.8*movement;}
 if(pattern===30){roll=side*(t*.8+Math.sin(t*.35)*.25);pan=-side*(1.8+Math.sin(t*.5)*.7)*movement;lift=Math.sin(t*.6+side)*movement;}
 if(pattern===31){const angle=fan*Math.PI+side*t*.25;const radius=width*(.42+.16*(1+Math.sin(t*.65)));return[Math.cos(angle)*radius,7+Math.sin(angle)*radius*.52,24];}
 if(pattern===32){roll=Math.sin(t*.65+side*.7)*.5;pan=Math.sin(t*.45+row*.25)*3*movement;lift=Math.sin(t*.8+side*.65)*1.3*movement;reach=width*(.8+.15*Math.cos(t*.4));}
 if(pattern===33){roll=side*(Math.PI/6+(row%3)*Math.PI/3)+Math.sin(t*.4)*.35;pan=-side*2.2*movement;lift=Math.cos(t*.55)*movement;reach=width*(.65+.18*(1+Math.sin(t*.6)));}
 if(pattern===34){roll=Math.sin(t*.4)*.18;pan=Math.sin(t*.55)*6*movement;lift=Math.cos(t*.55)*1.3*movement;reach=width*.65;}
 return[x+pan+fan*reach*Math.cos(roll),base+lift+fan*reach*Math.sin(roll),24];
}
