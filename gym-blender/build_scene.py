# FORGE CLUB: salle de gym réaliste dans Blender (Cycles).
# Construit toute la scène en code puis enregistre forge.blend.
#   python build_scene.py [--test]
import bpy, math, random, sys, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
FPS, DUR = 24, 24
N = FPS * DUR
LIME = (0.62, 1.0, 0.03, 1)            # #C8FF2E en linéaire (approx.)
FONT_BLACK = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS; sc.frame_start = 1; sc.frame_end = N
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920; sc.render.resolution_percentage = 67
sc.render.engine = 'CYCLES'
cy = sc.cycles
cy.device = 'CPU'; cy.samples = 14; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.05
cy.use_denoising = True
try: cy.denoiser = 'OPENIMAGEDENOISE'
except Exception: pass
cy.max_bounces = 4; cy.diffuse_bounces = 2; cy.glossy_bounces = 2; cy.transmission_bounces = 2; cy.volume_bounces = 0; cy.transparent_max_bounces = 6
cy.caustics_reflective = False; cy.caustics_refractive = False; cy.blur_glossy = 1.0
cy.volume_step_rate = 4.0; cy.volume_max_steps = 256
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5
sc.render.film_transparent = False
vs = sc.view_settings
vs.view_transform = 'AgX'
for look in ('AgX - Medium High Contrast', 'AgX - Punchy', 'Medium High Contrast'):
    try: vs.look = look; break
    except Exception: pass
vs.exposure = 0.6
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '8'

R = random.Random(7)

# ---------- matériaux ----------
def mat(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    for k, v in kw.items():
        b.inputs[k].default_value = v
    return m, b

def nodes(m): return m.node_tree.nodes, m.node_tree.links

def noise_bump(m, b, scale=40, strength=0.15, rough=None, detail=8):
    n, l = nodes(m)
    tc = n.new('ShaderNodeTexCoord'); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = detail
    l.new(tc.outputs['Object'], nz.inputs['Vector'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength
    l.new(nz.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal'])
    if rough:
        mr = n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = rough
        l.new(nz.outputs['Fac'], mr.inputs['Value']); l.new(mr.outputs['Result'], b.inputs['Roughness'])
    return nz

# sol caoutchouc avec dalles
m_floor, b = mat('Sol caoutchouc', **{'Base Color': (0.03, 0.03, 0.033, 1), 'Roughness': 0.75})
n, l = nodes(m_floor)
tc = n.new('ShaderNodeTexCoord')
br = n.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1.0; br.inputs['Mortar Size'].default_value = 0.004; br.offset = 0.0
br.inputs['Color1'].default_value = (0.035, 0.035, 0.038, 1); br.inputs['Color2'].default_value = (0.028, 0.028, 0.031, 1); br.inputs['Mortar'].default_value = (0.004, 0.004, 0.004, 1)
br.inputs['Brick Width'].default_value = 1.0; br.inputs['Row Height'].default_value = 1.0
l.new(tc.outputs['Object'], br.inputs['Vector'])
nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 900; nz.inputs['Detail'].default_value = 4
l.new(tc.outputs['Object'], nz.inputs['Vector'])
mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 0.35
l.new(br.outputs['Color'], mix.inputs['A']); l.new(nz.outputs['Color'], mix.inputs['B']); l.new(mix.outputs['Result'], b.inputs['Base Color'])
bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.25; l.new(nz.outputs['Fac'], bp.inputs['Height'])
bp2 = n.new('ShaderNodeBump'); bp2.inputs['Strength'].default_value = 0.6; l.new(br.outputs['Fac'], bp2.inputs['Height']); l.new(bp.outputs['Normal'], bp2.inputs['Normal'])
l.new(bp2.outputs['Normal'], b.inputs['Normal'])
mr = n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 0.55; mr.inputs['To Max'].default_value = 0.9
nz2 = n.new('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = 3; l.new(tc.outputs['Object'], nz2.inputs['Vector'])
l.new(nz2.outputs['Fac'], mr.inputs['Value']); l.new(mr.outputs['Result'], b.inputs['Roughness'])

# briques
m_brick, b = mat('Brique', **{'Roughness': 0.9})
n, l = nodes(m_brick)
tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.pi / 2, 0, 0)
l.new(tc.outputs['Object'], mp.inputs['Vector'])
br = n.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1.0
br.inputs['Brick Width'].default_value = 0.24; br.inputs['Row Height'].default_value = 0.075; br.inputs['Mortar Size'].default_value = 0.008
br.inputs['Color1'].default_value = (0.17, 0.05, 0.03, 1); br.inputs['Color2'].default_value = (0.11, 0.035, 0.025, 1); br.inputs['Mortar'].default_value = (0.2, 0.19, 0.17, 1)
br.inputs['Bias'].default_value = 0.0
l.new(mp.outputs['Vector'], br.inputs['Vector'])
nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 60; nz.inputs['Detail'].default_value = 10; l.new(mp.outputs['Vector'], nz.inputs['Vector'])
mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 0.5
l.new(br.outputs['Color'], mix.inputs['A']); l.new(nz.outputs['Color'], mix.inputs['B']); l.new(mix.outputs['Result'], b.inputs['Base Color'])
mixb = n.new('ShaderNodeMath'); mixb.operation = 'ADD'; mixb.inputs[1].default_value = 0
mul = n.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 0.25
l.new(nz.outputs['Fac'], mul.inputs[0]); l.new(br.outputs['Fac'], mixb.inputs[0]); l.new(mul.outputs['Value'], mixb.inputs[1])
bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.8; bp.invert = True; l.new(mixb.outputs['Value'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal'])

m_concrete, b = mat('Béton', **{'Base Color': (0.12, 0.12, 0.12, 1), 'Roughness': 0.85}); noise_bump(m_concrete, b, 30, 0.2)
m_ceiling, b = mat('Plafond', **{'Base Color': (0.02, 0.02, 0.022, 1), 'Roughness': 0.8})
m_rubber, b = mat('Caoutchouc', **{'Base Color': (0.012, 0.012, 0.013, 1), 'Roughness': 0.55, 'Coat Weight': 0.15, 'Coat Roughness': 0.4}); noise_bump(m_rubber, b, 400, 0.08, (0.45, 0.65))
m_chrome, b = mat('Chrome', **{'Base Color': (0.9, 0.9, 0.92, 1), 'Metallic': 1.0, 'Roughness': 0.08})
m_knurl, b = mat('Acier moleté', **{'Base Color': (0.7, 0.7, 0.72, 1), 'Metallic': 1.0, 'Roughness': 0.3})
n, l = nodes(m_knurl); tc = n.new('ShaderNodeTexCoord'); w = n.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 300; w.wave_type = 'RINGS'
ck = n.new('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = 900; l.new(tc.outputs['Object'], ck.inputs['Vector'])
bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.5; l.new(ck.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal'])
m_steel, b = mat('Acier brossé', **{'Base Color': (0.5, 0.5, 0.52, 1), 'Metallic': 1.0, 'Roughness': 0.35, 'Anisotropic': 0.6})
m_black_metal, b = mat('Métal noir', **{'Base Color': (0.02, 0.02, 0.022, 1), 'Metallic': 0.9, 'Roughness': 0.4})
m_lime_paint, b = mat('Laque lime', **{'Base Color': LIME, 'Roughness': 0.35, 'Coat Weight': 1.0, 'Coat Roughness': 0.05})
m_lime_rubber, b = mat('Caoutchouc lime', **{'Base Color': (0.45, 0.75, 0.02, 1), 'Roughness': 0.6}); noise_bump(m_lime_rubber, b, 400, 0.06)
m_neon, b = mat('Néon', **{'Base Color': LIME, 'Emission Color': LIME, 'Emission Strength': 0.0})
NEON_BSDF = b
m_window, b = mat('Ciel', **{'Base Color': (0, 0, 0, 1), 'Emission Color': (1.0, 0.9, 0.75, 1), 'Emission Strength': 6.0})
m_lamp, b = mat('Ampoule', **{'Base Color': (0, 0, 0, 1), 'Emission Color': (1.0, 0.8, 0.55, 1), 'Emission Strength': 25.0})
m_chalk, b = mat('Magnésie', **{'Base Color': (0.95, 0.95, 0.93, 1), 'Roughness': 1.0})
m_dust, b = mat('Poussière', **{'Base Color': (1, 0.97, 0.9, 1), 'Roughness': 1.0})
m_wood, b = mat('Bois plateforme', **{'Roughness': 0.5, 'Coat Weight': 0.4, 'Coat Roughness': 0.25})
n, l = nodes(m_wood); tc = n.new('ShaderNodeTexCoord'); wv = n.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 3; wv.inputs['Distortion'].default_value = 6; wv.inputs['Detail'].default_value = 6
mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 8, 1); l.new(tc.outputs['Object'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], wv.inputs['Vector'])
cr = n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (0.18, 0.09, 0.04, 1); cr.color_ramp.elements[1].color = (0.42, 0.24, 0.12, 1)
l.new(wv.outputs['Fac'], cr.inputs['Fac']); l.new(cr.outputs['Color'], b.inputs['Base Color'])

# ---------- utilitaires objets ----------
col = sc.collection
def obj(mesh_op, name, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=True, **kw):
    mesh_op(location=loc, rotation=rot, **kw)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    if m: o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def bevel(o, w=0.01, seg=3):
    md = o.modifiers.new('bev', 'BEVEL'); md.width = w; md.segments = seg; md.limit_method = 'ANGLE'; return o
def cube(name, m, loc, dims, bev=0.0):
    o = obj(bpy.ops.mesh.primitive_cube_add, name, m, loc, smooth=False, size=1); o.scale = dims
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bev: bevel(o, bev)
    return o
def cyl(name, m, loc, r, depth, rot=(0, 0, 0), verts=64):
    return obj(bpy.ops.mesh.primitive_cylinder_add, name, m, loc, rot, vertices=verts, radius=r, depth=depth)

# ---------- la salle ----------
HALL_X, HALL_Y, HALL_Z = 17, 6.5, 7.5
floor = cube('Sol', m_floor, (0, 0, -0.05), (2 * HALL_X, 2 * HALL_Y + 6, 0.1))
# mur du fond en briques avec 4 fenêtres (booléen)
back = cube('Mur fond', m_brick, (0, HALL_Y + 0.2, HALL_Z / 2), (2 * HALL_X, 0.4, HALL_Z))
WINDOWS = [-12.5, -7.5, 7.5, 12.5]
for i, wx in enumerate(WINDOWS):
    cut = cube(f'trou{i}', None, (wx, HALL_Y + 0.2, 4.2), (3.0, 1.0, 4.6)); cut.hide_render = True; cut.display_type = 'WIRE'
    bo = back.modifiers.new(f'fen{i}', 'BOOLEAN'); bo.object = cut; bo.operation = 'DIFFERENCE'; bo.solver = 'EXACT'
    # montants de fenêtre (meneaux)
    for k in (-1, 0, 1):
        cube(f'meneau{i}{k}', m_black_metal, (wx + k * 0.75, HALL_Y + 0.25, 4.2), (0.06, 0.08, 4.6))
    for z in (2.6, 4.2, 5.8):
        cube(f'traverse{i}{z}', m_black_metal, (wx, HALL_Y + 0.25, z), (3.0, 0.08, 0.06))
sky = cube('Ciel extérieur', m_window, (0, HALL_Y + 4.5, 5), (60, 0.1, 20))
left = cube('Mur gauche', m_concrete, (-HALL_X - 0.2, 0, HALL_Z / 2), (0.4, 2 * HALL_Y + 6, HALL_Z))
right = cube('Mur droit', m_concrete, (HALL_X + 0.2, 0, HALL_Z / 2), (0.4, 2 * HALL_Y + 6, HALL_Z))
front = cube('Mur avant', m_concrete, (0, -HALL_Y - 3.2, HALL_Z / 2), (2 * HALL_X, 0.4, HALL_Z))
ceil = cube('Plafond', m_ceiling, (0, 0, HALL_Z + 0.05), (2 * HALL_X, 2 * HALL_Y + 6, 0.1))
# poutres métalliques
for x in range(-16, 17, 4):
    cube(f'poutre{x}', m_black_metal, (x, 0, HALL_Z - 0.35), (0.25, 2 * HALL_Y + 6, 0.5))
# suspensions industrielles
for x in (-10, -4, 2, 8, 14):
    for y in (0.0,):
        cyl(f'câble{x}{y}', m_black_metal, (x, y, HALL_Z - 1.0), 0.006, 2.0, verts=8)
        shade = obj(bpy.ops.mesh.primitive_cone_add, f'abat-jour{x}{y}', m_black_metal, (x, y, HALL_Z - 2.15), vertices=48, radius1=0.38, radius2=0.08, depth=0.32)
        shade.modifiers.new('sol', 'SOLIDIFY').thickness = 0.01
        bulb = obj(bpy.ops.mesh.primitive_uv_sphere_add, f'ampoule{x}{y}', m_lamp, (x, y, HALL_Z - 2.26), radius=0.07)
        lp = bpy.data.lights.new(f'L{x}{y}', 'SPOT'); lp.energy = 650; lp.spot_size = math.radians(95); lp.spot_blend = 0.6; lp.color = (1, 0.82, 0.6); lp.shadow_soft_size = 0.12
        lo = bpy.data.objects.new(f'Spot{x}{y}', lp); lo.location = (x, y, HALL_Z - 2.3); col.objects.link(lo)
# piliers en béton (parallaxe)
for x in (-9.5, 5.0):
    cube(f'pilier{x}', m_concrete, (x, 0.4 if x != -9.5 else 1.6, HALL_Z / 2), (0.55, 0.55, HALL_Z), bev=0.01)

# soleil à travers les fenêtres + brume volumétrique
sun = bpy.data.lights.new('Soleil', 'SUN'); sun.energy = 14.0; sun.angle = math.radians(1.2); sun.color = (1.0, 0.88, 0.72)
so = bpy.data.objects.new('Soleil', sun); col.objects.link(so)
so.rotation_euler = (math.radians(-52), 0, math.radians(-18))   # vient de derrière le mur (+y), descend vers -y
m_vol = bpy.data.materials.new('Brume'); m_vol.use_nodes = True
vn = m_vol.node_tree.nodes; vn.remove(vn['Principled BSDF'])
pv = vn.new('ShaderNodeVolumePrincipled'); pv.inputs['Density'].default_value = 0.018; pv.inputs['Anisotropy'].default_value = 0.55
m_vol.node_tree.links.new(pv.outputs['Volume'], vn['Material Output'].inputs['Volume'])
haze = cube('Brume', m_vol, (0, 0, HALL_Z / 2), (2 * HALL_X - 0.2, 2 * HALL_Y - 0.2, HALL_Z - 0.2)); haze.hide_render = True
# faux rayons de soleil : volumes de lumière additifs (beaucoup moins chers qu'une vraie brume)
bpy.context.view_layer.update()
SUN_DIR = (so.matrix_world.to_3x3() @ Vector((0, 0, -1))).normalized()
m_beam = bpy.data.materials.new('Rayon'); m_beam.use_nodes = True; m_beam.blend_method = 'BLEND'
bn, bl_ = m_beam.node_tree.nodes, m_beam.node_tree.links; bn.remove(bn['Principled BSDF'])
tr = bn.new('ShaderNodeBsdfTransparent'); em = bn.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1.0, 0.86, 0.66, 1); em.inputs['Strength'].default_value = 1.0
ad = bn.new('ShaderNodeAddShader'); tc2 = bn.new('ShaderNodeTexCoord'); sep = bn.new('ShaderNodeSeparateXYZ'); bl_.new(tc2.outputs['Generated'], sep.inputs['Vector'])
mr2 = bn.new('ShaderNodeMapRange'); mr2.inputs['From Min'].default_value = 0; mr2.inputs['From Max'].default_value = 1; mr2.inputs['To Min'].default_value = 0.0; mr2.inputs['To Max'].default_value = 0.09
bl_.new(sep.outputs['Y'], mr2.inputs['Value'])
lp_ = bn.new('ShaderNodeLightPath'); mul2 = bn.new('ShaderNodeMath'); mul2.operation = 'MULTIPLY'
bl_.new(mr2.outputs['Result'], mul2.inputs[0]); bl_.new(lp_.outputs['Is Camera Ray'], mul2.inputs[1]); bl_.new(mul2.outputs['Value'], em.inputs['Strength'])
bl_.new(tr.outputs['BSDF'], ad.inputs[0]); bl_.new(em.outputs['Emission'], ad.inputs[1]); bl_.new(ad.outputs['Shader'], bn['Material Output'].inputs['Surface'])
for i, wx in enumerate(WINDOWS):
    L = 7.5
    c = Vector((wx, HALL_Y, 4.2)) + SUN_DIR * (L / 2)
    bm = cube(f'rayon{i}', m_beam, c, (2.9, L, 4.4))
    bm.rotation_mode = 'QUATERNION'; bm.rotation_quaternion = (-SUN_DIR).to_track_quat('Y', 'Z')
    bm.visible_shadow = False; bm.visible_diffuse = False; bm.visible_glossy = False; bm.hide_render = True
# monde : sombre, légère lumière d'ambiance
w = bpy.data.worlds.new('Monde'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.022, 0.03, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.2

# ---------- matériel de muscu ----------
def plate(name, loc, rot, r=0.225, th=0.06, m=m_rubber, hub=True):
    """Disque bumper : profil tourné (Screw) avec moyeu chromé."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=th, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    bevel(o, 0.012, 4)
    md = o.modifiers.new('ws', 'WEIGHTED_NORMAL')
    parts = [o]
    if hub:
        h = cyl(name + ' moyeu', m_chrome, loc, 0.03, th + 0.004, rot); bevel(h, 0.002, 2); parts.append(h)
        h.parent = o; h.location = (0, 0, 0); h.rotation_euler = (0, 0, 0)
        for sgn in (-1, 1):   # anneau lime sur chaque face
            ring = obj(bpy.ops.mesh.primitive_torus_add, name + ' anneau', m_lime_paint, (0, 0, 0), major_radius=r * 0.82, minor_radius=0.004, major_segments=96, minor_segments=8)
            ring.parent = o; ring.location = (0, 0, sgn * th / 2)
    return o

def barbell(name, loc, plates_per_side=2):
    root = bpy.data.objects.new(name, None); root.location = loc; col.objects.link(root)
    def child(o): o.parent = root; return o
    child(cyl(name + ' barre', m_knurl, (0, 0, 0), 0.014, 1.31, (0, math.pi / 2, 0)))
    for s in (-1, 1):
        child(cyl(name + ' manchon', m_chrome, (s * 0.92, 0, 0), 0.025, 0.45, (0, math.pi / 2, 0)))
        child(cyl(name + ' collier', m_steel, (s * 0.67, 0, 0), 0.04, 0.03, (0, math.pi / 2, 0)))
        for k in range(plates_per_side):
            mm = m_rubber if k == 0 else m_lime_rubber
            p = plate(f'{name} disque{s}{k}', (s * (0.73 + k * 0.065), 0, 0), (0, math.pi / 2, 0), r=0.225 if k == 0 else 0.2, m=mm)
            p.parent = root
        child(cyl(name + ' butée', m_steel, (s * (0.75 + plates_per_side * 0.065), 0, 0), 0.035, 0.04, (0, math.pi / 2, 0)))
    return root

def dumbbell(name, loc, r):
    root = bpy.data.objects.new(name, None); root.location = loc; col.objects.link(root)
    h = cyl(name + ' poignée', m_knurl, (0, 0, 0), 0.016, 0.34, (math.pi / 2, 0, 0)); h.parent = root
    for s in (-1, 1):
        hx = cyl(name + ' tête', m_rubber, (0, s * 0.245, 0), r, 0.15, (math.pi / 2, 0, 0), verts=6); bevel(hx, 0.008, 3); hx.parent = root
        for p in hx.data.polygons: p.use_smooth = False
        cap = cyl(name + ' cap', m_chrome, (0, s * 0.322, 0), r * 0.45, 0.008, (math.pi / 2, 0, 0)); cap.parent = root
    return root

# plateforme d'haltérophilie + barre chargée (plan macro)
cube('Plateforme cadre', m_wood, (0, 1.0, 0.025), (3.0, 2.5, 0.05), bev=0.005)
cube('Plateforme caoutchouc G', m_rubber, (-1.0, 1.0, 0.052), (0.9, 2.45, 0.006))
cube('Plateforme caoutchouc D', m_rubber, (1.0, 1.0, 0.052), (0.9, 2.45, 0.006))
BAR = barbell('Barre', (0, 1.0, 0.055 + 0.225))

# rack d'haltères le long du mur du fond
RACK_Y = 5.0
for i, x0 in enumerate((-14.0, -10.2, -6.4)):
    for z, dy in ((0.45, 0.25), (0.95, -0.05)):
        cube(f'rack{i}{z}', m_black_metal, (x0 + 1.6, RACK_Y + dy, z), (3.4, 0.45, 0.04), bev=0.005)
    for xx in (x0, x0 + 3.2):
        cube(f'montant{i}{xx}', m_black_metal, (xx, RACK_Y + 0.1, 0.5), (0.06, 0.06, 1.0))
    for k in range(5):
        r = 0.075 + (i * 5 + k) * 0.0035
        dumbbell(f'haltère{i}{k}b', (x0 + 0.3 + k * 0.66, RACK_Y + 0.25, 0.47 + r), r)
        dumbbell(f'haltère{i}{k}h', (x0 + 0.3 + k * 0.66, RACK_Y - 0.05, 0.97 + r * 0.9), r * 0.85)

# rampe lumineuse au-dessus du rack (éclairage de salle)
rl = bpy.data.lights.new('Rampe rack', 'AREA'); rl.shape = 'RECTANGLE'; rl.size = 11; rl.size_y = 0.6; rl.energy = 380; rl.color = (1, 0.9, 0.78)
rlo = bpy.data.objects.new('Rampe rack', rl); rlo.location = (-9.8, 3.6, 3.0); rlo.rotation_euler = (math.radians(35), 0, 0); col.objects.link(rlo)
cube('Rampe boîtier', m_black_metal, (-9.8, 3.6, 3.08), (11.1, 0.7, 0.08))
# disque qui tombe (plan au ralenti)
DROP = plate('Disque chute', (2.6, -1.4, 0.225), (math.pi / 2, 0, 0.35), m=m_rubber)

# kettlebell héros sur socle
KB_POS = Vector((9.5, 0.8, 0))
cyl('Socle', m_black_metal, (KB_POS.x, KB_POS.y, 0.45), 0.55, 0.9)
glow = obj(bpy.ops.mesh.primitive_torus_add, 'Anneau néon', m_neon, (KB_POS.x, KB_POS.y, 0.905), major_radius=0.52, minor_radius=0.008, major_segments=128, minor_segments=8)
KB = bpy.data.objects.new('Kettlebell', None); KB.location = (KB_POS.x, KB_POS.y, 1.25); col.objects.link(KB)
body = obj(bpy.ops.mesh.primitive_uv_sphere_add, 'KB corps', m_lime_paint, (0, 0, 0), segments=96, ring_count=64, radius=0.17); body.scale = (1, 1, 0.94); body.parent = KB
base = cyl('KB base', m_lime_paint, (0, 0, -0.155), 0.1, 0.02); base.parent = KB
hd = obj(bpy.ops.mesh.primitive_torus_add, 'KB anse', m_lime_paint, (0, 0, 0), (math.pi / 2, 0, 0), major_radius=0.1, minor_radius=0.019, major_segments=96, minor_segments=24)
hd.parent = KB; hd.location = (0, 0, 0.2); hd.scale = (1, 1, 1.0)
kbl = bpy.data.lights.new('KB rim', 'AREA'); kbl.energy = 120; kbl.size = 1.2; kbl.color = (0.8, 1, 0.5)
kblo = bpy.data.objects.new('KB rim', kbl); kblo.location = (KB_POS.x - 1.4, KB_POS.y + 1.6, 2.2); col.objects.link(kblo)
kblo.rotation_euler = (math.radians(-50), math.radians(-30), 0)
kbk = bpy.data.lights.new('KB key', 'AREA'); kbk.energy = 90; kbk.size = 1.5
kbko = bpy.data.objects.new('KB key', kbk); kbko.location = (KB_POS.x + 1.6, KB_POS.y - 1.5, 2.0); col.objects.link(kbko)
kbko.rotation_euler = (math.radians(55), 0, math.radians(45))

# enseigne néon FORGE CLUB sur les briques (tubes = contours des lettres)
fnt = bpy.data.fonts.load(FONT_BLACK)
def neon_text(txt, size, loc, name):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = txt; cu.font = fnt; cu.size = size; cu.align_x = 'CENTER'
    cu.fill_mode = 'NONE'; cu.bevel_depth = 0.014; cu.bevel_resolution = 4; cu.offset = -0.03
    o = bpy.data.objects.new(name, cu); o.location = loc; o.rotation_euler = (math.pi / 2, 0, 0); col.objects.link(o)
    o.data.materials.append(m_neon); return o
SIGN1 = neon_text('FORGE', 1.25, (0, HALL_Y - 0.06, 3.65), 'Néon FORGE')
SIGN2 = neon_text('CLUB', 0.8, (0, HALL_Y - 0.06, 2.75), 'Néon CLUB')
# plaque de fond + lumière du néon sur le mur
nl = bpy.data.lights.new('Lueur néon', 'AREA'); nl.shape = 'RECTANGLE'; nl.size = 4.2; nl.size_y = 2.2; nl.color = (0.62, 1, 0.1); nl.energy = 0
nlo = bpy.data.objects.new('Lueur néon', nl); nlo.location = (0, HALL_Y - 0.5, 3.4); nlo.rotation_euler = (math.radians(-90), 0, 0); col.objects.link(nlo)
NEON_LIGHT = nl
# bande lime au sol
cube('Ligne lime', m_lime_paint, (0, -0.6, 0.002), (2 * HALL_X - 1, 0.08, 0.004))

# ---------- particules (calculées, sans simulation à cuire) ----------
def sphere_mesh(name, r, m):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r)
    for p in bpy.context.active_object.data.polygons: p.use_smooth = True; o = bpy.context.active_object; me = o.data; me.name = name; me.materials.append(m)
    bpy.data.objects.remove(o); return me
dust_me = sphere_mesh('grain', 0.0022, m_dust)
DUST = []
def keyloc(o, f, loc):
    o.location = loc; o.keyframe_insert('location', frame=f)
for i in range(260):                                    # poussière qui flotte dans les rayons
    o = bpy.data.objects.new(f'pous{i}', dust_me); col.objects.link(o); o.visible_shadow = False
    c = Vector((R.uniform(-3, 3) if i < 130 else R.uniform(-15, -5), R.uniform(-1.5, 4.5), R.uniform(0.1, 3.2)))
    if i < 60: c = Vector((R.uniform(0.6, 1.8), R.uniform(0.2, 1.6), R.uniform(0.1, 0.7)))   # devant la barre (macro)
    d = Vector((R.uniform(-0.15, 0.15), R.uniform(-0.1, 0.1), R.uniform(0.02, 0.18)))
    keyloc(o, 1, c); keyloc(o, N, c + d * (N / FPS) * 0.6)
    o.scale = (1, 1, 1) if i >= 60 else (0.6, 0.6, 0.6)
chalk_me = sphere_mesh('magnésie', 0.0028, m_chalk)
IMPACT_F = 246                                          # le disque touche le sol
for i in range(700):                                    # nuage de magnésie à l'impact
    o = bpy.data.objects.new(f'craie{i}', chalk_me); col.objects.link(o); o.visible_shadow = False
    a = R.uniform(0, 2 * math.pi); sp = R.uniform(0.3, 1.6); up = R.uniform(0.2, 1.4)
    o0 = Vector((2.6 + math.cos(a) * 0.2, -1.4 + math.sin(a) * 0.05, 0.02))
    s = R.uniform(0.4, 1.6); o.scale = (s, s, s)
    o.hide_render = True; o.keyframe_insert('hide_render', frame=1)
    o.hide_render = False; o.keyframe_insert('hide_render', frame=IMPACT_F)
    for k in range(0, 61, 3):
        t = k / FPS; drag = (1 - math.exp(-t * 2.2)) / 2.2
        p = o0 + Vector((math.cos(a) * sp * drag * 1.3, math.sin(a) * sp * drag * 0.6, up * drag - 0.15 * t * t))
        p.z = max(0.01, p.z)
        keyloc(o, IMPACT_F + k, p)
        o.scale = Vector((s, s, s)) * max(0.05, 1 - t * 0.35); o.keyframe_insert('scale', frame=IMPACT_F + k)
    o.hide_render = True; o.keyframe_insert('hide_render', frame=IMPACT_F + 62)
    o.location = o0; o.keyframe_insert('location', frame=IMPACT_F - 1)

# nuage de magnésie volumétrique (petit volume local : coût limité au plan de l'impact)
m_smoke = bpy.data.materials.new('Nuage magnésie'); m_smoke.use_nodes = True
sn, sl = m_smoke.node_tree.nodes, m_smoke.node_tree.links; sn.remove(sn['Principled BSDF'])
pv2 = sn.new('ShaderNodeVolumePrincipled'); pv2.inputs['Color'].default_value = (0.95, 0.95, 0.93, 1); pv2.inputs['Anisotropy'].default_value = 0.3
tcs = sn.new('ShaderNodeTexCoord'); nzs = sn.new('ShaderNodeTexNoise'); nzs.inputs['Scale'].default_value = 3.5; nzs.inputs['Detail'].default_value = 6; nzs.inputs['Roughness'].default_value = 0.6
sl.new(tcs.outputs['Object'], nzs.inputs['Vector'])
grd = sn.new('ShaderNodeTexGradient'); grd.gradient_type = 'SPHERICAL'; sl.new(tcs.outputs['Object'], grd.inputs['Vector'])
crs = sn.new('ShaderNodeMapRange'); crs.inputs['From Min'].default_value = 0.45; crs.inputs['From Max'].default_value = 0.75; sl.new(nzs.outputs['Fac'], crs.inputs['Value'])
m1 = sn.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; sl.new(crs.outputs['Result'], m1.inputs[0]); sl.new(grd.outputs['Fac'], m1.inputs[1])
m2 = sn.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = 0.0; sl.new(m1.outputs['Value'], m2.inputs[0]); sl.new(m2.outputs['Value'], pv2.inputs['Density'])
sl.new(pv2.outputs['Volume'], sn['Material Output'].inputs['Volume'])
SMOKE_DENS = m2.inputs[1]
puff = obj(bpy.ops.mesh.primitive_ico_sphere_add, 'Nuage', m_smoke, (2.6, -1.4, 0.12), subdivisions=3, radius=1.0)
for f, sxy, sz, d, zz in ((IMPACT_F - 1, 0.05, 0.03, 0.0, 0.05), (IMPACT_F + 3, 0.35, 0.18, 9.0, 0.12), (IMPACT_F + 18, 0.9, 0.45, 4.0, 0.3), (IMPACT_F + 48, 1.4, 0.75, 1.2, 0.55), (IMPACT_F + 70, 1.7, 0.9, 0.0, 0.7)):
    puff.scale = (sxy, sxy * 0.7, sz); puff.keyframe_insert('scale', frame=f)
    puff.location.z = zz; puff.keyframe_insert('location', frame=f)
    SMOKE_DENS.default_value = d; SMOKE_DENS.keyframe_insert('default_value', frame=f)
puff.hide_render = True; puff.keyframe_insert('hide_render', frame=1)
puff.hide_render = False; puff.keyframe_insert('hide_render', frame=IMPACT_F - 1)
puff.hide_render = True; puff.keyframe_insert('hide_render', frame=IMPACT_F + 71)

# ---------- animation des objets ----------
def k(o, path, f, v, idx=-1):
    setattr(o, path, v) if idx < 0 else getattr(o, path).__setitem__(idx, v)
    o.keyframe_insert(path, frame=f, index=idx)
# disque qui tombe : chute (accélère), impact, petit rebond, oscillation
DROP.location = (2.6, -1.4, 3.6); DROP.keyframe_insert('location', frame=1)
DROP.keyframe_insert('location', frame=224)
DROP.location.z = 0.225; DROP.keyframe_insert('location', frame=IMPACT_F)
DROP.location.z = 0.36; DROP.keyframe_insert('location', frame=IMPACT_F + 7)
DROP.location.z = 0.225; DROP.keyframe_insert('location', frame=IMPACT_F + 13)
DROP.location.z = 0.25; DROP.keyframe_insert('location', frame=IMPACT_F + 17)
DROP.location.z = 0.225; DROP.keyframe_insert('location', frame=IMPACT_F + 20)
for f, rz, rx in ((1, 0.35, 1.5708), (224, 0.35, 1.5708), (IMPACT_F, 0.6, 1.5708), (IMPACT_F + 7, 0.62, 1.48), (IMPACT_F + 13, 0.63, 1.62), (IMPACT_F + 20, 0.63, 1.5708)):
    DROP.rotation_euler = (rx, 0, rz); DROP.keyframe_insert('rotation_euler', frame=f)
# kettlebell : lévite et tourne
for f in range(300, 420, 6):
    t = (f - 300) / FPS
    KB.location.z = 1.2 + 0.03 * math.sin(t * 2.4); KB.keyframe_insert('location', frame=f)
    KB.rotation_euler.z = -0.8 + t * 0.6; KB.keyframe_insert('rotation_euler', frame=f)
# néon : clignote puis s'allume
flick = [(1, 0), (418, 0), (421, 6), (423, 0), (427, 8), (429, 1), (432, 10), (436, 9), (N, 9)]
for f, v in flick:
    NEON_BSDF.inputs['Emission Strength'].default_value = v
    NEON_BSDF.inputs['Emission Strength'].keyframe_insert('default_value', frame=f)
    NEON_LIGHT.energy = v * 16; NEON_LIGHT.keyframe_insert('energy', frame=f)
glow_bsdf = glow.data.materials[0].node_tree.nodes['Principled BSDF']

# ---------- caméra ----------
cam_d = bpy.data.cameras.new('Caméra'); cam_d.sensor_width = 36; cam_d.sensor_fit = 'VERTICAL'
cam = bpy.data.objects.new('Caméra', cam_d); col.objects.link(cam); sc.camera = cam
tgt = bpy.data.objects.new('Cible', None); col.objects.link(tgt)
tc_ = cam.constraints.new('TRACK_TO'); tc_.target = tgt; tc_.track_axis = 'TRACK_NEGATIVE_Z'; tc_.up_axis = 'UP_Y'
cam_d.dof.use_dof = True; cam_d.dof.focus_object = tgt
# (image, position caméra, cible, focale mm, ouverture f/, interpolation)
SHOTS = [
    # 1. macro sur la barre chargée, poussière dans le rayon
    (1,   (1.95, -0.10, 0.34), (1.02, 1.05, 0.27), 50, 2.0, 'BEZIER'),
    (84,  (1.55, 0.25, 0.31),  (1.00, 1.10, 0.27), 50, 2.0, 'BEZIER'),
    # 2. coup de fouet vers la gauche -> travelling le long du rack
    (96,  (-3.4, 2.7, 0.9),    (-5.0, 5.0, 0.75), 35, 2.8, 'BEZIER'),
    (206, (-12.6, 2.7, 1.05),  (-14.2, 5.0, 0.75), 35, 2.8, 'LINEAR'),
    # 3. au ras du sol : le disque tombe au ralenti
    (218, (3.9, -3.4, 0.22),   (2.6, -1.4, 0.32), 32, 2.4, 'BEZIER'),
    (300, (3.6, -3.1, 0.26),   (2.6, -1.4, 0.28), 32, 2.4, 'BEZIER'),
    # 4. fouet vers la droite -> orbite autour de la kettlebell
    (312, (KB_POS.x - 1.3, KB_POS.y - 1.9, 1.45), (KB_POS.x, KB_POS.y, 1.25), 50, 2.8, 'BEZIER'),
    (404, (KB_POS.x + 1.6, KB_POS.y - 1.55, 1.25), (KB_POS.x, KB_POS.y, 1.25), 50, 2.8, 'BEZIER'),
    # 5. grue -> néon, puis recul à travers toute la salle
    (420, (0.9, 3.2, 3.5),     (0.0, HALL_Y, 3.3), 35, 4.0, 'BEZIER'),
    (N,   (0.0, -6.5, 2.0),    (0.0, HALL_Y, 2.9), 26, 8.0, 'BEZIER'),
]
for f, p, l, lens, fs, it in SHOTS:
    cam.location = p; cam.keyframe_insert('location', frame=f)
    tgt.location = l; tgt.keyframe_insert('location', frame=f)
    cam_d.lens = lens; cam_d.keyframe_insert('lens', frame=f)
    cam_d.dof.aperture_fstop = fs; cam_d.dof.keyframe_insert('aperture_fstop', frame=f)
# interpolation : fouets en ease très marqué
def set_interp(idb):
    ad = idb.animation_data
    if not ad or not ad.action: return
    for fc in getattr(ad.action, 'fcurves', []) or []:
        for kp in fc.keyframe_points: kp.interpolation = 'BEZIER'; kp.easing = 'AUTO'
for o in (cam, tgt, cam_d): set_interp(o)

if '--test' in sys.argv: cy.samples = 16
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'forge.blend'))
print('scene ok', len(bpy.data.objects), 'objets')
