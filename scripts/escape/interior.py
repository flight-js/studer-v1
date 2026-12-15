"""Felles snitt, materialer og kameraer for de tre utstillingene."""
import sys
import argparse
import random
from math import sin, cos, pi, tau, sqrt
from pathlib import Path
import sceneverktoy as s
from sceneverktoy import (boks as b, oval as o, profil as p, linje as l, stav as st,
                         gruppe, ring as ring, innlegg as felt, lys, stoff, nett)

s.sett_opp()
rng = random.Random(1986)
s.scene.cycles.max_bounces = 4
F = pi/2
front = (F,0,0)
Z = (0,0,0)

def mat(navn, farge, metall=0, ru=.44, skala=12, dybde=.0008, glod=0):
    rgb = tuple((i/255)**2.15 for i in bytes.fromhex(farge))
    return stoff(navn,rgb,tuple(.48*i for i in rgb),metall,ru,skala,dybde,260,glod)

gull = mat("Messing","ffc264",.87,.24)
bronse = mat("Bronse","ab5524",.77,.33)
stal = mat("Stål","cde1eb",.88,.22)
tre = mat("Valnøtt","87482b",.02,.38,6,.002)
eik = mat("Eik","dc9452",0,.52,8,.0017)
mork = mat("Mørk eik","49261f",0,.38)
krem = mat("Porselen","fff3d7",.04,.24)
kalk = mat("Kalkstein","ecceac",0,.78,3,.006)
papir = mat("Papir","fff4d4",0,.82,12)
hvit = mat("Hvit","fdfbf4",0,.4)
blaa = mat("Kobolt","24549b")
bla = mat("Midnatt","18243e")
svart = mat("Lakk","171721",.14,.29)
rod = mat("Karmin","cc251e")
vin = mat("Fløyel","842136",0,.76,24)
sol = mat("Okergul","ffb315")
gronn = mat("Smaragd","11765e",.1,.32)
lysgronn = mat("Salvie","7baf91")
lysende = mat("Lyspære","ffbd55",glod=9)
marmor = mat("Marmor","f1dfc4",.015,.275,7,.00016)
sortstein = mat("Sort marmor","262430",.08,.31,11,.00012)
gronnstein = mat("Grønn marmor","125c4b",.08,.26,11,.00019)
panel = mat("Panel","cb905c",.015,.52,5,.0011)
stamme = mat("Trestamme","713820",.025,.36,6,.0011)
silke = mat("Silke","10634e",0,.58,18,.0009)
skinn = mat("Skinn","73371f",.01,.45,18,.0007)
glass = stoff("Glass",(.94,.98,1),ru=.025)
glass.node_tree.nodes.get("Principled BSDF").inputs["Transmission Weight"].default_value = .995

def gruppeved(g,x=0,y=0,z=0,v=0):
    return gruppe("Detalj",(x,y,z),v,g)

def skive(g,x,y,z,r,h,m):
    st(g,(x,y,z),(x,y,z+h),r,m,n=40)

def tekst(g,ord,x,y,z,h,m,rot=front):
    d=s.bpy.data.curves.new("Påskrift","FONT")
    d.body=ord
    d.align_x=d.align_y="CENTER"
    d.size=h
    d.extrude=.001
    d.materials.append(m)
    return s.objekt("Påskrift",d,(x,y,z),g,rot)

def ramme(g,x,y,z,w,h,m=gull,d=.047):
    for q in [-1,1]:
        b(g,(x+q*w/2,y,z),(d,d,h+d),m,d*.17)
        b(g,(x,y,z+q*h/2),(w,d,d),m,d*.17)

def bord(g,w=1.24,d=.7,h=.79,m=tre):
    for q in [-1,1]:
        for a in [-1,1]:
            x,y=q*(w/2-.08),a*(d/2-.08)
            st(g,(x,y,.01),(x*.976,y,h),.026,m,.057)
            skive(g,x,y,0,.032,.061,gull)
        b(g,(0,q*(d/2-.08),h-.099),(w-.09,.046,.14),m)
    b(g,(0,0,h-.036),(w,d,.071),m,.014)
    b(g,(0,0,h-.063),(w+.003,d+.003,.009),gull)

def vase(g,x,y,z,h,r,m):
    p(g,(x,y,z),[(0,.72*r),(.06*h,.89*r),(.28*h,1.16*r),(.72*h,r),(.85*h,.54*r),
                 (.98*h,.48*r),(h,.59*r),(h,.435*r),(.761*h,.376*r)],m,24,2)
    ring(g,(x,y,z+h*.95),r*.496,r*.496,.007,gull)

def kasse(g,w,d,h,m=tre,z=0):
    b(g,(0,0,z+h/2),(w,d,h),m,.017)
    for q in [-1,1]:
        b(g,(q*w*.4,0,z+h/2),(.059,d+.017,h+.011),bronse)
        for a in [-1,1]:
            o(g,(q*w*.4,-d/2-.011,z+h/2+a*h*.34),(.014,.009,.014),gull)
    b(g,(0,0,z+h*.78),(w+.014,d+.017,.021),gull)
    b(g,(0,-d/2-.017,z+h*.74),(.112,.034,.092),gull)
    o(g,(0,-d/2-.039,z+h*.75),(.012,.008,.018),svart)

def blad(g,x,y,z,h,r,m,v):
    a=gruppeved(g,x,y,z,v)
    p(a,Z,[(0,.008),(.26*h,r,.022,0,.088),(.69*h,.81*r,.012,0,.131),(h,.002,.002,0,.203)],m,12,2)

def plante(g,x,y,z,h=.56):
    vase(g,x,y,z,h*.52,h*.172,krem)
    for i in range(15):
        blad(g,x,y,z+h*.46,h*rng.uniform(.32,.77),h*.074,gronn if i%2 else lysgronn,i*2.4)

def lysekrone(x):
    g=gruppeved(None,x,1.38,1.963)
    st(g,Z,(0,-.204,0),.024,gull)
    st(g,(0,-.207,0),(0,-.207,.147),.022,gull)
    o(g,(0,-.203,.211),(.093,.093,.117),lysende)
    for z in [.12,.297]:
        ring(g,(0,-.204,z),.083,.083,.009,gull)
    lys((x,.957,2.187),14,(1,.51,.148),.16)

def skall(kart,nr,m):
    museum=kart=="salen"
    hus=kart=="huset"
    listverk=gull if museum else eik if hus else bronse
    b(None,(0,.05,-.154),(8.975,3.337,.247),mork,.032)
    # Skåret parkett eller fliser. Mønsteret fortsetter forbi nærkameraene.
    flis=museum and nr==1 or kart=="kaffebar" and nr!=4
    for j in range(7 if flis else 15):
        dy=.539 if flis else .222
        dx=.566 if flis else 1.247
        for i in range(16 if flis else 8):
            x=(i-7.5)*dx if flis else (i-3.5)*dx+(.26 if j%2 else -.26)
            x1=max(x-dx/2,-4.419)
            x2=min(x+dx/2,4.419)
            if x1<x2:
                f=(marmor if (i+j)%2 else (sortstein if museum else gronnstein)) if flis else (eik if hus else tre)
                b(None,((x1+x2)/2,1.423-j*dy,-.027),(x2-x1-.004,dy-.004,.052),f,.003)
    b(None,(0,1.528,1.371),(8.91,.209,2.744),m,.016)
    b(None,(-4.361,-.09,1.36),(.194,3.033,2.72),m,.013)
    for x in [-4.26,4.26]:
        for y in [-1.539,1.317]:
            b(None,(x,y,1.376),(.151,.149,2.751),mork,.009)
            for z in [.116,2.54,2.628]:
                b(None,(x,y,z),(.199,.197,.044),listverk)
        b(None,(x,-.086,2.706),(.265,3.087,.117),mork)
    for z,d,h,ma in [(.083,.138,.156,mork),(.176,.177,.028,listverk),(.716,.071,.043,listverk),
                     (2.564,.152,.055,listverk),(2.677,.275,.135,mork),(2.753,.311,.031,listverk)]:
        b(None,(0,1.381,z),(8.893,d,h),ma,.009)
    for j in range(5):
        x=1.664*(j-2)
        if hus:
            for i in range(-5,6):
                b(None,(x+i*.151,1.419,1.368),(.148,.034,2.458),panel if m==eik else m,.007)
        else:
            ramme(None,x,1.387,1.636,1.547,1.589,listverk,.022)
            ramme(None,x,1.38,.437,1.542,.402,listverk,.021)
    for x in [-2.488,2.488]:
        lysekrone(x)
    # Sidevegg og profiler langs brystpanelet.
    for z,dy,d,ma in [(.626,.032,.027,tre),(.683,.057,.012,listverk),
                      (2.479,.063,.029,tre),(2.516,.077,.008,listverk)]:
        b(None,(0,1.405,z),(8.591,dy,d),ma)
        b(None,(-4.253,-.058,z),(dy,2.872,d),ma)
    if not hus:
        for i in range(6):
            x=(i-2.5)*1.664
            for z in [.228,.642,.802,2.443]:
                b(None,(x,1.336,z),(.131,.107,.041),listverk,.007)
            b(None,(x,1.372,1.369),(.072,.083,2.164),mork,.005)
            for q in [-1,1]:
                b(None,(x+.026*q,1.324,1.609),(.007,.014,1.588),listverk)
    # Dørblad på høyre kortvegg. Lys i åpningen slås bare på ved opplåsing.
    g=gruppeved(None,4.268,-.043,0,-F)
    for q in [-1,1]:
        b(g,(q*1.067,.077,1.324),(.937,.164,2.65),m)
        b(g,(q*.611,-.035,1.082),(.087,.151,2.17),mork)
    b(g,(0,.079,2.437),(1.247,.172,.539),m)
    b(g,(0,-.025,2.178),(1.352,.184,.108),listverk)
    b(g,(0,.24,1.063),(1.22,.04,2.186),svart)
    dor=gruppeved(g)
    b(dor,(0,.035,1.071),(1.198,.068,2.142),tre,.013)
    for z,h in [(.469,.682),(1.498,1.004)]:
        ramme(dor,0,-.012,z,.932,h,listverk)
    o(dor,(-.401,-.07,1.054),(.051,.051,.051),gull)
    return dor

def bygg(kart,vegger,rom):
    a=argparse.ArgumentParser()
    a.add_argument("--ut",required=True)
    a.add_argument("--rom",type=int,required=True)
    a.add_argument("--prove",action="store_true")
    a.add_argument("--bare",nargs="+")
    v=a.parse_args(sys.argv[sys.argv.index("--")+1:])
    nr=v.rom
    dor=skall(kart,nr,vegger[nr-1])
    steder={}
    kamera={}
    for i,(fn,y,z,w,helling) in enumerate(rom[nr-1],1):
        x=(i-3)*1.655
        g=gruppeved(None,x,y,0)
        fn(g)
        steder[i]=(x,y,z)
        dx=.223 if i%2 else -.282
        if i==5: dx=-.265
        kamera[i]=(x+w*dx,y-w*sqrt(1.5625-helling**2-dx**2),z+w*helling)
    feltlys=[]
    # Lys gjennom et vindu på utsiden av snittet. Sprosser tegner lange skygger.
    sollys=lys((-4.61,-5.85,5.21),535 if kart!="salen" else 409,(1,.862,.676),.44,(.263,.116,.618),.73)
    feltlys.append(sollys)
    for x in [-5.67,-4.67,-3.67,-2.67,-1.67,-.67,.33,1.33]:
        sprosse=b(None,(x,-2.137,2.41),(.086,.071,4.85),mork)
        sprosse.visible_camera=False
    for z in [1.883,3.013]:
        sprosse=b(None,(-1.924,-2.137,z),(8.583,.06,.072),mork)
        sprosse.visible_camera=False
    for x in [-3.24,0,3.24]:
        feltlys += [lys((x-.54,-1.568,3.295),61,(1,.87,.738),1.58,(x,.335,.755),1.017),
                    lys((x+.76,1.105,2.45),27,(1,.642,.325),.541,(x,-.481,.841),.251)]
    feltlys.append(lys((1.4,-3.1,3.8),145,(.53,.713,1),2.643,(1,.8,.816),1.298))
    lys((-.1,-1.246,2.418),17,(1,.561,.229),.478)
    gang=lys((4.387,-.065,1.48),49,(1,.687,.281),.177)
    utvid=b(None,(0,-2.951,-.061),(10,2.857,.096),tre,.009)
    for navn in ["rom","mork","apen"]+["sted-"+str(i) for i in steder]:
        if v.bare and navn not in v.bare: continue
        gang.hide_render=navn!="apen"
        for ob in dor.children_recursive: ob.hide_render=navn=="apen"
        for ob in feltlys: ob.hide_render=navn=="mork"
        i=int(navn[-1]) if navn.startswith("sted") else 0
        utvid.hide_render=not i
        s.bilde(v.ut,navn,kamera[i] if i else (-2.81,-14.74,9.611),steder[i] if i else (-.109,.021,1.18),
                45 if i else 56,{i:steder[i]} if i else steder,
                {} if i else {"inngang":(-4.21,0,.91),"utgang":(4.208,0,1.072)}, {},
                v.prove,1296 if i else 1584,4.6 if i else 0,kvalitet=56)

ull=mat("Ull","b31b1a",0,.69,19,.00084)
def jakke(g,m=ull,h=1.278):
    st(g,(0,.207,2.105),(0,-.062,2.105),.026,gull)
    o(g,(0,-.062,2.105),(.043,)*3,gull)
    l(g,[(0,0,1.941),(0,0,2.027),(-.035,0,2.113),(.016,0,2.144),(.051,0,2.097)],.009,stal,myk=True)
    l(g,[(-.338,0,1.783),(0,0,1.955),(.338,0,1.783)],.032,tre,myk=True)
    y=1.89-h
    # Snitt med vekslende inn- og utvendige folder fra linningen ned til falden.
    flater=[]
    punkter=[]
    for j,(z,rx,ry,ampl) in enumerate([(y,.368,.167,.039),(y+.026,.37,.167,.038),
        (y+.15,.346,.153,.029),(1.356,.256,.125,.012),(1.498,.268,.149,.006),
        (1.752,.329,.157,.009),(1.839,.338,.137,.01),(1.89,.263,.116,.004),(1.937,.097,.081,0)]):
        for i in range(80):
            t=tau*i/80
            f=ampl*(.63*sin(11*t+z)+.43*cos(8*t-z*1.8))
            punkter.append(((rx+f)*cos(t),(ry+f)*sin(t),z+f*.53))
            if j:
                a,c=(j-1)*80+i,(j-1)*80+(i+1)%80
                flater.append((a,c,c+80,a+80))
    nett("Frakk",punkter,flater,m,g,glatt=True,sub=2)
    for q in [-1,1]:
        p(g,Z,[(1.066,.077,.093,.427*q,-.063),(1.122,.093,.105,.424*q,-.058),
            (1.127,.097,.105,.417*q,-.067),(1.169,.075,.09,.419*q,-.044),
            (1.251,.096,.105,.404*q,-.032),(1.39,.083,.119,.394*q,-.021),
            (1.45,.102,.118,.401*q,-.031),(1.485,.084,.091,.39*q,-.022),
            (1.731,.107,.124,.342*q),(1.857,.115,.111,.291*q),(1.908,.024,.068,.185*q)],m,24,2)
        for z in [1.083,1.124]: ring(g,(q*.425,-.061,z),.086,.097,.005,vin)
        o(g,(q*.433,-.165,1.102),(.015,.008,.015),bronse)
        felt(g,[(0,1.594),(.221*q,1.793),(.164*q,1.817),(.194*q,1.86),(.119*q,1.963)],-.16,m,vin,.007)
        l(g,[(.126*q,-.174,1.934),(.178*q,-.174,1.865),(.154*q,-.174,1.815)],.002,kalk)
        b(g,(q*.173,-.132,1.252),(.156,.042,.072),m,.018,(0,-.36*q,0))
        l(g,[(.108*q,-.154,1.192),(.238*q,-.154,1.241)],.006,vin)
    for i in range(5):
        o(g,(.03,-.166,1.594-i*.139),(.021,.012,.021),bronse)
        o(g,(.03,-.176,1.598-i*.139),(.013,.007,.013),gull)
    l(g,[(0,-.173,y+.016),(0,-.138,1.357),(0,-.163,1.604)],.009,vin,myk=True)
    ring(g,(0,0,1.937),.138,.094,.026,m)
    if h>1:
        ring(g,(0,0,1.408),.287,.15,.027,m)
        ramme(g,.017,-.184,1.407,.099,.069,gull,.009)
        l(g,[(.061,-.183,1.405),(.112,-.185,1.318),(.131,-.178,1.092)],.023,m,myk=True)

def avis(g,tittel="LE JOURNAL",dato="PARIS     1911"):
    b(g,(0,0,0),(1.036,.716,.01),papir)
    tekst(g,tittel,0,.234,.009,.126,svart,Z)
    tekst(g,dato,0,.121,.009,.046,svart,Z)
    for i in range(5):
        for j in range(17):
            b(g,((i-2)*.191,.052-j*.021,.008),(.158 if j%5 else .127,.006,.006),mork,0)
