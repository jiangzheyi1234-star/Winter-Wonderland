"""Blender 4.5+ — send the selected production collections to the web game.

Run from the Blender Text editor after editing the native .blend. A copy of
shore.js goes beside the .blend file. Put it into journey/ in the game source.
The scene origin is the hero's boots. Positive Y is forward, positive Z is up.
All collection, modifier, curve-radius and material changes are evaluated live.
"""
import bpy, json, struct, base64
from pathlib import Path

def byte(s):
    v=12.92*s if s<.0031308 else 1.055*s**(1/2.4)-.055
    return min(255,max(0,round(v*255)))

def palette(m):
    if not m:return (222,228,240,9)
    c=m.diffuse_color
    if m.use_nodes:
        bs=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if bs:c=bs.inputs['Base Color'].default_value
    return tuple(map(byte,c[:3]))+(max(0,min(14,int(m.get('game_surface',0)))),)

def export(path,scene=None):
    scene=scene or bpy.context.scene
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    total,nodes=0,[]
    for col in bpy.data.collections:
        if not col.get('starbell_export'):continue
        for raw in sorted(col.all_objects,key=lambda o:o.name):
            if raw.type not in {'MESH','CURVE'} or raw.hide_render:continue
            ob=raw.evaluated_get(dg)
            mesh=ob.to_mesh()
            try:
                if not mesh.polygons:continue
                mesh.calc_loop_triangles()
                tab={};xyz=bytearray();ids=bytearray();materials=[]
                for f in mesh.loop_triangles:
                    triple=[]
                    for idx in f.vertices:
                        p=ob.matrix_world@mesh.vertices[idx].co
                        key=(round(p.x*2000),round(p.z*2000),round(-p.y*2000))
                        if max(map(abs,key))>=32768:
                            raise ValueError('Beyond ±16.38 m of the local origin: '+raw.name)
                        if key not in tab:
                            tab[key]=len(tab)
                            xyz.extend(struct.pack('<hhh',*key))
                        triple.append(tab[key])
                    if len(set(triple))<3:continue
                    if len(tab)>65535:raise ValueError('Split '+raw.name+' into smaller objects.')
                    color=palette(mesh.materials[f.material_index] if mesh.materials else None)
                    if color not in materials:materials.append(color)
                    ids.extend(struct.pack('<HHHB',*triple,materials.index(color)))
                if not ids:continue
                total+=len(ids)//7
                nodes.append([raw.name,1 if col.get('see_through',False) else 0,materials,len(tab),
                         base64.b64encode(xyz+ids).decode('ascii')])
            finally:ob.to_mesh_clear()
    if total<100:raise ValueError('No editable shore collection to export')
    print('Starbell • native shore •',total,'triangles in',len(nodes),'objects')
    code="""// Blender-driven shoreline. Rebuild with studio/export_shore.py in the editor.
// Millimetre-scale local coordinates, indexed per object, with a tiny palette.
window.drawBlenderShore=function(ground,branches){
  const parts="""+json.dumps(nodes,ensure_ascii=False,separators=(',',':'))+""";
  for(const [name,soft,palette,n,packed] of parts){
    const g=soft?branches:ground,bytes=atob(packed),xyz=[];
    const u16=i=>bytes.charCodeAt(i)|(bytes.charCodeAt(i+1)<<8);
    const metric=i=>(u16(i)<<16>>16)*.0005;
    for(let i=0;i<n*6;i+=6)xyz.push(g.p(metric(i),metric(i+2),metric(i+4)));
    for(let i=n*6;i<bytes.length;i+=7){
      const rgb=palette[bytes.charCodeAt(i+6)];
      g.sink.add(xyz[u16(i)],xyz[u16(i+2)],xyz[u16(i+4)],rgb,rgb,rgb,rgb[3]);
    }
  }
};
"""
    code+='window.shoreDrifts='+scene.get('shore_banks','[]')+';\n'
    Path(path).write_text(code,encoding='utf-8')
    return total
if __name__=='__main__':
    export(Path(bpy.path.abspath('//'))/'shore.js')
