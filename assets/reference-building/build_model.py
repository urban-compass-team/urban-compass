"""Illustrative, image-inspired modular building. Blender 5.2 background builder.

Run in a NEW background Blender process with --factory-startup. Does not access
Asset 01 or Asset 02. Saves an editable .blend, five-storey GLB and preview.
"""
import bpy
import bmesh
import json
import math
import hashlib
from pathlib import Path
from mathutils import Vector

HERE = Path(__file__).resolve().parent
W, D, G, H, FLOORS = 16.0, 12.0, 3.6, 3.2, 5
scene = bpy.context.scene
scene.name = 'Reference_Apartment_DEMO'
# Only the fresh factory scene in this dedicated background process is cleared.
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1
asset = bpy.data.collections.new('REFERENCE_BUILDING_EXPORT')
scene.collection.children.link(asset)
cache = {}

def material(name, rgb, roughness=.65, metal=0, emission=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Roughness'].default_value=roughness
    p.inputs['Metallic'].default_value=metal
    if emission:
        p.inputs['Emission Color'].default_value=(*rgb,1)
        p.inputs['Emission Strength'].default_value=emission
    m.diffuse_color=(*rgb,1)
    return m

white=material('Porcelain_white',(.72,.73,.71))
dark=material('Charcoal_aluminium',(.065,.079,.09),.34,.45)
warm=material('Warm_bronze_cladding',(.31,.24,.19),.65)
glass=material('Blue_grey_glazing',(.17,.25,.30),.21,.35)
railglass=material('Frosted_balcony_glass',(.50,.61,.63),.27,.12)
stone=material('Ground_grey_stone',(.27,.29,.30),.8)
light=material('Warm_light_strip',(.95,.77,.46),.4,0,1.4)

def group(name, parent=None, pos=(0,0,0)):
    o=bpy.data.objects.new(name,None); asset.objects.link(o)
    o.parent=parent; o.location=pos
    o['units']='m'; o['origin']='assembly base datum'
    return o

root=group('REFERENCE_BUILDING')
root['status']='DEMO — illustrative dimensions, reference-inspired exterior'
root['total_floors']=FLOORS

def boxes(name, pieces, mat, parent):
    # Each logical part stays separate; combine same-material cells within walls
    # and frames. Cache identical data so repeated windows share mesh buffers.
    key=(tuple(tuple(round(float(v),6) for v in dims+pos) for dims,pos in pieces),mat.name)
    mesh=cache.get(key)
    if mesh is None:
        vertices=[]; faces=[]
        for dims,pos in pieces:
            x,y,z=[v/2 for v in dims]; cx,cy,cz=pos; k=len(vertices)
            vertices.extend([(cx+a,cy+b,cz+c) for a,b,c in
                [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]])
            faces.extend([tuple(k+i for i in f) for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]])
        mesh=bpy.data.meshes.new(name+'_geometry'); mesh.from_pydata(vertices,[],faces)
        mesh.materials.append(mat); mesh.update(); cache[key]=mesh
    ob=bpy.data.objects.new(name,mesh); asset.objects.link(ob); ob.parent=parent
    return ob

def box(name,dims,pos,mat,parent): return boxes(name,[(dims,pos)],mat,parent)

def window(name,parent,u,side,fixed,width=1.65,base=.48,height=2.45,guard=True):
    p=group(name,parent)
    p.location=(u,fixed,base) if side=='y' else (fixed,u,base)
    if side=='x': p.rotation_euler.z=math.pi/2
    box(name+'_glass',(width-.10,.035,height-.10),(0,0,height/2),glass,p)
    pieces=[((.055,.09,height),(x,0,height/2)) for x in [-width/2+.0275,width/2-.0275]]
    pieces.extend([((width-.11,.09,.055),(0,0,z)) for z in [.0275,height-.0275,height-.58]])
    pieces.append(((.045,.09,height-.11),(0,0,height/2)))
    pieces.extend([((.035,.09,.50),(x,0,height-.29)) for x in [-width*.25,width*.25]])
    boxes(name+'_frame',pieces,dark,p)
    if guard:
        # Outboard railing uses sign appropriate to the facade normal.
        outward=(-1 if fixed<0 else 1) if side=='y' else (1 if fixed<0 else -1)
        pieces=[((width+.10,.025,.025),(0,outward*.13,z)) for z in [.12,.27,.42,.57]]
        pieces.extend([((.025,.025,.65),(x,outward*.13,.325)) for x in [-width/2,width/2]])
        boxes(name+'_Juliet_guard',pieces,dark,p)
    return p

def wall(parent,name,side,fixed,low,high,bottom,top,openings,mat):
    us=sorted(set([low,high]+[v for a,b,c,d in openings for v in [a,b]]))
    zs=sorted(set([bottom,top]+[v for a,b,c,d in openings for v in [c,d]]))
    parts=[]
    for a,b in zip(us,us[1:]):
        for c,d in zip(zs,zs[1:]):
            if any(x<(a+b)/2<y and z<(c+d)/2<t for x,y,z,t in openings): continue
            dims=(b-a,.22,d-c) if side=='y' else (.22,b-a,d-c)
            pos=((a+b)/2,fixed,(c+d)/2) if side=='y' else (fixed,(a+b)/2,(c+d)/2)
            parts.append((dims,pos))
    boxes(name,parts,mat,parent)

ground=group('GROUND_FLOOR',root)
box('GROUND_SLAB',(W,D,.2),(0,0,.1),stone,ground)
# Grey corner mass, glazed lobby/shop bays, and a regular column rhythm.
wall(ground,'GROUND_front_wall','y',-5.89,-8,8,.2,G,
     [(-.6,2.1,.2,3.25),(2.7,5.1,.2,3.25),(5.7,7.5,.2,3.25)],stone)
wall(ground,'GROUND_west_wall','x',-7.89,-5.78,5.78,.2,G,
     [(-2.5,-.4,.2,3.25),(.3,2.5,.2,3.25),(3.2,5.4,.2,3.25)],white)
box('GROUND_rear_wall',(W,.22,G-.2),(0,5.89,(G+.2)/2),white,ground)
box('GROUND_east_wall',(.22,D-.44,G-.2),(7.89,0,(G+.2)/2),white,ground)
for i,(u,w) in enumerate([(.75,2.7),(3.9,2.4),(6.6,1.8)]):
    window('LOBBY_front_'+str(i),ground,u,'y',-5.95,w,.2,3.05,False)
for i,u in enumerate([-1.45,1.4,4.3]):
    window('LOBBY_west_'+str(i),ground,u,'x',-7.95,2.1,.2,3.05,False)
for i,x in enumerate([-7.85,-.95,2.4,5.4,7.85]):
    box('GROUND_pier_'+str(i),(.24,.34,G-.2),(x,-5.94,(G+.2)/2),white,ground)
for i,x in enumerate([-7,-5.2,-3.4,-1.8]):
    box('GROUND_uplight_'+str(i),(.055,.025,.20),(x,-6.015,.25),light,ground)

floor=group('FLOOR_MODULE',root,(0,0,G))
box('FLOOR_SLAB',(W,D,.20),(0,0,.10),white,floor)
front_windows=[(-5.8,1.65),(-2.8,1.65),(3.1,1.65),(5.85,1.65)]
slots=[(.05,.22),(1.25,.22)]
for side,fixed,low,high,label,layout in [
    ('y',-5.89,-8,8,'FRONT',front_windows+slots),
    ('y',5.89,-8,8,'REAR',[(-5.6,1.6),(-1.9,1.6),(1.9,1.6),(5.6,1.6)]),
    ('x',-7.89,-5.78,5.78,'WEST',[(-3.9,1.4),(-.9,1.4),(2.05,.22),(3.25,.22)]),
    ('x',7.89,-5.78,5.78,'EAST',[(-3.9,1.4),(-1.3,1.4),(1.3,1.4),(3.9,1.4)])]:
    opening=[(u-w/2,u+w/2,.48,2.93) for u,w in layout]
    wall(floor,label+'_wall',side,fixed,low,high,.2,H,opening,white)
    for i,(u,w) in enumerate(layout): window(label+'_WINDOW_'+str(i),floor,u,side,fixed,w,guard=w>.5)
# Continuous dark horizontal seams, edge framing, and restrained tile joints.
box('Front_floor_band',(W+.12,.24,.14),(0,-6.02,.07),dark,floor)
box('West_floor_band',(.24,D+.12,.14),(-8.02,0,.07),dark,floor)
box('Front_end_frame',(.24,.18,H),(7.78,-6.015,H/2),dark,floor)
box('West_end_frame',(.18,.24,H),(-8.015,5.66,H/2),dark,floor)

def clone_tree(src,parent,name):
    dup=src.copy(); dup.name=name; asset.objects.link(dup); dup.parent=parent
    for child in src.children: clone_tree(child,dup,name+'__'+child.name)
    return dup

for i in range(1,FLOORS-1):
    p=clone_tree(floor,root,'FLOOR_'+str(i+1).zfill(2)); p.location.z=G+i*H

accent=group('ACCENT_MODULE',root,(0,0,G+H))
# The accent is an independent per-storey skin; floor clones keep shared geometry.
box('ACCENT_corner_front',(1.06,.08,H),(-7.44,-6.055,H/2),warm,accent)
box('ACCENT_corner_west',(.08,.98,H),(-8.055,-5.51,H/2),warm,accent)
box('ACCENT_right_panel',(.68,.08,H),(-1.43,-6.055,H/2),warm,accent)
box('ACCENT_end_rail',(.16,.36,H),(-1.02,-6.20,H/2),dark,accent)
box('ACCENT_west_end_rail',(.36,.16,H),(-8.20,-2.86,H/2),dark,accent)
for x in [-7.64,-7.17,-1.43]: box('ACCENT_vertical_LED',(.025,.014,H),(x,-6.105,H/2),light,accent)
box('ACCENT_west_LED',(.014,.025,H),(-8.105,-5.55,H/2),light,accent)
box('BALCONY_SLAB',(5.1,.70,.14),(-4.33,-6.30,.07),dark,accent)
box('BALCONY_GLASS',(5.02,.032,.95),(-4.33,-6.60,.69),railglass,accent)
boxes('BALCONY_handrail', [((5.10,.04,.04),(-4.33,-6.60,1.18))]+
      [((.03,.04,1.05),(x,-6.60,.66)) for x in [-6.84,-4.33,-1.82]],dark,accent)
second_accent=clone_tree(accent,root,'ACCENT_02');second_accent.location.z=G+2*H

def accent_cap(name,z,top):
    p=group(name,root,(0,0,z)); cz=-.09 if top else .09
    box(name+'_front',(7.2,.38,.18),(-4.55,-6.22,cz),dark,p)
    box(name+'_west',(.38,3.35,.18),(-8.22,-4.65,cz),dark,p)
    box(name+'_front_LED',(7.0,.015,.025),(-4.55,-6.42,cz),light,p)
    box(name+'_west_LED',(.015,3.25,.025),(-8.42,-4.65,cz),light,p)
    return p
accent_cap('ACCENT_FRAME_BOTTOM',G+H,False)
accent_cap('ACCENT_FRAME_TOP',G+3*H,True)

roof=group('ROOF_MODULE',root,(0,0,G+(FLOORS-1)*H))
box('ROOF_SLAB',(W+.40,D+.40,.20),(0,0,.10),white,roof)
box('ROOF_front_fascia',(W+.5,.28,.42),(0,-6.16,.21),dark,roof)
box('ROOF_west_fascia',(.28,D+.50,.42),(-8.16,0,.21),dark,roof)
for y in [-6.12,6.12]: box('ROOF_parapet_long',(W+.44,.20,.92),(0,y,.88),white,roof)
for x in [-8.12,8.12]: box('ROOF_parapet_short',(.20,D+.04,.92),(x,0,.88),white,roof)
box('ROOF_front_LED',(W+.42,.018,.025),(0,-6.31,.43),light,roof)
box('ROOF_west_LED',(.018,D+.42,.025),(-8.31,0,.43),light,roof)
pergola=group('ROOF_PERGOLA',roof,(-4.65,2.75,.20))
for x in [-2.25,2.25]:
    for y in [-1.2,1.2]: box('PERGOLA_post',(.07,.07,2),(x,y,1),dark,pergola)
for y in [-1.25,1.25]: box('PERGOLA_beam',(4.7,.09,.12),(0,y,2.02),dark,pergola)
boxes('PERGOLA_slats',[((.055,2.55,.07),(-2.25+i*.15,0,2.06)) for i in range(31)],dark,pergola)

bpy.context.view_layer.update()
objects=list(asset.objects); meshes=[o for o in objects if o.type=='MESH']
for o in objects: o['module_node_id']=o.name
assert all(all(abs(v-1)<1e-6 for v in o.scale) for o in objects)
for data in {o.data for o in meshes}:
    bm=bmesh.new(); bm.from_mesh(data)
    assert all(e.is_manifold for e in bm.edges),data.name
    assert bm.calc_volume(signed=True)>0,data.name
    bm.free()

required=['GROUND_FLOOR','FLOOR_MODULE','ROOF_MODULE','ACCENT_MODULE','ACCENT_FRAME_BOTTOM','ACCENT_FRAME_TOP']
manifest={'name':'Reference Apartment — Urban Compass DEMO','version':1,'units':'m',
    'reference':'User-supplied architectural image; simplified exterior interpretation, not photogrammetry.',
    'dimensions_illustrative':True,'width_m':W,'depth_m':D,'ground_height_m':G,'floor_height_m':H,
    'default_total_floors':FLOORS,'min_total_floors':2,'max_total_floors':10,
    'blender_axes':'X width / Y depth / Z up; front -Y',
    'gltf_axes':'X width / Y up / Z depth (negative Blender Y)',
    'roof_formula':'ground_height_m + (totalFloors - 1) * floor_height_m',
    'components':{},'glb':'reference_building.glb',
    'limitations':['Illustrative 16 x 12 m footprint, not measured from the image.',
      'Rear and hidden elevations inferred; no interiors, structure or regulatory calculations.',
      'Opaque stylized windows and balcony infill keep web rendering simple.',
      'Floor count is parametric; footprint/window resizing requires geometry rebuilding.',
      'Warm framed facade spans middle storeys only; omitted below four total floors.',
      'Geometry/materials shared across clones; many floors still increase draw calls.']}
for name in required:
    o=bpy.data.objects[name]; pts=[o.matrix_world.inverted() @ q.matrix_world @ Vector(v)
         for q in o.children_recursive if q.type=='MESH' for v in q.bound_box]
    lo=[min(p[i] for p in pts) for i in range(3)]; hi=[max(p[i] for p in pts) for i in range(3)]
    manifest['components'][name]={'origin_blender_m':list(o.location),'local_bounds_blender_m':{'min':lo,'max':hi},
        'origin_policy':'Assembly base; reset translation before runtime placement; retain children transforms.'}
(HERE/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')

bpy.ops.object.select_all(action='DESELECT')
for o in objects: o.select_set(True)
bpy.context.view_layer.objects.active=root
bpy.ops.export_scene.gltf(filepath=str(HERE/'reference_building.glb'),export_format='GLB',
    use_selection=True,export_extras=True,export_cameras=False,export_lights=False)

# Re-import the actual export and compare every node against its source.
test=bpy.data.scenes.new('ROUNDTRIP_TEST'); bpy.context.window.scene=test
bpy.ops.import_scene.gltf(filepath=str(HERE/'reference_building.glb'))
bpy.context.view_layer.update()
imported={o.get('module_node_id'):o for o in test.objects}
assert set(imported)=={o.name for o in objects}
max_error=0
for src in objects:
    dst=imported[src.name]
    assert (dst.parent.get('module_node_id') if dst.parent else None)==(src.parent.name if src.parent else None)
    err=max(abs(dst.matrix_world[i][j]-src.matrix_world[i][j]) for i in range(4) for j in range(4))
    max_error=max(max_error,err); assert err<1e-4
    if src.type=='MESH': assert len(dst.data.materials)==len(src.data.materials)>0
for o in list(test.objects): bpy.data.objects.remove(o,do_unlink=True)
bpy.context.window.scene=scene; bpy.data.scenes.remove(test)

stage=bpy.data.collections.new('PRESENTATION_ONLY');scene.collection.children.link(stage)
def stage_obj(name,data):
    ob=bpy.data.objects.new(name,data);stage.objects.link(ob);return ob
m=bpy.data.meshes.new('Stage_ground');m.from_pydata([(-200,-200,-.025),(200,-200,-.025),(200,200,-.025),(-200,200,-.025)],[],[(0,1,2,3)])
m.materials.append(material('Stage_neutral',(.36,.39,.40),.9));stage_obj('Render_ground',m)
camera=stage_obj('Preview_camera',bpy.data.cameras.new('Preview_camera'))
camera.location=(-29,-36,24);target=Vector((0,0,8.6))
camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO';camera.data.ortho_scale=29;scene.camera=camera
sun=stage_obj('Sun',bpy.data.lights.new('Sun','SUN'));sun.data.energy=2.1;sun.data.angle=.14;sun.rotation_euler=(.45,-.6,-.4)
for name,pos,power,size in [('Softbox',(-15,-20,30),2600,12),('Fill',(16,-2,20),1800,12)]:
    ob=stage_obj(name,bpy.data.lights.new(name,'AREA'));ob.data.energy=power;ob.data.shape='DISK';ob.data.size=size
    ob.location=pos;ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
scene.world=bpy.data.worlds.new('Soft_sky');scene.world.use_nodes=True
bg=next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND');bg.inputs[0].default_value=(.62,.72,.85,1);bg.inputs[1].default_value=.5
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=True
scene.render.resolution_x=1100;scene.render.resolution_y=1100;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.filepath=str(HERE/'preview.png')
bpy.ops.object.select_all(action='DESELECT');root.select_set(True);bpy.context.view_layer.objects.active=root
scene['DEMO']='Illustrative dimensions only; total floors includes ground floor.'
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'reference_building.blend'))
glb=HERE/'reference_building.glb'
report={'blender_version':bpy.app.version_string,'asset_objects':len(objects),'mesh_objects':len(meshes),
    'unique_meshes':len({o.data for o in meshes}),'triangles':sum(len(p.vertices)-2 for o in meshes for p in o.data.polygons),
    'materials':len({m for o in meshes for m in o.data.materials}),'glb_bytes':glb.stat().st_size,
    'glb_sha256':hashlib.sha256(glb.read_bytes()).hexdigest(),'roundtrip_nodes':len(imported),
    'roundtrip_max_world_matrix_error':max_error,'unit_scales':True,'manifold_outward_leaf_geometry':True}
(HERE/'blender-validation.json').write_text(json.dumps(report,indent=2)+'\n')
print('ASSET_VALIDATION '+json.dumps(report),flush=True)
bpy.ops.render.render(write_still=True)
print('RENDER_COMPLETE',flush=True)
