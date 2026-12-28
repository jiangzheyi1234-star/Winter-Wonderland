"""Build the neutral reference form and camera before baking any Cloth."""
import bpy
from mathutils import Vector

def pin(f,key,drive):
    x,y,z=[n-(1-g)*r for n,g,r in zip(f[key],drive,f['root'])]
    return Vector((x,-z,y))

def paint(name,rgb,metal=0,roughness=.56):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    s=m.node_tree.nodes.get('Principled BSDF').inputs
    s['Base Color'].default_value=m.diffuse_color
    s['Metallic'].default_value=metal
    s['Roughness'].default_value=roughness
    return m

def rest(obj,mat):
    obj.data.materials.append(mat)
    for poly in obj.data.polygons: poly.use_smooth=True
    obj.select_set(False)
    return obj

def animate(obj,positions):
    for i,p in enumerate(positions):
        obj.location=p
        obj.keyframe_insert('location',frame=i+1)
    for c in obj.animation_data.action.fcurves:
        for p in c.keyframe_points: p.interpolation='LINEAR'
    return obj

def ell(name,half,positions,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20)
    o=bpy.context.object
    o.scale=half
    o.name=name
    return animate(rest(o,mat),positions)

def bar(name,r,a,b,mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=r,depth=1)
    obj=bpy.context.object
    obj.name=name
    rest(obj,mat)
    obj.rotation_mode='QUATERNION'
    prev=None
    for j,(p,q) in enumerate(zip(a,b)):
        rot=(q-p).to_track_quat('Z','Y')
        if prev and rot.dot(prev)<0: rot.negate()
        prev=rot.copy()
        obj.rotation_quaternion=rot
        obj.scale.z=(q-p).length
        obj.keyframe_insert('rotation_quaternion',frame=j+1)
        obj.keyframe_insert('scale',frame=j+1)
    return animate(obj,[(p+q)*.5 for p,q in zip(a,b)])

def stage(sc,tracks,drive):
    bpy.context.window.scene=sc
    name=sc['clip']
    sample=tracks['clips'][name]
    frames=sample['frames']
    def pos(key,off=(0,0,0)):
        return [pin(f,key,drive)+Vector(off) for f in frames]
    meshes={obj['part']:obj for obj in sc.objects if obj.get('part')}
    coat,hair,scarf=(meshes[k] for k in ['torso','hair','scarf'])
    rest(coat,plaster)
    for p in coat.data.polygons:
        if len(p.vertices)>4: p.use_smooth=False
    for strip,material,edge in [(hair,chestnut,honey),(scarf,wool,gold)]:
        rest(strip,material)
        strip.data.materials.append(edge)
        for p in strip.data.polygons:
            if (strip==scarf and p.index//2==14) or (strip==hair and p.index%2):p.material_index=1
        # A render-only hem does not change the measured 51 vertices, the
        # cache or edit-mode topology. No interpolation of the motion.
        hem=strip.modifiers.new('Render thickness','SOLIDIFY')
        hem.thickness=.003
        hem.offset=0
        hem.show_viewport=False
        hem.use_rim=True
    # A faceless fixture distinguishes a cloth test from a final avatar.
    ell('Head form',(.104,.112,.133),pos('head'),porcelain)
    bar('Neck',.064,pos('torso'),pos('head'),plaster)
    bar('Rear guide',.011,pos('head'),pos('hair'),brass)
    bar('Shoulder seam',.016,pos('knot'),pos('scarf'),wool)
    bar('Collar',.032,pos('neck'),pos('knot'),wool)
    for kind,w in [('hair',.039),('scarf',.046)]:
        l=pos(kind,(-w,0,0));r=pos(kind,(w,0,0))
        bar('Pinned upper edge',.0058,l,r,brass)
        for chain in (l,r):ell('Clasp',(.007,)*3,chain,brass)
    world=bpy.data.worlds.new('Frost')
    sc.world=world
    world.use_nodes=True
    bg=world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value=(.735,.81,.89,1)
    bg.inputs['Strength'].default_value=.92
    for label,delta,power,size,col in [('Window',(2.4,-1.4,3.6),270,3.2,(1,.91,.84)),
                                       ('Edge',(-1.9,-1.9,1.6),175,1.8,(.71,.81,1))]:
        light=bpy.data.lights.new(label,'AREA')
        light.energy=power
        light.color=col
        light.shape='DISK'
        light.size=size
        obj=bpy.data.objects.new(label,light)
        sc.collection.objects.link(obj)
        obj.rotation_euler=(-Vector(delta)).to_track_quat('-Z','Y').to_euler()
        animate(obj,pos('torso',delta))
    cam=bpy.data.cameras.new('Profile')
    cam.type='ORTHO'
    cam.ortho_scale=1.82
    obj=bpy.data.objects.new('Dolly',cam)
    sc.collection.objects.link(obj)
    aim=Vector((.094,-.205,-.044))
    direction=Vector((3.85,-2.35,2.15))
    obj.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
    animate(obj,pos('torso',aim+direction))
    sc.camera=obj
    sc.render.engine='CYCLES'
    sc.cycles.samples=16
    sc.cycles.use_denoising=True
    sc.cycles.max_bounces=3
    sc.render.resolution_percentage=100
    sc.render.resolution_x=1200
    sc.render.resolution_y=960
    sc.render.image_settings.file_format='PNG'
    sc.render.filepath='//proof/'+name+'-'
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.frame_set(1)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=hair
    for s in bpy.data.screens:
        for a in s.areas:
            if a.type=='VIEW_3D':
                view=a.spaces.active
                view.overlay.show_overlays=False
                view.shading.type='SOLID'
                view.shading.light='STUDIO'
                view.shading.color_type='MATERIAL'
                view.shading.show_cavity=True
                view.shading.show_shadows=True
                view.region_3d.view_perspective='CAMERA'
                view.region_3d.view_camera_zoom=9

plaster=paint('Stone · coat',(.236,.293,.369))
porcelain=paint('Porcelain',(.45,.514,.603))
chestnut=paint('Walnut',(.037,.019,.025))
honey=paint('Chestnut',(.068,.036,.037))
wool=paint('Garnet',(.31,.018,.038))
gold=paint('Scarf selvage',(.708,.37,.167))
brass=paint('Clamps',(.37,.21,.077),.64,.32)

