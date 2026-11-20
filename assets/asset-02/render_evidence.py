"""Render the saved Asset 02 and two optional configurations in Blender.

Run after opening the delivered .blend; pass ASSET_DIR through MCP globals.
Only generated test scenes are removed. Original visibility and render path restored.
"""
import bpy
from pathlib import Path

here = Path(globals().get('ASSET_DIR', Path(bpy.data.filepath).parent))
source = bpy.data.scenes['UrbanCompass_Asset02']
for window in bpy.context.window_manager.windows:
    window.scene = source
original_path = source.render.filepath
annex = bpy.data.objects['ANNEX_MODULE']
visibility = [(o, o.hide_render) for o in [annex]+list(annex.children_recursive)]
try:
    source.render.filepath = str(here/'urban_compass_asset_02_preview.png')
    bpy.ops.render.render(write_still=True)
    for o,_ in visibility:
        o.hide_render = True
    source.render.filepath = str(here/'verification_no_annex.png')
    bpy.ops.render.render(write_still=True)
finally:
    for o,hidden in visibility:
        o.hide_render = hidden
    source.render.filepath = original_path

ns = {}
exec(compile((here/'build_asset02.py').read_text(), 'build_asset02.py', 'exec'), ns)
variant,col,root,roots = ns['build'](courtyard=False, annex=False, scene_name='A02_RENDER_SOLID')
stage = ns['presentation'](variant)
try:
    variant.render.filepath = str(here/'verification_no_courtyard.png')
    bpy.ops.render.render(write_still=True)
finally:
    for window in bpy.context.window_manager.windows:
        window.scene = source
    for o in list(variant.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(col)
    bpy.data.collections.remove(stage)
    bpy.data.scenes.remove(variant)
print('Saved default, annex-off and courtyard-off preview PNGs; restored source scene.')
