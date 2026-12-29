"""Build the CC0 VRoid beta skeleton and skin without a VRM runtime.

python -B studio/rig/body.py                  rebuild from the supplied body.npz
python -B studio/rig/body.py --vrm FILE       also refresh body.npz from the original
python -B studio/rig/body.py --check          verify JS, decoded values and source

Requires NumPy and, for --check only, Node. All paths except FILE are relative
to this script. No source materials, textures, clothing or hair are imported.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import struct
import subprocess

import numpy as np

ROOT = Path(__file__).resolve().parent
ARCHIVE = ROOT / 'body.npz'
OUTPUT = ROOT.parents[1] / 'journey' / 'base-body.js'
SHA = '1995f174f6c8f2211f3c56c9e5fe4f9daf27ee5e648f129479582a259238149b'
PARTS = ('body', 'feet', 'hands', 'scalp')


def need(condition, message):
    if not condition:
        raise ValueError(message)


def extract(path):
    raw = path.read_bytes()
    need(hashlib.sha256(raw).hexdigest() == SHA, 'Expected documented Base_Female beta VRM')
    magic, version, length, size, kind = struct.unpack_from('<4sIII4s', raw)
    need((magic, version, length, kind) == (b'glTF', 2, len(raw), b'JSON'), 'Invalid GLB')
    doc = json.loads(raw[20:20 + size])
    vrm = doc['extensions']['VRM']
    meta = vrm['meta']
    need((meta['title'], meta['licenseName'], meta['author']) ==
         ('Base_Female', 'CC0', 'VRoidプロジェクト'), 'Unexpected author or licence')
    need(meta['allowedUserName'] == 'Everyone' and meta['commercialUssageName'] == 'Allow'
         and all(key in meta['otherLicenseUrl'] for key in ('modification=allow', 'redistribution=allow')),
         'Unexpected permissions')

    def read(index):
        acc = doc['accessors'][index]
        view = doc['bufferViews'][acc['bufferView']]
        need(view['buffer'] == 0 and 'byteStride' not in view and 'sparse' not in acc, 'Unexpected layout')
        width = {'VEC3': 3, 'VEC4': 4, 'MAT4': 16, 'SCALAR': 1}[acc['type']]
        dtype = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[acc['componentType']]
        offset = 28 + size + view.get('byteOffset', 0) + acc.get('byteOffset', 0)
        return np.frombuffer(raw, dtype, acc['count'] * width, offset).reshape(-1, width)

    nodes = doc['nodes']
    body = next(n for n in nodes if n['name'] == 'Body' and 'mesh' in n)
    skin = doc['skins'][body['skin']]
    order = skin['joints']
    parent = {c: i for i, node in enumerate(nodes) for c in node.get('children', [])}
    human = {b['node']: b['bone'] for b in vrm['humanoid']['humanBones']}
    need(set(human) <= set(order), 'Missing humanoid bones')
    # glTF matrices are column major. The rest basis of this specific model is
    # identity, so minus the inverse bind translation gives the absolute pivot.
    inverse = read(skin['inverseBindMatrices']).reshape(-1, 4, 4)
    need(np.array_equal(inverse[:, :3, :3], np.broadcast_to(np.eye(3), (len(order), 3, 3))),
         'A rotated bind pose needs full matrices')
    pivots = -inverse[:, 3, :3]
    parents = np.array([order.index(parent[i]) if i in parent else -1 for i in order], dtype='i1')
    for k, i in enumerate(order):
        local = pivots[k] - (pivots[parents[k]] if parents[k] >= 0 else 0)
        need(np.max(np.abs(local - nodes[i]['translation'])) < 1e-6, 'Wrong bind origin')
    result = dict(sha256=SHA, license=meta['licenseName'], title=meta['title'], author=meta['author'],
                  names=[nodes[i]['name'] for i in order], human=[human.get(i, '') for i in order],
                  parents=parents, pivots=pivots)
    # Only these four surfaces are skin. All nine body primitives share the
    # same accessors, which also contain the excluded clothing and hair.
    surfaces = [p for p in doc['meshes'][body['mesh']]['primitives']
                if doc['materials'][p['material']]['name'].endswith('_SKIN')]
    need(len(surfaces) == len(PARTS), 'Unexpected skin surfaces')
    attrs = surfaces[0]['attributes']
    ids, triangles, ranges = [], [], []
    first = start = 0
    for surface in surfaces:
        need(surface['attributes'] == attrs and surface.get('mode', 4) == 4, 'Expected triangle list')
        tri = read(surface['indices']).reshape(-1, 3)
        used = np.unique(tri)
        ids.append(used)
        triangles.append(np.searchsorted(used, tri) + start)
        ranges.append((first, len(tri), start, len(used)))
        first += len(tri)
        start += len(used)
    ids = np.concatenate(ids)
    for key, attribute in [('positions', 'POSITION'), ('normals', 'NORMAL'),
                           ('joints', 'JOINTS_0'), ('weights', 'WEIGHTS_0')]:
        result[key] = read(attrs[attribute])[ids]
    need(result['joints'].max() < 128, 'Too many joints for this encoding')
    result['joints'] = result['joints'].astype('u1')
    result['indices'] = np.vstack(triangles).astype('<u2')
    result['parts'] = np.asarray(ranges, dtype='<u2')
    return {key: np.asarray(value) for key, value in result.items()}


def validate(src):
    need(str(src['sha256']) == SHA and str(src['license']) == 'CC0', 'Incorrect source')
    need(len(src['names']) == 83 and np.count_nonzero(src['human']) == 54, 'Incorrect skeleton')
    need(src['parents'][0] == -1 and all(0 <= v < i for i, v in enumerate(src['parents']) if i),
         'Bones must be in parent-first order')
    need(src['parts'].tolist() == [[0, 4360, 0, 2418], [4360, 844, 2418, 508],
                                   [5204, 2302, 2926, 1580], [7506, 226, 4506, 142]], 'Wrong skin groups')
    for key, shape in [('positions', (4648, 3)), ('normals', (4648, 3)), ('pivots', (83, 3)),
                       ('indices', (7732, 3)), ('joints', (4648, 4)), ('weights', (4648, 4))]:
        need(src[key].shape == shape and np.isfinite(src[key]).all(), 'Invalid ' + key)
    for first, count, start, vertices in src['parts'].astype(int):
        ids = np.unique(src['indices'][first:first + count])
        need(np.array_equal(ids, np.arange(start, start + vertices)), 'Invalid topology')
    need(src['joints'].max() < len(src['names']), 'Invalid joint')
    weights = src['weights']
    need(weights.min() >= 0 and np.max(np.abs(weights.sum(axis=1) - 1)) < 1e-6, 'Invalid skin influences')
    need(not ((weights[:, :-1] == 0) & (weights[:, 1:] > 0)).any(), 'Sparse weight slots out of order')


def encode(src):
    # Signed 50-micron coordinates. Directions use normalized signed bytes.
    xyz = np.rint(src['positions'].astype(float) * 20000)
    need(np.abs(xyz).max() < 32768, 'Coordinate overflow')
    stream = bytearray(xyz.astype('<i2').tobytes())
    stream.extend(np.rint(src['normals'] * 127).astype('i1').tobytes())
    # First differences preserve source winding and triangle order.
    last = 0
    for index in src['indices'].ravel().tolist():
        delta = index - last
        code = (delta << 1) ^ (delta >> 31)
        if code >= 128:
            stream.append(128 | (code & 127))
            code >>= 7
        stream.append(code)
        last = index
    # One to four joints per vertex. Encode cumulative weights: the final
    # influence receives the exact remainder so rest-pose vertices do not drift.
    for js, ws in zip(src['joints'].tolist(), src['weights'].tolist()):
        total = 0.
        for i in range(4):
            if i == 3 or not ws[i + 1]:
                stream.append(js[i] | 128)
                break
            total += ws[i]
            stream.extend(struct.pack('<BH', js[i], round(total * 65535)))
    return base64.b64encode(stream).decode('ascii')


JS = """// Generated by studio/rig/body.py from pixiv VRoid Studio beta Base_Female (CC0).
// Bind-space metres: +X right, +Y up, -Z forward. Bone pivots are absolute.
// Part offsets first/count are in triangles, start/vertices in vertices.
(()=>{
  'use strict';
  const bones=@BONES@;
  const parts=@PARTS@;
  const bytes=atob('@BLOB@');
  let cursor=0;
  const u8=()=>bytes.charCodeAt(cursor++);
  const word=()=>u8()|(u8()<<8);
  const n=parts.scalp.start+parts.scalp.vertices;
  const positions=new Float32Array(n*3),normals=new Float32Array(n*3);
  const indices=new Uint16Array((parts.scalp.first+parts.scalp.count)*3);
  const joints=new Uint8Array(n*4),weights=new Float32Array(n*4);
  for(let i=0;i<positions.length;i++)positions[i]=(word()<<16>>16)/20000;
  for(let i=0;i<normals.length;i+=3){
    const x=u8()<<24>>24,y=u8()<<24>>24,z=u8()<<24>>24,r=1/Math.sqrt(x*x+y*y+z*z);
    normals[i]=x*r;normals[i+1]=y*r;normals[i+2]=z*r;
  }
  for(let i=0,last=0;i<indices.length;i++){
    let code=u8();
    if(code&128)code=(code&127)|(u8()<<7);
    last+=(code>>1)^-(code&1);
    indices[i]=last;
  }
  for(let v=0;v<n;v++){
    let sum=0;
    for(let i=4*v;i<4*v+4;i++){
      const joint=u8(),end=joint&128,next=end?65535:word();
      joints[i]=joint&127;weights[i]=(next-sum)/65535;
      if(end)break;
      sum=next;
    }
  }
  if(cursor!==bytes.length)throw Error('Unexpected body data length');
  window.snowBaseBody={bones,parts,positions,normals,indices,joints,weights};
})();
"""


def build(src):
    bones = [dict(name=str(name), parent=int(parent), p=[round(float(x), 8) for x in pivot],
                  human=str(human)) for name, parent, pivot, human in
             zip(src['names'], src['parents'], src['pivots'], src['human'])]
    parts = {name: dict(zip(('first', 'count', 'start', 'vertices'), row))
             for name, row in zip(PARTS, src['parts'].tolist())}
    pack = lambda x: json.dumps(x, separators=(',', ':'), allow_nan=False)
    return JS.replace('@BONES@', pack(bones)).replace('@PARTS@', pack(parts)).replace('@BLOB@', encode(src)).encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--vrm', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.vrm:
        src = extract(args.vrm)
        validate(src)
        if args.check:
            with np.load(ARCHIVE, allow_pickle=False) as local:
                need(set(local.files) == set(src) and all(np.array_equal(local[k], src[k]) for k in src),
                     'Source archive differs from the original')
        else:
            np.savez_compressed(ARCHIVE, **src)
    else:
        with np.load(ARCHIVE, allow_pickle=False) as local:
            src = dict(local)
        validate(src)
    js = build(src)
    if args.check:
        need(OUTPUT.read_bytes().replace(b'\r\n', b'\n') == js, 'Stale compiled asset')
        verify_decode(src)
    else:
        OUTPUT.write_bytes(js)
    print('CC0 Base_Female, 83 joints, 4648 vertices, 7732 triangles, %d JS bytes' % len(js))


def verify_decode(src):
    probe = """global.window=global;require(process.argv[1]);const d=snowBaseBody;
    for(const key of ['positions','normals','indices','joints','weights']){
      process.stdout.write(Buffer.from(d[key].buffer));
    }"""
    raw = subprocess.check_output(['node', '-e', probe, str(OUTPUT)])
    offset = 0
    for key in ('positions', 'normals', 'indices', 'joints', 'weights'):
        original = src[key]
        decoded = np.frombuffer(raw, original.dtype, original.size, offset).reshape(original.shape)
        offset += original.nbytes
        error = np.max(np.abs(decoded.astype(float) - original))
        need(error <= dict(positions=.0000251, normals=.007, weights=.000016).get(key, 0),
             'Decode error in ' + key)
        print('%s max absolute error %.9g' % (key, error))
    need(offset == len(raw), 'Unexpected extra data')


if __name__ == '__main__':
    main()
