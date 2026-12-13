# Rendu Cycles d'images choisies ou d'une plage : python render_frames.py out_dir (a-b | f1,f2,...) [samples] [scale%]
import bpy, sys, os, time
d, spec = sys.argv[1], sys.argv[2]
bpy.ops.wm.open_mainfile(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'forge.blend'))
sc = bpy.context.scene
if len(sys.argv) > 3: sc.cycles.samples = int(sys.argv[3])
if len(sys.argv) > 4: sc.render.resolution_percentage = int(sys.argv[4])
sc.render.threads_mode = 'AUTO'
frames = range(int(spec.split('-')[0]), int(spec.split('-')[1]) + 1) if '-' in spec else [int(x) for x in spec.split(',')]
os.makedirs(d, exist_ok=True)
for f in frames:
    out = os.path.join(d, f'{f:04d}.png')
    if os.path.exists(out): continue
    t = time.time(); sc.frame_set(f); sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print(f'frame {f} {time.time() - t:.1f}s', flush=True)
