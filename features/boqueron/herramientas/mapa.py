import os,re,json,base64,gzip,struct,sys
import numpy as np
# Clon local de github.com/sebachoh/pereira-tgv (mapa de OpenStreetMap ya empaquetado)
R=os.environ.get('MAPA_TGV','./pereira-tgv').rstrip('/')+'/'
s=open(R+'data/pereira-data.js').read()
g=lambda n:json.JSONDecoder().raw_decode(s[re.search(r'const '+n+r'\s*=\s*',s).end():])[0]
M=g('PMETA');B=g('PBLOB')
u=lambda k:gzip.decompress(base64.b64decode(B[k]))
r=u('roads');o=0;W=[]
while o<len(r):
  c,w,f=r[o],r[o+1]/4,r[o+2];ni,n=struct.unpack_from('<HH',r,o+3);o+=7
  p=np.array(struct.unpack_from('<%dH'%(2*n),r,o)).reshape(-1,2);o+=4*n
  W.append((c,w,f,M['rn'][ni] if ni<len(M['rn']) else ni,p))
d=np.frombuffer(u('dem'),'<u2').reshape(M['ny'],M['nx']).astype(np.int64)
H=np.cumsum(d,axis=1)&0xFFFF;H=np.where(H>40000,H-65536,H)/2+1000
