import {readFileSync} from 'node:fs';
// Original stage wordmark, cleaned monochrome master from Ketamind.png.
const original=readFileSync(new URL('./ketamind-wordmark.png',import.meta.url)).toString('base64');
const wordmark=(w,y)=>'<image x="'+(-w/2)+'" y="'+(y-w/6)+'" width="'+w+'" height="'+(w/3)+'" xlink:href="data:image/png;base64,'+original+'"/>';
// No installed typeface, font download, or external artwork required.
const W='white',B='black';
const path=(d,c=W)=>'<path d="'+d+'" fill="'+c+'"/>';
const line=(d,w=9,c=W,cap='round')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linejoin="'+cap+'" stroke-linecap="'+(cap==='miter'?'square':cap)+'"/>';
const group=(s,t)=>'<g transform="'+t+'">'+s+'</g>';
const mirror=s=>s+group(s,'scale(-1 1)');
const wheel=(n,s,angle=0)=>Array.from({length:n},(_,i)=>group(s,'rotate('+(angle+i*360/n)+')')).join('');
const circle=(x,y,r,c=W)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const ring=(r,w)=>circle(0,0,r)+circle(0,0,r-w,B);
const star=(x,y,r)=>group(path('M0 -50 Q4 -4 42 0 Q4 5 0 50 Q-4 4 -42 0 Q-4 -4 0 -50Z'),'translate('+x+' '+y+') scale('+r/50+')');
const chars={K:'M0 0V70 M40 0L0 40 M15 25L42 70',E:'M40 0H0V70H40 M0 34H32',T:'M-2 0H42 M20 0V70',A:'M-2 70L20 0 42 70 M7 47H33',M:'M0 70V0L20 42 40 0V70',I:'M5 0H35 M20 0V70 M5 70H35',N:'M0 70V0L40 70V0',D:'M0 0H15Q41 0 41 28V42Q41 70 15 70H0Z'};
function type(y,width,weight=10,word='KETAMIND',height=width*.14,cap='round',tilt=0){
 const size=(word.length-1)*64+40;
 return group([...word].map((ch,i)=>group(line(chars[ch],weight,W,cap),'translate('+i*64+' 0)')).join(''),'translate(0 '+y+') skewX('+tilt+') scale('+width/size+' '+height/70+') translate('+(-size/2)+' -35)');
}
function arc(r,spread,size,word='KETAMIND'){
 return [...word].map((ch,i)=>group(type(-r,size,10,ch,size*1.6),'rotate('+((i/(word.length-1)-.5)*spread)+')')).join('');
}
const eye=(r)=>group(path('M-100 0 Q0 -98 100 0 Q0 98 -100 0Z')+circle(0,0,41,B)+circle(0,0,27)+circle(0,0,15,B)+circle(11,-10,6),'scale('+r/100+')');
export const marks=[
 // Quicksilver: swept wings and a split lightning monogram.
 mirror(path('M-103 -68L-387 -164 -305 -86 -125 -39 -260 -58 -208 -14 -116 -9 -181 4 -145 34 -90 13 -114 53 -65 25Z')+
 line('M-145 -99L-316 -184 -231 -125',5))+
 path('M-113 83L-61 -119 -12 -148 -44 -40 67 -156 27 -57 128 -100 76 89 36 105 69 -31 4 32 -8 1 -24 21 28 148 -64 54Z')+star(134,-129,32)+type(184,406,11,'KETAMIND',41),
 // Bolt: racing stripe, cut stencil and lightning tail.
 group(path('M-404 -115H-74L-11 -188 97 -188 31 -115H403L360 -92H-346ZM361 98H35L-94 201 -55 125H-397L-345 98Z')+
 wordmark(640,0)+mirror(line('M230 -135H327M294 -154H374',8)),'skewX(-14)'),
 // Observatory seal: lashes and an all-seeing mechanical eye.
 arc(202,121,33)+mirror(path('M-147 -55L-249 -81 -176 -12 -293 -22 -184 24 -252 51 -161 58 -219 118 -84 76Z'))+
 group(eye(168),'translate(0 2)')+path('M-116 94L0 215 116 94 0 161Z')+star(0,117,27)+mirror(star(307,-50,28)),
 // Mycelium: dripping spotted cap, grinning alien gills.
 path('M-231 -41C-197 -120 -94 -212 7 -211C115 -210 161 -128 231 -58Q267 -8 209 6Q194 9 194 56Q181 77 170 48V17L102 10Q64 13 69 44L90 92Q0 147 -91 92L-68 44Q-58 8 -113 14L-142 17V67Q-151 98 -165 74L-173 17Q-261 16 -231 -41Z')+
 mirror(group(circle(-99,-99,33,B)+circle(-177,-42,15,B),'rotate(0)')+path('M-52 30Q-8 34 -11 70Q-49 68 -52 30Z',B))+
 circle(0,-156,36,B)+line('M-196 -20Q-21 -78 198 -22',13,B)+line('M-22 85Q0 99 22 85',8,B)+mirror(star(285,-54,59)+star(243,62,27))+type(177,495,16,'KETAMIND',62,'round',-7),
 // Nautilus: organic bell with flowing jellyfish tendrils.
 arc(213,151,33)+path('M-148 2C-161 -184 160 -184 148 2Q74 52 0 5Q-86 57 -148 2Z')+
 mirror(line('M-16 -117Q-93 -68 -65 21M-50 -114Q-132 -62 -112 20',8,B)+
 line('M-126 23C-202 102 -60 116 -164 188M-52 14C-155 118 19 119 -60 211',13)+line('M-89 31C-151 83 -57 111 -106 154M-13 23Q-47 64 -12 94T-12 192',6)+circle(-212,96,13)+circle(-244,64,6))+circle(0,-42,21,B),
 // Press: brutal split-block magazine mark with registration crosses.
 group(wordmark(678,0)+mirror(line('M-341 -179V-105M-378 -142H-304 M-341 107V181M-378 144H-304',10))+line('M-245 -138H245M-245 138H245',5),'rotate(-9)'),
 // Day moth. Spear-shaped hindwings and eyespots.
 wheel(26,path('M-4 -183L0 -224 4 -183Z'))+
 mirror(path('M-16 -15Q-163 -172 -315 -151Q-249 -107 -253 -66Q-250 -11 -139 9Q-201 63 -122 103L-174 187 -73 114Q-38 97 -21 34Z')+
 path('M-66 -27Q-169 -110 -242 -115Q-176 -42 -66 -27Z',B)+circle(-99,50,31,B)+circle(-99,50,17)+line('M-17 -36Q-28 -104 -90 -132',7))+
 path('M0 -94L17 -17 0 116 -17 -17Z')+circle(0,-117,30)+path('M-156 144H156V201H-156Z',B)+type(171,258,12,'KETAMIND',34),
 // Tidal: brush lettering riding an orbital wave.
 group(wordmark(606,-3)+path('M-363 169Q-173 91 133 120Q220 109 385 28Q263 159 74 131Q-147 94 -363 142Z M-311 -98Q-245 -173 -17 -155Q125 -145 336 -143Q187 -61 -36 -134Q-197 -150 -311 -98Z')+star(314,-143,49)+star(-355,73,35),'rotate(-8)'),
 // Serpentine heart with twin snake heads.
 mirror(line('M0 145C-45 66 -245 -7 -175 -140C-120 -221 25 -153 -44 -68C-80 -28 -136 -88 -97 -108',31)+
 path('M-79 -120Q-125 -147 -142 -88Q-122 -56 -77 -79L-55 -105Z')+circle(-108,-103,8,B)+line('M-86 -70L-56 -33 -51 -14M-56 -33L-37 -29',6)+star(246,-59,48))+
 group(eye(63),'translate(0 27)')+type(193,362,12,'KETAMIND',44),
 // 8-bit arcade cabinet alien.
 mirror(path('M-9 -120H-88V-156H-128V-194H-163V-145H-131V-105H-179V-62H-220V32H-177V78H-92V39H-47V82H0V-120Z')+
 path('M-158 -52H-69V-12H-109V9H-158Z',B)+path('M-260 -114H-287V-81H-322V-55H-287V-21H-260V-55H-227V-81H-260Z M-242 59H-281V98H-242Z'))+
 type(165,522,13,'KETAMIND',78,'miter'),
 // Porcelain: paired koi swimming in a circular maker's stamp.
 ring(212,7)+wheel(2,path('M-7 -180C146 -192 208 -32 134 109Q170 -62 23 -38C-90 -27 -107 -160 -7 -180Z')+
 path('M132 90Q98 127 55 100Q69 151 117 145Q145 179 175 154Q136 147 132 90Z')+circle(-26,-123,18,B)+circle(-29,-126,7)+line('M32 -171Q-24 -108 36 -51M64 -165Q11 -112 66 -55',6,B))+
 type(0,211,12,'KETAMIND',33),
 // Orbit: tilted Saturn and a custom K cut out of the planet.
 group(circle(0,-23,136)+path('M-71 -91H-32V-37L32 -94H85L4 -20 73 57H18L-32 3V61H-71Z',B)+
 line('M-144 -43C-474 6 -211 94 120 47Q376 9 137 -38',25,B)+line('M-147 -45C-469 4 -207 93 120 47Q369 12 144 -36',12)+star(182,-93,43)+star(-248,73,24),'rotate(-18)')+type(182,400,10,'KETAMIND',45),
 // Frequency: custom KM barcode with component traces.
 group(wordmark(510,0)+
 mirror(line('M-245 -41H-318L-371 12M-244 1H-292L-339 48M-244 42H-268L-300 81',11)+circle(-371,12,14)+circle(-339,48,14)+circle(-300,81,14))+
 line('M-208 -131H-106L-75 -163H63L94 -131H195',11)+mirror(line('M-219 107H-139L-93 153H-46',9)+circle(-46,153,12))+star(0,153,33),'skewX(-8)'),
 // Cathedral: ornate spires and stained-glass rosette.
 mirror(path('M0 -229L44 -116 97 -169 102 -62 220 -134 164 58 107 85 129 5 67 74 0 99Z')+
 path('M-177 -69L-153 16 -117 -37Z',B)+star(239,-164,29)+line('M-171 100L-241 121 -268 187 -222 146H-209',8))+
 circle(0,-17,102,B)+group(wheel(8,path('M0 -89Q38 -59 0 -12Q-38 -59 0 -89Z'))+circle(0,0,9),'translate(0 -17)')+type(146,367,11,'KETAMIND',54),
 // Mirage island with palm silhouettes.
 circle(0,-54,145)+[-56,-25,6,37,68].map((y,i)=>line('M-155 '+y+'H155',6+3*i,B)).join('')+
 mirror(path('M-236 95Q-175 1 -261 -86Q-225 -85 -203 -43Q-225 -124 -325 -100Q-275 -147 -216 -101Q-218 -154 -267 -164Q-202 -184 -182 -110Q-149 -160 -99 -119Q-164 -119 -173 -78Q-105 -95 -111 -19Q-143 -60 -177 -47Q-132 40 -180 95Z')+star(302,-31,36))+
 type(148,517,14,'KETAMIND',71,'round',-14)+path('M-235 206H244L-60 222Z'),
 // Alpine origami fox.
 mirror(path('M-211 -203L-172 -12 -95 -78Z M-189 -177L-85 -89 -36 -156Z M-225 59L-105 -54 -144 83Z M-85 -61L-149 -8 -55 24 -13 129 -9 -124Z M-140 22L-78 52 -43 119Z')+
 path('M-106 -8L-38 3 -49 28Z',B)+star(258,-80,42))+
 path('M-31 125H31L0 156Z')+type(198,330,10,'KETAMIND',41),
 // Circuit prince. A three-eyed tree frog perches on a microchip.
 mirror(line('M-128 10H-223L-266 -33H-334M-155 42H-251L-285 76H-333M-130 -25H-193L-268 -100H-303',8)+
 circle(-332,-33,14)+circle(-333,76,11)+circle(-303,-100,11)+
 path('M-90 60Q-222 7 -208 115L-128 113 -168 130 -70 130Z'))+
 path('M-155 -25Q-142 -123 0 -100Q146 -127 158 -9Q216 84 0 101Q-216 84 -155 -25Z')+
 mirror(circle(-107,-70,69)+circle(-107,-70,52,B)+circle(-107,-70,35)+circle(-107,-70,23,B)+circle(-119,-81,10)+
 line('M-84 76L-68 146M-68 146L-96 161M-68 146L-42 158',14)+circle(-94,160,11)+circle(-42,159,11))+
 line('M-107 26Q0 100 107 26',13,B)+path('M-53 -125L-83 -199 -26 -164 0 -223 26 -164 83 -199 53 -125Z')+
 circle(0,-51,43,B)+group(eye(35),'translate(0 -51)')+type(206,322,12,'KETAMIND',34),
 // A spiral-shell courier with an amanita growing from its shell.
 path('M-292 101Q-194 73 -137 69L62 59Q145 68 161 -38Q174 -100 241 -78Q314 -28 237 62Q185 139 -40 133Q-228 137 -292 101Z')+
 circle(-53,-8,123)+line('M42 30C76 -113 -131 -155 -150 -4C-158 110 8 117 -1 9C-5 -54 -98 -51 -88 14Q-80 39 -54 21',17,B)+
 line('M182 -45L155 -123M224 -49L265 -135',14)+circle(152,-125,29)+circle(151,-125,13,B)+circle(264,-137,33)+circle(264,-137,16,B)+
 line('M209 -2Q228 15 256 -5',10,B)+
 group(path('M-99 -27Q0 -147 99 -27Q124 11 20 5L24 62H-24L-20 5Q-130 14 -99 -27Z')+circle(-51,-29,12,B)+circle(0,-58,16,B)+circle(55,-28,11,B),'translate(-118 -145) rotate(-13)')+
 star(-262,5,42)+star(44,-166,31)+star(337,4,27)+type(199,421,15,'KETAMIND',54,'round',-10),
 // Scarab satellite with a data core and notched metallic wings.
 mirror(path('M-36 -34Q-117 -148 -324 -150L-243 -67 -143 -39 -243 -38 -194 12 -119 17 -170 36 -128 68 -61 29Z')+
 line('M-76 -36L-160 -96 -237 -115M-78 2L-164 -20',10,B)+
 line('M-38 43L-119 97 -120 139M-77 65L-186 101 -243 93',9)+circle(-120,139,10)+circle(-245,93,11)+
 line('M-13 -92L-59 -134 -113 -149',10))+
 circle(0,-174,40)+circle(0,-174,28,B)+star(0,-174,22)+
 path('M0 -108C-128 -100 -119 83 0 145C119 84 128 -100 0 -108Z')+
 path('M0 -86C-96 -70 -95 72 0 121C95 72 96 -70 0 -86Z',B)+
 group(eye(69),'translate(0 -14)')+mirror(line('M-17 38L-17 65 -4 88',8))+type(193,432,10,'KETAMIND',42,'miter'),
 // Abduction. A saucer beams up a tiny mushroom.
 path('M-133 -80C-105 -261 105 -261 133 -80Z')+circle(0,-132,49,B)+group(eye(41),'translate(0 -132)')+
 path('M-290 -31Q-238 -105 0 -101Q238 -105 290 -31Q175 22 0 12Q-175 22 -290 -31Z')+
 [-194,-99,0,99,194].map(x=>circle(x,-44,19,B)).join('')+
 mirror(path('M-68 17L-186 143 -116 139Z M-93 15L-242 112 -204 73Z')+star(-283,-136,45)+star(-308,72,26))+
 group(path('M-78 -5Q0 -130 78 -5Q92 16 22 13L34 55Q1 77 -34 55L-22 13Q-92 16 -78 -5Z')+circle(0,-36,14,B)+circle(-43,-13,8,B)+circle(43,-13,8,B)+mirror(circle(-12,34,6,B)),'translate(0 83) rotate(17)')+
 type(195,412,14,'KETAMIND',49,'round',-14),
 // Twin horned serpent mask.
 mirror(path('M-23 -102Q-146 -120 -171 -222Q-205 -112 -124 -66L-258 -98 -176 -14 -232 8 -123 55 -92 111 -39 139 -14 59Z')+
 path('M-177 -52L-38 -7 -53 43 -91 36Z',B)+path('M-135 -25L-57 2 -74 23Z')+
 path('M-89 61L-59 145 -101 101Z',B)+line('M-58 67Q-140 -2 -227 93Q-286 136 -330 44',10)+
 line('M-114 -63L-74 -49 -60 -68',8,B)+circle(-330,44,13))+
 path('M0 -184L49 -76 0 59 -49 -76Z')+circle(0,-75,32,B)+star(0,-75,23)+path('M0 77L33 53 0 138 -33 53Z')+type(197,411,13,'KETAMIND',41,'miter'),
 // Dancing saguaro choir. One eye per voice.
 group(path('M-38 73V-5Q-120 24 -120 -67Q-97 -93 -82 -64Q-79 -31 -38 -43V-121Q0 -179 38 -121V-6Q77 5 77 -48Q96 -83 117 -48Q124 35 38 32V73Z')+
 circle(0,-90,28,B)+circle(0,-90,14)+line('M-15 -36Q-2 -17 15 -36',9,B)+line('M-14 56V114L-37 110M13 53V98L36 94',13),'rotate(8) translate(0 -17)')+
 mirror(group(path('M-42 82V-31Q0 -89 42 -31V82Z')+circle(0,-4,27,B)+circle(0,-4,13)+line('M-15 38L0 50 15 38',8,B)+line('M-14 81V105L-35 106M16 78V118L37 109M-32 48L-78 11M40 35L74 -17',11),'translate(-194 1) rotate(-16)')+star(-269,-125,42)+star(-125,113,20))+
 star(0,-201,23)+type(182,502,17,'KETAMIND',59,'round',6),
 // Deep sea oracle. A squid with a diamond crown and ribbon arms.
 mirror(line('M-64 -12C-90 99 -263 -63 -300 50C-324 119 -217 131 -237 65M-50 14C-42 94 -188 38 -161 124Q-152 157 -103 131M-11 33C-3 88 -94 101 -43 148',20)+
 line('M-80 -22C-138 10 -210 -124 -282 -67',12)+circle(-282,-67,15)+circle(-238,65,13)+
 path('M-104 -58Q-159 -106 -102 -146L-22 -159Z'))+
 path('M0 -227C-173 -90 -132 40 0 61C132 40 173 -90 0 -227Z')+
 circle(0,-48,61,B)+group(eye(53),'translate(0 -48)')+path('M0 -178L19 -135 0 -118 -19 -135Z',B)+type(202,386,12,'KETAMIND',41),
 // Two opposite caps with crescent eyes, sharing a single spore.
 mirror(group(path('M-129 -62C-79 -199 69 -184 127 -56Q154 -8 51 -22Q20 -10 75 76Q30 135 -54 91Q-25 15 -51 -17Q-161 -7 -129 -62Z')+
 circle(-55,-87,20,B)+circle(8,-125,16,B)+circle(63,-76,23,B)+line('M-101 -45Q0 -72 99 -45',9,B)+
 path('M-24 9Q3 23 19 6Q6 47 -24 9Z',B)+line('M-9 53Q9 69 30 48',8,B)+line('M-37 37L-94 64M43 56L94 36',12),'translate(-147 -6) rotate(-15)')+star(306,34,42)+star(258,-170,28))+
 group(eye(48),'translate(0 -95)')+star(0,36,34)+type(191,469,16,'KETAMIND',56,'round',-6)
];
export function markSvg(i,width=2048){
 return '<svg xmlns:xlink="http://www.w3.org/1999/xlink" xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+width*9/16+'" viewBox="-500 -281.25 1000 562.5"><rect x="-500" y="-282" width="1000" height="564" fill="black"/>'+marks[i]+'</svg>';
}
