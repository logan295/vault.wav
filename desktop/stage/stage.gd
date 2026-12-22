extends Node3D

const PORT=9010
const COLORS=[
 [Color(.025,.65,1),Color(.76,.035,1)],
 [Color(1,.055,.26),Color(1,.54,.04)],
 [Color(.02,1,.65),Color(.075,.31,1)],
 [Color(.68,.08,1),Color(1,.08,.46)],
 [Color(.025,.63,.95),Color(1,.28,.013)],
 [Color(.88,.052,.35),Color(1,.56,.026)],
 [Color(.04,.89,.88),Color(.48,.086,1)],
 [Color(1,.015,.06),Color(.85,.29,.045)],
 [Color(.03,.47,1),Color(1,.042,.52)],
 [Color(.55,.95,.08),Color(.02,.83,1)]]
var udp=PacketPeerUDP.new()
var stream=StreamPeerBuffer.new()
var last_ms=-1
var tick=PackedFloat32Array()
var camera=Camera3D.new()
var lights=[]
var fans=[]
var led=[]
var neon=[]
var wall=ShaderMaterial.new()
var deck=ShaderMaterial.new()
var beam_shader=preload("res://beam.gdshader")
var idle=Label.new()
var dump_path=""
var snapshot=false
var preview=false
var recording=false
var frame_count=0
var last_age=-1.0
var last_black=false
var received=false
var started=0
var last_beat=-100.0
var last_palette=-1
var screen_beat=0.
var screen_lift=0.
var screen_sweep=0.
var screen_color=0
var screen_hit=0.
var screen_punch=0.
var screen_bass=0.
var next_art=0.
var blend_art=0.
var rings=[]

var venue=-1
var scenery:Node3D
const VIEWS=[Vector3(0,4.6,19.5),Vector3(0,2.6,-1.),Vector3(0,1.32,13.8),Vector3(0,19.5,13.),Vector3(-11,7.8,16.),Vector3(11,7.8,16.),Vector3(0,9.,26.),Vector3(12.,3.6,4.8)]

# Strips are built once on a venue change. All run off the same 12 chase buses.
func strip(start:Vector3,end:Vector3,bus:int,width=.086):
 var delta=end-start
 var rail=box((start+end)*.5,Vector3(delta.length(),width,width*1.6),neon[posmod(bus,12)])
 rail.rotation.z=atan2(delta.y,delta.x)
 rail.reparent(scenery)

func outline(points:Array,z:float,bus:int,width=.086):
 for k in range(1,points.size()):
  var p=points[k-1]
  var q=points[k]
  strip(Vector3(p.x,p.y,z),Vector3(q.x,q.y,z),bus+k,width)

func set_venue(id:int):
 if venue==id: return
 venue=id
 if is_instance_valid(scenery): scenery.free()
 scenery=Node3D.new()
 add_child(scenery)
 for s in [-1.,1.]:
  match venue:
   1: # Hangar, nested gables receding over the floor
    for k in 5:
     var x=s*(8.5+k*.45)
     outline([Vector2(x,.4),Vector2(x,7.2),Vector2(0,11.4)],-3.9+k*2.25,2*k,.105)
   2: # Panorama, split equalizer wings
    for k in 17:
     var x=s*(5.4+k*.63)
     var h=2.9+1.3*sin(k*.74)
     outline([Vector2(x,6.-h),Vector2(x+s*.76,6.),Vector2(x,6.+h)],-3.35+k*.24,k,.13)
   3: # Eye rig
    for side in [-1.,1.]:
     var pts=[]
     for k in 25:
      var u=k/24.
      pts.append(Vector2(s*(.35+u*11.),5.6+side*sin(PI*u)*2.5+u*2.25))
     outline(pts,-3.05,0,.13)
    for k in 32:
     var a=k*TAU/32.
     var c=Vector3(s*5.45,6.72,-3.)
     strip(c+Vector3(cos(a),sin(a),0)*1.92,c+Vector3(cos(a+.19),sin(a+.19),0)*1.92,k,.1)
   4: # Shrine, stepped lintels and rising roof tips
    for k in 3:
     var x=s*(6.65+k*1.25)
     var y=11.45-k*1.34
     outline([Vector2(0,y),Vector2(x,y),Vector2(x*1.22,y+.78)],-3.65+k*.48,2*k,.18)
     outline([Vector2(x,.3),Vector2(x,y),Vector2(x*.9,y-.85),Vector2(x*.9,.3)],-3.63+k*.48,3*k,.12)
   0: # Aurora, folded ribbons behind the spinning portal
    for j in 4:
     var ribbon=[]
     for k in 27:
      var u=k/26.
      var y=6.3+(1.0+j*.53)*sin(u*TAU*1.14+j*.65)+1.5*u
      ribbon.append(Vector2(s*(4.95+11.6*u),y))
     outline(ribbon,-4.28+.26*j,2*j,.064)
   12: # Halo, a split sunburst under the flying rings
    for k in 27:
     var angle=(k+1.)*PI/28.
     var ray=Vector2(s*sin(angle),cos(angle))
     var start=Vector2(0,6.05)+ray*Vector2(7.6,4.68)
     var tip=start+ray*Vector2(1.7+(k%3)*1.22,.88+(k%3)*.3)
     var end=tip+Vector2(s*.5,-.48)
     outline([start,tip,end],-3.6+.38*(k%3),k,.093)
   5: # Elliptical proscenium
    for j in 3:
     var pts=[]
     for k in 43:
      var a=k*PI/42.
      pts.append(Vector2(s*(10.+j*1.25)*sin(a),6.4+(5.1-j*.45)*cos(a)))
     outline(pts,-3.35+j*.44,j*4,.068)
   6: # Fossil, swept rib blades
    for j in 8:
     var pts=[]
     for k in 13:
      var u=k/12.
      pts.append(Vector2(s*(4.5+j*1.15+1.8*sin(u*PI)-u*2.8),.5+u*(11.8-.66*j)))
     outline(pts,-3.5+j*.64,j,.18)
   7: # Orbit, tilted rails
    for k in 3:
     outline([Vector2(s*3.9,1.45+k*.44),Vector2(s*14.,7.6+k*.44)],-3.55,k*2,.067)
   8: # Cathedral, pointed tracery
    for k in 5:
     var x=s*(5.1+k*1.55)
     outline([Vector2(x,.25),Vector2(x,7.25),Vector2(x*.72,9.5),Vector2(0,12.5)],-3.5+k*.85,k*2,.113)
     outline([Vector2(x*.93,.25),Vector2(x*.93,7.25)],-3.5+k*.85,k*2,.04)
   9: # Warehouse lattice
    for k in 4:
     var x=s*(5.65+k*2.55)
     for y in [1.,5.65]:
      outline([Vector2(x,y),Vector2(x+s*2.5,y+4.5),Vector2(x,y+4.5),Vector2(x+s*2.5,y)],-3.5+k*.55,k*2,.096)
   10: # Prismatic gates
    for k in 5:
     outline([Vector2(0,11.95),Vector2(s*(7.65+k*.95),.62),Vector2(0,.62)],-3.9+k*1.22,k*2,.102)
   11: # Bunker, octagonal bulkheads
    for k in 6:
     var x=s*(7.8+.13*k)
     outline([Vector2(x*.65,.3),Vector2(x,2.),Vector2(x,8.),Vector2(x*.7,9.9),Vector2(0,9.9)],-3.8+k*1.67,k*2,.17)
 for row in fans:
  var i=row[3]
  var side=row[2]
  var point=Vector3(side*(4.1+i*2.95),.62,1.45)
  if venue==3: point=Vector3(side*5.45,6.72,-2.8)
  elif venue in [1,8,11] and i%2==1: point=Vector3(side*(4.1+i*1.2),9.85,-2.8)
  elif venue in [2,4,6,9,10]: point=Vector3(side*(6.2+i*2.3),1.65+i*2.25,-2.7)
  elif venue in [5,7,12]: point=Vector3(side*5.2*sin((i+.5)*PI/4.),6.2+5.2*cos((i+.5)*PI/4.),-2.65)
  row[1]=point

func solid(c:Color):
 var m=StandardMaterial3D.new()
 m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 m.albedo_color=c
 return m

func shape(mesh:Mesh, at:Vector3, material:Material):
 var item=MeshInstance3D.new()
 item.mesh=mesh
 item.position=at
 item.material_override=material
 item.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 add_child(item)
 return item

func box(at:Vector3,size:Vector3,m:Material):
 var mesh=BoxMesh.new()
 mesh.size=size
 return shape(mesh,at,m)

func shaft(laser:bool,bank:int):
 var m=ShaderMaterial.new()
 m.shader=beam_shader
 m.set_shader_parameter("laser",laser)
 var mesh=QuadMesh.new()
 var item=shape(mesh,Vector3.ZERO,m)
 item.extra_cull_margin=35.
 return [item,m,bank]

func aim(s:Array,start:Vector3,finish:Vector3,width:float,tint:Color,level:float,phase:float):
 var item:MeshInstance3D=s[0]
 item.visible=level>.002
 if not item.visible: return
 var dir=start-finish
 var eye=camera.position-(start+finish)*.5
 var side=dir.cross(eye).normalized()
 var basis=Basis(side*width,dir,side.cross(dir.normalized()))
 item.transform=Transform3D(basis,(start+finish)*.5)
 s[1].set_shader_parameter("tint",Vector3(tint.r,tint.g,tint.b))
 s[1].set_shader_parameter("power",level)
 s[1].set_shader_parameter("haze_phase",phase)

func _ready():
 for arg in OS.get_cmdline_user_args():
  if arg.begins_with("capture="): dump_path=arg.trim_prefix("capture=")
  if arg=="preview": preview=true
  if arg=="metrics": recording=true
 started=Time.get_ticks_msec()
 DisplayServer.window_set_title("Womp Stage   /   Godot")
 camera.fov=48
 camera.position=Vector3(0,4.6,19.5)
 add_child(camera)
 camera.look_at(Vector3(0,5.25,-2.5))
 var sky=WorldEnvironment.new()
 var env=Environment.new()
 env.background_mode=Environment.BG_COLOR
 env.background_color=Color.BLACK
 env.glow_enabled=true
 env.glow_intensity=1.1
 env.glow_strength=1.12
 env.glow_bloom=.14
 env.tonemap_mode=Environment.TONE_MAPPER_ACES
 sky.environment=env
 add_child(sky)
 var iron=solid(Color(.026,.03,.058))
 var panel=solid(Color(.006,.008,.016))
 for i in 12: neon.append(solid(Color.BLACK))
 wall.shader=preload("res://portal.gdshader")
 var field_image=Image.new()
 if field_image.load_png_from_buffer(FileAccess.get_file_as_bytes("res://ketamind-field.png"))==OK:
  field_image.flip_y()
  wall.set_shader_parameter("uKeta",ImageTexture.create_from_image(field_image))
 deck.shader=preload("res://deck.gdshader")
 var screen=QuadMesh.new()
 screen.size=Vector2(34.,12.88)
 shape(screen,Vector3(0,6.52,-5.),wall)
 var floor_mesh=PlaneMesh.new()
 floor_mesh.size=Vector2(38.,25.)
 shape(floor_mesh,Vector3(0,-.04,7.),deck)
 for side in [-1,1]:
  for i in 8:
   var x=side*(6.9+i*1.40)
   var height=10.4-abs(i-3)*1.06
   var base=Vector3(x,height*.5+.06,-3.65+.18*i)
   box(base,Vector3(.15,height,.46),panel)
   box(base+Vector3(0,0,.24),Vector3(.043,height,.04),neon[(i+1)%6])
   box(Vector3(x,height+.25,base.z),Vector3(.83,.22,.76),iron)
   lights.append([shaft(false,i),Vector3(x,height+.18,base.z+.25),side,i])
  for i in 4:
   var pos=Vector3(side*(4.1+i*2.95),.62,1.45)
   box(pos-Vector3(0,.22,0),Vector3(.54,.45,.58),iron)
   box(pos,Vector3(.38,.06,.58),neon[6+i])
   for n in 9: fans.append([shaft(true,i),pos,side,i,n])
  for i in 6:
   var x=side*(4.85+i*1.35)
   box(Vector3(x,.41,-1.65),Vector3(1.2,.82,2.45),panel)
   box(Vector3(x,.75,-.39),Vector3(1.2,.045,.08),neon[i])
 for i in 3:
  box(Vector3(0,.225+i*.42,-1.7-i*.8),Vector3(8.-i*1.2,.43,3.5),iron)
  box(Vector3(0,.38+i*.42,.08-i*.8),Vector3(8.-i*1.2,.035,.04),neon[8+i])
 for ring in 3:
  var halo=Node3D.new()
  halo.position=Vector3(0,6.2,-3.8+ring*.24)
  add_child(halo)
  rings.append(halo)
  var count=64+ring*8
  var radius=5.25+.36*ring
  for i in count:
   var angle=TAU*float(i)/count
   var at=Vector3(cos(angle)*radius,6.2+sin(angle)*radius,-3.8+ring*.24)
   var arc=box(at,Vector3(.105 if ring==1 else .046,radius*TAU/count*(.97 if ring==1 else .69),.09),neon[(i/5+ring*2)%12])
   arc.reparent(halo)
   arc.rotation.z=angle
 for i in 11:
  var at=Vector3((i-5)*1.15,12.1,-1.6)
  box(at,Vector3(.39,.43,.77),iron)
  box(at-Vector3(0,.12,-.4),Vector3(.32,.09,.04),neon[i])
  lights.append([shaft(false,i),at-Vector3(0,.21,0),1 if i>5 else -1,i])
 for i in 24:
  box(Vector3((i-11.5)*1.29,.035,2.56),Vector3(1.17,.028,.056),neon[i%12])
 idle.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 idle.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
 idle.add_theme_font_size_override("font_size",23)
 idle.add_theme_color_override("font_color",Color(.68,.87,.84))
 add_child(idle)
 idle.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 idle.text="Womp Stage   /   Waiting for the Show"
 if not preview and udp.bind(PORT,"127.0.0.1")!=OK:
  idle.text="Port 9010 is busy. Close the other stage and try again."
  return
 stream.big_endian=true
 print("WOMP_STAGE_READY ",RenderingServer.get_video_adapter_name())

func _unhandled_key_input(e):
 if e is InputEventKey and e.pressed and not e.echo:
  if e.keycode==KEY_F or e.keycode==KEY_F11:
   get_window().mode=Window.MODE_WINDOWED if get_window().mode==Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN
  if e.keycode==KEY_ESCAPE: get_window().mode=Window.MODE_WINDOWED

func decode(bytes:PackedByteArray):
 var directed=bytes.size()==256
 var extended=bytes.size()==216 or directed
 var native=bytes.size()==116 or extended
 var count=48 if directed else (40 if extended else 20)
 if native:
  if bytes.slice(0,11).get_string_from_ascii()!="/womp/stage" or bytes.slice(12,13+count).get_string_from_ascii()!=","+"f".repeat(count): return
 elif bytes.size()!=100 or bytes.slice(0,10).get_string_from_ascii()!="/womp/show" or bytes.slice(12,30).get_string_from_ascii()!=",fffffffffffffffff": return
 stream.data_array=bytes
 stream.seek(64 if directed else (56 if extended else (36 if native else 32)))
 var values=PackedFloat32Array()
 for i in range(count if native else 17):
  var v=stream.get_float()
  if not is_finite(v) or abs(v)>10000000.: return
  values.append(v)
 if values[1]<1. or values[1]>1000.: return
 tick=values
 last_ms=Time.get_ticks_msec()

func _process(_dt):
 var now=Time.get_ticks_msec()
 if preview:
  var t=(now-started)/1000.
  tick=PackedFloat32Array([t,140,t*2.33,.16,.0,.71,.76,.43,.35,1.35,1.15,1.34,.89,t,1,0,0])
  last_ms=now
 else:
  for i in mini(120,udp.get_available_packet_count()): decode(udp.get_packet())
 if last_ms<0: return
 if now-last_ms>450:
  if received:
   received=false
   for item in get_children():
    if item is MeshInstance3D or item==scenery or item in rings: item.visible=false
   idle.text="Womp Stage   /   Waiting for the Show"
   idle.visible=true
  return
 if not received:
  for item in get_children():
   if item is MeshInstance3D or item==scenery or item in rings: item.visible=true
  last_black=false
  received=true
  idle.visible=false
  print("WOMP_SIGNAL ", tick[1]," bpm")
 var dark=tick[10]+tick[11]+tick[12]<=0.
 if dark!=last_black:
  for item in get_children():
   if item is MeshInstance3D or item==scenery or item in rings: item.visible=not dark
  last_black=dark
 if dark: return
 draw_rig(tick)
 frame_count+=1
 if tick[3]>=0. and (last_age<0. or tick[3]<last_age):
  print("WOMP_DROP t=",tick[0]," age_ms=",tick[3]*60000./tick[1]," levels=",tick.slice(10,13)," fps=",Engine.get_frames_per_second())
 last_age=tick[3]
 if recording and frame_count%120==0: print("WOMP_FRAME ",frame_count," ",tick[0]," ",Engine.get_frames_per_second())
 if dump_path!="" and not snapshot and frame_count>=42:
  snapshot=true
  capture()

func capture():
 await RenderingServer.frame_post_draw
 var pic=get_viewport().get_texture().get_image()
 pic.save_png(dump_path)
 get_tree().quit()

func draw_rig(f):
 var directed=f.size()==48
 var ext=f.size()>=40
 set_venue(clampi(int(f[20]),0,12) if ext else 0)
 var view=clampi(int(f[21]),0,7) if ext else 0
 var spread=.58+f[22]*.84 if ext else 1.
 var width=f[23] if ext else 1.
 var air=.38+f[24] if ext else 1.
 var movement=f[25] if ext else 1.
 var pace=f[26] if ext else 1.
 var zoom=f[30] if ext else 1.
 var density=f[38] if ext else 1.
 var beat:float=f[2]
 var age:float=f[3]
 var hit:float=f[5]
 var scan:float=f[13]
 var accent:float=exp(-maxf(0.,age-.020*f[1]/60.)*2.3) if age>=0. else 0.
 var palette=posmod(int(f[17] if f.size()>=20 else f[16]),COLORS.size())
 var a:Color=COLORS[palette][0]
 var b:Color=COLORS[palette][1]
 var lead=a
 var trail=b
 var highlight=Color.WHITE
 var lighting=-1
 var laser=-1
 var variant=0
 if directed:
  variant=clampi(int(f[42]),0,7)
  a=Color.from_hsv(f[43],.96,1.).srgb_to_linear()
  b=Color.from_hsv(f[44],.93,1.).srgb_to_linear()
  highlight=Color.from_hsv(f[45],.88,1.).srgb_to_linear()
  lead=a
  trail=b
  if age>=0. or f[46]>=22.:
   laser=clampi(int(f[40]),0,7)
   lighting=clampi(int(f[41]),0,7)
 if f[15]==0. or frame_count==0:
  wall.set_shader_parameter("direction",Vector4(venue,variant,f[46],age) if directed else Vector4(-1.,0.,0.,-1.))
  wall.set_shader_parameter("song_rise",f[4] if directed and (f[46]==1. or f[46]<=-10.) else 0.)
  if directed: wall.set_shader_parameter("cue_hues",Vector3(f[43],f[44],f[45]))
  deck.set_shader_parameter("form",float(variant%4))
  screen_beat=beat*(f[27] if ext else 1.)
  if directed and f[46]<=-10.: screen_beat=fposmod(screen_beat,128.)
  screen_lift=f[8]
  screen_sweep=f[7]
  screen_color=palette
  screen_hit=hit
  screen_punch=accent
  screen_bass=f[6]
  next_art=f[18] if f.size()>=20 else float(palette)
  blend_art=f[19] if f.size()>=20 else 0.
 camera.position=VIEWS[view]
 camera.fov=(70. if view==1 else 48.)+accent*2.2+sin(beat*.09817)*.85-f[4]*1.7
 camera.position.x+=sin(beat*.09817)*.34*(f[39] if ext else 1.)
 var target=Vector3(0,5.25+.11*f[8],-2.5)
 if view==1: target=Vector3(0,2.,12.)
 if view==3: target=Vector3(0,2.,.5)
 camera.look_at(target)
 for j in rings.size():
  var rim=rings[j]
  rim.visible=venue in [0,5,7,12] and f[11]>0.
  rim.rotation.x=1.23 if venue==12 else (j-1)*.84 if venue==7 else 0.
  rim.position.y=9.7+j*.96 if venue==12 else 6.2
  rim.position.z=1.5+j*.49 if venue==12 else -3.8+j*.24
  rim.rotation.z=beat*(.031 if j!=1 else -.065)+f[7]*.14
  rim.rotation.y=(j-1)*(.27*sin(beat*.3927)+accent*.35)
  rim.scale=(Vector3(1.65,.8,1.) if venue==5 else Vector3.ONE)*(1.+accent*(.045+.032*j)+.012*hit)
 for shader in [wall,deck]:
  var c:Color=COLORS[screen_color][0] if shader==wall else a
  var d:Color=COLORS[screen_color][1] if shader==wall else b
  shader.set_shader_parameter("ink",Vector3(c.r,c.g,c.b))
  shader.set_shader_parameter("fire",Vector3(d.r,d.g,d.b))
 wall.set_shader_parameter("saturation",f[28] if ext else 1.)
 wall.set_shader_parameter("mirror_x",ext and f[29]>.5)
 deck.set_shader_parameter("punch",screen_punch)
 wall.set_shader_parameter("next_art",next_art)
 wall.set_shader_parameter("blend_art",blend_art)
 wall.set_shader_parameter("bass",screen_bass)
 wall.set_shader_parameter("clock",screen_beat)
 wall.set_shader_parameter("hit",screen_hit)
 wall.set_shader_parameter("power",f[12])
 wall.set_shader_parameter("bloom",screen_punch)
 wall.set_shader_parameter("spin",screen_sweep)
 wall.set_shader_parameter("motif",float(screen_color))
 wall.set_shader_parameter("lift",screen_lift)
 deck.set_shader_parameter("beat",beat)
 deck.set_shader_parameter("sweep",f[7])
 deck.set_shader_parameter("power",f[11]*.7+f[12]*.3)
 var laser_color=Color(f[32],f[33],f[34]) if ext and f[32]>=0. else null
 if ext and f[35]>=0.:
  a=Color(f[35],f[36],f[37])
  b=a
 for i in 12:
  var clock=beat if age<0. else age
  var lane_phase=(11-i if variant%2 else i)
  if lighting in [0,3,6]: lane_phase=abs(i-6)*2
  var chase=pow(.5+.5*cos(clock*PI*.5-lane_phase*TAU/12.),3.)
  var lum=(.18+.54*chase+.3*hit+.68*accent)*f[11]
  neon[i].albedo_color=a.lerp(b,.5+.5*cos(i*.57+beat*.28))*lum
 for row in lights:
  var pt:Vector3=row[1]
  var side:float=row[2]
  var i:float=row[3]
  var phase=beat*.3927*pace+.35*i+venue*.34
  var reach=Vector3(pt.x*(.69+.35*sin(phase)) + side*f[7]*4.8,-1.2+f[8]*2.7,7.+4.*cos(phase))
  # All moving heads use the same time sample as the laser shutters.
  var turn=phase+i*.32
  match lighting:
   0: reach=Vector3(pt.x*.36+sin(turn)*7.,-.6+cos(turn)*2.,7.+cos(turn)*4.)
   1: reach=Vector3(-pt.x*.8+side*3.*sin(phase),-1.3,9.+cos(phase)*3.)
   2: reach=Vector3(side*(3.+i*1.55),-.3,11.+sin(turn)*3.)
   3: reach=Vector3(pt.x+side*sin(turn)*6.,-.7+sin(phase)*2.,7.+sin(turn)*5.)
   4: reach=Vector3(side*(3.7+i*.55),-.2,5.+i*.9+sin(phase)*2.)
   5: reach=Vector3(sin(phase+side*1.57)*8.,.4+cos(phase),8.+cos(phase+side*1.57)*4.)
   6: reach=Vector3(side*(-3.+fmod(i,3.)*6.),.3,8.+sin(turn)*3.)
   7: reach=Vector3(pt.x*1.48,-1.3,12.+cos(phase)*3.)
  reach.x+=side*accent*(2.6+float(palette%3))*(-1. if lighting==1 or lighting==4 else 1.)
  var level=(.24+.57*pow(.5+.5*cos(beat*PI*.5-i*.71),2.)+hit*.23+accent*.37)*minf(1.48,f[11])
  if lighting>=0:
   level*=.68+.32*maxf(accent,.5+.5*cos(age*PI-.86*i+variant))
  # Reduce additive overlap where multiple shafts cross the projection.
  var crossing=lighting in [0,1,4,5,6]
  if crossing:
   level*=.64
   reach.x+=side*.65*sin(i*1.64+beat*.3927)
  reach.x=lerpf(pt.x,reach.x,movement)
  aim(row[0],pt,reach,(1.27 if crossing else 1.78)*f[9]*zoom,a.lerp(b,.5+.5*cos(phase)),level*air,scan+pt.x)
 for row in fans:
  var pt:Vector3=row[1]
  var side:float=row[2]
  var i:float=row[3]
  var lane=(float(row[4])-4.)*.25
  var wave=scan*.81+i*.7
  var bank=0 if age<0. else (int(age/4.)+palette+venue)%4
  if laser>=0: bank=laser
  if ext and f[31]>=0.: bank=int(f[31])%4
  var x=side*(pt.length()*.36+f[7]*5.4)+lane*8.6*f[9]
  var y=4.4+f[8]*2.+lane*sin(wave)*2.6
  if bank==1:
   x=-pt.x*.73+lane*3.45
   y=5.7+side*lane*3.6+sin(wave)*2.
  if bank==2:
   var angle=TAU*float(row[4])/9.+scan*.43
   x=side*3.8+cos(angle)*5.2
   y=5.6+sin(angle)*3.7
  if bank==3:
   x=lane*11.+side*3.
   y=5.7+cos(lane*3.7+wave)*3.4
  if bank==4: # Parallel tiered sheets
   x=-pt.x*.48+lane*10.
   y=3.4+i*1.65+sin(wave)*1.25
  if bank==5: # Counter-rotating ellipses
   var theta=TAU*float(row[4])/9.+scan*.48*side+i*.42
   x=side*4.2+cos(theta)*(4.+i*.79)
   y=4.8+.68*i+sin(theta)*2.
  if bank==6: # Pinwheel
   var rot=scan*.45+side*i*.58
   x=side*2.5+lane*cos(rot)*9.
   y=5.7+lane*sin(rot)*4.5
  if bank==7: # Crossing chevrons
   x=side*(2.+lane*8.+i*.34)
   y=8.2-absf(lane)*4.+sin(wave)*1.5
  if bank==0:
   x=lerpf(x,side*(4.8+lane*6.2+i*.9),accent*.84)
   y=lerpf(y,6.3+lane*3.6+i*.68,accent*.83)
  else:
   # Keep the silhouette of the chosen move on the attack.
   x*=1.+accent*.32
   y=5.4+(y-5.4)*(1.+accent*.24)+accent*.55
  var gate=1. if age>=0. and age<.5 else .3+.7*pow(.5+.5*cos(beat*PI+i*PI),2.)
  var color=lead.lerp(trail,i/3.)
  if directed and (int(i)+variant)%3==0: color=highlight
  color=color.lerp(Color.WHITE,.28*accent)
  if directed and f[46]>=22.:
   if variant==0 or variant==5: color=color.lerp(Color.WHITE,.72)
   if variant==1: color=lead if int(i)%2==0 else trail
  if laser_color!=null: color=laser_color
  if absf(lane)>density+.01: gate=0.
  aim(row[0],pt,Vector3(x*spread,y,12.7),.105*width,color,gate*(minf(1.35,f[10])+.21*maxf(0.,f[10]-1.35)),scan)
