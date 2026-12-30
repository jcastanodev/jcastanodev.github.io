# Genera ../datos/pista.js y ../datos/lugares.js. Uso: MAPA_TGV=/ruta/al/clon python3 generar_pista.py
from cadena import *
import base64,os
AQUI=os.path.dirname(os.path.abspath(__file__))
from scipy.ndimage import gaussian_filter1d as G1, map_coordinates, gaussian_filter
from scipy.spatial import cKDTree
R0,TA,TB,RT,JN,RB=(7451,8396),(8821,7907),(8839,7773),(9303,7964),(9087,8392),(7403,8466)
seq=path(R0,TA)[1]+[(len(W)-1,0)]+path(TB,JN)[1]+path(JN,RB)[1]+path(RB,R0)[1]
def poli(seq):
  P=[];K=[]
  for i,r in seq:
    c,w,f,n,p=W[i];p=p[::-1] if r else p
    for q in p if not P else p[1:]:P.append(q.astype(float));K.append(2 if n=='TUNEL' else int(f&2>0))
  return np.array(P),np.array(K)
P,K=poli(seq);assert (P[0]==P[-1]).all()
cum=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
s=np.arange(0,cum[-1],2.);kd=K[np.clip(np.searchsorted(cum,s),0,len(K)-1)]
x=G1(np.interp(s,cum,P[:,0]),7,mode='wrap');y=G1(np.interp(s,cum,P[:,1]),7,mode='wrap')
xx=np.r_[x,x[0]];yy=np.r_[y,y[0]];c2=np.r_[0,np.cumsum(np.hypot(np.diff(xx),np.diff(yy)))];L=c2[-1];n=int(round(L/2));PA=L/n;s=np.arange(n)*PA
kd=np.r_[kd,kd[0]][np.clip(np.round(np.interp(s,c2,np.arange(len(xx)))).astype(int),0,len(kd))];x=np.interp(s,c2,xx);y=np.interp(s,c2,yy)
dem=lambda X,Y:map_coordinates(H,[np.asarray(Y)/30,np.asarray(X)/30],order=1,mode='nearest')
g=dem(x,y);near=lambda p:float(s[np.argmin((x-p[0])**2+(y-p[1])**2)])
sA,sT,sR,sJ=near((8170,7982)),near(TA),near(RT),near(JN)
m=(s>sA)&(s<sT+900)&(kd!=2);a,b=np.polyfit(s[m],g[m],1)
gs=G1(g,42,mode='wrap')
for _ in range(400): # donde pasa de 9 %, repartir la pendiente
  q=np.abs(np.gradient(np.r_[gs[-1],gs,gs[0]])[1:-1]/PA)>.088;q=G1(q.astype(float),25,mode='wrap')
  if q.max()<.02:break
  gs=gs*(1-np.clip(q*3,0,1))+G1(gs,14,mode='wrap')*np.clip(q*3,0,1);sm=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1))
w=sm((s-sA+250)/250)*(1-sm((s-(sT+640))/620));z=G1((a*s+b)*w+gs*(1-w),14,mode='wrap')
z2=G1(z,75,mode='wrap');q=sm((s-(sJ-420))/200)*(1-sm((s-(sJ+230))/200));z=G1(z*(1-q)+z2*q,8,mode='wrap')
run=[];j=0
for i in range(1,n+1):
  if i==n or kd[i]!=kd[j]:run.append([int(kd[j]),float(s[j]),float(s[min(i,n-1)]) if i<n else float(L)]);j=i
tun=[r for r in run if r[0]==2][0];hel=max([r for r in run if r[0]==1 and r[1]>tun[2]],key=lambda r:r[2]-r[1])
gr=np.diff(np.r_[z,z[0]])/PA;rum=np.unwrap(np.arctan2(np.roll(y,-1)-np.roll(y,1),np.roll(x,-1)-np.roll(x,1)));k=np.abs(np.gradient(rum)/PA)
print('L',L,'pend',round(a*100,2),'min/max',gr.min()*100,gr.max()*100,'z',z.min(),z.max(),'cierre',z[0]-z[-1],'radio min',1/k[3:-3].max(),'en',s[3:-3][k[3:-3].argmax()])
print('peores',[(round(float(s[i])),round(gr[i]*100,1)) for i in range(0,n,40) if abs(gr[i])>.085]);print('Alto',sR,'enlace',sJ,'tunel',tun,'lazo',hel);print([r for r in run if r[0]])
print('sentido unico?',[(i,W[i][2]&1) for i,_ in path(RT,JN)[1]])
# ramales
def ram(seq,lim):
  Q,_=poli(seq);c=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))];t=np.arange(0,min(lim,c[-1]),2.);X=G1(np.interp(t,c,Q[:,0]),4,mode='nearest');Y=G1(np.interp(t,c,Q[:,1]),4,mode='nearest');return X,Y
def camino_inv(b,lim): # hacia atras por el sentido contrario
  out=[];cur=b;l=0
  while l<lim:
    o=[(d,i,r,q) for q,ls in G.items() for (e,d,i,r) in ls if e==cur and q not in vis]
    if not o:break
    d,i,r,q=max(o);out.append((i,1-r));l+=d;vis.add(q);cur=q
  return out
R=[];nom=[]
def add(nm,X,Y,cierra=False):
  t=np.arange(len(X))*2.;tr=cKDTree(np.c_[x,y]);d,i=tr.query(np.c_[X,Y]);zz=z[i];q=sm((d-7)/45);h=G1(zz*(1-q)+G1(dem(X,Y),15,mode='nearest')*q,8 if not cierra else 5,mode='nearest');nr=1-sm((d-4)/12);h=h*(1-nr)+zz*nr
  R.append((nm,X,Y,h,d));print(nm,len(X)*2,'m')
add('A Santa Rosa',*ram(path(RT,(9512,8526))[1],330))
vis={JN,(9097,8362)};add('De Santa Rosa',*ram([t for t in [(i,1) for i,q in enumerate(W) if tuple(q[4][-1])==JN and tuple(q[4][0])!=(9097,8362) and q[4][0][0]>9200]][:1],330))
add('Glorieta',*ram(path(R0,(7397,8450))[1],400),True)
add('A Dosquebradas',*ram(path((7397,8450),(7241,8200))[1],300))
vis={R0};add('De Dosquebradas',*ram(camino_inv(R0,300),300))
# accesos reales a fincas y barrios (vias locales del mapa que tocan la pista a nivel)
AC=[]
tm=cKDTree(np.c_[x,y])
for i,(c,w_,f,nm,p) in enumerate(W):
  if c<2 or c==5:continue
  q=np.concatenate([np.linspace(a_,b_,max(2,int(np.hypot(*(b_-a_))/2))) for a_,b_ in zip(p[:-1],p[1:])]).astype(float)
  d,j=tm.query(q);k0=d.argmin()
  if d[k0]>9 or kd[j[k0]]!=0 or i in(11328,11329) :continue
  for lado in (q[k0:],q[:k0+1][::-1]):
    dd=np.r_[0,np.cumsum(np.hypot(*np.diff(lado,axis=0).T))];lado=lado[dd<170]
    if len(lado)<8 or tm.query(lado)[0].max()<14:continue
    X=G1(lado[:,0],3,mode='nearest');Y=G1(lado[:,1],3,mode='nearest')
    e=np.r_[0,np.cumsum(np.hypot(np.diff(X),np.diff(Y)))];t_=np.arange(0,e[-1],2.);X=np.interp(t_,e,X);Y=np.interp(t_,e,Y)
    AC.append(dict(i=i,X=X,Y=Y,an=1.5 if c in(4,6) else 2.3,s=float(s[j[k0]]),tierra=c in(4,6)))
print('accesos',[(a_['i'],round(a_['s']),len(a_['X'])*2) for a_ in AC])
# aberturas del borde
ab=[];abA=[]
nx_,ny_=-np.sin(rum),np.cos(rum)
for lado in (1,-1):
  op=np.zeros(n,bool);ex,ey=x+nx_*5.1*lado,y+ny_*5.1*lado
  opA=np.zeros(n,bool)
  for a_ in AC:
    d=tm.query(np.c_[a_['X'],a_['Y']])[0];q=(d>2.5)&(d<9)
    if q.any():
      dd,_=cKDTree(np.c_[a_['X'][q],a_['Y'][q]]).query(np.c_[ex,ey]);opA|=(dd<a_['an']+1.4)&(kd==0)
  i=0
  while i<n:
    if opA[i]:
      j=i
      while j+1<n and opA[j+1]:j+=1
      abA.append([round(float(s[i]),1),round(float(s[j]+PA),1),lado]);i=j+1
    else:i+=1
  for nm,X,Y,h,d in R:
    q=d>1.2;dd,_=cKDTree(np.c_[X[q],Y[q]]).query(np.c_[ex,ey]);op|=dd<5.4
  op=np.convolve(np.r_[op[-3:],op,op[:3]],np.ones(7),'valid')>0
  i=0
  while i<n:
    if op[i]:
      j=i
      while j+1<n and op[j+1]:j+=1
      ab.append([round(float(s[i]),1),round(float(s[j]+PA),1),lado]);i=j+1
    else:i+=1
print('aberturas',ab,'accesos',abA)
# terreno
X0,Y0,ST=7180,7470,5;nx,ny=501,311
gx,gy=np.meshgrid(X0+np.arange(nx)*ST,Y0+np.arange(ny)*ST);T=gaussian_filter(dem(gx,gy),2.)
rng=np.random.default_rng(4);T+=gaussian_filter(rng.normal(size=T.shape),4)*8
pts=np.c_[gx.ravel(),gy.ravel()];t=T.ravel().copy()
SX=np.r_[x[kd==0],*[r[1] for r in R]];SY=np.r_[y[kd==0],*[r[2] for r in R]];SZ=np.r_[z[kd==0],*[r[3]-.06 for r in R]]
q=kd==1;db,ib=cKDTree(np.c_[x[q],y[q]]).query(pts);zz=z[q][ib];wt=1-sm((db-9)/22);t=np.where(t>zz-7,t*(1-wt)+(zz-7)*wt,t)
da,ia=cKDTree(np.c_[SX,SY]).query(pts,k=4);da0=da[:,0]
wi=1/(da+.5)**3;zz=(SZ[ia]*wi).sum(1)/wi.sum(1);wt=1-sm((da0-8.5)/26);t=t*(1-wt)+(zz-.34)*wt
r=(db<8)&(db<da0);t=np.where(r,np.minimum(t,z[q][ib]-2.5),t)
q=kd==2;dt,it=cKDTree(np.c_[x[q],y[q]]).query(pts);cer=(dt<16)&(dt<da0);t=np.where(cer,np.maximum(t,z[q][it]+9.5-np.maximum(0,dt-7)*.5),t)
T=t.reshape(ny,nx)
for a_ in AC: # el camino copia el terreno, suavizado, y arranca a la altura de la pista
  d=tm.query(np.c_[a_['X'],a_['Y']])[0];k_=int(np.argmax(d>5.4));a_['X'],a_['Y']=a_['X'][k_:],a_['Y'][k_:]
  X,Y=a_['X'],a_['Y'];d,j=tm.query(np.c_[X,Y]);h=G1(map_coordinates(T,[(Y-Y0)/ST,(X-X0)/ST],order=1,mode='nearest'),6,mode='nearest');q=sm((d-5)/14);h=(z[j]-.3)*(1-q)+h*q;h=G1(h,3,mode='nearest');a_['h']=h
  dd,ii=cKDTree(np.c_[X,Y]).query(pts);wt=(1-sm((dd-a_['an']-2)/7))*sm((da0-7)/3);t=T.ravel();T=(t*(1-wt)+(h[ii]-.22)*wt).reshape(ny,nx)
fs=90;fx0,fy0=8500-7200,8200-7200;fn=161;fX,fY=np.meshgrid(fx0+np.arange(fn)*fs,fy0+np.arange(fn)*fs);F=dem(fX,fY)
b64=lambda a,b0,e=20:base64.b64encode(np.round((a-b0)*e).astype('<i2').tobytes()).decode();zb=1650
hh=(s>=hel[1])&(s<=hel[2]);ro=lambda v:[round(float(q),2) for q in v]
out=dict(paso=PA,z0=zb,x=ro(x),y=ro(y),z=ro(z),tramos=run,tunel=tun[1:],lazo=hel[1:],alto=sR,enlace=sJ,centro=[float(x[hh].mean()),float(y[hh].mean())],aberturas=ab,abAccesos=abA,accesos=[dict(x=ro(a_['X']),y=ro(a_['Y']),z=ro(a_['h']),an=a_['an'],tierra=bool(a_['tierra'])) for a_ in AC],ramales=[dict(n=r[0],x=ro(r[1]),y=ro(r[2]),z=ro(r[3])) for r in R],
 terreno=dict(x0=X0,y0=Y0,paso=ST,nx=nx,ny=ny,d=b64(T,zb)),lejos=dict(x0=fx0,y0=fy0,paso=fs,nx=fn,ny=fn,d=b64(F,zb,1)))
open(AQUI+'/../datos/pista.js','w').write('/* Circuito La Romelia - Alto de Boqueron (El Tambo). Trazado: (c) colaboradores de OpenStreetMap, ODbL. Relieve: Mapzen / AWS Terrain Tiles.\n   Extraido del mapa procesado de github.com/sebachoh/pereira-tgv y ajustado a la via. */\nexport const PISTA = '+json.dumps(out,separators=(',',':'))+';\n')
# edificios del mapa a menos de 170 m de la pista, y luces de ciudad
r_=u('bld');o=0;BL=[];CI=[]
for b in range(M['nb']):
  c=r_[o]&127;wd=r_[o]&128;hh_=r_[o+1]/2;at=r_[o+9]
  X_=r_[o+3]|r_[o+4]<<8|r_[o+5]<<16;Y_=r_[o+6]|r_[o+7]<<8|r_[o+8]<<16;o+=10+(3 if at&16 else 0);pp=[(X_/2,Y_/2)]
  for _ in range(c-1):
    a_,b_=struct.unpack_from('<hh' if wd else '<bb',r_,o);o+=4 if wd else 2;X_+=a_;Y_+=b_;pp.append((X_/2,Y_/2))
  pp=np.array(pp);ce=pp.mean(0)
  if X0+20<ce[0]<X0+nx*ST-20 and Y0+20<ce[1]<Y0+ny*ST-20:
    seg=np.concatenate([np.linspace(pp[i],pp[(i+1)%len(pp)],6) for i in range(len(pp))]);d_=tm.query(seg)[0].min();dr=min(np.hypot(seg[:,0][:,None]-r[1][None],seg[:,1][:,None]-r[2][None]).min() for r in R)
    if d_<170 and d_>5.6 and dr>5:BL.append([round(float(d_),1),float(hh_),[round(float(v),1) for v in pp.ravel()]])
    if d_<170:continue
  if np.hypot(ce[0]-8500,ce[1]-8000)<7000:CI.append(ce)
CI=np.array(CI);print('casas',len(BL),'a <40 m:',sum(b[0]<40 for b in BL),'ciudad',len(CI));CI=CI[np.random.default_rng(1).permutation(len(CI))[:7000]];cz=map_coordinates(H,[CI[:,1]/30,CI[:,0]/30],order=1,mode='nearest')
tb=near((9264,8091));print('casas cerca de El Tambo',[(b[0],b[1],round(b[2][0]-x[int(sR/PA)]),round(b[2][1]-y[int(sR/PA)])) for b in BL if np.hypot(b[2][0]-9290,b[2][1]-8020)<130])
open(AQUI+'/../datos/lugares.js','w').write('/* Casas y accesos: (c) colaboradores de OpenStreetMap, ODbL. Cada casa: distancia a la pista, alto, contorno. ciudad: x, y, z de luces lejanas (m, Int16). */\nexport const CASAS = '+json.dumps([b[1:] for b in BL],separators=(',',':'))+';\nexport const CIUDAD = "'+base64.b64encode(np.round(np.c_[CI[:,0]-8500,CI[:,1]-8000,cz-zb]).astype('<i2').tobytes()).decode()+'";\n')
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
from matplotlib.colors import LightSource
fig,ax=plt.subplots(2,2,figsize=(20,13));hs=LightSource(315,45).hillshade(T,dx=5,dy=5)
for A_,lim in zip([ax[0,0],ax[1,0],ax[1,1]],[None,(7230,7650,8180,8560),(9000,9460,7900,8480)]):
  A_.imshow(hs,origin='lower',extent=[X0,X0+nx*5,Y0,Y0+ny*5],cmap='gray')
  for r in R:A_.plot(r[1],r[2],'y',lw=2)
  for r in run:
    q=(s>=r[1])&(s<=r[2]);A_.plot(x[q],y[q],c=['lime','red','cyan'][r[0]],lw=2)
  for a0,b0,l in ab:
    q=(s>=a0)&(s<=b0);A_.plot((x+nx_*5*l)[q],(y+ny_*5*l)[q],'m',lw=3)
  for b in BL:
    p_=np.array(b[2]).reshape(-1,2);A_.fill(p_[:,0],p_[:,1],'orange')
  for a_ in AC:A_.plot(a_['X'],a_['Y'],'w',lw=1.5)
  if lim:A_.set_xlim(*lim[:2]);A_.set_ylim(*lim[2:])
ax[0,1].plot(s,g);ax[0,1].plot(s,z);plt.tight_layout();plt.savefig(AQUI+'/plano.png',dpi=62)
