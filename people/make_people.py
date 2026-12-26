"""Packs four Microsoft Rocketbox avatars (MIT license) into ../people.js.

Usage: python3 make_people.py /path/to/microsoft-rocketbox
Needs bpy, numpy and Pillow. Rocketbox: https://github.com/microsoft/Microsoft-Rocketbox
"""
import base64, glob, io, json, os, sys
import bpy
from mathutils import Matrix
import numpy as np
from PIL import Image

ROOT = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'people.js')
# avatar, walking clip, standing clip
CAST = [('Female_Adult_14', 'f_walk_stroll_01', 'f_idle_neutral_01'), ('Male_Adult_12', 'm_walk_stroll_01', 'm_idle_neutral_01'),
        ('Female_Adult_09', 'f_walk_slow_01', 'f_idle_neutral_02'), ('Male_Adult_07', 'm_walk_slow_01', 'm_idle_neutral_02')]
WALK, IDLE = 20, 24  # poses kept from each clip
TEX = 1024
FACE = ('Eye', 'Jaw', 'Lip', 'Tongue', 'Mouth', 'Masseter', 'Caninus', 'lip', 'Cheek', 'brow', 'Nose')
UP = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)  # Blender's z up to the studio's y up


def unit(m):
    return m[:3, :3] / np.linalg.norm(m[:3, :3], axis=0)


def load(path):
    before = set(bpy.data.objects), set(bpy.data.actions)
    bpy.ops.wm.fbx_import(filepath=path)
    return [o for o in bpy.data.objects if o not in before[0]], [a for a in bpy.data.actions if a not in before[1]]


def quat(m):
    return np.array(Matrix(m.tolist()).to_quaternion())


def poses(arm, bones, clip, n):
    """Skinning transforms of every bone at n even steps of a clip, with the clip's turns on this avatar's own bone lengths."""
    objs, acts = load(glob.glob(f'{ROOT}/Assets/Animations/*/{clip}.max.fbx')[0]); src = next(o for o in objs if o.type == 'ARMATURE')
    a, b = acts[0].frame_range; world = np.array(arm.matrix_world); rest = {k: world @ np.array(arm.data.bones[k].matrix_local) for k in bones}; mats, at = [], []
    for i in range(n + 1):
        f = a + (b - a) * i / n; bpy.context.scene.frame_set(int(f), subframe=f % 1); bpy.context.view_layer.update(); sw = np.array(src.matrix_world); row = {}
        for k in bones:
            now = sw @ np.array(src.pose.bones[k].matrix); m = np.eye(4); m[:3, :3] = unit(now) @ unit(rest[k]).T; p = arm.data.bones[k].parent
            m[:3, 3] = (now[:3, 3] if p is None else (row[p.name] @ rest[k][:, 3])[:3]) - m[:3, :3] @ rest[k][:3, 3]; row[k] = m
        mats.append([row[k] for k in bones]); at.append((row[bones[0]] @ rest[bones[0]][:, 3])[:2])
    at = np.array(at); return np.array(mats), at, at[-1] - at[0], (b - a) / bpy.context.scene.render.fps


def order(cent, idx, leaf=5):
    """Sort triangles so that halving the list over and over gives a good box tree."""
    if len(idx) <= leaf: return idx
    c = cent[idx]; ax = np.argmax(np.ptp(c, axis=0)); idx = idx[np.argsort(c[:, ax], kind='stable')]; h = len(idx) // 2
    return np.concatenate([order(cent, idx[:h]), order(cent, idx[h:])])


b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
people = []
for name, walk, idle in CAST:
    bpy.ops.wm.read_factory_settings(use_empty=True); folder = glob.glob(f'{ROOT}/Assets/Avatars/*/{name}')[0]
    objs, _ = load(f'{folder}/Export/{name}.fbx'); arm = next(o for o in objs if o.type == 'ARMATURE'); ob = next(o for o in objs if o.type == 'MESH'); me = ob.data; me.calc_loop_triangles()
    bones = [b.name for b in arm.data.bones if not any(f in b.name for f in FACE)]; home = {}
    for b in arm.data.bones:
        p = b
        while p.name not in bones: p = p.parent
        home[b.name] = bones.index(p.name)
    mw = np.array(ob.matrix_world); nw = np.linalg.inv(mw[:3, :3]).T; uv = me.uv_layers.active.data
    part = [next(i for i, k in enumerate(('body', 'head', 'opacity')) if k in m.name) for m in me.materials]
    seen, verts, tris, clear = {}, [], [], []
    for t in me.loop_triangles:
        row = []
        for li in t.loops:
            v = me.loops[li].vertex_index; u = tuple(round(x, 5) for x in uv[li].uv); nn = np.array(me.corner_normals[li].vector); key = (v, u, part[t.material_index])
            if key not in seen: seen[key] = len(verts); verts.append([v, u, part[t.material_index], nn])
            row.append(seen[key])
        tris.append(row); clear.append(part[t.material_index] == 2)
    tris = np.array(tris); clear = np.array(clear)
    P = np.array([(mw @ [*me.vertices[v[0]].co, 1])[:3] for v in verts]); Nn = np.array([nw @ v[3] for v in verts]); Nn /= np.linalg.norm(Nn, axis=1)[:, None]
    I = np.zeros((len(verts), 4), np.uint8); W = np.zeros((len(verts), 4))
    for i, v in enumerate(verts):
        w = {}
        for g in me.vertices[v[0]].groups:
            b = ob.vertex_groups[g.group].name
            if b in home: w[home[b]] = w.get(home[b], 0) + g.weight
        top = sorted(w.items(), key=lambda x: -x[1])[:4]; s = sum(x[1] for x in top) or 1
        for j, (b, x) in enumerate(top): I[i, j] = b; W[i, j] = x / s
    # poses, with the walk made to run on the spot
    clips = []; speed = 0; secs = []
    for clip, n in ((walk, WALK), (idle, IDLE)):
        m, at, step, dur = poses(arm, bones, clip, n)
        if clip == walk:
            speed = float(np.linalg.norm(step) / dur); d = step / np.linalg.norm(step); turn = np.arctan2(-d[0], -d[1]); base = at[0] + np.outer(np.arange(n + 1) / n, step)
        else: turn = 0; base = np.repeat(at.mean(0)[None], n + 1, 0)
        c, s = np.cos(turn), np.sin(turn); R = np.array([[c, -s, 0, 0], [s, c, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]])
        for i in range(n):
            T = np.eye(4); T[:2, 3] = -base[i]; m[i] = (R @ T)[None] @ m[i]
        print(name, clip, 'speed', round(speed, 2), 'turn', round(float(turn), 2), 'seconds', round(dur, 2)); clips.append(m[:n]); secs.append(dur)
    m = np.concatenate(clips); A = np.eye(4); A[:3, :3] = UP; m = A @ m @ A.T; P = P @ UP.T; Nn = Nn @ UP.T
    q = np.array([[quat(b[:3, :3] / np.cbrt(np.linalg.det(b[:3, :3]))) for b in f] for f in m]); tr = m[:, :, :3, 3]
    # feet on the floor: the lowest point of each clip sits at zero
    ph = np.c_[P, np.ones(len(P))]; lows = []; mid = None
    for f in range(len(m)):
        X = np.einsum('vj,vjab,vb->va', W, m[f][I], ph)[:, :3]; lows.append(X[:, 1].min())
        if f == WALK: mid = X
    lows = np.array(lows); tr[:WALK, :, 1] -= lows[:WALK].min(); tr[WALK:, :, 1] -= np.median(lows[WALK:]); print('  floor', lows.min().round(3), lows.max().round(3), 'height', np.ptp(mid[:, 1]).round(2), 'front check', mid[:, 2].min().round(2), mid[:, 2].max().round(2))
    o = order(mid[tris].mean(1), np.arange(len(tris))); tris = tris[o]; clear = clear[o]
    # one picture for clothes, skin and hair: body on the left, head top right, see-through hair below it
    find = lambda k: (glob.glob(f'{folder}/Textures/*_{k}_color.tga') or [None])[0]
    pic = Image.new('RGBA', (TEX * 2, TEX), (90, 80, 75, 255)); box = [(0, 0, TEX, TEX), (TEX, 0, TEX, TEX * 5 // 8), (TEX, TEX * 5 // 8, TEX, TEX * 3 // 8)]
    for k, (x, y, w, h) in zip(('body', 'head', 'opacity'), box):
        if find(k): im = Image.open(find(k)); pic.paste((im if k == 'opacity' else im.convert('RGB')).convert('RGBA').resize((w, h), Image.LANCZOS), (x, y))
    U = np.array([[(box[v[2]][0] + (v[1][0] % 1.0 if not 0 <= v[1][0] <= 1 else v[1][0]) * box[v[2]][2]) / (TEX * 2), (box[v[2]][1] + (1 - (v[1][1] % 1.0 if not 0 <= v[1][1] <= 1 else v[1][1])) * box[v[2]][3]) / TEX] for v in verts])
    buf = io.BytesIO(); pic.save(buf, 'WEBP', quality=82, alpha_quality=70, method=6); lo, hi = P.min(), P.max()
    tl, th = tr.min(), tr.max()
    people.append(dict(nv=len(verts), nt=len(tris), nb=len(bones), head=bones.index('Bip01 Head'), speed=round(speed, 3), walk=[WALK, round(secs[0], 3)], idle=[IDLE, round(secs[1], 3)], p=[lo, hi], t=[tl, th],
        pos=b64(np.round((P - lo) / (hi - lo) * 65535).astype('<u2')), nor=b64(np.round(Nn * 127).astype('i1')), uv=b64(np.round(U * 65535).astype('<u2')), bi=b64(I), bw=b64(np.round(W * 255).astype('u1')),
        tri=b64(tris.astype('<u2')), hair=b64(np.packbits(clear, bitorder='little')), rot=b64(np.round(q * 32767).astype('<i2')), at=b64(np.round((tr - tl) / (th - tl) * 65535).astype('<u2')), pic='data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()))
    print('  verts', len(verts), 'triangles', len(tris), 'hair', int(clear.sum()), 'bones', len(bones), 'picture KB', len(buf.getvalue()) // 1024, 'all KB', len(json.dumps(people[-1])) // 1024, 'uv', np.array([v[1] for v in verts]).min().round(2), np.array([v[1] for v in verts]).max().round(2))
    if os.environ.get('SHEET'): pic.save(f"{os.environ['SHEET']}/{name}.png")
with open(OUT, 'w') as f:
    f.write('// The visitors: four Microsoft Rocketbox avatars, packed by people/make_people.py.\n/*\n' + open(f'{ROOT}/LICENSE.md').read().strip() + '\n*/\nconst VISITORS = ' + json.dumps(people, separators=(',', ':')) + ';\n')
