"""Run in Blender with Asset 02 open; exports and validates actual scene geometry.

Pass ASSET_DIR in exec globals when invoked through MCP. Only test scenes/objects
created by this script are removed; source objects are restored after movement tests.
"""
import bpy
import bmesh
import json
import math
import struct
import hashlib
import re
from pathlib import Path
from mathutils import Vector

HERE = Path(globals().get('ASSET_DIR', Path(bpy.data.filepath).parent))
scene = bpy.data.scenes['UrbanCompass_Asset02']
col = bpy.data.collections['UrbanCompass_Asset02_EXPORT']
for win in bpy.context.window_manager.windows:
    win.scene = scene
ns = {}
exec(compile((HERE/'build_asset02.py').read_text(), 'build_asset02.py', 'exec'), ns)
required = ns['REQUIRED']
roots = {name: bpy.data.objects[name] for name in required}


def descendants(root):
    return [root] + list(root.children_recursive)


def bounds(objects, frame=None):
    transform = frame.matrix_world.inverted() if frame else None
    points = []
    for o in objects:
        if o.type != 'MESH': continue
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            points.append(transform @ p if transform else p)
    if not points: return None
    lo = [min(p[i] for p in points) for i in range(3)]
    hi = [max(p[i] for p in points) for i in range(3)]
    return {'min':lo, 'max':hi, 'dimensions':[hi[i]-lo[i] for i in range(3)]}


def highest_hit(objects, x, y):
    hits = []
    for o in objects:
        if o.type != 'MESH': continue
        inv = o.matrix_world.inverted()
        origin = inv @ Vector((x,y,20))
        direction = (inv.to_3x3() @ Vector((0,0,-1))).normalized()
        ok, location, normal, index = o.ray_cast(origin,direction)
        if ok: hits.append((o.matrix_world @ location).z)
    return max(hits) if hits else None


bpy.context.view_layer.update()
objects=list(col.objects)
meshes=[o for o in objects if o.type=='MESH']
assert all(o.scale == Vector((1,1,1)) for o in objects), 'Non-unit transform'
assert all(roots[n].type=='EMPTY' for n in required)
assert abs(roots['UPPER_FLOOR_MODULE'].location.z-3.2)<1e-6
assert abs(roots['ROOF_MODULE'].location.z-6.4)<1e-6
normal_errors=[]
for data in {o.data for o in meshes}:
    bm=bmesh.new();bm.from_mesh(data)
    if not all(e.is_manifold for e in bm.edges) or bm.calc_volume(signed=True)<=0:
        normal_errors.append(data.name)
    bm.free()
assert not normal_errors, normal_errors

# Structural boxes must meet at faces, without positive-volume wall/slab overlaps.
core = [o for o in meshes if re.match(r'^(Floor[01]_(front|rear|side-?1)_\d+_\d+|Court[01]_(south|north|west|east)_\d+_\d+|(?:Ground|Upper|Roof)_plate_\d+)$', o.name)]
core_bounds = {o:bounds([o]) for o in core}
overlaps = []
for i,a in enumerate(core):
    for b in core[i+1:]:
        ba,bb=core_bounds[a],core_bounds[b]
        if all(min(ba['max'][k],bb['max'][k])-max(ba['min'][k],bb['min'][k])>1e-5 for k in range(3)):
            overlaps.append([a.name,b.name])
assert not overlaps, overlaps
signatures = set()
for o in meshes:
    signature = (tuple(tuple(round(v,5) for v in vertex.co) for vertex in o.data.vertices),
                 tuple(round(o.matrix_world[i][j],5) for i in range(4) for j in range(4)))
    assert signature not in signatures, 'Coincident duplicate: '+o.name
    signatures.add(signature)
for label in ['Ground_plate_', 'Upper_plate_', 'Roof_plate_']:
    parts=[o for o in meshes if o.name.startswith(label)]
    assert len(parts)==4
    assert abs(sum(math.prod(o.dimensions) for o in parts)-(12*14-3*4)*.22)<1e-4

samples=[(x,y) for x in [.4,1.5,2.6] for y in [.4,2,3.6]]
hits=[highest_hit(objects,x,y) for x,y in samples]
assert all(z is not None and z<.81 for z in hits), hits
cases=[{'configuration':'two floors + annex + open courtyard', 'passed':True,
        'courtyard_vertical_ray_heights_m':hits, 'roof_underside_m':6.4}]

# Disabling the complete annex assembly leaves the base envelope untouched.
annex=descendants(roots['ANNEX_MODULE'])
before=[(o,o.hide_render,o.hide_viewport) for o in annex]
for o,_,_ in before: o.hide_render=True;o.hide_viewport=True
cases.append({'configuration':'two floors without annex', 'passed':all(o.hide_render for o in annex),
              'visible_asset_mesh_objects':len([o for o in meshes if o not in annex])})
for o,r,v in before: o.hide_render=r;o.hide_viewport=v

# Independent movements exercise real hierarchy, checking every child follows.
for name,delta in [('UPPER_FLOOR_MODULE',Vector((0,0,.6))),('ROOF_MODULE',Vector((0,0,1.1)))]:
    g=roots[name]; children=[o for o in descendants(g) if o.type=='MESH']
    originals={o:o.matrix_world.copy() for o in objects}
    saved=g.location.copy(); g.location+=delta; bpy.context.view_layer.update()
    assert all((o.matrix_world.translation-originals[o].translation-delta).length<1e-5 for o in children)
    assert all((o.matrix_world.translation-originals[o].translation).length<1e-5 for o in objects if o not in descendants(g))
    g.location=saved;bpy.context.view_layer.update()
    cases.append({'configuration':name+' moved independently and restored','passed':True,'delta_m':list(delta)})

# A genuine solid-plate variant is rebuilt, not a colored patch over a hole.
solid_scene,solid_col,solid_root,solid_roots=ns['build'](courtyard=False,annex=False,scene_name='A02_TEST_SOLID')
bpy.context.view_layer.update()
solid_hits=[highest_hit(list(solid_col.objects),x,y) for x,y in samples]
assert all(abs(z-6.62)<1e-4 for z in solid_hits),solid_hits
assert not any(o.name.startswith('Court') for o in solid_col.objects)
cases.append({'configuration':'two floors without courtyard (procedurally rebuilt)',
              'passed':True,'roof_vertical_ray_heights_m':solid_hits})
for win in bpy.context.window_manager.windows: win.scene=scene
for o in list(solid_col.objects): bpy.data.objects.remove(o,do_unlink=True)
bpy.data.collections.remove(solid_col)
bpy.data.scenes.remove(solid_scene)
bpy.context.view_layer.update()

runtime={
 'GROUND_SLAB':'Regenerate footprint plate with optional courtyard hole; retain z=0 datum.',
 'GROUND_FLOOR_ENVELOPE':'Regenerate exterior and courtyard walls with explicit window/entry/garage apertures; owns ground details.',
 'UPPER_FLOOR_MODULE':'Duplicate parent at n*3.2 only for same footprint and openings. For resized or different floor plates rebuild wall/plate geometry and place detail instances.',
 'ROOF_MODULE':'Place at floorCount*3.2. Rebuild ring plate/parapets for footprint or courtyard changes. Annex is separate.',
 'ANNEX_MODULE':'Toggle whole subtree; move on roof top (z=roof datum+0.22). Resize requires rebuilding pavilion walls/roof and glazing, not whole-GLB scale.',
 'COURTYARD_MODULE':'Toggle paving/planters only. Disabling or resizing the void ALSO requires rebuilding every plate, inner enclosure and roof upstand. Void x=[0,3], y=[0,4].',
 'ENTRANCE_MODULE':'Reuse at aperture base; threshold/door/reveals/canopy move together.',
 'WINDOW_MODULE':'Reuse framed fixed-size window subtree. Window arrangements require regenerating wall apertures. Keep mesh/material resources shared.',
 'FACADE_PANEL':'Reusable limestone accent; position independently within owning floor.',
 'PRIVACY_SCREEN':'Reuse 17-fin screen subtree; rebuild fin count/profile for a new opening size.',
 'GARAGE_MODULE':'Reuse sectional door subtree; regenerate corresponding wall aperture for dimensions/position changes.'}
components=[]
for name,g in roots.items():
    b=bounds(descendants(g),g)
    components.append({'name':name,'node_type':g.type,'parent':g.parent.name if g.parent else None,
        'units':'m','local_origin':list(g.location),'origin_policy':'assembly base datum; leaf meshes centered',
        'dimensions_m':b['dimensions'],'local_bounds':b,
        'material_roles':sorted({m.name for o in descendants(g) if o.type=='MESH' for m in o.data.materials}),
        'runtime':runtime[name]})

manifest={'asset':'Urban Compass Asset 02 — Modern Minimalist Detached Residential Villa',
 'status':'DEMO; not a compliance-certified building','schema_version':1,'units':'m',
 'coordinates':{'blender':'X width, Y depth, Z up; front -Y; footprint centered on origin',
                'gltf':'X width, Y up, Z=-BlenderY; loader already performs export axis conversion'},
 'demo_parameters':{'footprint_m':[12,14],'floor_count':2,'floor_height_m':3.2,
                    'courtyard':{'enabled':True,'dimensions_m':[3,4],'center_xy_m':[1.5,2]},
                    'annex':{'enabled':True,'footprint_m':[4,4],'base_xyz_m':[-3,3,6.62]}},
 'root':'ASSET_02_ROOT','components':components,
 'asset01_conventions':'Metres, unit scale, neutral PBR materials, named independent parts, glTF Y-up; Asset 02 adds explicit assembly parents.',
 'procedural_rebuild':['footprint slabs','floor-specific walls and apertures','courtyard void through every plate and roof','courtyard walls and upstands','annex resized envelope','roof perimeter','window layouts'],
 'instance_operations':['toggle annex subtree','duplicate unchanged upper-floor subtree','reposition roof','place fixed-size windows/screens/doors','rotate ASSET_02_ROOT about Z in Blender or Y in Three.js'],
 'limitations':['Exterior visualization shell only: no room layout, stairs, structure, MEP or construction documents.',
               'Reflective opaque PBR glazing is intentional for stable lightweight web rendering; no interior transparency.',
               'Courtyard opening uses four rectangular plate pieces; all intersecting floor/roof/wall geometry must be rebuilt together.',
               'Assembly toggles alone cannot close the courtyard hole. Builder supports courtyard on/off and annex on/off; arbitrary dimensions require runtime implementation.',
               'Cloning an upper floor requires moving roof and optional annex by the same storey interval. Independent movement is supported but arbitrary offsets can create deliberate gaps.',
               'Annex has no separate floor: it sits on the main roof plate. Do not place over courtyard or outside roof.',
               'Keep shared buffers/materials and consider instancing repeated windows/fins to reduce draw calls.'],
 'evidence':{'track5':'https://github.com/KhaledWaleedAlkamel/urban-compass/issues/18',
             'track2':'https://github.com/KhaledWaleedAlkamel/urban-compass/pull/28',
             'note':'PR28 documents residential use/T3.1 assignment for plot 193, plan3164, parcel318872. Boundary/frontage, controlling edition and project-specific conditions remain unverified. No code-derived dimensions applied.'}}
for o in objects: o['uc_node_id']=o.name
bpy.ops.object.select_all(action='DESELECT')
for o in objects: o.select_set(True)
bpy.context.view_layer.objects.active=roots['GROUND_SLAB']
glb=HERE/'urban_compass_asset_02_residential_villa.glb'
bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',use_selection=True,use_active_scene=True,
                           export_extras=True,export_cameras=False,export_lights=False,export_yup=True)
data=glb.read_bytes()
magic,version,length=struct.unpack('<4sII',data[:12]);assert magic==b'glTF' and version==2 and length==len(data)
jlen=struct.unpack('<I',data[12:16])[0];doc=json.loads(data[20:20+jlen])
assert len(doc['scenes'])==1
assert all(n in {o['name'] for o in doc['nodes']} for n in required)
assert not any(n.get('name')=='UrbanCompass_Test' for n in doc['nodes'])

# Real Blender re-import: custom IDs avoid global .001 name suffix ambiguity.
test=bpy.data.scenes.new('A02_TEST_IMPORT')
for win in bpy.context.window_manager.windows: win.scene=test
bpy.ops.import_scene.gltf(filepath=str(glb))
bpy.context.view_layer.update()
imported={o.get('uc_node_id'):o for o in test.objects if o.get('uc_node_id')}
assert set(imported)=={o.name for o in objects}
max_error=0
for o in objects:
    q=imported[o.name]
    assert q.type==o.type
    assert (q.parent.get('uc_node_id') if q.parent else None)==(o.parent.name if o.parent else None)
    error=max(abs(q.matrix_world[i][j]-o.matrix_world[i][j]) for i in range(4) for j in range(4))
    max_error=max(max_error,error);assert error<1e-4,(o.name,error)
    assert max(abs(q.matrix_local[i][j]-o.matrix_local[i][j]) for i in range(4) for j in range(4))<1e-4
    if o.type=='MESH':
        a=bounds([o]);b=bounds([q])
        assert max(abs(a[k][i]-b[k][i]) for k in ['min','max'] for i in range(3))<1e-4
        assert len(q.data.materials)==len(o.data.materials)>0
for win in bpy.context.window_manager.windows: win.scene=scene
for o in list(test.objects): bpy.data.objects.remove(o,do_unlink=True)
bpy.data.scenes.remove(test)

triangles=sum(len(p.vertices)-2 for o in meshes for p in o.data.polygons)
report={'asset_objects':len(objects),'mesh_objects':len(meshes),'assembly_nodes':len(objects)-len(meshes),
 'unique_mesh_datablocks':len({o.data for o in meshes}),'evaluated_triangles':triangles,
 'gltf_nodes':len(doc['nodes']),'gltf_meshes':len(doc['meshes']),'gltf_materials':len(doc['materials']),
 'glb_bytes':len(data),'glb_sha256':hashlib.sha256(data).hexdigest(),
 'required_components_present':required,'unit_scales':True,'closed_outward_leaf_meshes':not normal_errors,
 'core_wall_plate_objects_checked':len(core),'core_wall_plate_overlaps':overlaps,
 'coincident_duplicate_meshes':0,'courtyard_plate_volume_passed':True,
 'roundtrip_hierarchy_and_world_bounds_passed':True,'roundtrip_max_matrix_error':max_error,
 'tests':cases}
(HERE/'urban_compass_asset_02_manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
(HERE/'validation.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
