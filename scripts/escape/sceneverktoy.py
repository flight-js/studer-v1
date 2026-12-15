"""Felles sceneverktøy for forhåndsrendrede kart. Alle mål i meter."""
import json
import math
from pathlib import Path
from math import sin, cos, pi, tau
import bpy
from overflater import overflate
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
samling = scene.collection
null = (0, 0, 0)


def objekt(navn, data, pos, mor=None, rot=null):
    o = bpy.data.objects.new(navn, data)
    samling.objects.link(o)
    o.parent = mor
    o.location = pos
    o.rotation_euler = rot
    return o


def gruppe(navn, pos, vinkel=0, mor=None):
    return objekt(navn, None, pos, mor, (0, 0, vinkel))


def stoff(navn, lys, mork=None, metall=0, ru=.6, skala=5, dyp=.0006, korn=170, glod=0):
    """To skalaer for slitasje i ekte rommål. Grove flak og små porer."""
    m = bpy.data.materials.new(navn)
    if not m.node_tree:
        m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*lys, 1)
    b.inputs["Metallic"].default_value = metall
    b.inputs["Roughness"].default_value = ru
    if glod:
        b.inputs["Emission Color"].default_value = (*lys, 1)
        b.inputs["Emission Strength"].default_value = glod
    if not mork:
        return m
    koord = n.new("ShaderNodeTexCoord").outputs["Object"]

    def stoy(s, detalj):
        t = n.new("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = s
        t.inputs["Detail"].default_value = detalj
        t.inputs["Roughness"].default_value = .68
        l.new(koord, t.inputs[0])
        return t.outputs["Fac"]

    grov, fin = stoy(skala, 6), stoy(korn, 3)
    grov, fin, ruhet = overflate(m, navn, lys, mork, metall, ru, koord, grov, fin)
    variasjon = n.new("ShaderNodeMapRange")
    variasjon.inputs["From Min"].default_value = .25
    variasjon.inputs["From Max"].default_value = .75
    variasjon.inputs["To Min"].default_value = min(1, ru + .15)
    variasjon.inputs["To Max"].default_value = max(.08, ru - .09)
    l.new(ruhet, variasjon.inputs[0])
    l.new(variasjon.outputs[0], b.inputs["Roughness"])
    normal = None
    for kilde, dist in [(grov, dyp), (fin, min(.002, dyp * .27))]:
        bult = n.new("ShaderNodeBump")
        bult.inputs["Strength"].default_value = .46
        bult.inputs["Distance"].default_value = dist
        l.new(kilde, bult.inputs["Height"])
        if normal:
            l.new(normal, bult.inputs["Normal"])
        normal = bult.outputs[0]
    l.new(normal, b.inputs["Normal"])
    return m


def nett(navn, punkter, flater, mat, mor=None, pos=null, rot=null, glatt=False, kant=0, sub=0):
    data = bpy.data.meshes.new(navn)
    data.from_pydata(punkter, [], flater)
    data.materials.append(mat)
    if glatt:
        data.polygons.foreach_set("use_smooth", [True] * len(flater))
    o = objekt(navn, data, pos, mor, rot)
    if kant:
        b = o.modifiers.new("Slitt kant", "BEVEL")
        b.width, b.segments, b.harden_normals = kant, 3, True
    if sub:
        s = o.modifiers.new("Myk form", "SUBSURF")
        s.render_levels = s.levels = sub
    return o


def boks(mor, p, mal, m, k=.004, rot=null):
    a, b, c = [v/2 for v in mal]
    v = [(x, y, z) for z in (-c, c) for x, y in [(-a,-b),(a,-b),(a,b),(-a,b)]]
    f = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return nett(m.name, v, f, m, mor, p, rot, kant=k)


def profil(mor, p, rader, m, n=24, sub=1, rot=null, form=1):
    """Horisontale snitt med høyde, radier og evt. flyttet midtpunkt."""
    v, f = [], []
    def fortegn(x):
        return math.copysign(abs(x)**form, x)
    for i, rad in enumerate(rader):
        z, a, *resten = rad
        b, x, y = (resten + [a,0,0][len(resten):])
        for j in range(n):
            t = tau*j/n
            v.append((x+a*fortegn(cos(t)), y+b*fortegn(sin(t)), z))
            if i:
                u, w = (i-1)*n+j, (i-1)*n+(j+1)%n
                f.append((u,w,w+n,u+n))
    f += [tuple(reversed(range(n))), tuple(range(len(v)-n,len(v)))]
    return nett(m.name, v, f, m, mor, p, rot, True, sub=sub)


def oval(mor, p, r, m, rot=null, n=16):
    x,y,z = r
    return profil(mor, p, [(z*sin(t), x*cos(t), y*cos(t)) for t in
                    [pi*(i/10-.5)*.999 for i in range(11)]], m, n, 0, rot)


def linje(mor, punkter, r, m, lukket=False, myk=False, bredder=None):
    d = bpy.data.curves.new(m.name, "CURVE")
    d.dimensions = "3D"
    d.resolution_u = 6
    d.bevel_depth, d.bevel_resolution, d.use_fill_caps = r, 2, True
    d.materials.append(m)
    s = d.splines.new("BEZIER" if myk else "POLY")
    pts = s.bezier_points if myk else s.points
    pts.add(len(punkter)-1)
    for i, (pt, p) in enumerate(zip(pts, punkter)):
        if myk:
            pt.co = p
            pt.handle_left_type = pt.handle_right_type = "AUTO"
        else:
            pt.co = (*p, 1)
        if bredder:
            pt.radius = bredder[i]
    s.use_cyclic_u = lukket
    return objekt(m.name, d, null, mor)


def stav(mor, a, b, r, m, r2=None, n=18):
    retning = Vector(b) - Vector(a)
    o = profil(mor, a, [(0,r),(retning.length, r2 if r2 is not None else r)],m,n,0)
    o.rotation_euler = retning.to_track_quat("Z", "Y").to_euler()
    return o


def ring(mor, p, a, b, r, m, rot=null, n=40):
    o = linje(mor, [(a*cos(tau*i/n), b*sin(tau*i/n), 0) for i in range(n)],r,m,True)
    o.location, o.rotation_euler = p, rot
    return o


def innlegg(mor, punkter, y, m, kant=None, r=.002):
    """Innlegg i xz-planet, med en tynn metalltråd rundt."""
    v = [(x,y,z) for x,z in punkter]
    nett(m.name, v, [tuple(range(len(v)))], m, mor)
    if kant:
        linje(mor, v, r, kant, True)


def lys(p, effekt, farge, str, mal=None, bredde=None):
    d = bpy.data.lights.new("Lys", "AREA" if mal else "POINT")
    d.energy, d.color = effekt, farge
    o = objekt("Lys",d,p)
    o.visible_camera = False
    if mal:
        d.shape, d.size, d.size_y = "RECTANGLE", str, bredde or str
        o.rotation_euler = (Vector(mal)-Vector(p)).to_track_quat("-Z","Y").to_euler()
    else:
        d.shadow_soft_size = str
    return o


def sett_opp():
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for typ in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = typ
            prefs.get_devices()
            if any(d.type == typ for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == typ
                scene.cycles.device = "GPU"
                if typ == "OPTIX":
                    scene.cycles.denoiser = "OPTIX"
                print("Cycles", typ, flush=True)
                break
        except (TypeError, RuntimeError):
            continue
    scene.render.use_persistent_data = True
    scene.cycles.seed = 62
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.sample_clamp_indirect = 4
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.compression = 12
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.world = bpy.data.worlds.new("Natt")
    scene.world.color = (.08,.09,.14)
    scene.camera = objekt("Kamera",bpy.data.cameras.new("Kamera"),null)


def bilde(ut, navn, fra, til, linse, steder, dorer, ramme, prove=False, bredde=1920, fokus=0, kvalitet=None):
    o = scene.camera
    o.location = fra
    o.rotation_euler = (Vector(til)-Vector(fra)).to_track_quat("-Z","Y").to_euler()
    o.data.lens = linse
    o.data.dof.use_dof = bool(fokus)
    if fokus:
        o.data.dof.focus_distance = (Vector(til)-Vector(fra)).length
        o.data.dof.aperture_fstop = fokus
    w = round(bredde*.4) if prove else bredde
    h = 2*round(w*23/72)
    scene.render.resolution_x, scene.render.resolution_y = w,h
    scene.cycles.samples = 16 if prove else kvalitet or (80 if bredde < 1900 else 128)
    scene.cycles.adaptive_threshold = .095 if prove else .048 if kvalitet else (.029 if bredde < 1900 else .021)
    bpy.context.view_layer.update()

    def proj(p):
        v = world_to_camera_view(scene,o,Vector(p))
        return dict(x=round(v.x,5),y=round(1-v.y,5))

    def synlige(liste):
        punkter = {i:proj(p) for i,p in liste.items()}
        return {i:v for i,v in punkter.items() if all(0 <= a <= 1 for a in v.values())}

    data = dict(bredde=w,hoyde=h,steder=synlige(steder),dorer=synlige(dorer))
    if ramme:
        data["rom"] = {i:[proj(p) for p in hjorner] for i,hjorner in ramme.items()}
    sti = Path(ut).resolve()
    sti.mkdir(parents=True,exist_ok=True)
    scene.render.filepath = str(sti/(navn+".png"))
    print("Tegner", navn, w,h,flush=True)
    bpy.ops.render.render(write_still=True)
    (sti/(navn+".json")).write_text(json.dumps(data,indent=2),encoding="utf-8")
