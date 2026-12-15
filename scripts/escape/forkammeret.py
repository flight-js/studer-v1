# Forkammeret i Faraoens grav, rendret i Blender (Cycles) som et dukkehus:
# skrått ovenfra, uten tak og uten veggen mot kameraet. Prøve på «2,5D»-
# utseendet for escape room: rommet blir et ferdig bilde, og spillet glir
# mellom stedene i bildet i stedet for å tegne 3D i sanntid.
#
# Stedene står på samme plass som i src/lib/escape/kart.ts (GRAV, rom 1).
# Planen er 360 × 230 enheter; her er 1 enhet 4,5 cm, så rommet blir 8,1 × 3,1 m
# (det ekte forkammeret i KV62 er ca. 7,9 × 3,6 m).
#
# Bare prosedyriske materialer og enkle former – ingen nedlastede ressurser.
#
# Kjør:
#   blender -b --factory-startup -P scripts/escape/forkammeret.py -- --ut <mappe> [--prove]
# Lager forkammeret.png (gjennomsiktig bakgrunn) og forkammeret.json (hvor
# stedene havner i bildet, 0–1 fra øvre venstre hjørne).

import bpy
import json
import math
import os
import sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
UT = args[args.index("--ut") + 1] if "--ut" in args else os.path.abspath("escape-render")
PROVE = "--prove" in args
os.makedirs(UT, exist_ok=True)

S = 0.045  # meter per planenhet


def P(x, y):
    """Planen (kart.ts) til verden: x mot høyre, y innover (nord), z opp."""
    return ((x - 120) * S, -(y - 96) * S)


# Rommet: x 30–210, y 62–130 i planen.
X0, X1 = P(30, 0)[0], P(210, 0)[0]
YF, YB = P(0, 130)[1], P(0, 62)[1]  # foran (mot kameraet) og bak
HOYDE = 2.7
VEGG = 0.6
GULV = 0.4

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---------------------------------------------------------------- materialer


def nytt_materiale(navn):
    m = bpy.data.materials.new(navn)
    try:
        m.use_nodes = True
    except Exception:
        pass
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes.get("Principled BSDF")


def stoy(nodes, links, skala, detalj=6.0, ruhet=0.55, kilde="Object"):
    koord = nodes.new("ShaderNodeTexCoord")
    n = nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = skala
    n.inputs["Detail"].default_value = detalj
    n.inputs["Roughness"].default_value = ruhet
    links.new(koord.outputs[kilde], n.inputs["Vector"])
    return n


def rampe(nodes, links, inn, farger):
    r = nodes.new("ShaderNodeValToRGB")
    el = r.color_ramp.elements
    el[0].position, el[0].color = farger[0][0], (*farger[0][1], 1)
    el[1].position, el[1].color = farger[-1][0], (*farger[-1][1], 1)
    for pos, farge in farger[1:-1]:
        e = el.new(pos)
        e.color = (*farge, 1)
    links.new(inn, r.inputs["Fac"])
    return r


def bump(nodes, links, hoyde, styrke, avstand=0.02, normal=None):
    b = nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = styrke
    b.inputs["Distance"].default_value = avstand
    links.new(hoyde, b.inputs["Height"])
    if normal is not None:
        links.new(normal, b.inputs["Normal"])
    return b


def stein(navn, lys, mork, skala=2.2, ruhet=0.92, bumpstyrke=0.55, stov=None):
    """Hogd kalkstein: flekket farge, grove hoggmerker og litt støv."""
    m, nodes, links, p = nytt_materiale(navn)
    stor = stoy(nodes, links, skala, 8.0, 0.6)
    farge = rampe(nodes, links, stor.outputs["Fac"], [(0.3, mork), (0.7, lys)])
    if stov:
        # Støv samler seg der flatene peker opp.
        geo = nodes.new("ShaderNodeNewGeometry")
        sep = nodes.new("ShaderNodeSeparateXYZ")
        links.new(geo.outputs["Normal"], sep.inputs["Vector"])
        flekk = stoy(nodes, links, 0.9, 3.0, 0.5)
        gang = nodes.new("ShaderNodeMath")
        gang.operation = "MULTIPLY"
        links.new(sep.outputs["Z"], gang.inputs[0])
        links.new(flekk.outputs["Fac"], gang.inputs[1])
        maske = nodes.new("ShaderNodeMapRange")
        maske.inputs["From Min"].default_value = 0.42
        maske.inputs["From Max"].default_value = 0.62
        links.new(gang.outputs["Value"], maske.inputs["Value"])
        bland = nodes.new("ShaderNodeMix")
        bland.data_type = "RGBA"
        links.new(maske.outputs["Result"], bland.inputs["Factor"])
        links.new(farge.outputs["Color"], bland.inputs["A"])
        bland.inputs["B"].default_value = (*stov, 1)
        links.new(bland.outputs["Result"], p.inputs["Base Color"])
    else:
        links.new(farge.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = ruhet
    # Hoggmerker: voronoi-celler gir flate, meislede felt.
    koord = nodes.new("ShaderNodeTexCoord")
    vor = nodes.new("ShaderNodeTexVoronoi")
    vor.feature = "F1"
    vor.inputs["Scale"].default_value = skala * 4.5
    links.new(koord.outputs["Object"], vor.inputs["Vector"])
    fin = stoy(nodes, links, skala * 14, 4.0, 0.5)
    b1 = bump(nodes, links, vor.outputs["Distance"], bumpstyrke * 0.6, 0.03)
    b2 = bump(nodes, links, fin.outputs["Fac"], bumpstyrke * 0.35, 0.01, b1.outputs["Normal"])
    b3 = bump(nodes, links, stor.outputs["Fac"], bumpstyrke, 0.06, b2.outputs["Normal"])
    links.new(b3.outputs["Normal"], p.inputs["Normal"])
    return m


def metall(navn, farge, ruhet=0.28, variasjon=0.12):
    m, nodes, links, p = nytt_materiale(navn)
    p.inputs["Base Color"].default_value = (*farge, 1)
    p.inputs["Metallic"].default_value = 1.0
    # Litt ujevn glans, så gullet ser hamret ut og ikke som plast.
    n = stoy(nodes, links, 18.0, 4.0, 0.5)
    r = nodes.new("ShaderNodeMapRange")
    r.inputs["To Min"].default_value = max(0.05, ruhet - variasjon)
    r.inputs["To Max"].default_value = ruhet + variasjon
    links.new(n.outputs["Fac"], r.inputs["Value"])
    links.new(r.outputs["Result"], p.inputs["Roughness"])
    b = bump(nodes, links, n.outputs["Fac"], 0.08, 0.005)
    links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def flat(navn, farge, ruhet=0.5, coat=0.0, sss=0.0, bumpskala=0.0):
    m, nodes, links, p = nytt_materiale(navn)
    p.inputs["Base Color"].default_value = (*farge, 1)
    p.inputs["Roughness"].default_value = ruhet
    if coat:
        p.inputs["Coat Weight"].default_value = coat
        p.inputs["Coat Roughness"].default_value = 0.15
    if sss:
        p.inputs["Subsurface Weight"].default_value = sss
        p.inputs["Subsurface Radius"].default_value = (0.6, 0.5, 0.4)
    if bumpskala:
        n = stoy(nodes, links, bumpskala, 6.0, 0.6)
        b = bump(nodes, links, n.outputs["Fac"], 0.25, 0.01)
        links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def tre(navn, lys, mork):
    m, nodes, links, p = nytt_materiale(navn)
    koord = nodes.new("ShaderNodeTexCoord")
    skal = nodes.new("ShaderNodeMapping")
    skal.inputs["Scale"].default_value = (1.0, 1.0, 14.0)
    links.new(koord.outputs["Object"], skal.inputs["Vector"])
    n = nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 3.0
    n.inputs["Detail"].default_value = 8.0
    n.inputs["Distortion"].default_value = 2.0
    links.new(skal.outputs["Vector"], n.inputs["Vector"])
    farge = rampe(nodes, links, n.outputs["Fac"], [(0.35, mork), (0.65, lys)])
    links.new(farge.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = 0.6
    b = bump(nodes, links, n.outputs["Fac"], 0.15, 0.004)
    links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def lysende(navn, farge, styrke):
    m, nodes, links, p = nytt_materiale(navn)
    p.inputs["Base Color"].default_value = (0, 0, 0, 1)
    p.inputs["Emission Color"].default_value = (*farge, 1)
    p.inputs["Emission Strength"].default_value = styrke
    return m


def mork_gang(navn):
    m, nodes, links, p = nytt_materiale(navn)
    p.inputs["Base Color"].default_value = (0.004, 0.003, 0.003, 1)
    p.inputs["Roughness"].default_value = 1.0
    return m


KALK = stein("kalkstein", (0.6, 0.47, 0.32), (0.4, 0.29, 0.19), stov=(0.68, 0.57, 0.42))
GULVSTEIN = stein("gulv", (0.5, 0.39, 0.27), (0.32, 0.24, 0.16), skala=1.6, stov=(0.64, 0.53, 0.39))
SNITT = stein("snitt", (0.2, 0.16, 0.13), (0.12, 0.095, 0.08), skala=3.0, bumpstyrke=0.25)
PUSS = stein("puss", (0.74, 0.67, 0.54), (0.62, 0.54, 0.41), skala=4.0, bumpstyrke=0.3)
SEGL = stein("segl", (0.46, 0.38, 0.28), (0.34, 0.27, 0.19), skala=9.0, bumpstyrke=0.6)
GULL = metall("gull", (1.0, 0.74, 0.32))
GULL_MATT = metall("gull_matt", (0.93, 0.66, 0.3), ruhet=0.42)
SORT = flat("sort_harpiks", (0.012, 0.011, 0.01), ruhet=0.32, coat=0.6)
FAJANSE = flat("fajanse", (0.02, 0.2, 0.48), ruhet=0.18, coat=0.8)
KARNEOL = flat("karneol", (0.45, 0.06, 0.03), ruhet=0.2, coat=0.6)
LIN = flat("lin", (0.58, 0.5, 0.38), ruhet=0.95, bumpskala=60.0)
ALABAST = flat("alabast", (0.9, 0.85, 0.74), ruhet=0.35, sss=0.4)
HVITKASSE = flat("hvit_kasse", (0.85, 0.8, 0.7), ruhet=0.6, bumpskala=20.0)
MORKTRE = tre("morkt_tre", (0.32, 0.18, 0.09), (0.16, 0.08, 0.04))
LYSTRE = tre("lyst_tre", (0.55, 0.36, 0.2), (0.34, 0.2, 0.1))
FLAMME = lysende("flamme", (1.0, 0.45, 0.12), 45.0)
GANG = mork_gang("mork_gang")


# ---------------------------------------------------------------- former

samling = scene.collection


def aktivt():
    return bpy.context.view_layer.objects.active


def fest(ob, mat, glatt=True, bevel=0.0, sub=0, forelder=None):
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    if glatt:
        try:
            ob.data.shade_smooth()
        except Exception:
            for p in ob.data.polygons:
                p.use_smooth = True
    if bevel:
        m = ob.modifiers.new("kant", "BEVEL")
        m.width = bevel
        m.segments = 3
        m.limit_method = "ANGLE"
    if sub:
        m = ob.modifiers.new("glatt", "SUBSURF")
        m.levels = sub
        m.render_levels = sub
    if forelder is not None:
        ob.parent = forelder
    return ob


def kasse(navn, sentrum, mal, mat, bevel=0.006, rot=(0, 0, 0), forelder=None, glatt=False, sub=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=sentrum, rotation=rot)
    ob = aktivt()
    ob.name = navn
    ob.scale = mal
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return fest(ob, mat, glatt=glatt, bevel=bevel, sub=sub, forelder=forelder)


def kule(navn, sentrum, r, mat, skala=(1, 1, 1), forelder=None, sub=0):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=sentrum, segments=40, ring_count=20)
    ob = aktivt()
    ob.name = navn
    ob.scale = skala
    return fest(ob, mat, sub=sub, forelder=forelder)


def stav(navn, a, b, r, mat, r2=None, forelder=None, hjorner=28, bevel=0.0):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cone_add(
        vertices=hjorner, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(a + b) / 2
    )
    ob = aktivt()
    ob.name = navn
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return fest(ob, mat, forelder=forelder, bevel=bevel)


def ring(navn, sentrum, stor, liten, mat, rot=(0, 0, 0), forelder=None):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=stor, minor_radius=liten, location=sentrum, rotation=rot, major_segments=64, minor_segments=16
    )
    ob = aktivt()
    ob.name = navn
    return fest(ob, mat, forelder=forelder)


def gruppe(navn, sted, vinkel=0.0):
    e = bpy.data.objects.new(navn, None)
    samling.objects.link(e)
    e.location = sted
    e.rotation_euler = (0, 0, math.radians(vinkel))
    return e


# ---------------------------------------------------------------- rommet


def veggblokk(navn, x0, x1, y0, y1, z0, z1, mat, snitt_topp=True):
    """En vegg- eller gulvblokk. Flatene som er «skåret» (toppen og forsiden mot
    kameraet) får snittfargen, som på en arkitekttegning."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    ob = aktivt()
    ob.name = navn
    ob.scale = (x1 - x0, y1 - y0, z1 - z0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    ob.data.materials.append(SNITT)
    for p in ob.data.polygons:
        c = ob.matrix_world @ p.center
        if (snitt_topp and p.normal.z > 0.9) or (p.normal.y < -0.9 and abs(c.y - YF) < 0.01):
            p.material_index = 1
    m = ob.modifiers.new("kant", "BEVEL")
    m.width = 0.02
    m.segments = 2
    return ob


def hull(vegg, x0, x1, y0, y1, z0, z1):
    """Skjærer en døråpning gjennom en vegg (boolsk), så veggen er hel rundt."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    kutt = aktivt()
    kutt.name = vegg.name + "_kutt"
    kutt.scale = (x1 - x0, y1 - y0, z1 - z0)
    kutt.data.materials.append(KALK)
    kutt.hide_render = True
    kutt.display_type = "WIRE"
    m = vegg.modifiers.new("hull", "BOOLEAN")
    m.operation = "DIFFERENCE"
    m.object = kutt
    try:
        m.material_mode = "TRANSFER"
    except Exception:
        pass
    # Hullet før kantene, så åpningen også får avrundede kanter.
    vegg.modifiers.move(len(vegg.modifiers) - 1, 0)


# Gulv og vegger (bak, venstre, høyre). Taket og frontveggen er tatt bort.
veggblokk("gulv", X0 - VEGG, X1 + VEGG, YF, YB + VEGG, -GULV, 0, GULVSTEIN, snitt_topp=False)
# Bakveggen med inngangen fra trappa (x 57–73 i planen), som er murt igjen.
IX0, IX1 = P(57, 0)[0], P(73, 0)[0]
DORH = 1.95
bak = veggblokk("bakvegg", X0 - VEGG, X1 + VEGG, YB, YB + VEGG, 0, HOYDE, KALK)
hull(bak, IX0, IX1, YB - 0.1, YB + VEGG + 0.1, -0.1, DORH)
veggblokk("venstre_vegg", X0 - VEGG, X0, YF, YB, 0, HOYDE, KALK)
# Høyre vegg med døråpningen inn til gravkammeret (y 86–106), bak vokterstatuene.
DY0, DY1 = P(0, 106)[1], P(0, 86)[1]
hoyre = veggblokk("hoyre_vegg", X1, X1 + VEGG, YF, YB, 0, HOYDE, KALK)
hull(hoyre, X1 - 0.1, X1 + VEGG + 0.1, DY0, DY1, -0.1, DORH)
kasse("gang_morke", (X1 + VEGG - 0.04, (DY0 + DY1) / 2, 1.0), (0.05, DY1 - DY0 + 0.1, 2.0), GANG, bevel=0)

# Den forseglede døra: pusset mur trukket litt inn i åpningen, med segl
# stemplet i pussen og tauet som holdt forseglingen.
DORX = (IX0 + IX1) / 2
INNTRUKKET = 0.12
PF = YB + INNTRUKKET  # framsiden av pussen
kasse("forseglet_mur", (DORX, PF + (VEGG - INNTRUKKET) / 2, DORH / 2), (IX1 - IX0, VEGG - INNTRUKKET, DORH), PUSS, bevel=0.015)
for i, (dx, z) in enumerate([(-0.17, 1.5), (0.13, 1.55), (-0.04, 1.2), (0.19, 1.05), (-0.19, 0.82), (0.06, 0.62)]):
    kule(f"segl_{i}", (DORX + dx, PF, z), 0.065, SEGL, skala=(1.0, 0.12, 1.35))
stav("tau_1", (DORX - 0.3, PF - 0.015, 1.38), (DORX + 0.3, PF - 0.015, 1.34), 0.011, LIN)
stav("tau_2", (DORX - 0.3, PF - 0.015, 0.95), (DORX + 0.3, PF - 0.015, 0.99), 0.011, LIN)



# ---------------------------------------------------------------- fakler


def fakkel(navn, x, y, vendt):
    """Fakkel på veggen. vendt: retningen ut fra veggen (x, y)."""
    vx, vy = vendt
    z = 1.85
    stav(f"{navn}_holder", (x, y, z - 0.25), (x + vx * 0.16, y + vy * 0.16, z), 0.02, MORKTRE)
    stav(f"{navn}_skaft", (x + vx * 0.16, y + vy * 0.16, z - 0.15), (x + vx * 0.16, y + vy * 0.16, z + 0.12), 0.03, MORKTRE, 0.035)
    kule(f"{navn}_flamme", (x + vx * 0.16, y + vy * 0.16, z + 0.2), 0.05, FLAMME, skala=(1, 1, 2.0))
    lys = bpy.data.lights.new(f"{navn}_lys", "POINT")
    lys.energy = 160
    lys.color = (1.0, 0.56, 0.24)
    lys.shadow_soft_size = 0.06
    ob = bpy.data.objects.new(f"{navn}_lys", lys)
    ob.location = (x + vx * 0.2, y + vy * 0.2, z + 0.22)
    samling.objects.link(ob)


fakkel("fakkel_dor", IX1 + 0.35, YB, (0, -1))
fakkel("fakkel_vokter", X1, DY1 + 0.75, (-1, 0))
fakkel("fakkel_venstre", X0, -0.2, (1, 0))


# ---------------------------------------------------------------- løvesenga

bx, by = P(92, 116)
seng = gruppe("lovesenga", (bx, by, 0))
L = 1.75
for side, sy in (("v", -0.31), ("h", 0.31)):
    # Kroppen: en lang, smal ramme med bein og poter.
    kasse(f"seng_kropp_{side}", (0.0, sy, 0.66), (L, 0.05, 0.14), GULL, forelder=seng, glatt=True, sub=1)
    for bxi in (-0.7, 0.62):
        stav(f"seng_bein_{side}{bxi}", (bxi, sy, 0.08), (bxi, sy, 0.62), 0.045, GULL, 0.035, forelder=seng)
        kule(f"seng_pote_{side}{bxi}", (bxi + 0.03, sy, 0.05), 0.06, GULL, skala=(1.4, 0.9, 0.6), forelder=seng)
    # Hals og hode med manke ved hodeenden.
    stav(f"seng_hals_{side}", (0.8, sy, 0.66), (0.92, sy, 1.02), 0.07, GULL, 0.06, forelder=seng)
    kule(f"seng_manke_{side}", (0.93, sy, 1.06), 0.13, GULL_MATT, skala=(0.8, 1.0, 1.1), forelder=seng, sub=1)
    kule(f"seng_hode_{side}", (1.0, sy, 1.08), 0.1, GULL, skala=(1.15, 0.85, 0.95), forelder=seng)
    kule(f"seng_snute_{side}", (1.1, sy, 1.04), 0.055, GULL, skala=(1.1, 0.9, 0.8), forelder=seng)
    for oy in (-0.05, 0.05):
        stav(f"seng_ore_{side}{oy}", (0.97, sy + oy, 1.15), (0.95, sy + oy * 1.3, 1.22), 0.03, GULL, 0.005, forelder=seng)
    for oy in (-0.045, 0.045):
        kule(f"seng_oye_{side}{oy}", (1.08, sy + oy, 1.11), 0.016, FAJANSE, forelder=seng)
    # Halen ved fotenden.
    stav(f"seng_hale_{side}", (-0.86, sy, 0.68), (-0.95, sy, 0.98), 0.018, GULL, 0.012, forelder=seng)
    kule(f"seng_dusk_{side}", (-0.955, sy, 1.0), 0.03, GULL_MATT, forelder=seng)
# Liggeflata og fotbrettet.
kasse("seng_flate", (-0.02, 0, 0.71), (L - 0.1, 0.58, 0.04), LIN, forelder=seng, glatt=True)
kasse("seng_fotbrett", (-0.86, 0, 0.9), (0.04, 0.6, 0.42), GULL, forelder=seng)
kasse("seng_fotbrett_innlegg", (-0.835, 0, 0.92), (0.01, 0.46, 0.28), FAJANSE, forelder=seng)
# Matkassene under senga (eggformede, hvite).
for i, (kx, ky) in enumerate([(-0.45, -0.12), (-0.1, 0.1), (0.25, -0.08), (0.5, 0.12)]):
    kule(f"matkasse_{i}", (kx, ky, 0.13), 0.13, HVITKASSE, skala=(1.3, 1.0, 0.95), forelder=seng)


# ---------------------------------------------------------------- gulltronen

tx, ty = P(126, 82)
trone = gruppe("gulltronen", (tx, ty, 0))
kasse("trone_sete", (0, 0, 0.47), (0.54, 0.5, 0.06), GULL, forelder=trone)
for lx in (-0.23, 0.23):
    for ly in (-0.21, 0.21):
        stav(f"trone_bein_{lx}{ly}", (lx, ly, 0.06), (lx, ly, 0.45), 0.032, GULL, 0.026, forelder=trone)
        kule(f"trone_pote_{lx}{ly}", (lx, ly - 0.02, 0.04), 0.045, GULL, skala=(0.9, 1.4, 0.6), forelder=trone)
kasse("trone_rygg", (0, 0.24, 0.92), (0.54, 0.05, 0.86), GULL, forelder=trone)
kasse("trone_bilde", (0, 0.212, 0.9), (0.42, 0.012, 0.6), FAJANSE, forelder=trone)
stav("trone_sol", (0, 0.2, 1.08), (0, 0.205, 1.08), 0.07, GULL, forelder=trone)
for i, z in enumerate((0.7, 0.78, 0.86)):
    kasse(f"trone_stripe_{i}", (0, 0.205, z), (0.36, 0.006, 0.018), GULL_MATT, forelder=trone)
for side, sx in (("v", -0.27), ("h", 0.27)):
    kasse(f"trone_arm_{side}", (sx, 0.0, 0.66), (0.05, 0.48, 0.32), GULL, forelder=trone)
    kasse(f"trone_arm_innlegg_{side}", (sx + (0.026 if sx > 0 else -0.026), 0.0, 0.66), (0.006, 0.38, 0.2), KARNEOL, forelder=trone)
kasse("trone_fotskammel", (0, -0.45, 0.06), (0.46, 0.24, 0.12), MORKTRE, forelder=trone)
kasse("trone_fotskammel_innlegg", (0, -0.45, 0.123), (0.38, 0.17, 0.006), FAJANSE, forelder=trone)


# ---------------------------------------------------------------- stridsvogna

vx, vy = P(160, 116)
vogn = gruppe("stridsvogna", (vx, vy, 0), vinkel=180)
R = 0.44
for side, sy in (("v", -0.56), ("h", 0.56)):
    ring(f"vogn_felg_{side}", (0, sy, R), R, 0.032, MORKTRE, rot=(math.pi / 2, 0, 0), forelder=vogn)
    stav(f"vogn_nav_{side}", (0, sy - 0.09, R), (0, sy + 0.09, R), 0.055, GULL, forelder=vogn)
    for k in range(6):
        a = k * math.pi / 3
        stav(
            f"vogn_eik_{side}{k}",
            (0, sy, R),
            (math.cos(a) * (R - 0.02), sy, R + math.sin(a) * (R - 0.02)),
            0.014,
            GULL_MATT,
            forelder=vogn,
        )
stav("vogn_aksel", (0, -0.66, R), (0, 0.66, R), 0.025, MORKTRE, forelder=vogn)
# Kassen: gulv, buet front og sider i gull.
kasse("vogn_gulv", (0.18, 0, 0.56), (0.48, 0.9, 0.04), LYSTRE, forelder=vogn)
kasse("vogn_front", (0.42, 0, 0.8), (0.04, 0.9, 0.5), GULL, forelder=vogn, glatt=True, sub=1)
for side, sy in (("v", -0.45), ("h", 0.45)):
    kasse(f"vogn_side_{side}", (0.25, sy, 0.74), (0.34, 0.035, 0.36), GULL, forelder=vogn, glatt=True, sub=1)
kasse("vogn_front_innlegg", (0.445, 0, 0.82), (0.008, 0.66, 0.26), KARNEOL, forelder=vogn)
stav("vogn_skjaker", (0.42, 0, 0.56), (1.45, 0, 0.92), 0.035, MORKTRE, forelder=vogn)
stav("vogn_aak", (1.42, -0.42, 0.93), (1.42, 0.42, 0.93), 0.03, GULL, forelder=vogn)


# ---------------------------------------------------------------- vokterstatuene


def vokter(navn, x, y, vinkel):
    g = gruppe(navn, (x, y, 0), vinkel)
    kasse(f"{navn}_sokkel", (0.05, 0, 0.07), (0.62, 0.34, 0.14), SORT, forelder=g)
    # Venstre fot fram, som i et skritt.
    for side, fx, fy in (("v", 0.16, 0.07), ("h", -0.08, -0.07)):
        stav(f"{navn}_legg_{side}", (fx, fy, 0.16), (fx * 0.35, fy, 0.86), 0.06, SORT, 0.075, forelder=g)
        kasse(f"{navn}_sandal_{side}", (fx + 0.05, fy, 0.165), (0.24, 0.09, 0.03), GULL, forelder=g)
    stav(f"{navn}_skjort", (0, 0, 0.84), (0, 0, 1.12), 0.2, GULL, 0.15, forelder=g)
    kasse(f"{navn}_forkle", (0.15, 0, 0.94), (0.03, 0.14, 0.24), GULL_MATT, forelder=g)
    kule(f"{navn}_bryst", (0, 0, 1.3), 0.17, SORT, skala=(0.72, 1.05, 1.15), forelder=g, sub=1)
    ring(f"{navn}_krage", (0, 0, 1.44), 0.12, 0.035, GULL, forelder=g)
    kule(f"{navn}_hode", (0.01, 0, 1.6), 0.09, SORT, skala=(1.0, 0.9, 1.1), forelder=g)
    # Nemes-hodeplagget i gull med to flapper ned på brystet.
    kule(f"{navn}_nemes", (-0.015, 0, 1.64), 0.115, GULL, skala=(1.0, 1.1, 0.95), forelder=g)
    for fy in (-0.1, 0.1):
        kasse(f"{navn}_flapp_{fy}", (0.03, fy, 1.45), (0.05, 0.06, 0.24), GULL, forelder=g)
    kule(f"{navn}_ansikt", (0.07, 0, 1.59), 0.06, SORT, skala=(0.7, 0.9, 1.15), forelder=g)
    # Armer: den ene holder staven, den andre henger med en kølle.
    stav(f"{navn}_arm_stav", (0.0, 0.17, 1.38), (0.2, 0.2, 1.15), 0.04, SORT, 0.035, forelder=g)
    stav(f"{navn}_arm_kolle", (0.0, -0.17, 1.38), (0.03, -0.19, 0.98), 0.04, SORT, 0.035, forelder=g)
    stav(f"{navn}_kolle", (0.03, -0.19, 1.0), (0.12, -0.19, 0.78), 0.018, GULL, 0.03, forelder=g)
    stav(f"{navn}_stav", (0.24, 0.2, 0.16), (0.24, 0.2, 1.82), 0.017, GULL, forelder=g)
    kule(f"{navn}_stavtopp", (0.24, 0.2, 1.84), 0.035, GULL, forelder=g)
    return g


sx = X1 - 0.38
vokter("vokter_nord", sx, DY1 + 0.32, 200)
vokter("vokter_sor", sx, DY0 - 0.32, 160)


# ---------------------------------------------------------------- annet gods

# Skrin langs bakveggen.
for i, (kx, kb, kh) in enumerate([(1.25, 0.52, 0.42), (1.85, 0.44, 0.36), (2.4, 0.5, 0.48)]):
    k = gruppe(f"skrin_{i}", (kx, YB - 0.3, 0), vinkel=(-4, 3, -2)[i])
    kasse(f"skrin_{i}_kropp", (0, 0, kh / 2), (kb, 0.36, kh), MORKTRE, forelder=k)
    kasse(f"skrin_{i}_lokk", (0, 0, kh + 0.03), (kb + 0.04, 0.4, 0.06), MORKTRE, forelder=k)
    kasse(f"skrin_{i}_list", (0, -0.181, kh * 0.55), (kb * 0.8, 0.006, kh * 0.5), FAJANSE, forelder=k)
    kasse(f"skrin_{i}_ramme", (0, -0.183, kh * 0.55), (kb * 0.86, 0.004, kh * 0.58), GULL_MATT, forelder=k)

# Alabastkar langs venstre vegg.
for i, (ky, hoy) in enumerate([(-0.75, 0.42), (-0.3, 0.55), (0.25, 0.38), (0.7, 0.5)]):
    x = X0 + 0.32 + (0.08 if i % 2 else 0)
    kule(f"kar_{i}", (x, ky, hoy * 0.45), hoy * 0.32, ALABAST, skala=(1, 1, 1.4))
    stav(f"kar_hals_{i}", (x, ky, hoy * 0.78), (x, ky, hoy * 1.02), hoy * 0.1, ALABAST, hoy * 0.13)
    ring(f"kar_kant_{i}", (x, ky, hoy * 1.02), hoy * 0.13, 0.012, ALABAST)

# Kurver ved døra ut til sidekammeret (foran til venstre).
for i, (kx, ky) in enumerate([(-3.05, -1.15), (-2.7, -1.25)]):
    stav(f"kurv_{i}", (kx, ky, 0), (kx, ky, 0.22), 0.16, LYSTRE, 0.19)


# ---------------------------------------------------------------- lys og kamera

verden = bpy.data.worlds.new("verden")
scene.world = verden
try:
    verden.use_nodes = True
except Exception:
    pass
bg = verden.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (0.03, 0.035, 0.06, 1)
bg.inputs["Strength"].default_value = 0.25

# Mykt lys ovenfra, så rommet leses selv der faklene ikke når.
topp = bpy.data.lights.new("topplys", "AREA")
topp.shape = "RECTANGLE"
topp.size, topp.size_y = 7.0, 2.6
topp.energy = 300
topp.color = (1.0, 0.86, 0.68)
ob = bpy.data.objects.new("topplys", topp)
ob.location = (0.3, 0.2, 5.2)
samling.objects.link(ob)

# Kjølig fyll fra kamerasiden (natta utenfor), svakt.
fyll = bpy.data.lights.new("fyll", "AREA")
fyll.size = 6.0
fyll.energy = 110
fyll.color = (0.78, 0.82, 1.0)
ob = bpy.data.objects.new("fyll", fyll)
ob.location = (-1.0, -7.0, 4.5)
ob.rotation_euler = (math.radians(55), 0, 0)
samling.objects.link(ob)

# Varmt lys mot bakveggen ovenfra og forfra, så den forseglede døra synes.
vegglys = bpy.data.lights.new("vegglys", "AREA")
vegglys.shape = "RECTANGLE"
vegglys.size, vegglys.size_y = 7.5, 1.2
vegglys.energy = 260
vegglys.color = (1.0, 0.76, 0.5)
ob = bpy.data.objects.new("vegglys", vegglys)
ob.location = (0.0, -1.6, 4.4)
ob.rotation_mode = "QUATERNION"
ob.rotation_quaternion = (Vector((0.0, YB, 1.1)) - Vector(ob.location)).to_track_quat("-Z", "Y")
samling.objects.link(ob)

kam = bpy.data.cameras.new("kamera")
kam.lens = 36
kam.sensor_width = 36
kam.dof.use_dof = True
kam.dof.aperture_fstop = 9.0
kamera = bpy.data.objects.new("kamera", kam)
samling.objects.link(kamera)
mal = Vector((0.05, 0.1, 0.45))
kamera.location = (0.05, -6.9, 7.7)
retning = mal - kamera.location
kamera.rotation_mode = "QUATERNION"
kamera.rotation_quaternion = retning.to_track_quat("-Z", "Y")
kam.dof.focus_distance = retning.length
kam.shift_y = 0.06  # rommet midt i bildet
scene.camera = kamera

# Lysene skal lyse, ikke synes: kameraet står over takplatene og ville ellers
# sett baksiden av dem som svarte flater.
for o in scene.objects:
    if o.type == "LIGHT":
        o.visible_camera = False


# ---------------------------------------------------------------- rendring

scene.render.engine = "CYCLES"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for typ in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = typ
            prefs.get_devices()
            enheter = [d for d in prefs.devices if d.type == typ]
            if enheter:
                for d in prefs.devices:
                    d.use = d.type == typ
                scene.cycles.device = "GPU"
                print("Rendrer med", typ, [d.name for d in enheter])
                break
        except Exception as e:
            print("Ingen", typ, e)
except Exception as e:
    print("Fant ikke Cycles-innstillingene:", e)

scene.cycles.samples = 48 if PROVE else 256
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 8
scene.render.film_transparent = True
scene.render.resolution_x = 2400
scene.render.resolution_y = 1534  # samme forhold som planen (360 × 230)
scene.render.resolution_percentage = 40 if PROVE else 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"
for look in ("AgX - Medium High Contrast", "Medium High Contrast"):
    try:
        scene.view_settings.look = look
        break
    except Exception:
        pass

navn = "forkammeret-prove" if PROVE else "forkammeret"
scene.render.filepath = os.path.join(UT, navn + ".png")

# Hvor stedene havner i bildet (til markørene i spillet).
punkter = {
    1: (DORX, PF, 1.0),
    2: (bx, by, 0.85),
    3: (tx, ty, 0.85),
    4: (vx, vy, 0.75),
    5: (sx - 0.1, 0.0, 1.0),
}
bpy.context.view_layer.update()  # ellers er kameraets matrise ikke oppdatert ennå
steder = {}
for plass, p in punkter.items():
    v = world_to_camera_view(scene, kamera, Vector(p))
    steder[plass] = {"x": round(v.x, 4), "y": round(1 - v.y, 4)}
with open(os.path.join(UT, navn + ".json"), "w", encoding="utf-8") as f:
    json.dump({"bredde": 2400, "hoyde": 1534, "steder": steder}, f, indent=2)

bpy.ops.render.render(write_still=True)
print("Ferdig:", scene.render.filepath)
