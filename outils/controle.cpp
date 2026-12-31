// Second contrôle, écrit à part du moteur de la page : règles, mats et gains de matériel.
// entrée : type|fen|coup coup coup ; sortie : OK ou KO motif
#include <cstdio>
#include <cstring>
#include <string>
#include <vector>
#include <sstream>
#include <iostream>
#include <algorithm>
using namespace std;
struct M{int fr,ff,tr,tf;char pr;};
struct Q{char b[8][8];bool w;bool c[4];int er,ef;};
static bool in(int r,int f){return r>=0&&r<8&&f>=0&&f<8;}
static bool wh(char c){return c>='A'&&c<='Z';}
Q rd(const string&s){Q q;memset(&q,0,sizeof q);memset(q.b,'.',64);q.er=-1;stringstream z(s);string a,t,c,e;z>>a>>t>>c>>e;int r=7,f=0;for(char x:a){if(x=='/'){r--;f=0;}else if(isdigit(x))f+=x-'0';else q.b[r][f++]=x;}q.w=t=="w";for(char x:c){if(x=='K')q.c[0]=1;if(x=='Q')q.c[1]=1;if(x=='k')q.c[2]=1;if(x=='q')q.c[3]=1;}if(e.size()==2){q.ef=e[0]-'a';q.er=e[1]-'1';}return q;}
static const int KN[8][2]={{1,2},{2,1},{2,-1},{1,-2},{-1,-2},{-2,-1},{-2,1},{-1,2}},KD[8][2]={{1,0},{-1,0},{0,1},{0,-1},{1,1},{1,-1},{-1,1},{-1,-1}};
bool att(const Q&q,int r,int f,bool byW){int d=byW?-1:1;for(int s=-1;s<2;s+=2)if(in(r+d,f+s)&&q.b[r+d][f+s]==(byW?'P':'p'))return true;
 for(auto&k:KN)if(in(r+k[0],f+k[1])&&q.b[r+k[0]][f+k[1]]==(byW?'N':'n'))return true;
 for(int i=0;i<8;i++){int a=r+KD[i][0],b=f+KD[i][1],n=1;while(in(a,b)){char c=q.b[a][b];if(c!='.'){if(wh(c)==byW){char u=toupper(c);if(u=='Q'||(u=='R'&&i<4)||(u=='B'&&i>3)||(u=='K'&&n==1))return true;}break;}a+=KD[i][0];b+=KD[i][1];n++;}}return false;}
bool chk(const Q&q,bool w){for(int r=0;r<8;r++)for(int f=0;f<8;f++)if(q.b[r][f]==(w?'K':'k'))return att(q,r,f,!w);return true;}
Q mv(const Q&o,const M&m){Q q=o;char p=q.b[m.fr][m.ff];char u=toupper(p);q.b[m.fr][m.ff]='.';if(u=='P'&&m.ff!=m.tf&&q.b[m.tr][m.tf]=='.')q.b[m.fr][m.tf]='.';q.b[m.tr][m.tf]=m.pr?(q.w?toupper(m.pr):m.pr):p;if(u=='K'&&abs(m.tf-m.ff)==2){int a=m.tf>m.ff?7:0,b=m.tf>m.ff?5:3;q.b[m.tr][b]=q.b[m.tr][a];q.b[m.tr][a]='.';}
 auto kill=[&](int r,int f){if(r==0&&f==0)q.c[1]=0;if(r==0&&f==7)q.c[0]=0;if(r==7&&f==0)q.c[3]=0;if(r==7&&f==7)q.c[2]=0;if(r==0&&f==4)q.c[0]=q.c[1]=0;if(r==7&&f==4)q.c[2]=q.c[3]=0;};kill(m.fr,m.ff);kill(m.tr,m.tf);q.er=-1;if(u=='P'&&abs(m.tr-m.fr)==2){q.er=(m.tr+m.fr)/2;q.ef=m.ff;}q.w=!q.w;return q;}
vector<M> gen(const Q&q){vector<M> L,O;for(int r=0;r<8;r++)for(int f=0;f<8;f++){char c=q.b[r][f];if(c=='.'||wh(c)!=q.w)continue;char u=toupper(c);auto add=[&](int a,int b){if(u=='P'&&(a==0||a==7)){for(char x:{'q','r','b','n'})L.push_back({r,f,a,b,x});}else L.push_back({r,f,a,b,0});};
 if(u=='P'){int d=q.w?1:-1;if(q.b[r+d][f]=='.'){add(r+d,f);if(r==(q.w?1:6)&&q.b[r+2*d][f]=='.')add(r+2*d,f);}for(int s=-1;s<2;s+=2)if(in(r+d,f+s)){char t=q.b[r+d][f+s];if((t!='.'&&wh(t)!=q.w)||(t=='.'&&q.er==r+d&&q.ef==f+s))add(r+d,f+s);}}
 else if(u=='N'){for(auto&k:KN)if(in(r+k[0],f+k[1])){char t=q.b[r+k[0]][f+k[1]];if(t=='.'||wh(t)!=q.w)add(r+k[0],f+k[1]);}}
 else{int a=u=='B'?4:0,b=u=='R'?4:8;for(int i=a;i<b;i++){int x=r+KD[i][0],y=f+KD[i][1];while(in(x,y)){char t=q.b[x][y];if(t!='.'){if(wh(t)!=q.w)add(x,y);break;}add(x,y);if(u=='K')break;x+=KD[i][0];y+=KD[i][1];}}
  if(u=='K'&&f==4&&!att(q,r,f,!q.w)){int o=q.w?0:2;char R=q.w?'R':'r';if(q.c[o]&&q.b[r][5]=='.'&&q.b[r][6]=='.'&&q.b[r][7]==R&&!att(q,r,5,!q.w))add(r,6);if(q.c[o+1]&&q.b[r][3]=='.'&&q.b[r][2]=='.'&&q.b[r][1]=='.'&&q.b[r][0]==R&&!att(q,r,3,!q.w))add(r,2);}}}
 for(auto&m:L){Q n=mv(q,m);if(!chk(n,q.w))O.push_back(m);}return O;}
bool win(const Q&q,int n);
bool lost(const Q&q,int n){auto L=gen(q);if(L.empty())return chk(q,q.w);if(!n)return false;for(auto&m:L)if(!win(mv(q,m),n))return false;return true;}
bool win(const Q&q,int n){auto L=gen(q);for(int k=0;k<2;k++)for(auto&m:L){Q x=mv(q,m);bool c=chk(x,x.w);if(c!=(k==0))continue;if(n==1&&!c)continue;if(lost(x,n-1))return true;}return false;}
int val(char c){switch(toupper(c)){case 'P':return 100;case 'N':return 300;case 'B':return 310;case 'R':return 500;case 'Q':return 930;}return 0;}
int mat(const Q&q){int v=0;for(int r=0;r<8;r++)for(int f=0;f<8;f++){char c=q.b[r][f];if(c=='.')continue;int x=val(c);if(toupper(c)=='P'){int d=wh(c)?r:7-r;if(d==6)x+=60;}v+=wh(c)==q.w?x:-x;}return v;}
long nd=0;
int qs(const Q&q,int a,int b,int d){nd++;bool c=chk(q,q.w);if(!c){int v=mat(q);if(v>=b)return v;a=max(a,v);}if(d<-14)return mat(q);auto L=gen(q);if(L.empty())return c?-20000:0;sort(L.begin(),L.end(),[&](const M&x,const M&y){return val(q.b[x.tr][x.tf])*10-val(q.b[x.fr][x.ff])/10>val(q.b[y.tr][y.tf])*10-val(q.b[y.fr][y.ff])/10;});for(auto&m:L){if(!c&&q.b[m.tr][m.tf]=='.'&&m.pr!='q')continue;int v=-qs(mv(q,m),-b,-a,d-1);if(v>=b)return v;a=max(a,v);}return a;}
int ab(const Q&q,int d,int a,int b){if(d<=0)return qs(q,a,b,0);nd++;auto L=gen(q);if(L.empty())return chk(q,q.w)?-20000-d:0;sort(L.begin(),L.end(),[&](const M&x,const M&y){return val(q.b[x.tr][x.tf])*10-val(q.b[x.fr][x.ff])/10+(x.pr=='q')*5000>val(q.b[y.tr][y.tf])*10-val(q.b[y.fr][y.ff])/10+(y.pr=='q')*5000;});for(auto&m:L){int v=-ab(mv(q,m),d-1,-b,-a);if(v>=b)return v;a=max(a,v);}return a;}
string u(const M&m){string s;s+='a'+m.ff;s+='1'+m.fr;s+='a'+m.tf;s+='1'+m.tr;if(m.pr)s+=m.pr;return s;}
long perft(const Q&q,int d){if(!d)return 1;long n=0;for(auto&m:gen(q))n+=perft(mv(q,m),d-1);return n;}
int main(){string l;while(getline(cin,l)){size_t a=l.find('|'),b=l.find('|',a+1);string t=l.substr(0,a),f=l.substr(a+1,b-a-1);stringstream z(l.substr(b+1));vector<string> S;string x;while(z>>x)S.push_back(x);Q q=rd(f);
 if(t[0]=='p'){printf("%ld\n",perft(q,stoi(S[0])));continue;}
 string e;int nk=0,nK=0;for(auto&r:q.b)for(char c:r){nk+=c=='k';nK+=c=='K';}if(nk!=1||nK!=1)e="rois";for(int i=0;i<8;i++)if(toupper(q.b[0][i])=='P'||toupper(q.b[7][i])=='P')e="pion au bord";if(e.empty()&&chk(q,!q.w))e="camp sans le trait en échec";
 if(e.empty()&&t[0]=='m'){int n=t[1]-'0';if(n>1&&win(q,n-1))e="mat plus court";int c=0;string k;for(auto&m:gen(q))if(lost(mv(q,m),n-1)){c++;k=u(m);}if(e.empty()&&(c!=1||k!=S[0]))e="clé non unique "+to_string(c);
  if(e.empty()){Q p=q;for(size_t i=0;i<S.size()&&e.empty();i++){bool ok=false;for(auto&m:gen(p))if(u(m)==S[i]){p=mv(p,m);ok=true;break;}if(!ok)e="coup illégal "+S[i];}if(e.empty()&&(gen(p).size()||!chk(p,p.w)))e="la ligne ne mate pas";if(e.empty()&&S.size()!=size_t(2*n-1))e="longueur";}}
 else if(e.empty()&&t[0]=='t'){Q p=q;int m0=mat(q);int D=5;// gain net garanti du premier coup, et meilleur gain des autres coups
  int best=-99999;string bu;int sec=-99999;for(auto&m:gen(q)){Q n=mv(q,m);int v;if(u(m)==S[0])v=-ab(n,D-1,-99999,99999);else v=-ab(n,D-2,-99999,99999);if(u(m)==S[0])best=v-m0;else sec=max(sec,v-m0);}
  if(best<140)e="gain "+to_string(best);else if(sec>=best-60)e="autre coup aussi bon "+to_string(sec)+"/"+to_string(best);
  for(size_t i=0;i<S.size()&&e.empty();i++){bool ok=false;for(auto&m:gen(p))if(u(m)==S[i]){p=mv(p,m);ok=true;break;}if(!ok)e="coup illégal "+S[i];}if(e.empty()){printf("OK %d %d\n",best,sec);continue;}}
 else if(e.empty()&&t[0]=='l'){Q p=q;for(size_t i=0;i<S.size()&&e.empty();i++){bool ok=false;for(auto&m:gen(p))if(u(m)==S[i]){p=mv(p,m);ok=true;break;}if(!ok)e="coup illégal "+S[i];}}
 printf("%s\n",e.empty()?"OK":("KO "+e).c_str());}}
