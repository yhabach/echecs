# Fabrique et signe l'APK.  VC=1 VN=1.0 python3 android/apk.py sortie.apk android/cle  
import struct,zlib,io,os,sys,hashlib,datetime
ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ICI);import dex
from PIL import Image,ImageDraw
from cryptography import x509;from cryptography.x509.oid import NameOID;from cryptography.hazmat.primitives import hashes,serialization;from cryptography.hazmat.primitives.asymmetric import rsa,padding
PKG='ma.echecs6.app';NOM='Six méthodes d\'échecs';VC=int(os.environ.get('VC','1'));VN=os.environ.get('VN','1.0')
def pool(L,utf8=False):
    d=b'';o=[]
    for s in L:
        o.append(len(d))
        if utf8:e=s.encode();assert len(s)<128 and len(e)<128;d+=bytes([len(s),len(e)])+e+b'\0'
        else:e=s.encode('utf-16le');d+=struct.pack('<H',len(e)//2)+e+b'\0\0'
    d+=b'\0'*(-len(d)%4);h=28+4*len(L);return struct.pack('<HHIIIIII',1,28,h+len(d),len(L),0,256 if utf8 else 0,h,0)+b''.join(struct.pack('<I',x) for x in o)+d
NS='http://schemas.android.com/apk/res/android'
ID=dict(theme=0x01010000,label=0x01010001,icon=0x01010002,name=0x01010003,exported=0x01010010,launchMode=0x0101001d,configChanges=0x0101001f,drawable=0x01010199,minSdkVersion=0x0101020c,versionCode=0x0101021b,versionName=0x0101021c,targetSdkVersion=0x01010270,allowBackup=0x01010280,hardwareAccelerated=0x010102d3)
def xml(tree):
    A=[]
    def scan(n):
        for k in n[1]:
            if k in ID and k not in A:A.append(k)
        for c in n[2]:scan(c)
    scan(tree);A.sort(key=lambda k:ID[k]);st=list(A)
    def s(x):
        if x not in st[len(A):]:st.append(x)
        return len(A)+st[len(A):].index(x)
    def key(k):return A.index(k) if k in ID else s(k)
    out=b'';ns=(s('android'),s(NS))
    def node(n):
        nonlocal out
        tag,at,ch=n;t=s(tag);L=[]
        for k,v in sorted(at.items(),key=lambda kv:(ID.get(kv[0],1<<32),kv[0])):
            u=ns[1] if k in ID else 0xffffffff
            if isinstance(v,str):i=s(v);L.append(struct.pack('<IIIHBBI',u,key(k),i,8,0,3,i))
            else:ty,d=v;L.append(struct.pack('<IIIHBBI',u,key(k),0xffffffff,8,0,ty,d&0xffffffff))
        out+=struct.pack('<HHIIIIIHHHHHH',0x102,16,36+20*len(L),1,0xffffffff,0xffffffff,t,20,20,len(L),0,0,0)+b''.join(L)
        for c in ch:node(c)
        out+=struct.pack('<HHIIIII',0x103,16,24,1,0xffffffff,0xffffffff,t)
    node(tree);N=lambda ty:struct.pack('<HHIIIII',ty,16,24,1,0xffffffff,*ns);body=pool(st)+struct.pack('<HHI',0x180,8,8+4*len(A))+b''.join(struct.pack('<I',ID[k]) for k in A)+N(0x100)+out+N(0x101)
    return struct.pack('<HHI',3,8,8+len(body))+body
I=lambda n:(0x10,n);X=lambda n:(0x11,n);BO=lambda b:(0x12,-1 if b else 0);REF=lambda n:(1,n)
IC,BG=0x7f010000,0x7f010001
# aucune autorisation demandée : l'appli n'a pas accès à Internet
manifest=('manifest',{'versionCode':I(VC),'versionName':VN,'package':PKG},[
 ('uses-sdk',{'minSdkVersion':I(24),'targetSdkVersion':I(34)},[]),
 ('application',{'label':NOM,'icon':REF(IC),'allowBackup':BO(False),'hardwareAccelerated':BO(True),'theme':REF(0x0103000a)},[
  ('activity',{'name':PKG+'.Appli','exported':BO(True),'launchMode':I(2),'configChanges':X(0x40003ff0&~0xf)},[
   ('intent-filter',{},[('action',{'name':'android.intent.action.MAIN'},[]),('category',{'name':'android.intent.category.LAUNCHER'},[])])])])])
adaptive=('adaptive-icon',{},[('background',{'drawable':REF(BG)},[]),('foreground',{'drawable':REF(0x0106000d)},[])])
def arsc(files):
    # une seule famille « mipmap » : ic (image, puis version adaptative dès Android 8) et bg
    g=pool(files,True);tp=pool(['mipmap']);kp=pool(['ic','bg'],True)
    spec=struct.pack('<HHIBBHI',0x202,16,24,1,0,0,2)+struct.pack('<II',0x400|0x100,0)
    def typ(cfg,ent):
        off=b'';d=b''
        for e in ent:
            if e is None:off+=struct.pack('<I',0xffffffff)
            else:off+=struct.pack('<I',len(d));d+=struct.pack('<HHIHBBI',8,0,e[0],8,0,3,e[1])
        hs=20+64;return struct.pack('<HHIBBHII',0x201,hs,hs+len(off)+len(d),1,0,0,len(ent),hs+len(off))+cfg+off+d
    def cfg(density=0,sdk=0):return struct.pack('<IHHIBBHIHHHH',64,0,0,0,0,0,density,0,0,0,sdk,0).ljust(64,b'\0')
    types=typ(cfg(640,4),[(0,0),(1,1)])+typ(cfg(0xfffe,26),[(0,2),None])
    hs=288;b=tp+kp+spec+types;pk=struct.pack('<HHII',0x200,hs,hs+len(b),0x7f)+PKG.encode('utf-16le').ljust(256,b'\0')+struct.pack('<IIIII',hs,1,hs+len(tp),2,0)+b
    return struct.pack('<HHII',2,12,12+len(g)+len(pk),1)+g+pk
def png(im):f=io.BytesIO();im.save(f,'PNG',optimize=True);return f.getvalue()
def icones():
    a=Image.open(ICI+'/icone.png').convert('RGB');n=a.width;v=a.crop((n//6,n//6,n-n//6,n-n//6)).resize((768,768),Image.LANCZOS)
    mk=Image.new('L',(768,768),0);ImageDraw.Draw(mk).rounded_rectangle((24,24,744,744),170,fill=255);v.putalpha(mk);return png(v.resize((192,192),Image.LANCZOS)),png(a.resize((432,432),Image.LANCZOS))
def zipper(E):
    o=b'';cd=b'';d=((2026-1980)<<9)|(12<<5)|30
    for n,b,m in E:
        e=n.encode();c=b if not m else (lambda z:z.compress(b)+z.flush())(zlib.compressobj(9,8,-15));ex=b''
        if not m:
            pad=-(len(o)+30+len(e)+4)%4;ex=struct.pack('<HH',0xd935,pad)+b'\0'*pad
        crc=zlib.crc32(b);h=struct.pack('<HHHHHIIIHH',20,0,m,0,d,crc,len(c),len(b),len(e),len(ex));cd+=b'PK\1\2'+struct.pack('<H',20)+h[:24]+b'\0\0'+struct.pack('<HHHII',0,0,0,0,len(o))+e;o+=b'PK\3\4'+h+e+ex+c
    return o,cd,len(E)
def cle(dirn):
    k,c=dirn+'/cle.pem',dirn+'/cert.pem'
    if not os.path.exists(k):
        os.makedirs(dirn,exist_ok=True);key=rsa.generate_private_key(65537,2048);nm=x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,'Six methodes echecs')]);t=datetime.datetime(2026,1,1);cr=x509.CertificateBuilder().subject_name(nm).issuer_name(nm).public_key(key.public_key()).serial_number(x509.random_serial_number()).not_valid_before(t).not_valid_after(t+datetime.timedelta(days=36500)).sign(key,hashes.SHA256())
        open(k,'wb').write(key.private_bytes(serialization.Encoding.PEM,serialization.PrivateFormat.PKCS8,serialization.NoEncryption()));os.chmod(k,0o600);open(c,'wb').write(cr.public_bytes(serialization.Encoding.PEM))
    return serialization.load_pem_private_key(open(k,'rb').read(),None),x509.load_pem_x509_certificate(open(c,'rb').read())
def sign(o,cd,n,key,cert):
    L=lambda b:struct.pack('<I',len(b))+b;eocd=lambda off:b'PK\5\6'+struct.pack('<HHHHIIH',0,0,n,n,len(cd),off,0)
    ch=[]
    for s in(o,cd,eocd(len(o))):
        for i in range(0,len(s),1<<20):b=s[i:i+(1<<20)];ch.append(hashlib.sha256(b'\xa5'+struct.pack('<I',len(b))+b).digest())
    dg=hashlib.sha256(b'\x5a'+struct.pack('<I',len(ch))+b''.join(ch)).digest();AL=0x0103;der=cert.public_bytes(serialization.Encoding.DER)
    sd=L(L(struct.pack('<I',AL)+L(dg)))+L(L(der))+L(b'');sg=key.sign(sd,padding.PKCS1v15(),hashes.SHA256());pub=key.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)
    signer=L(sd)+L(L(struct.pack('<I',AL)+L(sg)))+L(pub);v2=L(L(signer));pair=struct.pack('<QI',4+len(v2),0x7109871a)+v2;sz=len(pair)+24;blk=struct.pack('<Q',sz)+pair+struct.pack('<Q',sz)+b'APK Sig Block 42'
    return o+blk+cd+eocd(len(o)+len(blk))
if __name__=='__main__':
    out,kd=sys.argv[1:3];ic,bg=icones()
    E=[('AndroidManifest.xml',xml(manifest),8),('classes.dex',dex.appli(PKG),8),('resources.arsc',arsc(['res/ic.png','res/bg.png','res/ic.xml']),0),('res/ic.png',ic,0),('res/bg.png',bg,0),('res/ic.xml',xml(adaptive),8),('assets/index.html',open(ICI+'/../dist/android/index.html','rb').read(),8)]
    open(out,'wb').write(sign(*zipper(E),*cle(kd)));print(out,os.path.getsize(out)//1024,'Ko')
