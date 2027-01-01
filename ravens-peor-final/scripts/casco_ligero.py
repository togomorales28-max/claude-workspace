"""Versión ligera del casco para las fichas tácticas: public/modelos/casco_ligero.glb"""
import bpy
from pathlib import Path
R = Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(R / "public/modelos/casco.glb"))
META = dict(pintura=7000, mascara=2600)
for o in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
    if o.name not in META: bpy.data.objects.remove(o); continue
    bpy.context.view_layer.objects.active = o
    w = o.modifiers.new("w", "WELD"); w.merge_threshold = .001; bpy.ops.object.modifier_apply(modifier="w")
    m = o.modifiers.new("d", "DECIMATE"); m.ratio = min(1, META[o.name] / len(o.data.polygons)); bpy.ops.object.modifier_apply(modifier="d")
    o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); print(o.name, len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=str(R / "public/modelos/casco_ligero.glb"), export_format="GLB", export_vertex_color="ACTIVE", export_texcoords=False)
