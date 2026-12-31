# Relit l'APK comme le ferait Android : zip, signature v2, manifeste, code, absence de réseau.  python3 android/verifie.py appli.apk
import sys,struct,zipfile,hashlib,zlib,re
from cryptography import x509;from cryptography.hazmat.primitives import hashes;from cryptography.hazmat.primitives.asymmetric import padding
p=sys.argv[1];b=open(p,'rb').read();z=zipfile.ZipFile(p);assert z.testzip() is None;ok=lambda n,c:(print(('OK  ' if c else 'KO  ')+n),c or sys.exit(1))
e=b.rfind(b'PK\5\6');cd,=struct.unpack('<I',b[e+16:e+20]);assert b[cd-16:cd]==b'APK Sig Block 42';sz,=struct.unpack('<Q',b[cd-24:cd-16]);bs=cd-sz-8;ok('bloc de signature v2',struct.unpack('<Q',b[bs:bs+8])[0]==sz)
def lp(d,i=0):n,=struct.unpack('<I',d[i:i+4]);return d[i+4:i+4+n],i+4+n
pair=b[bs+8:cd-24];n,id=struct.unpack('<QI',pair[:12]);assert id==0x7109871a;v2=pair[12:8+n];signers,_=lp(v2);s,_=lp(signers);sd,i=lp(s);sg,i=lp(s,i);pub,i=lp(s,i)
dgs,j=lp(sd);certs,j=lp(sd,j);d1,_=lp(dgs);dg,_=lp(d1,4);der,_=lp(certs);c=x509.load_der_x509_certificate(der);s1,_=lp(sg);sig,_=lp(s1,4);c.public_key().verify(sig,sd,padding.PKCS1v15(),hashes.SHA256())
eo=b[e:e+16]+struct.pack('<I',bs)+b[e+20:];ch=[]
for q in(b[:bs],b[cd:e],eo):
    for i in range(0,len(q),1<<20):k=q[i:i+(1<<20)];ch.append(hashlib.sha256(b'\xa5'+struct.pack('<I',len(k))+k).digest())
ok('empreinte signée = contenu',hashlib.sha256(b'\x5a'+struct.pack('<I',len(ch))+b''.join(ch)).digest()==dg)
for i in z.infolist():
    if i.compress_type==0:
        h=b[i.header_offset:i.header_offset+30];a,bb=struct.unpack('<HH',h[26:30]);assert (i.header_offset+30+a+bb)%4==0
ok('fichiers non compressés alignés',z.getinfo('resources.arsc').compress_type==0)
d=z.read('classes.dex');ok('code : somme et empreinte',struct.unpack('<I',d[8:12])[0]==zlib.adler32(d[12:]) and d[12:32]==hashlib.sha1(d[32:]).digest() and struct.unpack('<I',d[32:36])[0]==len(d))
m=z.read('AndroidManifest.xml');t=m.decode('utf-16le','ignore')+m[1:].decode('utf-16le','ignore');pk=re.search(r'ma\.[a-z0-9]+\.app',t).group();ok('manifeste : '+pk,len(m)==struct.unpack('<I',m[4:8])[0]);ok("aucune autorisation (donc pas d'Internet)",'uses-permission' not in t and 'INTERNET' not in t)
h=z.read('assets/index.html').decode();u=set(re.findall(r'(?:https?:)?//[a-z0-9.-]+\.[a-z]{2,}[^\s"\'<)]*',h));u={x for x in u if 'w3.org' not in x};ok('aucune adresse Internet '+' '.join(list(u)[:5]),not u);ok('ni fetch ni XHR ni WebSocket',not re.search(r'\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|importScripts',h))
print('certificat',c.subject.rfc4514_string(),hashlib.sha256(der).hexdigest()[:16],'taille',len(b)//1024,'Ko')
