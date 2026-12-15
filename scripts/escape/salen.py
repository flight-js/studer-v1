import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.dont_write_bytecode=True
from interior import *


emalje=mat("Flaskegrønn emalje","133b36",.2,.24,22,.00015)
billett=mat("Blått kartongpapir","569ddd",0,.68,42,.00017)
trykk=mat("Trykksverte","132e40",0,.6,65,.00016)

def bue(g,r,y,z,m,d):
    l(g,[(r*cos(i*pi/64),y,z+r*sin(i*pi/64)) for i in range(65)],d,m)

def papirremse(g):
    # Perforert remse med fortløpende numre på en messingaksling.
    a=gruppeved(g,-.445,-.359,.974,-.082)
    st(a,(-.114,0,.146),(.114,0,.146),.133,billett,n=64)
    for q in [-1,1]:
        for j in range(12):
            ring(a,(q*.115,0,.146),.046+.007*j,.046+.007*j,.0021,papir,(0,F,0))
        st(a,(.114*q,0,.146),(.127*q,0,.146),.049,kalk)
        st(a,(.127*q,0,.146),(.132*q,0,.146),.031,trykk)
    # Papiret følger rullen nedover og henger over kanten på marmoren.
    punkter=[(-.134*sin(t),.146+.134*cos(t)) for t in (pi*i/44 for i in range(23))]
    punkter += [(-.146,.067),(-.206,.028),(-.26,.019),(-.298,-.025),(-.312,-.12),(-.322,-.285)]
    v=[(x,y,z) for y,z in punkter for x in [-.109,.109]]
    nett("Billettrull",v,[(i,i+2,i+3,i+1) for i in range(0,len(v)-2,2)],billett,a,glatt=True)
    for q in [-1,1]:
        l(a,[(.093*q,y-.002,z+.001) for y,z in punkter],.002,trykk)
    for i in range(13):
        x=(i-6)*.015
        b(a,(x,-.142,.154),(.007,.003,.005),trykk)
        b(a,(x,-.323,-.146),(.008,.004,.005),trykk)
    for z,t,y in [(-.075,"0417",-.315),(-.221,"0418",-.328)]:
        tekst(a,"PARIS",0,y,z+.023,.042,trykk,(F+.08,0,0))
        tekst(a,t,0,y-.003,z-.022,.03,trykk,(F+.08,0,0))
    tekst(a,"BILLET",0,-.14,.183,.041,trykk)
    # Løs billett på disken.
    a=gruppeved(g,.02,-.496,.974,.14)
    b(a,Z,(.326,.152,.003),billett,.001)
    for q in [-1,1]:
        b(a,(0,q*.061,.002),(.304,.003,.002),trykk)
        b(a,(q*.152,0,.002),(.003,.122,.002),trykk)
    tekst(a,"PARIS",-.039,0,.003,.052,trykk,Z)
    tekst(a,"0419",.103,0,.003,.026,trykk,(0,0,F))
    b(a,(.062,0,.002),(.002,.121,.002),trykk)

def ringeklokke(g):
    a=gruppeved(g,.473,-.336,.977)
    p(a,Z,[(0,.145),(.014,.161),(.032,.164),(.044,.141),(.065,.131),(.069,.101)],svart,64,2)
    p(a,Z,[(.07,.126),(.079,.138),(.098,.129),(.145,.114),(.19,.07),(.201,.018)],gull,64,2)
    for z,r in [(.015,.16),(.044,.142),(.083,.135),(.191,.065)]:
        ring(a,(0,0,z),r,r,.004,bronse)
    skive(a,0,0,.195,.02,.044,bronse)
    o(a,(0,0,.241),(.053,.053,.015),gull,n=36)

def luke(g):
    # Inntrukket kontor bak buen, med posthyller, små skuffer og en tent pendel.
    b(g,(0,.77,1.325),(1.536,.086,2.51),mork)
    for q in [-1,1]:
        b(g,(q*.726,.389,1.256),(.09,.84,2.51),stamme,.013)
        b(g,(q*.68,.331,2.078),(.051,.649,.057),gull)
    b(g,(0,.352,2.301),(1.507,.792,.113),tre)
    for j in range(4):
        for i in range(6):
            x=(i-2.5)*.219
            z=1.09+j*.173
            b(g,(x,.648,z),(.212,.144,.164),tre,.008)
            ramme(g,x,.568,z,.1,.048,bronse,.009)
            b(g,(x,.566,z),(.088,.005,.036),kalk)
            o(g,(x,.547,z-.048),(.019,.024,.013),gull)
    for x in [-.55,-.32,.4]:
        for j in range(4):
            b(g,(x,.33,.988+j*.041),(.243,.249,.039),papir if j%2 else tre,.003,(0,0,j*.17))
    st(g,(0,.315,1.871),(0,.315,2.228),.011,bronse)
    p(g,(0,.315,1.723),[(0,.153),(.021,.154),(.059,.083),(.138,.054),(.152,.027)],emalje,48,2)
    ring(g,(0,.315,1.732),.152,.152,.006,gull)
    o(g,(0,.315,1.714),(.084,.084,.067),lysende,n=32)
    lys((-3.31,.615,1.611),9,(1,.57,.206),.077)
    # Panel, sokkel og profilert belistning.
    b(g,(0,.136,.458),(1.477,.877,.916),tre,.018)
    b(g,(0,-.314,.497),(1.107,.044,.591),stamme,.009)
    for w,h,y,d,m in [(1.202,.65,-.341,.054,mork),(1.17,.618,-.365,.012,gull),(1.105,.558,-.353,.031,tre)]:
        ramme(g,0,y,.5,w,h,m,d)
    for z,w,d,h,m in [(.068,1.547,.979,.136,mork),(.139,1.519,.943,.017,gull),
                       (.842,1.531,1.072,.046,tre),(.881,1.558,1.178,.027,gull),
                       (.927,1.581,1.223,.089,marmor)]:
        b(g,(0,.012,z),(w,d,h),m,.01)
    # Smal midtåpning, dreide spiler og en solformet vifte over luka.
    for q in [-1,1]:
        b(g,(q*.672,.046,1.634),(.154,.216,1.37),stamme,.01)
        for i in range(-2,3):
            st(g,(q*.672+i*.024,-.066,1.087),(q*.672+i*.024,-.066,2.003),.009,mork)
        for z in [1.031,2.052,2.247]:
            for dz,w,h,m in [(-.037,.176,.049,tre),(0,.191,.022,gull),(.023,.164,.029,bronse)]:
                b(g,(q*.671,.025,z+dz),(w,.266,h),m,.006)
        for i in range(1,6):
            x=q*i*.1
            top=1.42
            bot=1.145+sqrt(.047-x*x) if i<3 else .968
            st(g,(x,0,bot),(x,0,top),.009,bronse,n=24)
            for z in [bot+.033,top-.03]:
                skive(g,x,0,z-.018,.017,.036,gull)
                o(g,(x,0,z),(.019,.019,.024),gull)
        for x in [.218,.574]:
            st(g,(q*x,0,.976),(q*x,0,1.145 if x<.3 else 1.421),.023,gull)
            skive(g,q*x,0,.97,.044,.047,bronse)
    for r,y,d,m in [(.597,.013,.045,mork),(.581,-.024,.021,gull),(.552,-.017,.009,bronse)]:
        bue(g,r,y,1.421,m,d)
    bue(g,.218,-.014,1.145,gull,.022)
    st(g,(0,0,1.37),(0,0,1.422),.013,gull)
    st(g,(-.57,-.022,1.42),(.57,-.022,1.42),.014,gull)
    for i in range(13):
        v=i*pi/12
        st(g,(.124*cos(v),-.034,1.42+.124*sin(v)),(.549*cos(v),-.034,1.42+.549*sin(v)),.008,gull)
    bue(g,.121,-.039,1.42,gull,.017)
    for q in [-1,1]:
        for j in range(3):
            ring(g,(q*(.296+j*.1),-.013,1.199),.046,.132,.006,gull,front)
    # Porselensskilt og gesims.
    b(g,(0,.035,2.153),(1.32,.209,.286),tre,.024)
    b(g,(0,-.087,2.154),(1.159,.042,.211),emalje,.016)
    ramme(g,0,-.113,2.154,1.126,.183,gull,.009)
    tekst(g,"B I L L E T S",0,-.121,2.156,.12,krem)
    for q in [-1,1]:
        for i in range(4):
            o(g,(q*(.393+.039*i),-.124,2.154),(.015,.009,.029 if i==1 else .01),gull)
    for z,w,h,m in [(2.298,1.472,.062,mork),(2.34,1.521,.029,gull),(2.391,1.581,.073,tre)]:
        b(g,(0,.266,z),(w,.803,h),m,.011)
    bue(g,.273,-.042,1.42,gull,.007)
    for i in range(12):
        v=(i+.5)*pi/12
        st(g,(.485*cos(v),-.034,1.42+.485*sin(v)),(.563*cos(v),-.034,1.42+.563*sin(v)),.006,gull)
        o(g,(.49*cos(v),-.034,1.42+.49*sin(v)),(.016,.013,.038),gull,(0,F-v,0))
    papirremse(g)
    ringeklokke(g)

def byste(g):
    for z,w,h,m in [(0,.74,.111,gull),(.111,.602,.829,gronn),(.944,.724,.089,kalk)]:
        b(g,(0,0,z+h/2),(w,w,h),m,.014)
    b(g,(0,-.31,.797),(.261,.033,.087),gull)
    p(g,(0,0,1.034),[(0,.249,.18),(.083,.221,.127),(.178,.475,.21),(.276,.403,.175),(.368,.13,.12),(.61,.121,.105)],hvit,32,2)
    a=gruppeved(g,0,0,1.757,-.296)
    p(a,Z,[(-.261,.072,.073,0,-.091),(-.181,.151,.146,0,-.058),(-.044,.203,.214),(.163,.189,.201),(.25,.141,.167)],hvit,32,2)
    for q in [-1,1]:
        o(a,(q*.078,-.189,-.034),(.051,.022,.019),kalk)
        o(a,(q*.194,0,-.046),(.028,.048,.075),hvit)
        l(a,[(q*.02,-.218,.016),(q*.084,-.203,.041),(q*.151,-.136,.026)],.014,hvit,myk=True)
        l(a,[(0,-.206,-.155),(q*.027,-.207,-.149),(q*.06,-.19,-.157)],.009,kalk,myk=True)
    p(a,(0,-.209,0),[(-.12,.031,.045),(-.088,.032,.067),(.028,.013,.019)],hvit)
    for i in range(46):
        u=i*2.4
        r=.193*sqrt(i/46)
        o(a,(r*cos(u),r*sin(u),.253-i*.0033),(.063,.083,.073),hvit,(.1,.6,u))

    for q in [-1,1]:
        for i in range(6):
            x=q*(.158+i*.006)
            l(a,[(x,-.055,.149),(x*1.046,-.063,.024),(x*.94,-.046,-.12)],.011,hvit,myk=True)
        for i in range(5):
            l(g,[(q*(.07+i*.018),-.106,1.459),(q*.205,-.182,1.272+i*.019),
                (q*.335,-.114,1.177+i*.031)],.013,hvit,myk=True)
    tekst(g,"PARIS",0,-.33,.798,.045,mork)

def trapp(g):
    for j in range(7):
        y=-.81+j*.273
        b(g,(0,y,.075*(j+1)),(1.204,.28,.15*(j+1)),marmor,.012)
        b(g,(0,y-.142,.15*(j+1)-.017),(1.245,.032,.018),gull)
        for q in [-1,1]:
            skive(g,q*.557,y,.15*(j+1),.019,.566,gull)
            for z in [.004,.073,.431,.51]:
                skive(g,q*.557,y,.15*(j+1)+z,.042 if z<.01 else .03,.028,bronse)
    for q in [-1,1]:
        st(g,(q*.557,-.91,.661),(q*.557,.921,1.67),.039,gull)
        o(g,(q*.557,-.91,.661),(.066,)*3,gull)

def klokke(g):
    st(g,(0,-.06,1.592),(0,.131,1.592),.524,mork,n=64)
    st(g,(0,-.074,1.592),(0,-.061,1.592),.481,papir,n=64)
    for r in [.493,.518,.346]: ring(g,(0,-.084,1.592),r,r,.015,gull,front,80)
    for i in range(60):
        t=i*tau/60
        x,z=sin(t),cos(t)
        if not i%5:
            tekst(g,"XII I II III IV V VI VII VIII IX X XI".split()[i//5],.404*x,-.082,1.592+.404*z,.083,svart)
        st(g,(.311*x,-.08,1.592+.311*z),(.331*x,-.08,1.592+.331*z),.004,svart)
    tekst(g,"P A R I S",0,-.086,1.412,.035,mork)
    for i in range(60):
        t=tau*i/60
        o(g,(.467*sin(t),-.081,1.592+.467*cos(t)),(.007,)*3,gull)
    for x,z in [(-.189,.137),(.26,.19)]:
        st(g,(0,-.103,1.592),(x,-.103,1.592+z),.019,svart,.004)
    o(g,(0,-.121,1.592),(.034,)*3,gull)

vest=[(luke,.35,1.481,3.199,.26),(jakke,1.16,1.325,2.622,.121),
      (byste,.226,1.498,2.164,.147),(trapp,-.131,.919,3.781,.625),(klokke,1.236,1.592,1.97,.112)]

def tauverk(g):
    for x in [-.59,.59]:
        p(g,(x,0,0),[(0,.151),(.047,.153),(.106,.051),(.16,.025),(.924,.021),(.974,.058)],gull,32,1)
        o(g,(x,0,1.016),(.072,)*3,gull)
    l(g,[(-.59,0,.925),(-.26,0,.693),(0,0,.645),(.26,0,.693),(.59,0,.925)],.052,rod,myk=True)
    b(g,(0,0,.009),(1.48,.696,.011),vin)
    for q in [-1,1]:
        skive(g,q*.59,0,.889,.038,.09,bronse)
        for z in [.204,.83]:ring(g,(q*.59,0,z),.031,.031,.01,gull)
        for i in range(2):
            b(g,(0,q*(.288+i*.026),.016),(1.442,.009,.003),eik)
        for i in range(20):
            t=i/19
            l(g,[(q*(.59-.59*t),-.046,.922-.277*(1-(1-t)**2)),
                 (q*(.59-.59*t+.014),-.05,.949-.277*(1-(1-t)**2))],.003,vin)

def tom(g):
    b(g,(0,0,1.617),(.886,.022,1.254),mat("Solbleket","ca7560"))
    for q in [-1,1]:
        o(g,(.332*q,-.021,2.189),(.017,.021,.017),gull)
        l(g,[(q*.33,-.032,2.183),(q*.326,-.061,2.083)],.005,mork)
    b(g,(0,-.024,.885),(.388,.044,.122),gull)
    # Et avtrykk etter rammen og hullene etter festene.
    ramme(g,0,-.012,1.617,.831,1.207,mat("Skygge","945443",ru=.81),.012)
    for q in [-1,1]:
        for z in [1.127,2.107]:
            o(g,(q*.397,-.02,z),(.011,.006,.011),mork)
    tekst(g,"1911",0,-.049,.885,.079,svart)

def vakt(g):
    bord(g,.793,.716,.791,eik)
    for q in [-1,1]:
        skive(g,q*.335,.273,.777,.029,1.048,eik)
        o(g,(q*.335,.273,1.837),(.049,)*3,gull)
    for i in range(6):
        skive(g,(i-2.5)*.098,.273,.781,.018,.945,eik)
    b(g,(0,.268,1.623),(.694,.072,.174),eik,.024)
    b(g,(0,0,.843),(.781,.68,.126),vin,.064)
    a=gruppeved(g,0,-.102,.902,.28)
    p(a,Z,[(0,.178),(.098,.18),(.155,.274),(.19,.235),(.196,.181)],bla,40,2)
    o(a,(0,-.148,.025),(.173,.158,.021),svart)
    ring(a,(0,0,.091),.19,.19,.009,gull)
    o(a,(0,-.193,.101),(.034,.014,.041),gull)
    ring(a,(0,0,.039),.182,.182,.006,gull)

def radio(g):
    b(g,(0,0,1.094),(1.277,.482,.066),eik,.017)
    b(g,(0,0,1.356),(.794,.234,.451),svart,.045)
    ramme(g,0,-.116,1.356,.739,.39,stal,.011)
    for i in range(19):
        b(g,(-.172,-.124,1.22+i*.015),(.32,.019,.006),stal)
    for x in [.111,.269]:
        st(g,(x,-.17,1.277),(x,-.118,1.277),.061,stal)
        ring(g,(x,-.174,1.277),.041,.041,.008,svart,front)
    b(g,(.173,-.127,1.459),(.313,.017,.096),krem)
    for i in range(17):
        b(g,(.042+.016*i,-.138,1.47),(.003,.004,.05 if i%4 else .073),svart)
    tekst(g,"F M",-.187,-.13,1.548,.028,krem)
    b(g,(.222,-.15,1.462),(.006,.012,.089),rod)
    for x in [.111,.269]:
        for j in range(20):
            v=tau*j/20
            st(g,(x+.048*sin(v),-.175,1.277+.048*cos(v)),(x+.057*sin(v),-.175,1.277+.057*cos(v)),.0015,gull)
    st(g,(.23,.058,1.57),(.537,.061,1.963),.008,stal)
    l(g,[(-.274,0,1.566),(-.267,0,1.708),(.264,0,1.708),(.274,0,1.566)],.018,mork)

def monter(g):
    bord(g,1.284,.937,.93,mork)
    avis(gruppeved(g,0,0,.95))
    for q in [-1,1]:
        for a in [-1,1]:
            skive(g,.592*q,.405*a,.919,.014,.278,gull)
    for q in [-1,1]:
        b(g,(q*.598,0,1.182),(.021,.838,.024),gull)
        b(g,(0,q*.412,1.182),(1.217,.021,.024),gull)
    # Lav refleksjon i utstillingsglasset, også når taklyset speiles i avisa.
    belegg=glass.copy()
    belegg.name="Antirefleksglass"
    bsdf=belegg.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["IOR"].default_value=1.0
    b(g,(0,0,1.181),(1.21,.823,.008),belegg)
    b(g,(0,-.126,.964),(.308,.242,.008),trykk)
    tekst(g,"PARIS",0,-.098,.976,.063,papir,Z)
    tekst(g,"1911",0,-.168,.976,.053,papir,Z)

sal=[(tauverk,-.435,.616,2.081,.416),(tom,1.312,1.533,2.591,.153),(vakt,.056,1.019,3.236,.451),
     (radio,1.12,1.492,1.682,.273),(monter,.3,1.012,1.711,.942)]

def staffeli(g):
    for q in [-1,1]:
        st(g,(q*.481,-.098,0),(q*.047,.184,1.934),.037,eik)
    st(g,(0,.613,0),(0,.137,1.986),.04,tre)
    b(g,(0,.006,.883),(1.186,.153,.078),eik)
    b(g,(0,0,1.309),(1.058,.063,.782),papir,.013)
    b(g,(0,-.037,1.416),(1.048,.011,.522),lysgronn)
    o(g,(.297,-.051,1.493),(.104,.01,.104),sol)
    for j,m in enumerate([blaa,gronn,tre]):
        r=[(-.52,1.118)]+[(i*.104,1.359-.052*j+.122*sin(6*i*.104+j)) for i in range(-5,6)]+[(.52,1.118)]
        felt(g,r,-.056-j*.009,m)
    for j in range(80):
        x=rng.uniform(-.49,.48)
        z=rng.uniform(1.14,1.31)
        l(g,[(x,-.081,z),(x+.031,-.081,z+.007)],.003,tre if j%3 else eik)
    for i in range(7):
        l(g,[(-.46+i*.137,-.066,.981),(-.396+i*.137,-.066,1.071)],.006,tre)

def pensler(g):
    bord(g,1.172,.783,.845)
    p(g,(0,0,.846),[(0,.112),(.017,.141),(.29,.138),(.303,.144),(.303,.122),(.018,.125)],glass,32,0)
    skive(g,0,0,.857,.124,.112,blaa)
    for j,m in enumerate([rod,eik,blaa,gronn,sol]):
        x=(j-2)*.104
        h=1.486+sin(j*2)*.063
        st(g,(0,0,.872),(x,-.043,h),.014,m,.022)
        st(g,(x,-.043,h),(x*1.109,-.05,h+.081),.024,stal)
        o(g,(x*1.18,-.063,h+.123),(.031,.021,.061),tre,(0,x*1.47,0))
        o(g,(x*1.25,-.064,h+.164),(.023,.019,.028),m)
        o(g,(.329,.116-j*.067,.856),(.037,.029,.012),m)
        for i in range(7):
            r=rng.uniform(.002,.009)
            o(g,(.329+rng.uniform(-.058,.082),.116-j*.067+rng.uniform(-.044,.044),.847),(r,r*.76,.002),m)
        for i in range(2):
            y=-.044-i*.004
            z=h+.016+i*.039
            st(g,(x*(1.02+i*.05),y,z),(x*(1.03+i*.05),y,z+.007),.025,bronse)

def lupe(g):
    bord(g,h=.82)
    skive(g,-.321,0,.82,.194,.066,svart)
    for x,z,u,v in [(-.321,.881,-.397,1.436),(-.397,1.436,.103,1.094),(.103,1.094,.146,1.231)]:
        st(g,(x,0,z),(u,0,v),.024,gull)
        o(g,(x,0,z),(.05,.044,.05),svart)
    for r,m in [(.307,gull),(.279,svart)]:ring(g,(.146,0,1.506),r,r,.02,m,front,72)
    o(g,(.146,0,1.506),(.273,.039,.273),glass,n=48)
    b(g,(.191,0,.85),(.597,.356,.041),papir,.008)
    for j in range(3):
        ring(g,(.166,.016,.872),.071+j*.032,.058+j*.013,.002,bronse)
    for j in range(10):
        o(g,(.138+.118*cos(tau*j/10),.012+.063*sin(tau*j/10),.875),(.011,.012,.006),gull)

def hefte(g):
    bord(g,h=.931,m=mork)
    b(g,(0,0,.968),(1.026,.665,.041),vin)
    for q in [-1,1]:
        b(g,(q*.246,0,1.021),(.471,.612,.082),papir,.023)
        for j in range(3):
            b(g,(q*.246,j*.052,1.068+j*.005),(.354,.362,.003),gull,.001,(0,0,.046*j*q))

def rammer(g):
    for i in range(3):
        a=gruppeved(g,(i-1)*.28,.37-.352*i,.035,-.12)
        for d,m in [(0,mork),(.029,gull),(-.047,bronse),(-.073,gull)]:
            ramme(a,0,d*.42,.891,.904+d,1.633+d,m,.058)
        for q in [-1,1]:
            for j in range(17):
                o(a,(q*.441,-.051,.128+j*.096),(.034,.022,.042),gull)

verk=[(staffeli,.412,1.197,2.812,.342),(pensler,-.332,1.311,1.835,.451),(lupe,.463,1.276,1.941,.336),
      (hefte,-.134,1.064,1.589,1.015),(rammer,.149,.934,3.201,.377)]

def kasseverk(g):
    b(g,(0,0,.146),(1.327,.957,.287),eik)
    b(g,(0,0,.311),(1.204,.833,.053),vin)
    for q in [-1,1]:
        b(g,(q*.621,0,.471),(.079,.955,.552),eik,.017)
        b(g,(0,q*.44,.477),(1.292,.074,.554),eik)
        b(g,(q*.397,-.487,.399),(.074,.029,.692),tre)
        for h in [.124,.669]:
            o(g,(q*.397,-.51,h),(.016,)*3,stal)

def gardin(g):
    st(g,(-.682,.016,2.395),(.682,.016,2.395),.026,gull)
    for i in range(19):
        x=(i-9)*.061
        y=.052*sin(2.214*i)
        p(g,Z,[(.067,.079,.063,x,y),(.171,.077,.063,x,y),
             (.911,.047,.056,x*.52-.193,y*.439),(1.071,.035,.038,x*.42-.196,y*.422),
             (1.886,.079,.079,x,y),(2.359,.068,.066,x,y)],silke,14,2)
        ring(g,(x,0,2.36),.03,.069,.009,gull,(0,F,0))
    for i in range(4):ring(g,(-.181,0,1.02+i*.029),.316,.119,.019,gull)
    l(g,[(-.34,-.092,1.071),(.134,-.158,1.022),(.192,-.193,.669)],.019,gull,myk=True)
    p(g,(.192,-.193,.68),[(-.193,.065),(-.124,.054),(-.042,.026),(0,.049)],gull)

def portrett(g):
    # Lokalt arkivert, fri reproduksjon. Lisens og filhash i ASSETS_LICENSES.md.
    m=stoff("Olje på tre",(.4,.3,.15),ru=.79)
    n=m.node_tree.nodes
    t=n.new("ShaderNodeTexImage")
    t.image=s.bpy.data.images.load(str(Path(__file__).with_name("mona-lisa.jpg")))
    m.node_tree.links.new(t.outputs["Color"],n.get("Principled BSDF").inputs["Base Color"])
    v=[(-.383,0,.948),(.383,0,.948),(.383,0,2.089),(-.383,0,2.089)]
    skilt=nett("Portrett",v,[(0,1,2,3)],m,g)
    uv=skilt.data.uv_layers.new()
    for i,ko in enumerate([(0,0),(1,0),(1,1),(0,1)]): uv.data[i].uv=ko
    for i,ma in enumerate([gull,bronse,gull,mork,gull]):
        ramme(g,0,-.012-i*.005,1.519,.782+i*.064,1.163+i*.064,ma,.042)
    for q in [-1,1]:
        for j in range(21):
            o(g,(q*.491,-.059,.887+j*.063),(.026,.019,.029),gull)
        for j in range(15):
            o(g,((j-7)*.063,-.059,1.519+q*.689),(.027,.019,.026),gull)
    b(g,(0,-.014,.661),(.491,.031,.116),gull)
    tekst(g,"MONA LISA",0,-.035,.662,.066,svart)

def benk(g):
    bord(g,1.44,.751,.487,mork)
    b(g,(0,0,.554),(1.474,.772,.18),mat("Skinn","562b22",.04,.291,81),.076)
    for i in range(19):
        o(g,((i-9)*.069,-.382,.549),(.012,)*3,gull)

def bok(g):
    bord(g,1.289,.758,.992)
    b(g,(0,0,1.006),(1.071,.668,.039),gronn)
    for q in [-1,1]:
        b(g,(q*.238,0,1.067),(.479,.612,.081),papir,.031,(0,q*.069,0))
        for i in range(7):
            l(g,[(q*.241+.147*sin(j*.11),i*.064-.199,1.12-.01*sin(j*.11)) for j in [-14,14]],.001,tre)
    b(g,(.069,-.086,1.129),(.037,.733,.008),rod,.002,(0,0,.193))
    st(g,(.367,-.221,1.135),(.211,.185,1.137),.02,mork,.008)
    skive(g,-.511,.098,1.017,.064,.111,bla)
    ring(g,(-.511,.098,1.13),.052,.052,.007,gull)
    for i in range(5):
        l(g,[(-.381+.008*j,.161-i*.065+.019*sin(j*1.783)+.011*cos(j*.713),1.129-.00049*j)
             for j in range(30-i*3)],.0023,trykk,myk=True)

galleri=[(kasseverk,.238,.524,2.096,.891),(gardin,1.207,1.225,3.973,.236),(portrett,1.299,1.497,2.976,.058),
         (benk,-.719,.389,2.232,.541),(bok,.13,1.136,1.533,1.041)]

bygg("salen",[kalk,vin,lysgronn,gronn],[vest,sal,verk,galleri])
