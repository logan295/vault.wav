extends SceneTree
func _initialize():
 var p = PCKPacker.new()
 if p.pck_start("res://stage.pck") != OK:
  quit(1)
  return
 for file in ["project.godot","stage.tscn","stage.gd","ketamind-field.png","beam.gdshader","portal.gdshader","deck.gdshader"]:
  if p.add_file("res://"+file, "res://"+file) != OK:
   quit(1)
   return
 quit(p.flush())
