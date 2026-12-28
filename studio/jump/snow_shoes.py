"""Shoe finishes shared by the action, standing and handbag studies."""
import bpy
import numpy as np

FINISHES={19:'黑色皮革  |  Leather',20:'漆皮鞋头  |  Patent cap'}

def finish(tag,paint):
    # Use the same corner colours and neutral diffuse light as the rest of
    # the character. The reflected horizon moves with the camera, never
    # with a painted UV. The toe cap carries a narrower, brighter stripe.
    name=FINISHES[tag]
    existing=bpy.data.materials.get(name)
    if existing:
        assert existing.get('gameKind')==tag
        return existing
    mat=paint(name,False)
    mat['gameKind']=tag
    tree=mat.node_tree
    emit=next(n for n in tree.nodes if n.type=='EMISSION')
    base=emit.inputs[0].links[0].from_socket
    geometry=next(n for n in tree.nodes if n.type=='NEW_GEOMETRY')
    def node(kind,x,y,label):
        n=tree.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        n.name=n.label=label
        return n
    def vec(label,x,y,op,source,value):
        n=node('VectorMath',x,y,label)
        n.operation=op
        tree.links.new(source,n.inputs[0])
        if op=='SCALE':n.inputs['Scale'].default_value=value
        elif op=='REFLECT':tree.links.new(value,n.inputs[1])
        else:n.inputs[1].default_value=value
        return n.outputs['Value' if op=='DOT_PRODUCT' else 'Vector']
    incident=vec('入射  |  Incident',-490,-510,'SCALE',geometry.outputs['Incoming'],-1.)
    reflected=vec('反射方向  |  Reflection',-270,-510,'REFLECT',incident,geometry.outputs['Normal'])
    height=vec('雪线  |  Horizon',-48,-470,'DOT_PRODUCT',reflected,(.065,0.,1.))
    spot=vec('柔光窗  |  Key',-48,-710,'DOT_PRODUCT',reflected,(-.637,-.321,.70))
    slope=node('Math',169,-480,'映射  |  Offset')
    slope.operation='MULTIPLY_ADD'
    slope.inputs[1].default_value=.5
    slope.inputs[2].default_value=.5
    tree.links.new(height,slope.inputs[0])
    def ramp(label,y,source,stops):
        n=node('ValToRGB',397,y,label)
        tree.links.new(source,n.inputs[0])
        r=n.color_ramp
        r.interpolation='EASE'
        r.elements.remove(r.elements[1])
        for i,(pos,level) in enumerate(stops):
            e=r.elements.new(pos) if i else r.elements[0]
            e.position=pos
            e.color=(.83*level,.91*level,level,1.)
        return n.outputs[0]
    glossy=tag==20
    sky=ramp('雪地和天光  |  Sky',-337,slope.outputs[0],[
        (0,.010),(.39,.002),(.56,.006),(.675,.034),(.712,.065),(.732,.062),
        (.79,.021),(.94,.012)] if glossy else [(0,.002),(.44,.0004),(.72,.0038),(.95,.002)])
    glint=ramp('鞋头光泽  |  Sheen',-640,spot,[(.883,0.),(.997,.102 if glossy else .009)])
    def add(label,x,y,first,second):
        n=node('MixRGB',x,y,label)
        n.blend_type='ADD'
        n.inputs[0].default_value=1.
        tree.links.new(first,n.inputs[1])
        tree.links.new(second,n.inputs[2])
        return n.outputs[0]
    shine=add('高光  |  Highlights',716,-405,sky,glint)
    tone=add('皮面  |  Finish',950,20,base,shine)
    emit.location=(1170,20)
    next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL').location=(1380,20)
    tree.links.new(tone,emit.inputs[0])
    return mat

def apply_shoes(mesh,kinds,slots,paint):
    for tag in FINISHES:
        corners=(kinds==tag).reshape(-1,3)
        if not corners.any():continue
        assert np.all(corners==corners[:,:1])
        slots[corners[:,0]]=len(mesh.materials)
        mesh.materials.append(finish(tag,paint))

def check_shoes(objects,kinds,sections):
    # Rebuild every material ID from Blender's polygon assignments.
    # The stockings must end exactly where the black sole begins.
    ids=np.zeros_like(kinds)
    for ob in objects.values():
        mesh=ob.data
        start=int(ob['offset'])
        tags=np.array([mat.get('gameKind',0) for mat in mesh.materials],dtype='u1')
        slots=np.empty(len(mesh.polygons),dtype='i4')
        mesh.polygons.foreach_get('material_index',slots)
        ids[start:start+len(mesh.loops)]=np.repeat(tags[slots],3)
        for mat in mesh.materials:
            if mat.get('gameKind') in FINISHES:
                nodes=mat.node_tree.nodes
                assert any(n.type=='VECT_MATH' and n.operation=='REFLECT' for n in nodes)
                assert any(n.type=='ATTRIBUTE' and n.attribute_name=='Paint' for n in nodes)
    assert np.array_equal(ids,np.where(np.isin(kinds,(17,18,19,20)),kinds,0))
    counts={}
    for side,end in [('right','leftLeg'),('left','hips')]:
        a,b,c=(sections[name]*3 for name in (side+'Instep',side+'Flat',end))
        assert a<b<c and np.all(ids[a:b]==17) and not np.any(ids[b:c]==17)
        leather,cap=(int(np.count_nonzero(ids[b:c]==tag))//3 for tag in FINISHES)
        assert leather>0 and cap>0
        counts[side]={'instep':(b-a)//3,'leather':leather,'patent':cap}
    return counts
