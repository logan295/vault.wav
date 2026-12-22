# Run with Godot --headless --path desktop/stage --script export-rig.gd.
# The inline stage and output window use these exact Godot meshes and mounts.
extends SceneTree
func _initialize():
 call_deferred("export_geometry")

func boxes(parent, scene):
 var result=[]
 for item in parent.get_children():
  if item is MeshInstance3D and item.mesh is BoxMesh:
   var p=item.position
   var s=item.mesh.size
   var bus=scene.neon.find(item.material_override)
   result.append([p.x,p.y,p.z,s.x,s.y,s.z,item.rotation.z,bus])
 return result

func export_geometry():
 var scene=load("res://stage.tscn").instantiate()
 scene.preview=true
 root.add_child(scene)
 scene.set_process(false)
 var rigs=[]
 var lights=[]
 var rings=[]
 for mount in scene.lights:
  var p=mount[1]
  lights.append([p.x,p.y,p.z])
 for ring in scene.rings:
  rings.append(boxes(ring,scene))
 for v in 13:
  scene.set_venue(v)
  rigs.append(boxes(scene.scenery,scene))
 var output=FileAccess.open("res://../../src/lib/vfx/godot-rig.json",FileAccess.WRITE)
 if output==null:
  push_error("Missing Womp source directory")
  quit(1)
  return
 output.store_string(JSON.stringify({"house":boxes(scene,scene),"sets":rigs,"rings":rings,"heads":lights},"",true,false))
 output.close()
 quit()
