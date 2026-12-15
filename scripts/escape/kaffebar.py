import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.dont_write_bytecode=True
from interior import *


kaffe=mat("Brent kaffe","35160f",0,.31,22)
deig=mat("Deig","f4cd83",0,.67,15,.002)
skorpe=stoff("Stekeskorpe",(.78,.351,.075),(.235,.041,.012),0,.57,37,.006,287)
vann=mat("Vann","39a6c6",.28,.15)

def bjelle(g):
    ramme(g,0,0,1.492,1.022,1.572,mork,.094)
    b(g,(0,0,1.489),(.926,.075,1.478),tre)
    skive(g,0,-.237,1.951,.086,.051,gull)
    st(g,(0,0,1.992),(0,-.234,1.992),.029,gull)
    l(g,[(.067*sin(i*.31),-.237+.067*cos(i*.31),1.954-i*.002) for i in range(137)],.012,gull)
    p(g,(0,-.237,1.236),[(0,.326),(.03,.33),(.076,.261),(.364,.183),(.428,.128),(.454,.015)],gull,48,2)
    ring(g,(0,-.237,1.317),.264,.264,.013,bronse)
    for z,r in [(1.246,.322),(1.275,.29),(1.552,.189)]:
        ring(g,(0,-.237,z),r,r,.006,bronse)
    for i in range(7):
        v=(i-3)*.324
        x=.212*sin(v)
        y=-.237-.212*cos(v)
        o(g,(x,y,1.424),(.008,.008,.021),bronse)
    st(g,(0,-.237,1.217),(0,-.237,1.295),.027,bronse)
    o(g,(0,-.237,1.192),(.076,)*3,gull)

def bunt(g):
    bord(g,d=.9)
    for i in range(19):
        b(g,(0,0,.802+.018*i),(1.028,.717,.018),papir,.006,(0,0,rng.uniform(-.041,.041)))
    avis(gruppeved(g,0,0,1.14),"NYHETER","MORGENUTGAVE")
    for v in [0,F]:
        a=gruppeved(g,0,0,0,v)
        d=.366 if v==0 else .531
        for x in [-.015,.008]:
            l(a,[(x,-d,.796),(x,-d,1.163),(x,d,1.163),(x,d,.796)],.012,tre,True)
        ring(a,(.07,0,1.18),.068,.039,.009,tre)

def paraply(g):
    for z in [.034,.193,.679,.714]:
        ring(g,(0,0,z),.259,.259,.017,gull)
    for i in range(16):
        x,y=.25*cos(i*pi/8),.25*sin(i*pi/8)
        st(g,(x,y,0),(x,y,.71),.008,bronse)
    skive(g,0,0,0,.241,.057,bronse)
    a=gruppeved(g)
    a.rotation_euler[1]=.138
    for i in range(12):
        v=i*tau/12
        st(a,(0,0,.09),(.163*sin(v),.163*cos(v),1.164+.05*cos(3*v)),.019,rod,.059)
    for i in range(12):
        v=tau*i/12
        st(a,(.138*sin(v),.138*cos(v),.947),(.174*sin(v),.174*cos(v),1.184+.05*cos(3*v)),.005,vin)
        o(a,(.17*sin(v),.17*cos(v),1.211+.05*cos(3*v)),(.014,.014,.018),gull)
    ring(a,(0,0,.758),.151,.151,.019,vin)
    l(a,[(0,0,1.126),(0,0,1.54),(-.116,0,1.712),(-.235,0,1.651),(-.244,0,1.553)],.036,eik,myk=True)

def meny(g):
    b(g,(0,0,1.537),(1.05,.052,1.357),svart)
    ramme(g,0,-.041,1.537,1.08,1.381,eik,.076)
    ramme(g,0,-.035,1.537,.975,1.271,papir,.009)
    for q in [-1,1]:
        for z in [.913,2.153]:
            o(g,(q*.49,-.072,z),(.017,.012,.017),gull)
    b(g,(0,-.11,.887),(1.136,.196,.063),tre)
    st(g,(.15,-.169,.943),(.32,-.148,.943),.023,hvit)
    tekst(g,"WIEN",0,-.044,1.027,.074,papir)
    tekst(g,"KAFFE",0,-.043,1.987,.194,papir)
    ring(g,(0,-.05,1.543),.279,.044,.011,hvit,front)
    ring(g,(.273,-.05,1.433),.077,.083,.011,hvit,front)
    l(g,[(-.277,-.05,1.54),(-.176,-.05,1.215),(.159,-.05,1.215),(.277,-.05,1.54)],.012,hvit,myk=True)
    ring(g,(0,-.051,1.19),.336,.033,.009,hvit,front)
    for x in [-.097,0,.097]:
        l(g,[(x+.026*sin(i*.398),-.047,1.63+i*.009) for i in range(24)],.007,papir)

def hatt(g):
    skive(g,0,0,0,.27,.048,mork)
    st(g,(0,0,.043),(0,0,1.921),.074,tre,.038)
    for i in range(6):
        a=gruppeved(g,0,0,0,i*pi/3)
        l(a,[(0,0,1.702),(.28,0,1.479),(.359,0,1.734)],.025,tre,myk=True)
        o(a,(.359,0,1.734),(.039,)*3,gull)
    a=gruppeved(g,0,0,1.834)
    a.rotation_euler[1]=.195
    p(a,Z,[(0,.49),(.034,.493),(.047,.312),(.294,.21),(.32,.154),(.311,.001)],deig,40,2)
    for i in range(18):ring(a,(0,0,.032),.318+i*.0095,.318+i*.0095,.005,eik)
    skive(a,0,0,.061,.301,.066,bla)
    for j in range(16):
        r=.277-j*.004
        ring(a,(0,0,.133+j*.011),r,r,.0047,eik)
    b(a,(0,-.302,.091),(.104,.024,.061),bla,.012)
    b(a,(0,-.32,.091),(.027,.018,.065),gull)

ingang=[(bjelle,1.248,1.561,1.907,.176),(bunt,.083,1.036,1.679,1.03),(paraply,-.544,.876,3.256,.229),
        (meny,1.237,1.525,2.734,.164),(hatt,.339,1.487,2.819,.296)]

def disk(g):
    b(g,(0,0,.455),(1.629,.798,.907),mork,.019)
    b(g,(0,0,.933),(1.655,.877,.081),marmor,.012)
    ramme(g,0,-.401,.445,1.439,.684,gull,.019)
    b(g,(0,-.437,.914),(1.655,.012,.015),gull)

def kopp(g,x,y,z,m=krem,v=0):
    a=gruppeved(g,x,y,z,v)
    p(a,Z,[(0,.087),(.019,.095),(.078,.155),(.217,.179),(.217,.159),(.031,.128),(.031,0)],m,36,2)
    ring(a,(0,0,.204),.174,.174,.008,blaa)
    ring(a,(.189,0,.116),.074,.063,.017,m,front)
    return a

def kvern(g):
    disk(g)
    skive(g,0,0,.976,.281,.069,svart)
    p(g,(0,0,1.043),[(0,.254),(.046,.264),(.196,.13),(.506,.22),(.536,.16)],rod)
    for z in [1.12,1.517]:ring(g,(0,0,z),.204,.204,.014,gull)
    p(g,(0,0,1.58),[(0,.127),(.172,.282),(.517,.292),(.531,.276),(.175,.268),(.02,.11)],glass,40,2)
    for j in range(6):
        for i in range(16):
            v=i*tau/16+.089*j
            r=min(.144+j*.021,.226)
            o(g,(r*cos(v),r*sin(v),1.683+j*.062),(.056,.041,.036),kaffe,(rng.random(),.15,v+F))
        skive(g,0,0,1.666+j*.062,r-.02,.062,kaffe)
    for j in range(3):
        x=.419+.061*j
        o(g,(x,-.206+.045*sin(j*11),.995),(.037,.026,.021),kaffe)
        b(g,(x,-.206+.045*sin(j*11),1.015),(.052,.003,.003),tre)
    skive(g,0,0,2.101,.301,.047,bronse)
    o(g,(0,0,2.157),(.082,.082,.053),svart)
    st(g,(0,-.139,1.455),(0,-.327,1.324),.066,stal,.094)

def maskin(g):
    disk(g)
    b(g,(0,0,1.036),(1.27,.761,.118),bronse,.045)
    b(g,(0,.133,1.402),(1.16,.386,.649),bronse,.059)
    for j in range(20):b(g,((j-9.5)*.055,-.217,1.094),(.024,.272,.021),stal)
    b(g,(0,0,1.791),(1.303,.659,.494),bronse,.095)
    b(g,(0,0,2.039),(1.198,.57,.039),gull,.017)
    for q in [-1,1]:
        x=q*.344
        ring(g,(x,-.35,1.787),.149,.149,.021,gull,front)
        st(g,(x,-.367,1.787),(x,-.325,1.787),.139,krem,n=40)
        for i in range(13):
            v=(i-6)*.327
            st(g,(x+.105*sin(v),-.373,1.787+.105*cos(v)),(x+.123*sin(v),-.373,1.787+.123*cos(v)),.005,svart)
        st(g,(x,-.385,1.787),(x+q*.051,-.385,1.864),.011,rod,.006)
        skive(g,x,-.217,1.465,.113,.096,stal)
        st(g,(x,-.237,1.505),(x+q*.252,-.433,1.489),.029,svart,.043)
        kopp(g,x,-.203,1.106,krem,pi if q<0 else 0)
        tekst(g,"bar",x,-.372,1.726,.031,svart)
        for j in [0,1,2,3]:
            v=(j-1.5)*.95
            tekst(g,str(j*3),x+.074*sin(v),-.374,1.787+.074*cos(v),.027,svart)
        st(g,(x,-.217,1.384),(x,-.217,1.49),.023,stal)
        l(g,[(.62*q,0,1.631),(.708*q,-.125,1.436),(.681*q,-.236,1.284)],.012,stal,myk=True)
        for z in [1.589,1.972]:
            o(g,(.521*q,-.325,z),(.021,.013,.021),gull)
    for j in range(2):
        b(g,(0,-.325,1.618+j*.328),(1.093,.021,.011),gull)
    tekst(g,"CAFE",0,-.349,1.792,.076,gull)

def kanne(g):
    disk(g)
    # Yttervegg, avrundet hellekant og innervegg er én sammenhengende flate.
    # Trekk snittene gradvis ut mot venstre fra halsen til leppen.
    snitt=[(0,.194,0),(.007,.228,0),(.038,.237,0),(.116,.235,0),
           (.342,.201,0),(.441,.194,.08),(.506,.201,.33),
           (.563,.219,.79),(.588,.227,.98),(.594,.228,1),
           (.596,.223,1),(.592,.218,1),(.565,.211,.81),
           (.506,.193,.33),(.441,.186,.08),(.342,.193,0),
           (.116,.227,0),(.046,.227,0),(.018,.202,0)]
    n=96
    kropp=p(g,(0,0,.974),[(z,r) for z,r,_ in snitt],stal,n,2)
    # Melkeoverflaten følger den samme utvidelsen ved tutens fot.
    melk=p(g,(0,0,1.477),[(0,.196),(.018,.199)],hvit,n,0)

    def form_tut(delmodell,i,utdrag,løft):
        for j in range(n):
            v=tau*j/n-pi-.16
            tut=utdrag*max(0,cos(v))**24
            punkt=delmodell.data.vertices[i*n+j].co
            punkt.x-=.121*tut
            punkt.y-=.022*tut
            punkt.z+=løft*tut

    for i,(_,_,utdrag) in enumerate(snitt):
        form_tut(kropp,i,utdrag,.042)
    form_tut(melk,0,.29,0)
    form_tut(melk,1,.36,0)
    l(g,[(.191,0,1.495),(.411,0,1.488),(.391,0,1.219),(.212,0,1.134)],.033,stal,myk=True)
    for i in range(85):
        v=rng.random()*tau
        r=rng.uniform(.025,.17)
        o(g,(r*cos(v),r*sin(v),1.492),(rng.uniform(.004,.014),)*3,krem)

def tarn(g):
    disk(g)
    skive(g,0,0,.977,.29,.023,krem)
    for i in range(5):
        a=kopp(g,.04*sin(i*3),0,1+i*.179,krem,0 if i%2 else pi)
        a.rotation_euler[1]=.175
    plante(g,-.526,.219,.976,.447)

def kasseapparat(g):
    disk(g)
    b(g,(0,0,1.099),(1.144,.724,.24),tre,.037)
    b(g,(0,-.371,1.099),(1.041,.065,.18),mork,.016)
    b(g,(0,-.419,1.107),(.258,.054,.046),gull)
    b(g,(0,.184,1.543),(1.067,.373,.737),gronn,.073)
    b(g,(0,.178,1.797),(.886,.416,.159),svart,.022)
    tekst(g,"0   0   0   0",0,-.042,1.791,.145,krem)
    b(g,(0,-.128,1.303),(1.04,.488,.208),gronn,.027,(.362,0,0))
    for i in range(3):
        for j in range(8):
            x,y,z=(j-3.5)*.122,-.307+i*.129,1.374+i*.051
            skive(g,x,y,z-.054,.02,.094,gull)
            skive(g,x,y,z+.04,.047,.027,gull)
            skive(g,x,y,z+.066,.039,.005,rod if j==7 else svart)
            tekst(g,str(j+1),x,y,z+.073,.053,krem,Z)
    l(g,[(.511,.143,1.603),(.627,.143,1.603),(.627,-.071,1.819),(.742,-.071,1.819)],.028,gull)

disken=[(kvern,.487,1.594,2.367,.196),(maskin,.487,1.54,2.201,.341),(kanne,.487,1.284,1.422,.76),
        (tarn,.487,1.508,1.929,.302),(kasseapparat,.487,1.461,2.171,.547)]

def mel(g):
    p(g,Z,[(0,.317),(.021,.411),(.43,.492),(.83,.372),(1.078,.304),(1.123,.399),
           (1.036,.393),(.94,.281),(.699,.39)],kalk,32,2)
    for i in range(25):
        v=i*tau/25
        x,y=cos(v),sin(v)
        l(g,[(.339*x,.339*y,.824),(.286*x,.286*y,.972),(.394*x,.394*y,1.097)],.012,eik,myk=True)
    o(g,(0,0,.879),(.317,.317,.21),papir)
    st(g,(0,0,1.015),(.249,0,1.506),.044,eik)
    o(g,(.233,0,1.538),(.126,.031,.182),eik,(0,.441,0))
    tekst(g,"MEL",0,-.458,.494,.136,tre)
    for i in [-1,1]:
        ring(g,(0,0,.497+i*.114),.448,.448,.011,rod)

def bolle(g):
    bord(g,m=eik)
    p(g,(0,0,.791),[(0,.196),(.051,.24),(.307,.389),(.448,.452),(.472,.438),(.451,.412),(.045,.201)],sol,40,2)
    ring(g,(0,0,1.24),.434,.434,.014,krem)
    o(g,(0,0,1.167),(.407,.405,.287),deig,n=40)
    for i in range(45):
        v,r=rng.random()*tau,rng.uniform(.047,.36)
        o(g,(r*sin(v),r*cos(v),1.168+.281*sqrt(1-(r/.406)**2)),(.019,.017,.013),deig)

def kjevle(g):
    bord(g,d=.941,m=eik)
    o(g,(0,-.044,.81),(.433,.378,.047),deig,n=48)
    a=gruppeved(g,0,0,.957,-.28)
    st(a,(-.379,0,0),(.379,0,0),.106,eik,n=40)
    for q in [-1,1]:
        st(a,(q*.379,0,0),(q*.6,0,0),.031,tre,.054)
        o(a,(q*.588,0,0),(.041,.056,.056),tre)
        for i in range(2):ring(a,(q*(.32+.036*i),0,0),.107,.107,.005,tre,(0,F,0))
    for i in range(84):
        o(g,(rng.uniform(-.574,.57),rng.uniform(-.437,.438),.797),(.015,.011,.005),papir)

def ovn(g):
    tegl=[mat("Tegl",f,ru=.86,dybde=.007) for f in ("893f26","a75132","733423","91361b")]
    sot=mat("Sot","261812",ru=.95)
    glo=mat("Glør","ff5816",ru=.93,glod=1.8)
    b(g,(0,0,.457),(1.422,.96,.914),sot)
    b(g,(0,.431,1.532),(1.422,.11,1.286),sot)
    b(g,(0,0,2.056),(1.422,.936,.261),tegl[1])
    for q in [-1,1]:
        b(g,(q*.601,0,1.528),(.22,.94,1.19),tegl[0])
        for j in range(3):
            b(g,(q*.542,-.555,.995+j*.132),(.206,.212,.125),kalk,.014)
            for i in range(3):
                b(g,(q*.527,-.311+i*.291,.995+j*.132),(.16,.283,.125),rng.choice(tegl),.008)
    # Hvelvet er åpent hele veien fra steinkarmen til den sotede bakveggen.
    def punkt(v,q):
        return (q*.529*sin(v),1.325+.529*cos(v))
    for q in [-1,1]:
        for i in range(12):
            a,bue=i*F/12,(i+1)*F/12
            felt(g,[punkt(a,q),punkt(bue,q),(q*.707,1.325+.529*cos(bue)),(q*.707,1.325+.529*cos(a))],-.466,tegl[0])
    for i in range(13):
        v=(i-6)*pi/13
        x,z=.542*sin(v),1.325+.542*cos(v)
        b(g,(x,-.555,z),(.128,.212,.206),kalk,.012,(0,v,0))
        for j in range(3):
            b(g,(x,-.306+j*.291,z),(.127,.286,.189),rng.choice(tegl),.007,(0,v,0))
    for j in range(4):
        for i in range(6):
            b(g,((i-2.5)*.227,-.515,.115+j*.196),(.216,.061,.186),rng.choice(tegl),.008)
    b(g,(0,-.227,.862),(1.542,1.189,.131),kalk,.021)
    b(g,(0,-.47,2.162),(1.521,.273,.133),eik)
    for i in range(103):
        x,y=rng.uniform(-.414,.414),rng.uniform(.027,.333)
        kull=i%3!=0
        b(g,(x,y,.975 if kull else .954),(.081,.063,.059),sot if kull else glo,.011,
          (rng.random(),rng.random(),rng.random()))
    for j in range(3):
        x=(j-1)*.261
        a=gruppeved(g,x,-.426+rng.uniform(-.055,.072),1.008,rng.uniform(-.156,.128))
        o(a,Z,(.125,.261,.102),skorpe,n=48)
        for k in range(4):
            y=(k-1.5)*.084
            snitt=[]
            for i in range(-6,7):
                u,v=i*.012,y+i*.005
                snitt.append((u,v,.102*sqrt(1-(u/.125)**2-(v/.261)**2)))
            l(a,snitt,.009,deig,bredder=[sin(i*pi/12) for i in range(13)])
    lys((1.655,.794,1.16),6,(1,.196,.024),.17)

def horn(g):
    bord(g,d=.844,m=eik)
    for x in [-.532,.532]:b(g,(x,0,.813),(.031,.688,.043),svart)
    for i in range(17):
        st(g,(-.541,(i-8)*.042,.839),(.541,(i-8)*.042,.839),.009,stal)
    kant=mat("Smørdeig","e39b44",ru=.57,dybde=.002)
    for i in range(6):
        a=gruppeved(g,(i%3-1)*.342,(-.137 if i<3 else .155),.902,rng.uniform(-.26,.26))
        for j in range(-7,8):
            v=j*.195
            r=.078-.008*abs(j)
            pos=(.131*sin(v),.144*cos(v)-.076,r*.84-.051)
            o(a,pos,(.034,r,r*.912),skorpe,(0,0,-v),28)
            ring(a,pos,r*.891,r*.973,.0021,kant,(0,F,-v))

bakeri=[(mel,-.298,.796,2.906,.399),(bolle,.36,1.143,1.58,.555),(kjevle,.24,.884,1.53,.996),
        (ovn,.647,1.443,2.644,.184),(horn,-.16,.943,1.509,.979)]

def sitron(g):
    vase(g,0,0,0,.593,.302,bronse)
    st(g,(0,0,.461),(-.021,0,1.491),.064,tre,.031)
    for i in range(16):
        v=i*2.39
        x,y,z=.402*cos(v),.312*sin(v),1.169+i*.056
        st(g,(0,0,1.077+i*.024),(x,y,z),.02,tre,.009)
        for j in range(4):blad(g,x,y,z,.24,.079,gronn if j%3 else lysgronn,v+j*1.57)
    for x,y,z in [(-.327,-.36,1.547),(.058,-.371,1.829),(.312,-.29,1.264)]:
        st(g,(x,y+.1,z+.13),(x,y,z+.082),.012,tre)
        o(g,(x,y,z),(.099,.094,.138),sol,(0,x,0),24)
        o(g,(x,y,z-.124),(.024,.024,.031),sol)

def lesing(g):
    bord(g,w=1.53,d=1.103,m=tre)
    for i in range(4):
        a=gruppeved(g,-.154+i*.117,.13-i*.099,.812+.027*i,.59-.351*i)
        a.scale=(.728,)*3
        avis(a,"NYHETER","MORGENUTGAVE")
        st(a,(-.547,-.358,.014),(-.547,.359,.014),.022,eik)
        st(a,(-.547,-.574,.014),(-.547,-.362,.014),.036,mork)
        ring(a,(-.547,.421,.013),.056,.056,.012,gull)

def kurv(g):
    for q in [-1,1]:
        for j in [-1,1]:st(g,(q*.327,j*.316,0),(q*.298,j*.262,.51),.036,eik)
        l(g,[(q*.31,-.287,.429),(q*.345,-.33,.91),(q*.415,.263,.872),(q*.352,.302,.453)],.031,eik,myk=True)
    skive(g,0,0,.414,.439,.067,tre)
    for j in range(15):
        v=(j-7)*.187
        l(g,[(.43*sin(v),.412*cos(v),.426),(.493*sin(v),.5*cos(v),1.271+.122*cos(v))],.022,eik)
    for i in range(25):
        r=.43+.063*i/25
        l(g,[((r+.012*(-1)**(i+j))*sin(j*.187),(r+.012*(-1)**(i+j))*cos(j*.187),
                .477+i*.034+.122*cos(j*.187)*i/25) for j in range(-7,8)],.016,eik,myk=True)
    for j in range(11):
        b(g,((j-5)*.061,-.082,.564),(.077,.578,.164),krem if j%2 else gronn,.035)

def marmorbord(g):
    skive(g,0,0,0,.329,.051,svart)
    skive(g,0,0,.047,.056,.78,gull)
    skive(g,0,0,.81,.572,.067,marmor)
    ring(g,(0,0,.834),.571,.571,.012,gull)
    skive(g,-.177,.121,.881,.239,.027,krem)
    a=kopp(g,-.177,.121,.911,krem,-.264)
    skive(a,0,0,.167,.152,.013,kaffe)
    ring(a,(0,0,.181),.144,.144,.007,skorpe)
    for j in range(5):
        sk=.006-j*.00089
        l(a,[(sk*16*sin(t)**3,.021*j+sk*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)),.1813+j*.00021)
             for t in [i*tau/54 for i in range(54)]],.007,papir,True)
    o(g,(.261,.148,.902),(.053,.081,.018),stal,(0,0,.39))
    st(g,(.273,.124,.903),(.384,-.105,.897),.012,stal,.018)
    v=gruppeved(g,.164,-.218,.916,.256)
    for q in [-1,1]:
        ring(v,(q*.123,0,0),.101,.079,.012,svart)
        l(v,[(q*.226,0,0),(q*.213,.081,-.016),(q*.068,.299,-.026),(q*.026,.337,-.023)],.008,mork,myk=True)
    st(v,(-.031,0,0),(.031,0,0),.009,gull)

def fisk(g):
    skive(g,0,0,0,.315,.071,kalk)
    p(g,(0,0,.061),[(0,.279),(.38,.14),(.486,.254),(.603,.56),(.799,.611),(.823,.567),(.662,.5)],kalk,48,2)
    ring(g,(0,0,.837),.596,.596,.042,kalk)
    skive(g,0,0,.763,.551,.042,vann)
    for i in range(3):ring(g,(.176,0,.804),.103+i*.092,.094+i*.087,.006,lysgronn)
    o(g,(-.173,0,.897),(.207,.201,.174),kalk)
    a=gruppeved(g,-.106,0,1.284)
    a.rotation_euler[1]=-.264
    o(a,Z,(.304,.139,.163),bronse,n=32)
    for q in [-1,1]:
        o(a,(-.38,0,.084*q),(.136,.024,.076),bronse,(0,.517*q,0))
        o(a,(.176,.117*q,.042),(.036,)*3,gull)
        o(a,(.182,.142*q,.043),(.016,)*3,svart)
        o(a,(-.117,.122*q,-.041),(.128,.047,.046),bronse,(0,-.325,0))
    for i in range(7):
        x=i*.049-.175
        for j in range(3):
            z=(j-1)*.063
            y=-.14*sqrt(1-(x/.31)**2-(z/.172)**2)
            l(a,[(x-.018,y+.002,z-.027),(x-.028,y-.004,z),(x-.018,y+.002,z+.027)],.004,gull,myk=True)
    ring(a,(.3,0,0),.038,.041,.012,gull,(0,F,0))
    l(g,[(.188+.321*i/28,0,1.364+.494*i/28-1.045*(i/28)**2) for i in range(29)],.009,vann)

hage=[(sitron,.51,1.153,4.153,.232),(lesing,.11,.873,1.961,1.047),(kurv,-.395,.763,2.684,.329),
      (marmorbord,.378,.926,1.455,1.011),(fisk,-.099,.852,2.944,.374)]

bygg("kaffebar",[bla,gronn,kalk,lysgronn],[ingang,disken,bakeri,hage])
