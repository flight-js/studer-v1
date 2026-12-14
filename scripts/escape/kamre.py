"""Sidekammer, gravkammer og skattkammer. Lokale utstillingssnitt i samme mål som Forkammeret."""
from grav import (s, valg, fr, tilfeldig, F, pi, tau, sin, cos, front, gruppe, nett,
                  boks, linje, oval, ring, profil, stav, innlegg, lys, bilde, stoff,
                  kammer, skjul, steg, stengt, vokterdor, oppsett, ferdigstill, ansikt,
                  kiste, krukke, blomst, G,H,B,K,N,A,T,R,I,L,W,C,J,P,D,kalk,sand,stein)
Z = s.null
kvarts = stoff("Kvartsitt",(.82,.525,.22),(.32,.146,.076),.05,.52,11,.0023)
oker = stoff("Oker",(.94,.58,.11),(.48,.231,.045),0,.77,4,.004)
blad = stoff("Kalsitt",(.99,.79,.48),(.81,.44,.19),0,.28,19,.0007,130,.227)

def matkurv(x,y,r,dadler):
    g = gruppe("Kurv",(x,y,0))
    g.scale = (r,r,r)
    profil(g,Z,[(0,.51),(.13,.69),(.48,.95),(.8,1),(.87,.93),(.67,.72)],J)
    for i in range(24):
        z = i*.034
        a = .626+.34*sin(1.9*z)
        ring(g,(0,0,z+.057),a,a,.021,L if i%6==0 else J)
    for i in range(36):
        a = tau*i/36
        linje(g,[(cos(a)*r,sin(a)*r,z) for r,z in [(.6,.01),(.85,.267),(.966,.63),(.969,.865)]],.015,W,myk=True)
    ring(g,(0,0,.864),.95,.95,.047,L)
    oval(g,(0,0,.737),(.91,.91,.21),C if dadler else J)
    for j in range(117 if dadler else 7):
        a = j*2.4
        r = (j/116)**.5*.845 if dadler else (.56 if j else 0)
        u,v,z = r*cos(a),r*sin(a),1.07-r*r*.27
        if dadler:
            oval(g,(u,v,z),(.15,.077,.087),fr.choice([C,D,P,W]),(.1,j*.28,j),10)
        else:
            oval(g,(u,v,z),(.354,.288,.194),J,(.23,0,a+.82))
            for k in range(24):
                oval(g,(u+tilfeldig(-.186,.186),v+tilfeldig(-.137,.137),z+.176),(.026,.012,.009),L,(0,0,k),7)

def side():
    for x,y,h in [(-3.48,.85,1.38),(-2.86,.8,1.48),(-3.66,.04,1.07),(-3.13,.015,1.21),(-2.54,.041,.93)]:
        g = gruppe("Forseglet krukke",(x,y,0),tilfeldig(-.26,.26))
        g.scale = (h,h,h)
        profil(g,Z,[(0,.076),(.028,.101),(.374,.195),(.561,.213),(.735,.159),(.78,.08),(.94,.069)],P,36,2)
        profil(g,Z,[(.851,.075),(.887,.121),(.988,.09),(1,.056)],L)
        for q in (-1,1):
            linje(g,[(q*.16,0,.693),(q*.199,0,.777),(q*.176,0,.865),(q*.069,0,.877)],.021,P,myk=True)
        for i in range(3):
            z = .844+i*.01
            ring(g,(0,0,z),.083,.083,.006,J)
        for i in range(18):
            x = (i%9-4)*.022
            z = .581-.054*(i//9)
            y = -.198+x*x*2.57
            linje(g,[(x,y,z), (x+.008,y,z+.016),(x-.005,y,z+tilfeldig(.021,.046))],.002,K)
    matkurv(-2.05,-.967,.451,False)
    matkurv(-1.33,-.727,.343,True)
    matkurv(-1.85,.07,.359,True)
    for j in range(56):
        oval(None,(-1.6+tilfeldig(-.32,.66),-1.235+tilfeldig(-.23,.18),.009),(.015,.007,.007),fr.choice([J,L]),(0,0,j),7)
    # Lang, lukket utstyrskiste med buet lokk og innfelt motiv.
    g = kiste(.02,.736,0,2.11,.786,.673,-.138)
    profil(g,(0,0,.666),[(0,1.045,.389),(.033,1.04,.389),(.24,1.02,.256),(.271,.998,.013)],W,36,2,form=.11)
    for x in [-.946,-.661,0,.661,.946]:
        linje(g,[(x,.38,.659),(x,.31,.81),(x,0,.93),(x,-.31,.81),(x,-.38,.659)],.022,G,myk=True)
    for j in range(13):
        blomst(g,(j-6)*.143,-.412,.45,.043)
    for q in (-1,1):
        linje(g,[(0,-.416,.133),(.33*q,-.416,.158),(.69*q,-.416,.31),(.9*q,-.416,.324)],.016,H,myk=True)
        boks(g,(q*.67,-.4,.35),(.057,.042,.664),B)
    # Senet. Tre rader med ti felt, rosetter og to ulike sett brikker.
    g = kiste(1.532,-.65,0,1.285,.584,.498,-.13)
    for i in range(30):
        x,y = (i%10-4.5)*.115,(i//10-1)*.115
        boks(g,(x,y,.514),(.112,.112,.014),I,.002)
        if i in (14,25,26,27,28,29):
            ring(g,(x,y,.522),.036,.036,.004,A)
            for a in range(5):
                oval(g,(x+.016*cos(a*1.257),y+.016*sin(a*1.257),.522),(.015,.006,.004),R,(0,0,a*1.257),8)
        if i in (0,3,8,11,13,17,19,22,24,28):
            profil(g,(x,y,.52),[(0,.044),(.024,.046),(.041,.023),(.096,.017),(.108,.042),(.145,.023)] if i%2 else
                   [(0,.042),(.023,.045),(.13,.009),(.139,.025),(.16,.012)],T if i%2 else B)
            ring(g,(x,y,.545),.04,.04,.005,H)
    # Lotus i flere kranser. Blad med hul innside og oppbøyd spiss.
    kiste(3.078,.66,0,1.05,.827,.593,.18)
    g = gruppe("Lotus",(3.078,.66,.595))
    profil(g,Z,[(0,.239),(.048,.26),(.148,.069),(.307,.058),(.4,.197),(.617,.221),(.68,.236),(.68,.223),(.48,.065)],blad)
    for i in range(22):
        a = tau*i/11+(i//11)*.285
        t = gruppe("Kronblad",Z,a,g)
        h = .776-.122*(i//11)
        profil(t,Z,[(.31,.02,.03,0,-.08),(.416,.098,.044,0,-.174),(.546,.133,.052,0,-.234-.068*(i//11)),
                      (h-.045,.037,.014,0,-.325-.092*(i//11)),(h,.002,.003,0,-.426-.083*(i//11))],blad,14,2)
    for q in (-1,1):
        linje(g,[(0,0,.083),(.387*q,0,.092),(.476*q,0,.329),(.251*q,0,.47)],.032,blad,myk=True)
    lys((3.074,.644,1.373),5,(1,.42,.091),.128)
    krukke(2.324,.864,0,.614,I)
    return [(-3.1,.122,1),(-1.984,-.88,.434),(.02,.63,.78),(1.53,-.64,.642),(3.078,.66,1.16)]

def gudinne(g,x,y,z,v,h,m):
    a = gruppe("Gudinne i lang drakt",(x,y,z),v,g)
    a.scale = (h,h,h)
    profil(a,Z,[(0,.123,.083),(.062,.12,.075),(.48,.078,.053),(.662,.119,.081),(.743,.052,.047),(.79,.041)],m)
    oval(a,(0,0,.851),(.074,.081,.101),m)
    profil(a,Z,[(.676,.102,.061,0,.042),(.925,.087,.096),(.969,.026,.031)],A)
    oval(a,(0,0,1),(.06,.02,.06),R)
    for q in [-1,1]:
        linje(a,[(0,0,.677),(q*.213,-.032,.62),(q*.387,-.132,.748)],.038,m,myk=True,bredder=[1.39,.84,.52])
        for i in range(10):
            x = .104+.026*i
            linje(a,[(x*q,-.014*i,.621+.005*i),(q*x*1.47,-.017*i,.135+.035*i)],.013,G if i%2 else A)

def tempel(g,b,d,h,blaa):
    boks(g,(0,0,h/2),(b,d,h),G,.021)
    for a in range(4):
        u,v = (b,d) if not a%2 else (d,b)
        w = gruppe("Kledning",Z,F*a,g)
        for i in range(4):
            x = (i-1.5)*u*.229
            boks(w,(x,-v/2-.004,h*.479),(u*.208,.026,h*.747),A if blaa else G)
            for j in range(5):
                z = (.187+.141*j)*h
                ring(w,(x,-v/2-.027,z+.033),.031,.037,.009,H,front)
                for k in range(3):
                    boks(w,(x,-v/2-.028,z-.043-k*.022),(.095,.012,.013),H if blaa else A)
                stav(w,(x,-v/2-.026,z),(x,-v/2-.026,z-.115),.009,H)
        for q in (-1,1):
            boks(w,(q*(u/2-.035),-v/2,h*.49),(.08,.068,h*.97),H,.011)
            if not a:
                stav(w,(q*.069,-v/2,h*.49),(q*.069,-v/2-.106,h*.49),.04,B)
        for i in range(round(u/.08)):
            x = (i-(round(u/.08)-1)/2)*.08
            boks(w,(x,-v/2-.008,h*.909),(.061,.025,.096),[T,A,R,A][i%4])
    for z,r,m in [(0,.06,K),(.046,.09,G),(.084,.06,H),(.86,.052,G),(.948,.09,H),(.988,.152,G)]:
        boks(g,(0,0,z*h+.028),(b+r,d+r,.061),m,.01)

def maske():
    g = gruppe("Gullmaske",(1.779,-.614,.872),-.28)
    g.scale = (1.65,)*3
    t = gruppe("Portrett",(0,0,-1.735),0,g)
    h = ansikt(t,False,True)
    profil(h,Z,[(.04,.119,.123),(.064,.163,.149),(.166,.185,.165),
           (.219,.125,.128),(.239,.06,.077),(.242,.01,.018)],G,48,2,form=.76)
    for i in range(-12,13):
        a = i*.112
        linje(h,[(r*sin(a),-v*cos(a),z) for r,v,z in [(.159,.14,.064),(.183,.16,.149),(.14,.135,.2),(.048,.071,.24)]],.006,A,myk=True)
    for q in (-1,1):
        rader = [(-.323,.122,.049,-.138),(-.206,.117,.058,-.077),(-.126,.148,.075,-.039),(-.056,.182,.099,.004),(.05,.176,.092,.016),(.129,.137,.053,.021)]
        profil(h,Z,[(z,r,.038,q*x,y) for z,x,r,y in rader],G,36,1,form=.32)
        for (z,x,r,y),(z1,x1,r1,y1) in zip(rader,rader[1:]):
            n = round((z1-z)/.021)
            for i in range(n):
                u = i/n
                a,b = x+(x1-x)*u,r+(r1-r)*u
                linje(h,[(q*(a+b*j),y+(y1-y)*u-.044+.007*j*j,z+(z1-z)*u) for j in [-.88,0,.88]],.007,A,myk=True)
    ring(h,(0,0,.054),.148,.134,.012,H)
    for q in [-1,1]:
        linje(h,[(q*.018,-.138,.051),(q*.02,-.169,.116),(q*.021,-.184,.176),(q*.026,-.207,.151)],.013,H,myk=True)
        oval(h,(q*.021,-.17,.132),(.019,.017,.035),G)
    profil(h,(0,-.119,-.136),[(-.154,.017,.017,0,-.056),(-.147,.026,.028,0,-.032),(-.12,.024),(.015,.018)],A)
    for j in range(12):
        ring(h,(0,-.12,-.14-j*.011),.021,.021,.002,H)
    profil(g,Z,[(-.355,.234,.14),(-.268,.234,.128),(-.169,.108,.085),(-.091,.084,.063)],G)
    for j in range(12):
        ring(g,(0,0,-.35+j*.009),.229-.002*j,.14-j*.001,.004,[T,A,R,H][j%4])
    boks(None,(1.779,-.614,.144),(.874,.652,.291),K,.023,(0,0,-.28))
    boks(None,(1.779,-.614,.289),(.879,.658,.022),G,.008,(0,0,-.28))

def gravrom():
    from grav import par
    g = gruppe("Ytre kapell",(-2.736,-.039,0),.19)
    tempel(g,2.109,1.951,2.126,True)
    boks(None,(.95,1.486,1.26),(6.182,.063,2.51),oker)
    for x in (-.765,1.266,3.196):
        g = gruppe("Veggscene",(x,1.414,-2.262))
        g.scale = (3.5,1,3.59)
        par(g)
    for x in [-1.744,.244,2.236]:
        for i in range(11):
            blomst(None,x,1.366,.439+i*.172,.073)
    g = gruppe("Kvartsitt",(-.277,-.574,0),-.149)
    boks(g,(0,0,.482),(2.31,.968,.932),kvarts,.069)
    for z,b,m in [(.061,.13,kvarts),(.873,.049,G),(.94,.088,kvarts),(1.008,.05,P)]:
        boks(g,(0,0,z),(2.387,1.047,b),m,.024)
    profil(g,(0,0,.99),[(0,1.184,.502),(.066,1.173,.503),(.126,1.076,.351),(.135,1.035,.009)],P,36,2,form=.13)
    for q in (-1,1):
        for f in (-1,1):
            gudinne(g,q*1.14,f*.497,.127,-q*f*.78,.69,G)
        for j in range(10):
            z = .195+j*.058
            for x in [-.574,0,.574]:
                boks(g,(x,q*.487,z),(.213,.007,.014),B)
                oval(g,(x-.157,q*.49,z),(.028,.01,.021),B)
    maske()
    for i in range(5):
        g = gruppe("Åre",(2.519+.26*i,-.16,.061),.088)
        stav(g,(0,-.55,0),(0,1.418,0),.034,W,.02)
        profil(g,Z,[(-1.118,.009),(-1.06,.087,.024),(-.745,.113,.066),(-.31,.034,.027)],I,22,2,(-F,0,0))
        for j in range(9):
            y = -.29+.041*j
            stav(g,(0,y,0),(0,y+.032,0),.036,[H,A,R][j%3])
    return [(-2.715,-.631,1.18),(-.782,1.345,1.533),(-.181,-.746,.739),(1.78,-.661,.901),(3.029,-.32,.19)]

def anubis():
    g = gruppe("Anubis",(-2.844,-.574,.019),.224)
    tempel(g,1.814,.791,.711,False)
    for q in [-1,1]:
        stav(g,(-1.15,q*.311,.074),(1.179,q*.311,.074),.043,H)
        oval(g,(.397,q*.154,.937),(.304,.108,.193),K,(0,.13,0))
        oval(g,(-.563,q*.143,.861),(.32,.076,.064),K)
        for j in range(3):
            oval(g,(-.822,q*.144+.037*(j-1),.842),(.056,.021,.034),G)
    oval(g,(.111,0,1.034),(.588,.228,.227),K,n=32)
    linje(g,[(.514,.042,1.03),(.839,.015,1.044),(.993,0,.678),(.99,-.02,.241)],.061,K,myk=True,bredder=[1.31,1,.764,.095])
    profil(g,(-.302,0,.789),[(0,.148,.16),(.207,.212,.211),(.46,.144,.131,-.071),(.63,.092,.084,-.118)],K,32,2)
    for j in range(6):
        ring(g,(-.371-.002*j,0,1.243+j*.017),.155-j*.006,.151-j*.006,.011,[G,T,A,G,R,H][j])
    h = gruppe("Sjakal",(-.458,0,1.451),.24,g)
    oval(h,Z,(.218,.128,.146),K,n=32)
    profil(h,Z,[(0,.077,.095),(.119,.116,.09),(.238,.059,.057),(.405,.04,.046)],K,32,2,(0,-F,0))
    oval(h,(-.391,0,.013),(.037,.049,.034),N)
    for q in [-1,1]:
        profil(h,(.064,q*.064,.062),[(0,.071,.041),(.137,.106,.058,.029,.032*q),(.255,.066,.034,.061,.062*q),(.435,.006,.003,.109,.091*q)],K,24,2)
        linje(h,[(.054,.089*q,.139),(.04,.143*q,.271),(.164,.153*q,.478)],.006,G,myk=True)
        oval(h,(-.113,.107*q,.035),(.051,.011,.024),H,(0,.128,.46*-q))
        oval(h,(-.119,.116*q,.037),(.013,.006,.018),N)
        linje(h,[(-.168,.085*q,.02),(-.093,.119*q,.017),(.043,.124*q,.065)],.006,G,myk=True)
        linje(h,[(-.387,.036*q,-.021),(-.22,.059*q,-.036),(-.137,.101*q,-.038)],.003,B,myk=True)
    for i in range(22):
        x = -.13+i*.021
        linje(g,[(x,-.267,.839+.054*sin(i*.64)),(x-.021,-.223,1.159),(x,0,1.288+.011*cos(i*1.41)),(x,.241,1.185),(x,.289,.896)],.017,L if 1<i<20 else J,myk=True)

def bat(x,y,h,v):
    g = gruppe("Elvebåt",(x,y,0),v)
    g.scale = (h,h,h)
    for q in [-1,1]:
        boks(g,(q*.371,0,.072),(.057,.427,.141),W)
    for i,m in enumerate([W,I,R,H]):
        linje(g,[(-1,.0,.52+i*.012),(-.64,0,.254+i*.049),(0,0,.173+.067*i),(.624,0,.236+.059*i),(.943,0,.666+.017*i)],
              [.154,.128,.09,.064][i],m,myk=True,bredder=[.09,.814,1,.759,.078])
    stav(g,(0,0,.285),(0,0,1.786),.022,W,.011)
    for q in [-1,1]:
        linje(g,[(.842*q,0,.433),(0,0,1.714)],.007,L)
        for j in range(6):
            x = j*.149-.416
            stav(g,(x,0,.378),(x+.14,q*.424,.069),.009,C)
            oval(g,(x+.143,q*.414,.079),(.029,.091,.01),J,(-.68*q,0,-q*.31))
    for i in range(18):
        a = i/18
        z = .734+a*.932
        y = -.231*sin(pi*a)-.029
        r = .583-.219*a
        linje(g,[(-r,y+.083,z),(0,y,z+.022),(r,y+.083,z)],.033,R if i in (1,16) else I,myk=True)
    for z,r in [(.698,.657),(1.679,.439)]:
        stav(g,(-r,.048,z),(r,.048,z),.019,W)

def skatt():
    anubis()
    g = gruppe("Kanopeskrin",(-1.265,.642,0),-.233)
    tempel(g,1.366,1.106,1.704,False)
    for j in range(4):
        a = gruppe("Beskytter",Z,F*j,g)
        gudinne(a,0,-(.684 if j%2==0 else .842),.108,0,1.261,G)
        for i in range(-6,7):
            x = i*.097
            oval(a,(x,-.528,1.824),(.042,.032,.101),H)
            oval(a,(x,-.537,1.936),(.036,.036,.036),R)
    bat(.504,.527,.901,-.14)
    bat(.24,-.759,.587,.24)
    kiste(1.643,-.645,0,1.016,.729,.46,-.021)
    g = gruppe("Smykker",(1.643,-.645,.483))
    for q in [-1,1]:
        boks(g,(0,.331*q,.057),(1.035,.035,.132),W)
        boks(g,(q*.488,0,.065),(.029,.687,.151),G)
    boks(g,(0,.391,.368),(1.015,.049,.721),K,.021,(-.16,0,0))
    for i in range(9):
        blomst(g,(i-4)*.103,.348,.632,.044)
    for i in range(6):
        for j in range(36):
            a = tau*j/36
            oval(g,((.266+.029*i)*cos(a),(.13+.031*i)*sin(a),.091+.034*sin(3*a+i)),(.022,.022,.022),[H,G,A,H,T,R][(i+j)%6])
    for i in range(8):
        ring(g,(.293+.089*cos(i),.119*sin(i),.154+i*.007),.057,.057,.009,H,(.46*i,.541,0))
    oval(g,(-.064,0,.129),(.121,.171,.084),A,n=32)
    for q in [-1,1]:
        oval(g,(-.064+.063*q,0,.179),(.051,.131,.044),T)
        for i in range(3):
            y = (i-1)*.094
            linje(g,[(-.064+.071*q,y,.159),(-.064+.151*q,y,.149),(-.064+.193*q,1.41*y,.13)],.01,H,myk=True)
    for a in range(3):
        g = gruppe("Tjenerfigurer",(3.165,.994-.868*a,0),.091)
        boks(g,(0,0,.184),(1.255,.802,.368),W,.015)
        for z in [.067,.368]:
            boks(g,(0,0,z),(1.269,.815,.023),G)
        for i in range(28):
            x,y = (i%7-3)*.171,(i//7-1.5)*.185
            m = fr.choice([T,T,T,I,A])
            profil(g,(x,y,.361),[(0,.056),(.134,.066),(.215,.076),(.251,.036),(.306,.067),(.39,.041)],m,12,1)
            oval(g,(x,y-.037,.659),(.046,.045,.057),G)
            for q in [-1,1]:
                linje(g,[(x+.054*q,y-.048,.55),(x-.019*q,y-.082,.595)],.012,m)
                oval(g,(x+.018*q,y-.079,.673),(.009,.003,.004),K,n=8)
            for j in range(3):
                ring(g,(x,y,.5+j*.016),.062,.062,.005,B,n=14)
            ring(g,(x,y,.707),.059,.062,.009,H,n=14)
    return [(-2.887,-.637,1.086),(-1.297,.461,1.124),(.431,.138,.869),(1.635,-.614,.793),(3.105,-.376,.599)]

def oversikt():
    # Snitt fra toppen. Samme romrammer som i SVG-planen, med gangen opp mot nord.
    from grav import fakkel
    def punkt(x,y,z=0):
        return ((x-191)*.045,(110-y)*.045,z)
    rammer, steder, dorer = {}, {}, {}
    for i,(x,y,b,h,v,d) in enumerate([
        (30,62,180,68,0,(65,62)), (36,158,104,62,0,(58,158)),
        (222,26,72,140,-F,(222,96)), (306,58,46,92,-F,(306,104))
    ],1):
        rammer[i] = [punkt(a,c) for a,c in [(x,y),(x+b,y),(x+b,y+h),(x,y+h)]]
        dorer[i] = punkt(*d,.41)
        o = gruppe("Snitt",punkt(x+b/2,y+h/2),v)
        sx,sy = (b/180,h/68) if not v else (h/180,b/68)
        o.scale = (sx,sy,min(sx,sy))
        boks(o,(0,0,-.212),(8.53,3.41,.397),stein,.084)
        boks(o,(0,0,-.066),(8.11,3.063,.132),sand,.035)
        for q in [-1,1]:
            for a,c in ([(-4.216,-2.981),(-1.991,4.216)] if q==1 and i<3 else [(-4.216,4.216)]):
                z = .159 if q==-1 else (1.383 if not v else .879)
                boks(o,((a+c)/2,q*1.623,z/2),(c-a,.193,z),kalk,.023)
                for j in range(round((c-a)*8)):
                    oval(o,(tilfeldig(a,c),q*1.626,z),(.148,.098,.051),stein,(0,0,j*.18),8)
            for a,c in ([(-1.535,-.456),(.456,1.535)] if i==1 and q==1 else [(-1.535,1.535)]):
                boks(o,(4.137*q,(a+c)/2,.464),(.188,c-a,.928),kalk,.021)
        for x1 in (-1.65,2.71):
            # Lyset foreldreplasseres sammen med resten av innholdet nedenfor.
            fakkel(None,x1,1.53,1.21)
        for j in range(95):
            r = tilfeldig(.013,.061)
            oval(o,(tilfeldig(-4,4),tilfeldig(-1.49,1.49),.007),(r,r*.69,r*.41),stein,n=7)
        if i==1:
            oppsett()
            p = [(-2.475,1.33,1.33),(-1.09,-.88,.9),(.23,.88,1.17),(1.75,-.69,.62),(3.49,0,1.18)]
            boks(o,(-2.475,1.51,.661),(.94,.24,1.32),kalk)
            for j in range(4):
                oval(o,(-2.48+.178*sin(j*2),1.383,.53+j*.18),(.092,.052,.092),P)
        else:
            p = {2:side,3:gravrom,4:skatt}[i]()
        lys((0,-1.993,4.72),178,(1,.777,.492),2.48,(0,0,.3),1.383)
        lys((1.31,1.41,3.61),119,(1,.524,.213),1.519,(0,-.61,.719),.741)
        for ob in list(s.scene.objects):
            if ob.parent or ob==s.scene.camera or ob.name.startswith("Snitt"):
                continue
            if ob.type=="LIGHT":
                ob.data.energy *= min(sx,sy)**2
            ob.parent = o
        s.bpy.context.view_layer.update()
        for j,a in enumerate(p,1):
            steder[f"{i}-{j}"] = o.matrix_world @ s.Vector(a)
    for x,y,b,h in [(58,144,14,31),(216,96,15,20),(300,104,15,20)]:
        boks(None,punkt(x,y,-.107),(.045*b,.045*h,.236),sand,.015)
        for q in [-1,1]:
            if x==58:
                boks(None,punkt(x+q*8,y,.062),(.117,.045*h,.268),stein)
            else:
                boks(None,punkt(x,y+q*11,.062),(.045*b,.117,.268),stein)
        lys(punkt(x,y,.794),5,(1,.562,.136),.24)
    for i in range(12):
        boks(None,punkt(65,59-i*4.49,.032*i),(.901,.211,.135+.061*i),kalk)
    for q in [-1,1]:
        boks(None,punkt(65+q*11.1,34,.39),(.199,2.556,1.031),stein,.016)
    lys(punkt(65,26,2.781),79,(1,.64,.272),1.071)
    s.scene.camera.data.type = "ORTHO"
    s.scene.camera.data.ortho_scale = 16.89
    bilde(valg.ut,"kart",(-3.1,-12,25),(0,0,.61),50,steder,dorer,rammer,valg.prove,2176)

def bygg(nr):
    if not nr:
        return oversikt()
    kammer()
    skjul(steg,True)
    p = {2:side,3:gravrom,4:skatt}[nr]()
    steder = dict(enumerate(p,1))
    kamera = {2:[(.61,-2.31,.37,32),(.52,-1.25,.805,32),(-.49,-2.67,.748,32),
                  (-.531,-1.02,.837,32),(-.48,-1.46,.127,33)],
              3:[(.65,-3.41,1.09,29),(.52,-2.67,.11,32),(.959,-2.803,.962,32),(-.269,-1.816,.116,32),(-.623,-2.321,2.311,31)],
              4:[(-.887,-2.99,.93,31),(.98,-3.2,.536,31),(-.092,-2.979,.904,31),(.18,-1.059,.877,33),(-.353,-1.84,.741,34)]}[nr]
    lysfelt = []
    for i,(x,y,z) in steder.items():
        lysfelt.append(lys((x-.436,-1.86,2.58),48,(1,.79,.54),1.37,(x,y,z),.742))
        lysfelt.append(lys((x+.46,1.22,2.4),31,(1,.58,.227),.64,(x,y-.21,z),.18))
    lysfelt.append(lys((1,-2.48,4),96,(.42,.65,1),2,(1,0,.65),1.4))
    skinn = lys((4.166,0,1.19),47,(1,.46,.108),.18)
    for navn in ["rom",*[f"sted-{i}" for i in steder],"mork","apen"]:
        if valg.bare and navn not in valg.bare:
            continue
        skjul(vokterdor,navn=="apen")
        skinn.hide_render = navn!="apen"
        for l in lysfelt:
            l.hide_render = navn=="mork"
        if navn.startswith("sted"):
            i = int(navn[-1])
            x,y,z = p[i-1]
            a,b,c,l = kamera[i-1]
            bilde(valg.ut,navn,(x+a,y+b,z+c),(x,y,z-.127),l,{i:p[i-1]}, {},{},valg.prove,1820,5.6)
        else:
            bilde(valg.ut,navn,(-4.12,-13.74,9.8),(-.17,.01,1.16),52,steder,
                  {"inngang":(-2.475,1.53,1.03),"utgang":(4.05,0,1.02)}, {},valg.prove,2176)
