# Petit assembleur DEX 035 : une classe Activity qui affiche l'appli
import struct,hashlib,zlib
def uleb(n):
    o=b''
    while True:
        b=n&127;n>>=7;o+=bytes([b|(128 if n else 0)])
        if not n:return o
class Dex:
    def __init__(s):s.S=set();s.T=set();s.P=set();s.F=set();s.M=set()
    def t(s,d):s.S.add(d);s.T.add(d);return d
    def proto(s,r,a):
        for x in(r,*a):s.t(x)
        sh=''.join('L' if x[0] in'L[' else x for x in(r,*a));s.S.add(sh);p=(r,tuple(a),sh);s.P.add(p);return p
    def f(s,c,ty,n):s.t(c);s.t(ty);s.S.add(n);k=(c,ty,n);s.F.add(k);return k
    def m(s,c,n,r,a=()):s.t(c);s.S.add(n);k=(c,n,s.proto(r,a));s.M.add(k);return k
def build(D,cls,sup,ifs,src,fields,direct,virtual):
    """methodes : (ref, acc, regs, ins, outs, code(liste de tuples))"""
    for x in(cls,sup,*ifs):D.t(x)
    D.S.add(src)
    for g in(direct,virtual):
        for m in g:
            for i in m[5]:
                if i[0]=='str':D.S.add(i[2])
    S=sorted(D.S);si={v:i for i,v in enumerate(S)};T=sorted(D.T,key=lambda v:si[v]);ti={v:i for i,v in enumerate(T)}
    P=sorted(D.P,key=lambda p:(ti[p[0]],[ti[x] for x in p[1]]));pi={v:i for i,v in enumerate(P)}
    F=sorted(D.F,key=lambda k:(ti[k[0]],si[k[2]],ti[k[1]]));fi={v:i for i,v in enumerate(F)};Mt=sorted(D.M,key=lambda k:(ti[k[0]],si[k[1]],pi[k[2]]));mi={v:i for i,v in enumerate(Mt)}
    def asm(L):
        W=[];lab={};fix=[]
        for i in L:
            o=i[0]
            if o==':':lab[i[1]]=len(W)
            elif o=='inv':
                _,k,ref,R=i;op={'virtual':0x6e,'super':0x6f,'direct':0x70,'static':0x71,'interface':0x72}[k];assert len(R)<=5 and all(r<16 for r in R);r=list(R)+[0]*(5-len(R));W+=[op|(len(R)<<12)|(r[4]<<8),mi[ref],r[0]|r[1]<<4|r[2]<<8|r[3]<<12]
            elif o=='mro':W.append(0x0c|i[1]<<8)
            elif o=='mr':W.append(0x0a|i[1]<<8)
            elif o=='c4':W.append(0x12|i[1]<<8|(i[2]&15)<<12)
            elif o=='c16':W+=[0x13|i[1]<<8,i[2]&0xffff]
            elif o=='c32':W+=[0x14|i[1]<<8,i[2]&0xffff,(i[2]>>16)&0xffff]
            elif o=='str':W+=[0x1a|i[1]<<8,si[i[2]]]
            elif o=='new':W+=[0x22|i[1]<<8,ti[i[2]]]
            elif o=='iputo':W+=[0x5b|i[1]<<8|i[2]<<12,fi[i[3]]]
            elif o=='igeto':W+=[0x54|i[1]<<8|i[2]<<12,fi[i[3]]]
            elif o=='ifz':fix.append((len(W),i[2]));W+=[0x38|i[1]<<8,0]
            elif o=='ret':W.append(0x0e)
            else:raise Exception(o)
        for p,l in fix:W[p+1]=(lab[l]-p)&0xffff
        return struct.pack('<%dH'%len(W),*W),len(W)
    head=0x70;oS=head;oT=oS+4*len(S);oP=oT+4*len(T);oF=oP+12*len(P);oM=oF+8*len(F);oC=oM+8*len(Mt);data0=oC+32
    data=b'';at=lambda:data0+len(data)
    def al():
        nonlocal data
        data+=b'\0'*(-at()%4)
    mp=[(0,1,0),(1,len(S),oS),(2,len(T),oT),(3,len(P),oP),(4,len(F),oF),(5,len(Mt),oM),(6,1,oC)]
    code={};al();c0=at()
    for m in direct+virtual:
        al();b,n=asm(m[5]);code[m[0]]=at();data+=struct.pack('<HHHHII',m[2],m[3],m[4],0,0,n)+b
    mp.append((0x2001,len(code),c0))
    al();TL={};lists=sorted({p[1] for p in P if p[1]}|({tuple(ifs)} if ifs else set()),key=lambda l:[ti[x] for x in l]);l0=at()
    for l in lists:al();TL[l]=at();data+=struct.pack('<I',len(l))+b''.join(struct.pack('<H',ti[x]) for x in l)
    mp.append((0x1001,len(lists),l0))
    so=[];s0=at()
    for v in S:so.append(at());e=v.encode('utf-8');assert v.isascii();data+=uleb(len(v))+e+b'\0'
    mp.append((0x2002,len(S),s0))
    cd=at();q=uleb(0)+uleb(len(fields))+uleb(len(direct))+uleb(len(virtual));pr=0
    for f,a in sorted(fields,key=lambda x:fi[x[0]]):q+=uleb(fi[f]-pr)+uleb(a);pr=fi[f]
    for g in(direct,virtual):
        pr=0
        for m in sorted(g,key=lambda x:mi[x[0]]):q+=uleb(mi[m[0]]-pr)+uleb(m[1])+uleb(code[m[0]]);pr=mi[m[0]]
    data+=q;mp.append((0x2000,1,cd));al();om=at();mp.append((0x1000,1,om));mp.sort(key=lambda x:x[2]);data+=struct.pack('<I',len(mp))+b''.join(struct.pack('<HHII',a,0,b,c) for a,b,c in mp)
    ids=b''.join(struct.pack('<I',x) for x in so)+b''.join(struct.pack('<I',si[v]) for v in T)+b''.join(struct.pack('<III',si[p[2]],ti[p[0]],TL.get(p[1],0)) for p in P)+b''.join(struct.pack('<HHI',ti[c],ti[t],si[n]) for c,t,n in F)+b''.join(struct.pack('<HHI',ti[c],pi[p],si[n]) for c,n,p in Mt)+struct.pack('<8I',ti[cls],1,ti[sup],TL.get(tuple(ifs),0),si[src],0,cd,0)
    assert len(ids)==data0-head;tot=data0+len(data)
    H=struct.pack('<IIIIIIIIIIIIIIIIIIII',tot,0x70,0x12345678,0,0,om,len(S),oS,len(T),oT,len(P),oP,len(F),oF,len(Mt),oM,1,oC,len(data),data0)
    body=H+ids+data;sha=hashlib.sha1(body).digest();return b'dex\n035\0'+struct.pack('<I',zlib.adler32(sha+body))+sha+body
def appli(pkg):
    D=Dex();J='L%s/Appli;'%pkg.replace('.','/');A='Landroid/app/Activity;';W='Landroid/webkit/WebView;';WS='Landroid/webkit/WebSettings;';VC='Landroid/webkit/ValueCallback;';WIN='Landroid/view/Window;';V='Landroid/view/View;';B='Landroid/os/Bundle;';O='Ljava/lang/Object;';ST='Ljava/lang/String;';CX='Landroid/content/Context;'
    w=D.f(J,W,'vue');M=D.m
    init=M(J,'<init>','V');crea=M(J,'onCreate','V',(B,));plein=M(J,'plein','V');foc=M(J,'onWindowFocusChanged','V',('Z',));back=M(J,'onBackPressed','V');recv=M(J,'onReceiveValue','V',(O,));pau=M(J,'onPause','V');res=M(J,'onResume','V')
    getW=M(J,'getWindow',WIN)
    direct=[(init,0x10001,1,1,1,[('inv','direct',M(A,'<init>','V'),[0]),('ret',)]),
     # v0 vue système, v1 drapeaux, v2 this : plein écran immersif
     (plein,2,3,1,2,[('inv','virtual',getW,[2]),('mro',0),('inv','virtual',M(WIN,'getDecorView',V),[0]),('mro',0),('c16',1,0x1706),('inv','virtual',M(V,'setSystemUiVisibility','V',('I',)),[0,1]),('ret',)])]
    virtual=[(crea,4,5,2,2,[ # v3 this, v4 bundle
      ('inv','super',M(A,'onCreate','V',(B,)),[3,4]),('new',0,W),('inv','direct',M(W,'<init>','V',(CX,)),[0,3]),('iputo',0,3,w),
      ('inv','virtual',M(W,'getSettings',WS),[0]),('mro',1),('c4',2,1),('inv','virtual',M(WS,'setJavaScriptEnabled','V',('Z',)),[1,2]),('inv','virtual',M(WS,'setDomStorageEnabled','V',('Z',)),[1,2]),('c4',2,0),('inv','virtual',M(WS,'setMediaPlaybackRequiresUserGesture','V',('Z',)),[1,2]),('c16',2,100),('inv','virtual',M(WS,'setTextZoom','V',('I',)),[1,2]),
      ('c32',2,0xff0f3a40),('inv','virtual',M(W,'setBackgroundColor','V',('I',)),[0,2]),('c4',2,2),('inv','virtual',M(W,'setOverScrollMode','V',('I',)),[0,2]),
      ('inv','virtual',getW,[3]),('mro',1),('c16',2,128),('inv','virtual',M(WIN,'addFlags','V',('I',)),[1,2]),
      ('inv','virtual',M(J,'setContentView','V',(V,)),[3,0]),('inv','direct',plein,[3]),('str',1,'file:///android_asset/index.html'),('inv','virtual',M(W,'loadUrl','V',(ST,)),[0,1]),('ret',)]),
     (foc,1,2,2,2,[('inv','super',M(A,'onWindowFocusChanged','V',('Z',)),[0,1]),('ifz',1,'fin'),('inv','direct',plein,[0]),(':','fin'),('ret',)]),
     (back,1,3,1,3,[('igeto',0,2,w),('str',1,'window.retourAppli?retourAppli():false'),('inv','virtual',M(W,'evaluateJavascript','V',(ST,VC)),[0,1,2]),('ret',)]),
     (recv,1,4,2,2,[('str',0,'false'),('inv','virtual',M(O,'equals','Z',(O,)),[0,3]),('mr',0),('ifz',0,'fin'),('c4',0,1),('inv','virtual',M(J,'moveTaskToBack','Z',('Z',)),[2,0]),(':','fin'),('ret',)]),
     (pau,4,2,1,1,[('inv','super',M(A,'onPause','V'),[1]),('igeto',0,1,w),('inv','virtual',M(W,'onPause','V'),[0]),('ret',)]),
     (res,4,2,1,1,[('inv','super',M(A,'onResume','V'),[1]),('igeto',0,1,w),('inv','virtual',M(W,'onResume','V'),[0]),('ret',)])]
    return build(D,J,A,[VC],'Appli.java',[(w,2)],direct,virtual)
