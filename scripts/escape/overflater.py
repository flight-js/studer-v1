"""Overflater i lokale meter. All variasjon er deterministisk ved rendring."""


def overflate(m, navn, lys, mork, metall, ru, pos, grov, fin):
    n, koble = m.node_tree.nodes, m.node_tree.links.new
    bsdf = n.get("Principled BSDF")

    def vektor(op, a, verdi):
        node = n.new("ShaderNodeVectorMath")
        node.operation = op
        koble(a, node.inputs[0])
        if isinstance(verdi, tuple):
            node.inputs[1].default_value = verdi
        else:
            koble(verdi, node.inputs[1])
        return node.outputs[0]

    def stoy(p, skala, detalj=3, vri=0):
        node = n.new("ShaderNodeTexNoise")
        koble(p, node.inputs["Vector"])
        node.inputs["Scale"].default_value = skala
        node.inputs["Detail"].default_value = detalj
        node.inputs["Distortion"].default_value = vri
        return node.outputs["Fac"]

    def farge(faktor, *stopp):
        node = n.new("ShaderNodeValToRGB")
        koble(faktor, node.inputs[0])
        ramp = node.color_ramp
        for i, (t, f) in enumerate(stopp):
            e = ramp.elements[i] if i < 2 else ramp.elements.new(t)
            e.position = t
            e.color = (*f, 1)
        return node.outputs[0]

    def miks(a, b, styrke, type="MIX"):
        node = n.new("ShaderNodeMixRGB")
        node.blend_type = type
        for i, v in enumerate((styrke, a, b)):
            if isinstance(v, (float, tuple)):
                node.inputs[i].default_value = (*v, 1) if i else v
            else:
                koble(v, node.inputs[i])
        return node.outputs[0]

    def tone(f, k):
        return tuple(min(1, c*k) for c in f)

    # Forskyv materialet individuelt på delene i samme møbel.
    tilfeldig = n.new("ShaderNodeObjectInfo").outputs["Random"]
    p = vektor("ADD", pos, tilfeldig)
    ruhet = grov
    if navn in ("Valnøtt", "Mørk eik", "Eik", "Seder", "Ibenholt", "Panel", "Trestamme"):
        # Treet skjæres langs x på bordplater og langs z på panel og dreide deler.
        vertikal = navn in ("Panel", "Trestamme", "Ibenholt")
        langs = (.93, 1.2, .074) if vertikal else (.071, 1, 1.31)
        fiber = vektor("MULTIPLY", p, langs)
        bølge = stoy(p, 2.4, 3, .26)
        fiber = vektor("ADD", fiber, vektor("MULTIPLY", bølge, (.078, .06, .078)))
        ved = stoy(fiber, 15, 3, .26)
        porer = stoy(fiber, 132, 2)
        basis = farge(ved, (.22,tone(mork,.58)), (.77,lys), (.37,mork),
                      (.48,tone(lys,.87)), (.52,tone(lys,.68)), (.55,tone(mork,.86)), (.576,tone(lys,.86)))
        basis = miks(basis, farge(porer, (.28,(.27,.16,.09)), (.64,(1,.93,.85))), .48, "MULTIPLY")
        basis = miks(basis, tilfeldig, .21, "MULTIPLY")
        ruhet, grov, fin = ved, ved, porer
        bsdf.inputs["Coat Weight"].default_value = .22 if navn != "Panel" else .09
        bsdf.inputs["Coat Roughness"].default_value = .31
    elif navn in ("Carrara", "Marmor", "Grønn marmor", "Sort marmor", "Kvartsitt", "Kalsitt"):
        # Smale årer med en diffus overgang til steinen.
        felt = vektor("MULTIPLY", p, (1.4, .74, 1.06))
        s = stoy(felt, 3.1, 6, .47)
        lyst = navn not in ("Sort marmor", "Grønn marmor")
        åre = (.126,.087,.07) if lyst else (.66,.595,.446)
        kant = tone(mork,.91) if lyst else tone(lys,1.55)
        basis = farge(s, (.19,mork), (.85,lys), (.343,lys), (.407,kant),
                      (.417,åre), (.424,kant), (.447,lys), (.589,tone(lys,.93)),
                      (.645,kant), (.652,åre), (.658,kant), (.673,lys))
        basis = miks(lys, basis, .51 if lyst else .23)
        bsdf.inputs["Coat Weight"].default_value = .19
        bsdf.inputs["Coat Roughness"].default_value = .25
        grov = s
    elif navn in ("Lin", "Fløyel", "Silke", "Ull", "Lerret", "Plomme", "Rutet", "Filt"):
        # Kryssende renning og innslag. En lav glans på fibrene fanger sidelyset.
        tråd = []
        for retning in ("X", "DIAGONAL"):
            node = n.new("ShaderNodeTexWave")
            node.bands_direction = retning
            node.inputs["Scale"].default_value = 96 if retning=="X" else 116
            node.inputs["Distortion"].default_value = 1.43
            koble(p, node.inputs[0])
            tråd.append(node.outputs[0])
        fin = miks(*tråd, .67, "MULTIPLY")
        basis = miks(farge(grov,(.23,mork),(.73,lys)), fin, .19, "MULTIPLY")
        bsdf.inputs["Sheen Weight"].default_value = .31
        bsdf.inputs["Sheen Roughness"].default_value = .52
    elif metall > .6:
        børstet = stoy(vektor("MULTIPLY",p,(.076,.13,1)), 323, 2)
        riper = farge(børstet, (.21,(.09,)*3), (.44,(.92,)*3), (.89,(1,)*3))
        basis = miks(farge(grov,(.23,mork),(.74,lys)), riper, .5, "MULTIPLY")
        ruhet = miks(grov,børstet,.59)
        fin = børstet
        if navn == "Bladgull":
            # Små brudd i bladgullet lar den mørkere grunningen skinne gjennom.
            flak = stoy(p, 47, 5, .32)
            slitasje = farge(flak, (.245,(1,)*3), (.329,(0,)*3))
            basis = miks(basis, (.205,.068,.017), slitasje)
            ruhet = miks(ruhet, (.97,)*3, slitasje)
            fin = miks(fin, flak, .57)
    elif navn in ("Lasurstein", "Turkis"):
        # Smale årer i innlagt stein.
        åre = stoy(vektor("MULTIPLY",p,(1,.63,2.8)), 18, 4, .54)
        stripe = farge(åre, (.31,(.88,)*3), (.381,(0,)*3))
        mineral = (.57,.364,.105) if navn == "Lasurstein" else (.04,.057,.034)
        basis = miks(farge(grov,(.22,mork),(.74,lys)), mineral, stripe)
        bsdf.inputs["Coat Weight"].default_value = .38
    elif navn in ("Lær", "Skinn"):
        node = n.new("ShaderNodeTexVoronoi")
        node.feature = "DISTANCE_TO_EDGE"
        node.inputs["Scale"].default_value = 188
        koble(p, node.inputs[0])
        fin = farge(node.outputs[0], (.008,(.1,)*3), (.21,(.86,)*3))
        basis = miks(farge(grov,(.27,mork),(.69,lys)), fin, .34, "MULTIPLY")
        ruhet = miks(grov,fin,.5)
    else:
        # Bevar grunnfargene i lakk og porselen. Porøs puss og stein får mer dybde.
        mineral = navn in ("Kalkstein", "Gammel puss", "Klippekant", "Sand og støv", "Leirsegl")
        basis = farge(grov,(.30,mork),(.69,lys))
        if mineral:
            korn = stoy(p, 43, 4, .44)
            basis = miks(basis, farge(korn,(.29,(.22,.18,.14)),(.56,(1,)*3)),.22 if navn == "Kalkstein" and lys[0] > .7 else .48,"MULTIPLY")
            fin = miks(korn,fin,.55)
        elif navn in ("Porselen", "Hvit", "Papir", "Blått kartongpapir"):
            basis = miks(basis, lys, .71)
            if ru < .5:
                bsdf.inputs["Coat Weight"].default_value = .31
        elif ru < .58:
            basis = miks(basis,lys,.43)
            bsdf.inputs["Coat Weight"].default_value = .26
            bsdf.inputs["Coat Roughness"].default_value = .21
    koble(basis, bsdf.inputs["Base Color"])
    return grov, fin, ruhet
