from mapa import *
import heapq
T=[8821,7907,8831.1,7895.8,8839.8,7883.1,8846.7,7869.3,8851.4,7854.6,8854.0,7839.5,8854.4,7824.1,8852.6,7808.8,8848.6,7793.9,8842.4,7779.8,8839,7773]
W.append((0,3.5,33,'TUNEL',np.array(T).reshape(-1,2)))
G={}
k=lambda p:(round(p[0]),round(p[1]))
for i,(c,w,f,n,p) in enumerate(W):
  if c>1:continue
  L=np.hypot(*np.diff(p,axis=0).T).sum()
  G.setdefault(k(p[0]),[]).append((k(p[-1]),L,i,0))
  if not f&1:G.setdefault(k(p[-1]),[]).append((k(p[0]),L,i,1))
def path(a,b):
  D={a:0};Pv={};q=[(0,a)]
  while q:
    d,x=heapq.heappop(q)
    if x==b:break
    if d>D[x]:continue
    for y,L,i,r in G.get(x,[]):
      if d+L<D.get(y,1e18):D[y]=d+L;Pv[y]=(x,i,r);heapq.heappush(q,(d+L,y))
  out=[];x=b
  while x!=a:
    x,i,r=Pv[x];out.append((i,r))
  return D[b],out[::-1]
def reach(a,rev=False):
  E={}
  for x,l in G.items():
    for y,L,i,r in l:E.setdefault(y if rev else x,[]).append((x if rev else y,L))
  D={a:0};q=[(0,a)]
  while q:
    d,x=heapq.heappop(q)
    for y,L in E.get(x,[]):
      if d+L<D.get(y,1e18):D[y]=d+L;heapq.heappush(q,(d+L,y))
  return D
