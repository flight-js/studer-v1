"""KV62. Navn og rekkefølge følger kart.ts og escape_plasser."""
import argparse
import random
import sys
from pathlib import Path
from math import pi, sin, cos, tau
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
import sceneverktoy as s
from sceneverktoy import (bilde, boks, gruppe, innlegg, linje, lys, nett, oval,
                          profil, ring, stav, stoff)

arg = argparse.ArgumentParser()
arg.add_argument("--ut", required=True)
arg.add_argument("--prove", action="store_true")
arg.add_argument("--bare", nargs="*")
arg.add_argument("--rom", type=int, default=1, choices=range(5))
valg = arg.parse_args(sys.argv[sys.argv.index("--")+1:])
s.sett_opp()
fr = random.Random(1922)
tilfeldig = fr.uniform
F = pi/2
front = (F,0,0)
G = stoff("Bladgull",(.98,.64,.19),(.46,.18,.026),.88,.29,13,.00032,350)
H = stoff("Polert gull",(1,.72,.265),(.85,.415,.065),.92,.21,30,.00012)
B = stoff("Bronse",(.39,.154,.049),(.052,.021,.012),.76,.44,18,.0008)
K = stoff("Ibenholt",(.032,.019,.015),(.005,.003,.004),.13,.37,21,.00022)
N = stoff("Obsidian",(.009,.007,.009),metall=.2,ru=.23)
A = stoff("Lasurstein",(.022,.104,.268),(.004,.013,.062),.29,.25,80)
T = stoff("Turkis",(.031,.48,.466),(.004,.124,.174),.16,.28,50)
R = stoff("Karneol",(.55,.059,.012),(.17,.008,.001),.1,.29,35)
I = stoff("Elfenben",(.89,.78,.54),(.47,.355,.164),.08,.39,22)
L = stoff("Lin",(.64,.48,.26),(.31,.215,.102),0,.88,11,.0018,550)
W = stoff("Seder",(.26,.087,.024),(.055,.012,.004),0,.49,14,.0014)
C = stoff("Lær",(.17,.047,.014),(.039,.009,.003),0,.54,17,.0007)
J = stoff("Flettverk",(.59,.325,.1),(.22,.082,.019),0,.69,35,.0017)
P = stoff("Leirsegl",(.395,.134,.045),(.12,.031,.01),0,.9,32,.0038)
D = stoff("Dyp leire",(.094,.027,.009),(.028,.006,.003),0,.95,21)
kalk = stoff("Kalkstein",(.425,.312,.208),(.072,.045,.033),0,.91,1.69,.068,95)
mur = stoff("Gammel puss",(.56,.442,.286),(.16,.087,.044),0,.9,4.4,.041,160)
sand = stoff("Sand og støv",(.377,.261,.146),(.087,.061,.039),0,.9,2.4,.031,200)
stein = stoff("Klippekant",(.235,.132,.063),(.033,.019,.014),0,.93,3.8,.042,42)
sprekk = stoff("Sprekk",(.088,.043,.018))
glo = stoff("Flamme",(1,.25,.021),glod=6)
ild = stoff("Ildkjerne",(1,.63,.16),glod=17)
natt = stoff("Gang",(.004,.002,.001))
X = 4.05
Y = 1.53
dx = -2.475
steg = gruppe("Trapp",(dx,Y+.47,0))
stengt = gruppe("Blokkering",(dx,Y+.10,0))
vokterdor = gruppe("Gravkammer",(X+.08,0,0),-F)


def skjul(g, verdi):
    for o in g.children_recursive:
        o.hide_render = verdi


def revne(mor,x,y,z,lengde):
    sti = [(x,y,z)]
    for i in range(11):
        x += tilfeldig(-.13,.11)*lengde
        z -= lengde/11
        sti.append((x,y,z))
        if i in (4,7):
            linje(mor,[(x,y,z),(x+.036,y,z-.014),(x+.064,y,z-.052)],.0019,sprekk,bredder=[1,.65,.1])
    linje(mor,sti,.0037,sprekk,bredder=[.2,.56,.95,1,.9,.5,.63,.37,.56,.31,.25,.04])


def segl(x,z,r):
    # Leire med gravnekropolens sjakal over ni små avtrykk.
    g = gruppe("Avtrykk",(x,-.094 if r>.115 else -.042,z),0,stengt)
    g.rotation_euler.y = tilfeldig(-.38,.38)
    g.scale = (r,r,r)
    oval(g,(0,0,0),(1,.22,1.14),P,n=28)
    ring(g,(0,-.135,0),.81,.91,.046,P,front)
    ring(g,(0,-.167,0),.68,.77,.024,D,front)
    innlegg(g,[(-.57,.21),(-.36,.3),(-.33,.59),(-.22,.40),(-.13,.63),(-.13,.23),
                (.34,.25),(.48,.12),(.55,-.14),(.47,-.11),(.39,.06),(-.51,.06),
                (-.48,.12),(-.31,.12),(-.35,.18)],-.23,D)
    for j in range(3):
        for i in range(3):
            u,v = (i-1)*(.31-j*.043),-.095-.188*j
            oval(g,(u,-.224,v),(.057,.021,.051),D,n=8)
            linje(g,[(u-.051,-.228,v-.043),(u+.052,-.228,v-.13),(u+.088,-.228,v-.058)],.024,D)


def fakkel(mor,x,y,z):
    boks(mor,(x,y,z-.31),(.095,.035,.26),B,.01)
    stav(mor,(x,y,z-.43),(x,y-.215,z-.025),.022,W,.036)
    profil(mor,(x,y-.205,z),[(-.17,.019),(-.114,.068),(-.021,.112),(0,.117)],B,24,0)
    for j in range(3):
        ring(mor,(x,y-.205,z-.014-j*.036),.117-.016*j,.117-.016*j,.007,G)
    for i in range(5):
        dx1 = .033*cos(i*1.7)
        profil(mor,(x+dx1,y-.208+.04*sin(i*1.7),z),
               [(-.024,.015),(.04,.044),(.098,.031,.026,dx1),
                (.155+.023*i,.017,.018,-.008),(.205+.027*i,.001,.001,.046)],glo if i<4 else ild,12,2)
    a = mor.rotation_euler.z if mor else 0
    u,v,_ = mor.location if mor else s.null
    return lys((u+x*cos(a)-(y-.34)*sin(a),v+x*sin(a)+(y-.34)*cos(a),z+.103),30,(1,.32,.055),.15)


def kammer():
    # Grov sokkel og uregelmessig bruddkant. Innvendig vegg holdes uten veggmalerier.
    boks(None,(0,.18,-.226),(9.05,3.65,.39),stein,.076)
    boks(None,(0,0,-.048),(8.36,3.13,.096),sand,.029)
    for i in range(100):
        x = tilfeldig(-4.42,4.42)
        oval(None,(x,-1.593,tilfeldig(-.32,-.128)),(tilfeldig(.03,.176),.079,.085),stein,(0,tilfeldig(0,3),0),8)
    for o,x0,x1,y,h in [(None,-4.51,4.51,Y,2.56),(gruppe("Vest",(-X,0,0),F),-1.55,Y,Y*0,2.56),
                         (gruppe("Øst",(X,0,0),-F),-Y,1.55,0,2.56)]:
        d = dx if not o else 0
        a,b = (d-.485,d+.485) if not o or o.name=="Øst" else (x1,x1)
        for start,slutt,z,topp in [(x0,a,0,h),(b,x1,0,h),(a,b,1.98,h)]:
            if start >= slutt:
                continue
            boks(o,((start+slutt)/2,y+.23,(z+topp)/2),(slutt-start,.46,topp-z),kalk,.019)
            if z==0:
                for _ in range(round((slutt-start)*1.7)):
                    revne(o,tilfeldig(start,slutt),y-.001,tilfeldig(.57,2.58),tilfeldig(.17,.75))
        boks(o,((x0+x1)/2,y+.225,h), (x1-x0,.46,.075),stein,.024)
        for j in range(round((x1-x0)*11)):
            x = tilfeldig(x0+.02,x1-.02)
            oval(o,(x,y+.19,2.554),(tilfeldig(.045,.218),tilfeldig(.12,.255),tilfeldig(.046,.124)),stein,(0,0,tilfeldig(-.24,.24)),8)
        for _ in range(130):
            x = tilfeldig(x0,x1)
            if a < x < b:
                continue
            z = tilfeldig(.03,2.55)
            lengde = tilfeldig(.023,.19)
            linje(o,[(x,y-.001,z),(x+.04,y-.001,z+.012),(x+lengde,y-.001,z+.018)],.0024,kalk,bredder=[.16,1,.04])
    for j in range(9):
        boks(steg,(0,.17+j*.246,.066*j),(.98,.25,.14*(j+1)),kalk,.009)
    for x in (-.62,.62):
        boks(steg,(x,1.16,.84),(.32,2.34,1.76),stein,.028)
    for g in [stengt,vokterdor]:
        boks(g,(0,.145,.99),(.99,.3,1.987),kalk,.006)
        for j in range(9):
            a = -.48
            for b in sorted([tilfeldig(-.31,-.04),tilfeldig(.06,.35),.48]):
                boks(g,((a+b)/2,-.007,j*.219+.111),(b-a-.004,tilfeldig(.04,.064),.216),mur,.011)
                a = b
    for x,z in [(-.22,1.69),(.051,1.57),(.28,1.28),(-.19,1.17),(.056,1.01),
                (-.24,.73),(.13,.53),(-.16,.27)]:
        segl(x,z,tilfeldig(.074,.108))
    for j in range(2):
        z = 1.345+j*.036
        linje(stengt,[(-.488,-.058,z),(-.24,-.068,z-.033),(.11,-.072,z-.041),(.48,-.053,z)],.009,J,myk=True)
    for i in range(6):
        ring(stengt,(0,-.069+.003*i,1.327),.044+i*.001,.033,.007,J,(0,.1*i,0))
    for x in (-.024,.024):
        linje(stengt,[(0,-.071,1.33),(x,-.079,1.29),(x+.04,-.06,1.17+x)],.009,J,myk=True)
    segl(.012,1.318,.119)
    boks(None,(X+.37,0,.99),(.043,1.05,2.0),natt)
    for x in (-1.65,2.71):
        fakkel(None,x,Y,1.68)
    fakkel(gruppe("Venstre lys",(-X,.01,0),F),-.37,0,1.39)
    for _ in range(600):
        x = tilfeldig(-4,4)
        y = tilfeldig(-1.51,1.45) if fr.random()<.52 else tilfeldig(1.15,1.48)
        d = .004+fr.random()**5*.052
        oval(None,(x,y,.003),(d,d*.68,d*.38),fr.choice([stein,kalk,sand,mur]),(0,.18,tilfeldig(0,6)),6)


def blomst(g,x,y,z,r,antall=10):
    for j in range(antall):
        a = tau*j/antall
        oval(g,(x+.6*r*cos(a),y,z+.6*r*sin(a)),(.38*r,.09*r,.139*r),T if j%2 else I,(0,-a,0),10)
    oval(g,(x,y-.001,z),(.25*r,.16*r,.25*r),H)
    ring(g,(x,y,z),r,r,.045*r,H,front)


def kiste(x,y,z,b,d,h,v):
    g = gruppe("Kiste",(x,y,z),v)
    for f in (-1,1):
        for a in (-1,1):
            boks(g,(f*(b/2-.032),a*(d/2-.032),h*.44),(.049,.049,h*.88),K)
    boks(g,(0,0,h*.49),(b,d,h*.78),W,.012)
    boks(g,(0,0,h*.91),(b+.021,d+.021,h*.18),K,.009)
    for a in (-1,1):
        boks(g,(a*(b/2-.045),0,h*.56),(.043,d+.025,h*.88),B)
        boks(g,(a*(b/2-.045),0,h+.003),(.04,d+.024,.008),G)
    for u in (.13,.81,.98):
        boks(g,(0,0,h*u),(b+.027,d+.027,.012),G)
    boks(g,(0,-d/2-.003,h*.465),(b-.15,.009,h*.528),K)
    for j in range(7):
        x = (j-3)*(b-.175)/7
        innlegg(g,[(x-.036,h*.254),(x,h*.651),(x+.036,h*.254)],-d/2-.009,I if j%2 else T,H)
    for u in (.68,.91):
        stav(g,(0,-d/2,h*u),(0,-d/2-.04,h*u),.022,H)
    return g


def krukke(x,y,z,h,m,form=0):
    g = gruppe("Krukke",(x,y,z))
    g.scale = (h,h,h)
    profil(g,s.null,[(0,.18),(.035,.20),(.11,.24),(.38,.30),(.64,.31),
                      (.761,.28),(.86,.127),(.94,.116),(.961,.173),(1,.159),
                      (1,.097),(.95,.078),(.73,.09),(.68,.11)],m,28,2)
    for a,r in [(.688,.291),(.71,.286),(.93,.128),(.987,.159)]:
        ring(g,(0,0,a),r,r,.008,B if form else G)
    if form:
        profil(g,s.null,[(.98,.152),(1.05,.14),(1.12,.037)],J)
    else:
        oval(g,(0,0,.769),(.084,.084,.04),K)


def gods():
    kiste(-3.57,.82,0,.844,.607,.53,.12)
    kiste(-3.61,.81,.53,.691,.461,.387,-.05)
    kiste(-1.415,.966,0,.919,.59,.43,-.061)
    kiste(-1.373,1.016,.43,.695,.46,.364,.065)
    for i,(x,y,h) in enumerate([(-3.66,-.11,.73),(-3.79,-.62,.565),(-3.37,-.48,.38),
                               (-3.17,.204,.635),(-.738,.95,.53),(-.51,1.17,.68),(-.49,.77,.27),
                               (2.719,1.31,.53),(2.924,1.13,.33),(-1.34,-.82,.29),
                               (-1.02,-.78,.35),(-1.7,-.79,.28),(-2.945,-1.109,.28)]):
        krukke(x,y,0,h,[I,P,I,W][i%4],i%2)
    for k,(x,y) in enumerate([(-3.523,-1.12),(-2.78,.78),(2.97,-1.166),(-.446,.287)]):
        g = gruppe("Kurv",(x,y,0))
        profil(g,s.null,[(.01,.127),(.04,.18),(.197,.257),(.262,.25),(.316,.171),(.347,.102),(.348,.023)],J)
        for j in range(25):
            t = j*.012
            rad = .253 - (t-.207)**2*2.53
            ring(g,(0,0,t+.018),rad,rad,.0064,J if j%7 else C)
        for j in range(23):
            a = tau*j/23
            linje(g,[(r*cos(a),r*sin(a),z) for z,r in [(0,.15),(.098,.223),(.21,.26),(.285,.248),(.342,.096)]],.0036,C,myk=True)
    for _ in range(27):
        x,y = fr.choice([(-3.2,-.83),(-2.066,.98),(2.66,.57),(-.83,.452)])
        x,y = x+tilfeldig(-.29,.27),y+tilfeldig(-.19,.23)
        d = tilfeldig(.019,.097)
        nett("Skår",[(0,0,.004),(d,0,.009),(.77*d,.56*d,.018),(.24*d,.8*d,.013)],[(0,1,2,3)],fr.choice([P,kalk,I]),pos=(x,y,0),rot=(0,0,tilfeldig(0,6)))


def lovehode(mor,p,vinkel,skala):
    g = gruppe("Løvinne",p,vinkel,mor)
    g.scale = (skala,)*3
    profil(g,s.null,[(-.15,.054,.064,0,-.032),(-.107,.121,.097,0,-.019),
        (-.015,.166,.13),(.079,.147,.118),(.133,.106,.082),(.155,.039,.038)],G,28,2)
    oval(g,(0,-.111,-.091),(.092,.068,.051),G)
    for q in (-1,1):
        oval(g,(q*.117,.018,.116),(.058,.029,.055),H,(.13,q*.28,-q*.35))
        oval(g,(q*.122,-.001,.122),(.042,.018,.043),B,(.13,q*.28,-q*.35))
        oval(g,(q*.094,-.055,-.038),(.056,.058,.058),G)
        oval(g,(q*.063,-.117,.023),(.04,.014,.020),N,(0,-q*.21,q*.39))
        oval(g,(q*.064,-.125,.024),(.028,.012,.012),I,(0,-q*.21,q*.39))
        oval(g,(q*.061,-.136,.025),(.016,.007,.013),N)
        linje(g,[(q*x,y,z) for x,y,z in [(.024,-.133,.021),(.066,-.128,.059),(.122,-.083,.058)]],.008,B,myk=True,bredder=[.43,1,.11])
        linje(g,[(q*x,y,z) for x,y,z in [(.027,-.135,.013),(.054,-.134,.002),(.097,-.112,.016),(.136,-.069,.034)]],.004,K,myk=True)
        oval(g,(q*.04,-.148,-.064),(.062,.053,.046),G)
        linje(g,[(q*x,y,z) for x,y,z in [(0,-.193,-.07),(.028,-.18,-.1),(.069,-.153,-.109),(.096,-.127,-.086)]],.005,K,myk=True)
        for j in range(3):
            for k in range(3):
                oval(g,(q*(.026+j*.016),-.199+.0018*j,-.056-.011*k+.002*j),(.0027,.0028,.0027),B,n=8)
    oval(g,(0,-.124,.007),(.049,.046,.075),G,(.34,0,0))
    profil(g,(0,-.186,-.03),[(-.028,.012,.012),(.007,.048,.021),(.019,.036,.015)],K,16,1)
    return g


def pote(g,x,y,h,b,fortegn=1):
    p = gruppe("Løvefot",(x,y,0),0,g)
    p.scale = (b,b,h)
    profil(p,s.null,[(.061,.055,.046),(.151,.043,.05,-.023),(.269,.046,.051,-.021),
        (.47,.049,.061,.017*fortegn),(.59,.076,.067,.048*fortegn),(.751,.072,.064,-.008),
        (.904,.119,.078),(.99,.12,.066), (1.07,.068,.052)],G,18,2)
    oval(p,(.018,0,.091),(.089,.07,.055),H)
    for j in (-1,0,1):
        oval(p,(.077-.015*abs(j),j*.046,.064),(.057,.026,.039),G)
    for z,r,m in [(.16,.053,H),(.2,.051,A),(.244,.052,H)]:
        ring(p,(-.019,0,z),r,r*1.05,.008,m)


def seng():
    g = gruppe("Løveseng",(-1.34,-.81,.008),-.063)
    for q in (-1,1):
        y = q*.424
        boks(g,(0,y,.024),(2.22,.19,.048),K,.007)
        boks(g,(0,y,.044),(2.23,.191,.011),G,.004)
        for i in (-1,1):
            pote(g,i*.88,y,.697,1,i)
        # Smale, forlengede løvekropper som bærer den buede liggeflaten.
        linje(g,[(-1.022,y,.649),(-.866,y,.682),(-.525,y,.657),
                 (.298,y,.645),(.777,y,.654),(.906,y,.684),(.98,y,.861),(1.075,y,.965)],
              .088,G,myk=True,bredder=[.58,1.23,.76,.7,1,1.32,1.04,1.13])
        linje(g,[(-.97,y,.68),(-1.071,y,.825),(-1.046,y,1.21),
                 (-.94,y,1.279),(-.863,y,1.23),(-.873,y,1.061),(-.915,y,.952)],
              .021,H,myk=True,bredder=[1.86,1.22,1,1,.92,.69,.4])
        oval(g,(-.916,y,.931),(.028,.024,.074),G,(0,.17,0))
        lovehode(g,(1.106,y,.991),1.24,1)
        for j,m in enumerate([G,A,T,H,R,H]):
            ring(g,(.979+j*.006,y,.783+.018*j),.104,.102,.012,m,(0,.36,0))
        boks(g,(0,q*.342,.685),(1.91,.076,.083),G,.012)
        for i in range(8):
            boks(g,(-.927+i*.019,q*.343,.687),(.007,.081,.087),A)
    # Band av flettet linnett.
    boks(g,(0,0,.665),(1.844,.664,.039),C,.012)
    for i in range(91):
        x = -.9+i*.02
        boks(g,(x,0,.686),(.016,.64,.014),J if i%6==0 else L,.004)
    for j in range(24):
        y = -.295+.0255*j
        linje(g,[(-.91+i*.02,y,.694+.003*(-1)**(j+i)) for i in range(92)],.005,J)
    boks(g,(-.962,0,.882),(.065,.766,.418),G,.01)
    boks(g,(-.923,0,.889),(.018,.698,.329),A,.008)
    for z in (.761,.802,.987,1.029):
        stav(g,(-.91,-.351,z),(-.91,.351,z),.009,H)
    for i in range(-5,6):
        boks(g,(-.91,.061*i,.896),(.011,.04,.135),T if i%2 else G)


def par(g):
    # Innlagt scene på ryggbrettet. Begge skikkelsene har lange, lyse drakter.
    boks(g,(0,.012,.986),(.541,.034,.552),G,.006)
    for j in range(-7,8):
        x = j*.034
        linje(g,[(0,-.008,1.228),(x,-.008,1.078+.026*cos(j))],.0019,H)
        oval(g,(x,-.01,1.078+.026*cos(j)),(.004,.002,.007),H,n=10)
    oval(g,(0,-.011,1.222),(.035,.004,.035),R)
    ring(g,(0,-.016,1.222),.036,.036,.003,H,front)
    for i in range(23):
        x = (i-11)*.023
        innlegg(g,[(x-.011,1.253),(x,1.23),(x+.011,1.253)],-.009,A if i%2 else T,H,.001)
    def lag(p,m,y=-.017):
        innlegg(g,p,y,m,H,.0016)
    lag([(-.235,.77),(-.23,1.0),(-.204,.996),(-.191,.896),(-.079,.891),(-.07,.77),
         (-.083,.77),(-.093,.867),(-.213,.869),(-.22,.77)],A)
    for q in (-1,1):
        def figur(p,m,y=-.023):
            lag([(q*x,z) for x,z in p],m,y)
        z = 1.067 if q<0 else 1.115
        figur([(.159,z-.032),(.122,z-.029),(.116,z-.055),(.073,z-.053),(.064,z+.009),
               (.05,z+.009),(.064,z+.028),(.074,z+.053),(.127,z+.07),(.16,z+.059)],P)
        figur([(.069,z+.046),(.07,z+.077),(.116,z+.098),(.16,z+.087),
               (.178,z+.032),(.185,z-.052),(.133,z-.048),(.131,z+.023)],A,-.026)
        linje(g,[(q*.07,-.029,z+.06),(q*.134,-.029,z+.036),(q*.168,-.029,z+.044)],.003,H)
        oval(g,(q*.091,-.029,z+.022),(.014,.003,.005),K)
        oval(g,(q*.125,-.03,z),(.007,.003,.011),H)
        linje(g,[(q*.077,-.033,z+.036),(q*.089,-.033,z+.042),(q*.114,-.033,z+.034)],.0021,K,myk=True)
        linje(g,[(q*.062,-.032,z-.008),(q*.078,-.032,z-.009)],.0019,C)
        for i in range(6):
            x = .138+i*.006
            linje(g,[(q*(x-.009),-.032,z+.037),(q*x,-.032,z-.043)],.0012,T)
        if q<0:
            figur([(.092,1.142),(.066,1.197),(.134,1.22),(.153,1.154)],T,-.032)
            figur([(.152,1.04),(.087,1.018),(.112,.945),(.015,.93),(-.018,.793),(.024,.787),(.064,.882),(.176,.898),(.175,.969)],I)
            figur([(.174,1.02),(.128,.967),(.055,.965),(.045,.98),(.113,.993),(.149,1.038)],P,-.032)
            figur([(.04,.79),(.008,.79),(-.027,.773),(-.026,.766),(.04,.766)],P)
            for i in range(8):
                linje(g,[(-.097-.008*i,-.03,.921),(-.012-.008*i,-.03,.893)],.0015,H)
        else:
            figur([(.132,1.077),(.084,1.04),(.115,.951),(.076,.772),(.219,.772),(.174,.961),(.175,1.04)],I)
            for j in range(10):
                linje(g,[(.144,-.032,.965),(.088+.013*j,-.032,.778)],.0015,H)
            figur([(.149,1.036),(.081,.991),(.014,1.04),(-.059,1.034),(-.063,1.017),
                   (.007,1.014),(.08,.958),(.164,1.016)],P,-.034)
            oval(g,(.137,-.039,1.214),(.029,.003,.024),R)
        for j,m in enumerate([A,T,R]):
            linje(g,[(q*.089,-.037,z-.047-j*.007),(q*.113,-.037,z-.068-j*.007),
                     (q*.17,-.037,z-.04-j*.007)],.004,m,myk=True)
    for y in (.736,.746):
        boks(g,(0,-.02,y),(.528,.012,.006),A)
    for q in (-1,1):
        for j in range(25):
            boks(g,(q*.27,-.024,.753+j*.02),(.021,.019,.017),[A,T,I,R][j%4],.001)


def trone():
    g = gruppe("Gulltronen",(.222,.828,.006),-.12)
    rygg = gruppe("Ryggbrett",(0,.237,0),0,g)
    rygg.rotation_euler.x = -.089
    par(rygg)
    for q in (-1,1):
        boks(rygg,(q*.298,.004,.874),(.052,.068,.806),G,.009)
        for j in range(4):
            boks(rygg,(q*.297,-.01,.769+j*.154),(.051,.056,.016),H)
        for a in (-1,1):
            fot = gruppe("Fot",(q*.264,a*.236,0),-F,g)
            pote(fot,0,0,.456,.644)
            boks(fot,(0,0,.019),(.136,.121,.038),B)
        stav(g,(q*.263,-.235,.21),(q*.263,.24,.21),.015,H)
        stav(g,(-.262,q*.235,.21),(.263,q*.235,.21),.016,G)
        # Brystning med forgylte fjær.
        side = gruppe("Vinge",(q*.292,0,0),q*F,g)
        boks(side,(0,0,.651),(.531,.028,.18),A)
        for j in range(14):
            x = -.236+j*.034
            innlegg(side,[(x-.012,.727),(x+.024,.707),(x+.017,.586),(x-.002,.578)],-.017,T if j%2 else A,H)
        stav(g,(q*.288,-.287,.535),(q*.288,-.287,.752),.028,G)
        stav(g,(q*.288,-.287,.738),(q*.288,.308,.762),.027,H)
        lovehode(g,(q*.288,-.312,.724),q*.32,.363)
    boks(g,(0,0,.483),(.654,.64,.109),G,.017)
    boks(g,(0,-.322,.491),(.605,.014,.071),A)
    for i in range(-5,6):
        blomst(g,i*.054,-.334,.491,.022,8)
    boks(g,(0,-.005,.558),(.534,.562,.069),R,.031)
    for i in range(18):
        boks(g,(-.249+.029*i,.013,.592),(.025,.48,.005),I if i%2 else J,.001)
    boks(rygg,(0,0,1.295),(.696,.095,.069),G,.012)
    for j in range(24):
        boks(rygg,((j-11.5)*.027,-.049,1.294),(.022,.006,.035),A if j%2 else T)
    for j in range(4):
        boks(rygg,(0,-.01,.56+j*.041),(.56,.039,.026),H)
    for q in (-1,1):
        boks(g,(q*.226,-.578,.065),(.065,.29,.13),K)
    boks(g,(0,-.58,.138),(.521,.307,.074),G,.015)
    boks(g,(0,-.58,.176),(.476,.257,.007),A)
    for i in range(-3,4):
        boks(g,(i*.062,-.58,.181),(.031,.228,.006),T if i%2 else I,rot=(0,0,-.066))


def hjul(x,y,r,a):
    g = gruppe("Avmontert hjul",(x,y,r+.015),a)
    g.rotation_euler.x = -.215
    for bredde,dr,m in [(.045,-.019,W),(.018,.012,C),(.011,-.05,H)]:
        ring(g,s.null,r+dr,r+dr,bredde,m,front,80)
    for q in (-1,1):
        ring(g,(0,q*.042,0),r-.025,r-.025,.009,G,front,80)
    for i in range(6):
        u = tau*i/6+.217
        e = gruppe("Eik",s.null,0,g)
        e.rotation_euler.y = u
        profil(e,s.null,[(0,.05),(.08,.036),(.146,.026),(r-.11,.019),
                         (r-.06,.034),(r-.016,.031)],G,16,1)
        for d in (.115,.143,r-.113,r-.095):
            ring(e,(0,0,d),.027,.027,.007,A)
        for j in range(6):
            v = (j-2.5)*.023
            ring(e,((r-.022)*sin(v),0,(r-.022)*cos(v)),.048,.048,.005,J if j%2 else G,(0,F+v,0))
    profil(g,s.null,[(-.123,.058),(-.091,.091),(-.066,.074),(-.05,.11),(.045,.11),
                     (.078,.071),(.171,.056),(.191,.074),(.221,.074)],G,36,0,front)
    for d,r1,m in [(.07,.08,K),(.097,.07,A),(.149,.062,T),(.179,.067,G)]:
        ring(g,(0,-d,0),r1,r1,.012,m,front)
    stav(g,(0,-.199,0),(0,-.223,0),.046,K)
    ring(g,(0,-.224,0),.046,.046,.005,H,front)


def vogn():
    hjul(1.555,.998,.534,.082)
    hjul(2.354,.665,.497,-.41)
    g = gruppe("Vognkurv",(1.805,-.719,.055),-.224)
    # D-formet buet skjerm og åpen bakside. Løse deler ligger på steingulvet.
    def p(t,z):
        return (.537*sin(t),.256-.69*cos(t),z)
    vinkler = [pi*(i/64-.5) for i in range(65)]
    bunn = [p(t,0) for t in vinkler]
    nett("Bunn",bunn,[tuple(range(len(bunn)))],C,g)
    for j in range(-10,11):
        v = j*.046
        stav(g,(v,.249,.024),(v,.256-.674*(1-(v/.537)**2)**.5,.024),.019,J)
    for j in range(8):
        t = j*.07
        stav(g,(-.535*(1-(t/.69)**2)**.5,.25-t,.043),(.535*(1-(t/.69)**2)**.5,.25-t,.043),.009,C)
    for z,r,m in [(0,.037,B),(.047,.022,H),(.257,.024,H),(.297,.019,G)]:
        linje(g,[p(t,z) for t in vinkler],r,m)
    for j,(a,b) in enumerate(zip(vinkler,vinkler[1:])):
        nett("Innfelt skinn",[p(a,.053),p(b,.053),p(b,.26),p(a,.26)],[(0,1,2,3)],R if j%4<2 else C,g)
    for i in range(-8,9):
        t = i*.182
        bl = gruppe("Fajanse",p(t,.149),t,g)
        blomst(bl,0,-.011,0,.045,8)
        for z in (-.078,.081):
            oval(bl,(0,-.012,z),(.035,.008,.011),H,n=10)
    linje(g,[p(t,.68-.32*(t/F)**4) for t in vinkler],.033,G)
    for j in range(-4,5):
        t = j*.375
        stav(g,p(t,.26),p(t,.68-.32*(t/F)**4),.018,G)
        for z in (.318,.337,.356):
            ring(g,p(t,z),.021,.021,.007,A)
    for q in (-1,1):
        for j in range(5):
            t = q*(.32+j*.25)
            a,b = p(t,.315),p(t-q*.24,.68-.32*((t-q*.24)/F)**4)
            linje(g,[a,b],.013,C)
        boks(g,(q*.382,.19,-.014),(.154,.179,.082),W)
    for j in range(2):
        a = gruppe("Vognstang",(1.74,-1.36+j*.113,.06),.05-.03*j)
        stav(a,(-1,0,0),(.968,0,0),.035,W,.027)
        for x in [-.98,-.78,.4,.84,.92]:
            stav(a,(x,0,0),(x+.041,0,0),.037,G)


def ansikt(g,nemes,gull=False):
    h = gruppe("Portrett",(0,-.016,1.735),0,g)
    matt = H if gull else stoff("Svartlakk",(.046,.029,.018),(.006,.005,.005),.17,.285,28,.0002)
    profil(h,s.null,[(-.152,.036,.036,0,-.052),(-.129,.069,.073,0,-.033),
        (-.068,.096,.095,0,-.015),(-.024,.111,.109),(.041,.105,.109),
        (.112,.101,.115,0,.012),(.154,.066,.079)],matt,32,2,form=.84)
    for q in (-1,1):
        oval(h,(q*.105,-.004,-.02),(.023,.017,.041),matt,(.18,0,-q*.4))
        ring(h,(q*.107,-.017,-.022),.014,.027,.004,B,(F,0,-q*.31))
        e = gruppe("Kantet øye",(q*.046,-.103,-.002),q*.272,h)
        oval(e,(0,0,0),(.027,.006,.01),I,(0,-q*.15,0))
        oval(e,(0,-.006,0),(.01,.003,.01),N)
        for z,d in [(0,.013),(.024,.012)]:
            linje(e,[(q*x,y,z+v) for x,y,v in [(-.03,0,-.004),(-.011,-.006,d*.718),
                  (.007,-.006,d),(.031,0,.006),(.054,.012,.013)]],.0037,N if z==0 else B,myk=True,bredder=[.5,1,1,.85,.12])
        linje(e,[(-.026*q,0,-.004),(0,-.005,-.01),(.034*q,.002,.006)],.002,K,myk=True)
        oval(h,(.014*q,-.114,-.05),(.012,.013,.007),matt)
        linje(h,[(0,-.122,-.08),(.012*q,-.123,-.077),(.031*q,-.111,-.08)],.005,K,myk=True,bredder=[1,1,.28])
    oval(h,(0,-.113,-.088),(.027,.01,.006),matt)
    profil(h,(0,-.107,0),[(-.06,.007,.007,0,-.011),(-.049,.018,.019,0,-.017),
           (-.035,.012,.018,0,-.013),(.024,.008,.009)],matt,14,2)
    if gull:
        return h
    if nemes:
        profil(h,s.null,[(.036,.132,.128),(.129,.18,.165),
               (.194,.129,.146),(.227,.052,.071)],G,28,2,form=.77)
        for q in (-1,1):
            profil(h,s.null,[(-.326,.045,.013,q*.127,-.153),(-.265,.051,.024,q*.122,-.128),
                (-.169,.077,.062,q*.148,-.052),(-.089,.078,.083,q*.145,.054),
                (.016,.076,.099,q*.121,.064),(.138,.051,.11,q*.109,.014)],G,22,2)
            for j in range(14):
                z = -.31+.012*j
                y = -.169+.005*j
                linje(h,[(q*.09,y+.008,z),(q*.129,y,z),(q*.166,y+.008,z+.005)],.003,A,myk=True)
        for j in range(19):
            t = (j-9)*.118
            linje(h,[(.133*sin(t),-.131*cos(t),.042),(.166*sin(t),-.156*cos(t),.139),
                    (.103*sin(t),-.115*cos(t),.193),(.05*sin(t),-.051*cos(t),.213)],.004,B,myk=True)
    else:
        profil(h,s.null,[(-.265,.17,.047,0,.135),(-.109,.155,.086,0,.127),
          (.037,.131,.114,0,.024),(.059,.128,.132),(.135,.148,.142),
          (.209,.103,.124,0,.027),(.226,.047,.081,0,.046)],G,26,2)
    ring(h,(0,0,.057),.136,.136,.012,H)
    linje(h,[(0,-.115,.114),(0,-.153,.056),(0,-.166,.146),(0,-.188,.141)],.009,H,myk=True)
    oval(h,(0,-.16,.124),(.021,.013,.034),G)
    oval(h,(0,-.177,.128),(.009,.005,.012),A)


def vokter(y,q):
    g = gruppe("Vokter",(3.686,y,0),-F+q*.568)
    boks(g,(0,0,.054),(.512,.69,.107),K,.014)
    boks(g,(0,0,.097),(.515,.695,.011),B)
    for a in (-1,1):
        yy = -.169*a
        profil(g,(a*.102,0,0),[(.144,.037,.056,0,yy),(.24,.032,.039,0,yy),
          (.34,.038,.049,0,yy*.93),(.481,.065,.075,0,yy*.704+.014),
          (.574,.057,.069,0,yy*.67),(.606,.056,.069,0,yy*.62-.015),
          (.673,.072,.086,0,yy*.51),(.85,.089,.106,0,yy*.26),
          (1.015,.086,.103)],K,20,2)
        boks(g,(a*.102,yy-.056,.121),(.128,.247,.027),G,.012)
        oval(g,(a*.102,yy-.04,.157),(.051,.107,.034),K)
        for j in range(-2,3):
            oval(g,(a*.102+j*.019,yy-.144,.146),(.013,.027,.012),K)
        for j in (-1,1):
            linje(g,[(a*.102+j*.062,yy-.018,.135),(a*.102,yy-.082,.184),
                     (a*.102,yy-.151,.16)],.009,G)
        ring(g,(a*.102,yy,.215),.039,.043,.009,G)
    profil(g,s.null,[(.91,.141,.11),(1.061,.16,.113),(1.175,.141,.097),
              (1.305,.179,.123),(1.434,.219,.14),(1.501,.247,.113),
              (1.56,.109,.096),(1.601,.071,.072),(1.701,.071,.072)],K,36,2)
    profil(g,s.null,[(.641,.224,.218,0,-.052),(.695,.23,.206,0,-.052),
              (.953,.202,.155),(1.087,.165,.123)],G,46,1)
    for i in range(58):
        a = tau*i/58
        linje(g,[(.222*sin(a),-.212*cos(a)-.052,.659),
                 (.213*sin(a),-.187*cos(a)-.018,.836),(.161*sin(a),-.123*cos(a),1.074)],.0043,H,myk=True)
    for z,m in [(1.038,H),(1.06,A),(1.08,G)]:
        ring(g,(0,0,z),.18,.138,.013,m)
    innlegg(g,[(-.05,1.074),(.05,1.074),(.12,.64),(-.128,.64)],-.271,G,H,.008)
    for i in range(11):
        z=.686+.033*i
        boks(g,(0,-.276,z),(.073,.009,.006),B)
        oval(g,(0,-.282,z+.012),(.019,.005,.008),A)
    for j,m in enumerate([G,T,G,A,H,G,R,G,A,H]):
        ring(g,(0,0,1.565-j*.014),.111+j*.012,.099+j*.006,.011,m,(.266,0,0))
    for a in (-1,1):
        # Armene formes gjennom skulder, albue, håndledd og hånd.
        foran = a==1
        x,y,z = a*.267,(-.316 if foran else -.093),(1.174 if foran else .889)
        albue = (a*.279,-.025,1.161)
        linje(g,[(a*.172,0,1.455),(a*.236,-.002,1.432),(a*.266,-.014,1.29),albue],
              .057,K,myk=True,bredder=[.91,1.29,1.11,.78])
        linje(g,[albue,(a*.286,y*.49,1.188 if foran else 1.046),(x,y,z)],
              .051,K,myk=True,bredder=[.89,1,.65])
        oval(g,(x,y,z-.024),(.05,.05,.071),K,(.193,0,0))
        for j in range(4):
            oval(g,(x-.009*a,y-.039,z-.056+j*.019),(.04,.02,.013),K)
        oval(g,(x-.038*a,y-.019,z+.003),(.024,.021,.042),K,(.58,0,0))
        for j,m in enumerate([G,A,G]):
            ring(g,(a*.261,-.014,1.301+j*.018),.065,.065,.011,m)
            ring(g,(x,y+.073+j*.016,z+.011) if foran else (x,y+.01,z+.056+.016*j),
                 .043,.043,.011,m,front if foran else s.null)
    stav(g,(.207,-.252,.105),(.305,-.36,1.828),.018,G,.023)
    profil(g,(.305,-.36,1.788),[(0,.023),(.046,.04),(.102,.027),(.132,.009)],H)
    ansikt(g,q==-1)


def oppsett():
    gods()
    seng()
    trone()
    vogn()
    vokter(.996,1)
    vokter(-.996,-1)

def ferdigstill():
    # Tverrsnittet har ingen frontvegg. Lukk hjørnet for kameraet inne i rommet.
    vegg = gruppe("Lukket hjørne",s.null)
    boks(vegg,(2.2,-1.572,1.275),(4.5,.074,2.55),kalk,.006)
    boks(vegg,(2.2,1.574,1.275),(4.5,.074,2.55),kalk,.006)
    for a in (-1,1):
        boks(None,(4.281,a*1.562,1.26),(.47,.054,2.56),stein,.021)
    # Mørk snittflate lar innsiden av den uthogde kalksteinen tre fram.
    boks(None,(-4.28,-1.564,1.26),(.47,.052,2.56),stein,.021)
    for i in range(33):
        y = tilfeldig(-1.4,1.43)
        x = fr.choice([-3.96,3.99])
        for j in range(6):
            d = tilfeldig(.009,.059)
            oval(None,(x+tilfeldig(-.125,.125),y+tilfeldig(-.12,.12),.011),
                 (d,.57*d,.55*d),fr.choice([kalk,sand,stein]),(0,.315,j*.92),7)
    # Smale lysfelt på utsatte kanter, svak kjølig kontrast i skyggene.
    for pos,mal,effekt,farge,vinkel in [
        ((-.1,-.64,3.45),(.219,.936,.92),119,(1,.762,.381),.658),
        ((.18,1.32,2.135),(-.619,-.68,.82),107,(1,.55,.176),1.124),
        ((2.27,-.92,3.4),(1.83,-.588,.157),127,(1,.697,.299),.772),
        ((-1.405,.648,2.64),(-2.48,1.51,1.195),56,(1,.782,.466),.93),
        ((3.94,.016,2.448),(3.387,.14,.367),115,(1,.66,.281),1.35)
    ]:
        l = lys(pos,effekt,farge,.079)
        l.data.type = "SPOT"
        l.data.spot_size = vinkel
        l.data.spot_blend = .953
        l.rotation_euler = (s.Vector(mal)-s.Vector(pos)).to_track_quat("-Z","Y").to_euler()
    return vegg


def bygg():
    kammer()
    # Gjenstandene står i rekkefølgen fra GRAV. Kameraene tar høyde for dybde.
    oppsett()
    vegg = ferdigstill()
    punkter = {1:(dx,1.46,1.33),2:(-1.09,-.88,.9),3:(.23,.88,1.17),
               4:(1.75,-.69,.62),5:(3.49,0,1.18)}
    dorer = {"inngang":(dx,Y,1.03),"gravkammer":(X,0,1.02)}
    ramme = {1:[(-X,Y,0),(X,Y,0),(X,-Y,0),(-X,-Y,0)]}
    kamera = {
        "rom":((-4.12,-13.74,9.8),(-.17,.01,1.16),52,0),
        "oversikt":((-6.01,-13.2,18.5),(-.24,.54,.89),61,0),
        "sted-1":((-1.68,-.677,1.42),(dx,1.53,1.14),31,4),
        "sted-2":((.77,-3.34,1.49),(-1.30,-.79,.54),33,6),
        "sted-3":((.71,-.525,1.13),(.21,.96,.874),32,3.9),
        "sted-4":((1.17,-3.79,2.23),(1.777,-.122,.445),37.5,6),
        "sted-5":((.31,.005,1.186),(3.71,0,1.031),30,9),
    }
    lyskilder = [
        lys((-2.2,-2.4,3.85),70,(1,.78,.52),1.21,(-1.5,-.2,.36),1.1),
        lys((1,-2.6,4.2),76,(.403,.598,1),2.1,(1.2,.2,.67),1.5),
        lys((.38,1.15,2.36),29,(1,.51,.19),1.3,(-.7,-1,.44),.38),
        lys((-.76,-1,2.08),16,(1,.85,.55),.63,(.28,.77,1.1),1.1),
        lys((3.13,1.2,2.63),52,(1,.53,.21),.67,(3.43,-.9,1.18),.23),
        lys((4,-2.45,2.32),40,(1,.75,.51),1.21,(3.38,.4,1.19),.45),
    ]
    lyskilder += [o for o in s.scene.objects if o.type=="LIGHT" and o.data.type=="SPOT"]
    trappelys = lys((dx,3.97,3.26),148,(1,.58,.23),1.37,(dx,2.39,0))
    side = boks(None,(X+.235,-2.119,1.275),(.465,1.18,2.55),kalk)
    vaktlys = lys((2.38,-.14,2.09),19,(1,.76,.53),1.07,(3.64,.14,1.32))
    forgrunn = [o for g in s.scene.objects if g.type=="EMPTY" and
                (g.name.startswith(("Avmontert","Kurv","Vognkurv","Vognstang")) or
                 (g.name.startswith("Krukke") and g.location.x>2)) for o in g.children_recursive]
    skinn = lys((X+.22,0,1.18),26,(1,.39,.072),.194)
    for navn in [*kamera,"mork","apen"]:
        if valg.bare and navn not in valg.bare:
            continue
        s.scene.camera.data.clip_start = .02
        skjul(vegg,navn!="sted-5")
        for o in forgrunn:
            o.hide_render = navn=="sted-5"
        trappelys.hide_render = navn!="oversikt"
        side.hide_render = navn!="sted-5"
        vaktlys.hide_render = navn=="mork"
        skjul(steg,navn!="oversikt")
        skinn.hide_render = navn!="apen"
        skjul(vokterdor,navn=="apen")
        for l in lyskilder:
            l.hide_render = navn=="mork"
        nr = int(navn[-1]) if navn.startswith("sted") else None
        fra,til,linse,fokus = kamera.get(navn,kamera["rom"])
        bilde(valg.ut,navn,fra,til,linse,{nr:punkter[nr]} if nr else punkter,
              dorer if not nr else {},ramme if navn=="oversikt" else {},
              valg.prove,1920 if nr else 2400,fokus)


if valg.rom == 1:
    bygg()
else:
    sys.modules["grav"] = sys.modules[__name__]
    import kamre
    kamre.bygg(valg.rom)
