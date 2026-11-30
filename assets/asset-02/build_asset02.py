"""Asset 02 deterministic Blender builder. Execute through Blender MCP or Blender Python.

Only creates a new Asset 02 scene. Refuses name collisions; never edits Asset 01.
Geometry values are architectural DEMO inputs, not municipal constraints.
"""
import bpy
import math
from pathlib import Path
from mathutils import Vector

REQUIRED = ['GROUND_SLAB', 'GROUND_FLOOR_ENVELOPE', 'UPPER_FLOOR_MODULE',
            'ROOF_MODULE', 'ANNEX_MODULE', 'COURTYARD_MODULE', 'ENTRANCE_MODULE',
            'WINDOW_MODULE', 'FACADE_PANEL', 'PRIVACY_SCREEN', 'GARAGE_MODULE']


def build(courtyard=True, annex=True, scene_name='UrbanCompass_Asset02'):
    if scene_name in bpy.data.scenes:
        raise RuntimeError('Scene already exists; choose a new scene_name to preserve work.')
    scene = bpy.data.scenes.new(scene_name)
    for win in bpy.context.window_manager.windows:
        win.scene = scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0
    scene['status'] = 'DEMO — no regulatory compliance determination'
    col = bpy.data.collections.new(scene_name + '_EXPORT')
    scene.collection.children.link(col)
    roots = {}
    cache = {}

    def mat(label, color, rough=.65, metal=0):
        m = bpy.data.materials.new('A02_' + label)
        m.use_nodes = True
        p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        p.inputs['Base Color'].default_value = (*color, 1)
        p.inputs['Roughness'].default_value = rough
        p.inputs['Metallic'].default_value = metal
        m.diffuse_color = (*color, 1)
        return m

    white = mat('Chalk_concrete', (.77, .75, .69))
    warm = mat('Sand_limestone', (.48, .40, .30))
    dark = mat('Charcoal_aluminum', (.045, .053, .057), .29, .7)
    glass = mat('Residential_glass', (.095, .19, .23), .16, .35)
    # Opaque reflective glazing avoids alpha sorting and shows a coherent low-cost exterior.
    paving = mat('Courtyard_paving', (.34, .33, .28), .85)
    timber = mat('Entry_oak', (.24, .13, .065), .53)
    foliage = mat('Sage_planting', (.16, .22, .10), .9)

    def group(name, parent=None, loc=(0,0,0)):
        o = bpy.data.objects.new(name, None)
        col.objects.link(o)
        o.parent = parent
        o.location = loc
        o['asset'] = '02'
        o['status'] = 'demo'
        o['origin_policy'] = 'local base datum; metres; unit scale'
        return o

    root = group('ASSET_02_ROOT')
    for name in REQUIRED[:6]:
        roots[name] = group(name, root)
    roots['UPPER_FLOOR_MODULE'].location.z = 3.2
    roots['ROOF_MODULE'].location.z = 6.4
    roots['ANNEX_MODULE'].location = (-3, 3, 6.62)
    roots['COURTYARD_MODULE'].location = (1.5, 2, 0)

    def box(name, dims, center, material, parent):
        key = (tuple(round(v,6) for v in dims), material.name)
        mesh = cache.get(key)
        if mesh is None:
            x,y,z = [v/2 for v in dims]
            mesh = bpy.data.meshes.new('A02_' + name + '_mesh')
            mesh.from_pydata([(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),
                             (-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)], [],
                            [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
            mesh.materials.append(material)
            mesh.update()
            cache[key] = mesh
        o = bpy.data.objects.new(name, mesh)
        col.objects.link(o)
        o.parent = parent
        o.location = center
        return o

    def plate(parent, label, z, thickness=.22):
        # Non-overlapping rectangles tessellate the footprint minus x=[0,3],y=[0,4].
        rects = [(-6,6,-7,0),(-6,6,4,7),(-6,0,0,4),(3,6,0,4)] if courtyard else [(-6,6,-7,7)]
        for i,(x0,x1,y0,y1) in enumerate(rects):
            box(label + str(i), (x1-x0,y1-y0,thickness), ((x0+x1)/2,(y0+y1)/2,z+thickness/2), white,parent)

    def window(parent, name, u, base, w, h, side, fixed):
        g = group(name, parent)
        if side == 'y':
            g.location = (u, fixed, base)
        else:
            g.location = (fixed, u, base)
            g.rotation_euler.z = math.pi/2
        box(name+'_glass', (w-.12,.045,h-.12),(0,0,h/2),glass,g)
        for x in [-w/2+.03,w/2-.03]:
            box(name+'_jamb',(.06,.12,h),(x,0,h/2),dark,g)
        for z in [.03,h-.03]:
            box(name+'_rail',(w-.12,.12,.06),(0,0,z),dark,g)
        box(name+'_mullion',(.045,.12,h-.12),(0,0,h/2),dark,g)
        box(name+'_sill',(w+.08,.20,.045),(0,-.025,-.0225),warm,g)
        if name == 'WINDOW_MODULE': roots[name] = g
        return g

    def wall(parent, label, side, fixed, lo, hi, bottom, top, openings, material):
        # Partition wall at every aperture edge; omit aperture cells, no booleans/hidden glass.
        us = sorted(set([lo,hi]+[v for a,b,c,d,kind in openings for v in [a,b]]))
        zs = sorted(set([bottom,top]+[v for a,b,c,d,kind in openings for v in [c,d]]))
        for i,(u0,u1) in enumerate(zip(us,us[1:])):
            for j,(z0,z1) in enumerate(zip(zs,zs[1:])):
                if any(a <= (u0+u1)/2 <= b and c <= (z0+z1)/2 <= d for a,b,c,d,_ in openings): continue
                dims = (u1-u0,.24,z1-z0) if side=='y' else (.24,u1-u0,z1-z0)
                pos = ((u0+u1)/2,fixed,(z0+z1)/2) if side=='y' else (fixed,(u0+u1)/2,(z0+z1)/2)
                box(label+f'_{i}_{j}',dims,pos,material,parent)
        for i,(a,b,c,d,kind) in enumerate(openings):
            if kind == 'glass':
                name = 'WINDOW_MODULE' if 'WINDOW_MODULE' not in roots else label+f'_window_{i}'
                window(parent,name,(a+b)/2,c,b-a,d-c,side,fixed)

    plate(roots['GROUND_SLAB'],'Ground_plate_',0)
    for level in [0,1]:
        p = roots['GROUND_FLOOR_ENVELOPE'] if level==0 else roots['UPPER_FLOOR_MODULE']
        if level: plate(p,'Upper_plate_',0)
        front = [(-5.3,-1.3,.22,2.65,'garage'),(-.25,1.35,.22,2.8,'entry'),(2.65,5.15,1.0,2.65,'glass')] if level==0 else [(-4.9,-2.1,.95,2.65,'glass'),(1.8,4.9,.85,2.65,'glass')]
        wall(p,f'Floor{level}_front','y',-6.88,-6,6,.22,3.2,front, warm if level else white)
        wall(p,f'Floor{level}_rear','y',6.88,-6,6,.22,3.2,[(-4.7,-2.1,.95,2.65,'glass'),(1.8,4.7,.95,2.65,'glass')],white)
        for side in [-1,1]:
            wall(p,f'Floor{level}_side{side}','x',side*5.88,-6.76,6.76,.22,3.2,[(-4.5,-2.4,1,2.65,'glass'),(2.0,4.4,1.0,2.65,'glass')],white)
        # Corner-free narrow horizontal shadow band; within facade thickness.
        box(f'Floor{level}_front_band',(12,.06,.09),(0,-7.015,.24),dark,p)
        # Courtyard inner walls border the clear 3x4 opening on the solid side.
        if courtyard:
            for fixed,label in [(-.12,'south'),(4.12,'north')]:
                wall(p,f'Court{level}_{label}','y',fixed,0,3,.22,3.2,[(.4,2.6,.22,2.65,'glass')],white)
            for fixed,label in [(-.12,'west'),(3.12,'east')]:
                wall(p,f'Court{level}_{label}','x',fixed,.0,4,.22,3.2,[(.55,3.45,.8,2.65,'glass')],white)

    p = roots['ROOF_MODULE']
    plate(p,'Roof_plate_',0)
    for y in [-6.88,6.88]:
        box('Roof_parapet_y',(12,.24,.65),(0,y,.545),white,p)
        box('Roof_coping_y',(12,.27,.055),(0,y,.8975),warm,p)
    for x in [-5.88,5.88]:
        box('Roof_parapet_x',(.24,13.52,.65),(x,0,.545),white,p)
        box('Roof_coping_x',(.27,13.46,.055),(x,0,.8975),warm,p)
    if courtyard:
        for y in [-.10,4.10]: box('Court_roof_upstand_y',(3,.20,.30),(1.5,y,.37),white,p)
        for x in [-.10,3.10]: box('Court_roof_upstand_x',(.20,4.4,.30),(x,2,.37),white,p)
        c = roots['COURTYARD_MODULE']
        box('Court_paving',(3,4,.08),(0,0,.04),paving,c)
        for x in [-1.25,1.25]:
            box('Court_planter',(.35,2.8,.32),(x,0,.24),warm,c)
            for y in [-.9,0,.9]: box('Court_plant',(.25,.45,.28),(x,y,.54),foliage,c)

    # Recessed entry: threshold, reveals, warm door, understated canopy.
    e=group('ENTRANCE_MODULE',roots['GROUND_FLOOR_ENVELOPE'],(.55,-6.35,.22)); roots['ENTRANCE_MODULE']=e
    box('Entry_door',(1.35,.10,2.5),(0,0,1.25),timber,e)
    box('Entry_handle',(.035,.08,.65),(.45,-.09,1.25),dark,e)
    for x in [-.73,.73]: box('Entry_reveal',(.14,.48,2.58),(x,-.25,1.29),warm,e)
    box('Entry_lintel',(1.6,.48,.08),(0,-.25,2.54),warm,e)
    box('Entry_canopy',(2.1,1.4,.10),(0,-.35,2.83),dark,e)
    box('Entry_landing',(2.1,1.25,.22),(0,-.60,-.11),paving,e)

    g=group('GARAGE_MODULE',roots['GROUND_FLOOR_ENVELOPE'],(-3.3,-6.87,.22)); roots['GARAGE_MODULE']=g
    box('Garage_door',(3.88,.10,2.37),(0,0,1.185),dark,g)
    for z in [.2,.6,1,1.4,1.8,2.2]: box('Garage_reveal',(3.8,.015,.015),(0,-.06,z),warm,g)

    f=group('FACADE_PANEL',roots['UPPER_FLOOR_MODULE'],(3.4,-7.025,.3));roots['FACADE_PANEL']=f
    # Thin limestone pier detail; repeatable panel, no excessive tessellation.
    box('Facade_limestone',(.55,.07,2.65),(0,0,1.325),warm,f)
    f.location.x=5.48
    s=group('PRIVACY_SCREEN',roots['UPPER_FLOOR_MODULE'],(-3.5,-7.25,.85));roots['PRIVACY_SCREEN']=s
    for x in [-1.45,1.45]: box('Screen_side',(.05,.13,1.88),(x,0,.94),dark,s)
    for z in [.025,1.855]: box('Screen_rail',(2.85,.13,.05),(0,0,z),dark,s)
    for i in range(17): box('Screen_fin',(.045,.22,1.78),(-1.36+i*.17,0,.94),dark,s)

    a=roots['ANNEX_MODULE']
    if annex:
        # 4x4 roof pavilion, wholly west of the courtyard; independent roof included.
        for y in [-1.88,1.88]:
            wall(a,'Annex_wall','y',y,-2,2,0,2.7,[(-1.25,1.25,.22,2.35,'glass')],warm)
        for x in [-1.88,1.88]: box('Annex_side',(.24,3.52,2.7),(x,0,1.35),warm,a)
        box('Annex_roof',(4,4,.18),(0,0,2.79),white,a)
    root['footprint_m']=[12.,14.]
    root['floor_height_m']=3.2
    root['floor_count']=2
    root['courtyard_enabled']=courtyard
    root['annex_enabled']=annex
    bpy.context.view_layer.update()
    return scene,col,root,roots


def presentation(scene):
    """Render-only stage stays out of the asset export collection."""
    stage=bpy.data.collections.new(scene.name+'_PRESENTATION')
    scene.collection.children.link(stage)
    def add(obj): stage.objects.link(obj); return obj
    mesh=bpy.data.meshes.new('A02_stage_mesh')
    mesh.from_pydata([(-200,-200,-.03),(200,-200,-.03),(200,200,-.03),(-200,200,-.03)],[],[(0,1,2,3)])
    floor=add(bpy.data.objects.new('A02_Render_ground',mesh))
    m=bpy.data.materials.new('A02_stage_sand');m.diffuse_color=(.40,.38,.32,1);mesh.materials.append(m)
    camera=add(bpy.data.objects.new('A02_Preview_camera',bpy.data.cameras.new('A02_camera')))
    camera.location=(24,-30,21)
    camera.rotation_euler=(Vector((0,0,3.6))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO';camera.data.ortho_scale=25
    scene.camera=camera
    for name,pos,power,size in [('Key',(-10,-15,22),2300,10),('Fill',(14,-3,13),1500,9)]:
        data=bpy.data.lights.new('A02_'+name,'AREA');data.energy=power;data.shape='DISK';data.size=size
        ob=add(bpy.data.objects.new('A02_'+name,data));ob.location=pos
        ob.rotation_euler=(Vector((0,0,3))-ob.location).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.lights.new('A02_sun','SUN');data.energy=2.2;data.angle=.12
    sun=add(bpy.data.objects.new('A02_sun',data));sun.rotation_euler=(.45,-.4,-.45)
    scene.world=bpy.data.worlds.new('A02_world');scene.world.use_nodes=True
    next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.55,.65,.8,1)
    next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND').inputs[1].default_value=.5
    scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=True
    scene.render.resolution_x=1400;scene.render.resolution_y=1100;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    return stage


if __name__ == '__main__':
    scene,col,root,roots=build()
    presentation(scene)
    print('Asset 02 built:',len(col.objects),'objects')
