"""Generate an illustrative bifacial handaxe model and matching orthographic poster.
Requires Python, scipy, numpy and Pillow. Run from this directory without arguments.
The surface is an intersection of conchoidal flake scars with a lenticular core.
All dimensions are arbitrary and all textures are procedural.
Use an orthographic vertical span of 2.15 at a camera on +Z to match the poster.
Lighting is baked, so an unlit shader is supplied via KHR_materials_unlit.
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import zoom, gaussian_filter, map_coordinates
from scipy.interpolate import PchipInterpolator
from PIL import Image
import json, struct, io
out=Path(__file__).resolve().parents[2]/'public'/'stone'
out.mkdir(parents=True,exist_ok=True)
N=1280
d=2.15/N
shape=(N,round(N*.70/2)*2)
nr,nc=shape
Y,X=np.mgrid[0:nr,0:nc].astype('f')
Y=(nr/2-Y-.5)*d
X=(X+.5-nc/2)*d
ang=.298
c,s=np.cos(ang).astype('f'),np.sin(ang).astype('f')
x=(c*(X-.082)-s*Y)/1.072
y=s*(X-.082)+c*Y
n=np.random.default_rng(826)


def noise(freq,amount=1,aniso=1):
    h=int(freq*2.15)+1; w=round(freq*nc*d*aniso)+1
    grid=n.standard_normal((h,w),dtype='f')
    return zoom(grid,(nr/h,nc/w),order=1,mode='reflect')*amount


def fbm(f,a,n=5,decay=.56,aniso=1):
    return sum(noise(f*2**i,a*decay**i,aniso) for i in range(n))


def sat(z): return np.clip(z,0,1)


def smooth(a,b,z):
    q=sat((z-a)/(b-a))
    return q*q*(3-2*q)
px=x+fbm(6,.011,6,.48)+noise(36,.001)
py=y+fbm(3,.010,7,.46)
# Radius and bend of the core, interpolated from butt to tip.
t=np.array([-1.1,-1.018,-.98,-.94,-.80,-.60,-.42,-.24,-.08,.05,.24,.44,.68,.86,.96,1.,1.02,1.1])
rs=PchipInterpolator(t,[-.2,.02,.165,.255,.407,.505,.542,.535,.484,.46,.397,.305,.208,.118,.067,.041,.0,-.19])
mid=PchipInterpolator(t,[.045,.036,.04,.035,.009,.0,-.002,.025,.019,.004,-.008,-.024,-.027,-.021,-.011,.0,.005,.015])
R=rs(py).astype('f')
dx=px-mid(py).astype('f')
r=np.maximum(R,.01)
w=.845+.16*(py+.20)
H=.515*r**.87*w
u=dx/r
base=np.minimum(H*(1.14-.55*np.abs(u)**1.5-.45*u*u),np.minimum((1.02-py)*.75,(py+1.028)*1.2))
midsurface=fbm(3,1,5,.45)


def facet(seed,side):
    rng=np.random.default_rng(seed)
    rand=rng.uniform
    # large along-axis removals
    zz=base+fbm(3,.017,5,.46)
    for sign in (1,-1):
        for generation in range(3):
            start=-.985
            while start<1.0:
                level=rand(.73,1.29)
                width=[.232,.127,.054][generation]*level*(.80 if start>.6 else 1)
                yi=float(min(.988,start+width*.52))
                start+=width
                radius=rs(yi)
                xi=float(mid(yi)+sign*radius)
                slope=np.clip((rs(yi+.025)-rs(yi-.025))/(.05),-2.,2.)*sign
                theta=np.arctan(slope)
                # inward and tangential coordinates of each blow
                co=np.cos(theta).astype('f')
                si=np.sin(theta).astype('f')
                a=sign*(co*(xi-px)-si*(yi-py))
                b=si*(px-xi)+co*(py-yi)
                offset=rand(-.015,.009) if generation==0 else rand(-.023,.001)
                reach=[.475,.218,.098][generation]*level*(.7 if yi>.68 or yi<-.9 else 1)
                skew=rand(-.46,.46)
                drift=rand(.02,.18)*width
                arc=b+skew*a+drift
                rake=rand(.235,.535)*[1.,1.40,1.75][generation]
                z=offset + a*rake + rand(.16,.59)*a*a/reach + rand(.34,.56)*arc**2/width
                # localized cone of percussion and ripples
                dist=np.sqrt((arc*.76)**2+(a+width*.31)**2)
                z+=np.sin(dist*rand(40,78)+rand(0,6))*.002
                zz=np.minimum(zz,z)
    # Broader overlapping longitudinal scars left by earlier removals
    for cx,cy,sx,sy,angle,height,rake,tilt in [
            (.05,.05,.36,.68,.41,.145,-.08,-.12),
            (-.06,-.36,.43,.505,-.28,.183,.16,.13),
            (.16,-.55,.28,.48,.18,.165,-.23,-.11),
            (-.14,-.62,.39,.42,.34,.137,.22,.29),
            (-.12,.38,.22,.43,-.52,.125,.12,-.14)]:
        a=px-cx*side; b=py-cy
        cross=(a-angle*b*side)/sx
        z=height+rake*side*a+tilt*b+(.13*cross**2+.14*(b/sy)**2)
        z+=.0016*np.sin((b+a*tilt*side*2)*76+midsurface)
        zz=np.minimum(z,zz)
    zz=zz.astype('f')
    # geological seam and impact craters
    stone=fbm(2,1,7,.69)
    flecks=fbm(20,.8,5,.69)
    m=fbm(4,1,7,.61,.44)
    chip=smooth(.7,2.6,flecks)
    pits=smooth(1.6,3,noise(N//3))*smooth(.05,1.3,m)
    zz+=fbm(7,.00185,6,.66)+chip*.00135-pits*.0019
    zz+=np.sin(22*px+33*py+m*4)*.0009
    # edge meander on the flake plane
    zz+=side*(.017*np.sin(x*9+y*13)+.011*np.sin(y*26)+.04*x)
    return zz,stone,flecks,m,chip
A=facet(27,1)
B=facet(32,-1)
f,b=A[0],B[0]
mask=f+b
valid=mask>0


def render(data,side):
    z,stone,flecks,m,chip=data
    lift=gaussian_filter(z,.00093/d)
    # Gradient normals with a faint roughness component
    dy,dx=np.gradient(.82*lift+.18*z,d)
    nx,ny=-dx*side,dy
    nz=1/np.sqrt(nx*nx+ny*ny+1)
    nx*=nz; ny*=nz
    # cavity term
    curve=(z-gaussian_filter(z,.004/d))/.0038
    small=(z-gaussian_filter(z,.012/d))/.009
    cavity=np.clip(1+.39*curve+.31*small,.30,1.32)
    # Warm key, cold fill and reflected rim lighting
    key=sat(-.724*nx+.642*ny+.265*nz)
    sky=sat(.72*nx+.69*ny+.05*nz)
    rim=sat(.825*nx+.52*ny-.155*nz)
    glow=sat(-.856*nx-.48*ny-.27*nz)
    spec=sat(-.431*nx+.414*ny+.798*nz)
    # Mineralization, flecks and inclusions
    rind=smooth(-.4,1.9,m-.4*stone)
    band=np.sin(13*x+10*y+stone*1.4)
    chalk=smooth(-.2,1.90,stone+.3*flecks+.39*band)
    grain=noise(N//2)
    field=.88+.067*stone+.087*flecks+.081*grain+.27*chip
    hue=sat(.42+.19*m+.17*stone+.052*flecks+.09*band)
    dust=smooth(.03,.0,mask)*.8
    shade=(1+Y*.2-X*.14*side)
    img=[]
    for channel in range(3):
        def rgb(r,g,b):return (r,g,b)[channel]
        rock=(rgb(.56,.53,.513)*(1-hue)+rgb(.92,.68,.428)*hue+.245*chalk+rgb(.19,.10,.045)*rind+.22*dust)*field
        refl=(.20+.89*key+.14*key**2)*rgb(1.04,.98,.96)
        refl+=sky*rgb(.15,.24,.37)+rim**2*rgb(.55,.65,.73)+glow*rgb(.45,.24,.16)
        glint=(spec**45*.31+spec**180*.20)*rgb(1,.98,.915)*(.86+.26*flecks)
        image=(rock*refl+glint)*shade*cavity
        image=(image-.41)*1.02+.41+rgb(.012,.025,.035)
        img.append((sat(image)*255).astype('uint8'))
    return np.stack(img,axis=2)
front=render(A,1)
hd=np.zeros((N,N,4),dtype='uint8')
hd[:,(N-nc)//2:(N+nc)//2,:3]=front
hd[:,(N-nc)//2:(N+nc)//2,3]=valid*255
pic=Image.fromarray(hd)
# Low-resolution welded geometry. A clipped triangular lattice follows
# the implicit shared perimeter exactly with matching positions for each side.


def geometry():
    stride=max(3,round(.015/d))
    verts=[]
    cache={}
    faces=[]
    def add(k,l=None):
        if l is not None and k>l: k,l=l,k
        key=(k,l)
        if key in cache: return cache[key]
        a,c=k
        if l is not None:
            v=mask[k]/(mask[k]-mask[l])
            a+=float(v)*(l[0]-k[0])
            c+=float(v)*(l[1]-k[1])
        cache[key]=len(verts)
        verts.append((a,c,int(l is not None)))
        return cache[key]
    def triangle(p,q,r):
        inside=[]
        for aa,bb in ((p,q),(q,r),(r,p)):
            if valid[aa]: inside.append(add(aa))
            if valid[aa]!=valid[bb]: inside.append(add(aa,bb))
        if inside:
            assert len(inside) in [3,4]
            faces.append(inside[:3])
            if len(inside)==4: faces.append([inside[2],inside[3],inside[0]])
    for i in range(0,nr-stride,stride):
        for j in range(0,nc-stride,stride):
            p,q,r,o=(i,j),(i+stride,j),(i+stride,j+stride),(i,j+stride)
            # Choose the shorter diagonal to reduce stair-stepping in the relief.
            if abs(f[p]-f[r])+abs(b[p]-b[r])<abs(f[q]-f[o])+abs(b[q]-b[o]):
                triangle(p,q,r)
                triangle(p,r,o)
            else:
                triangle(p,q,o)
                triangle(q,r,o)
    ij=np.array(verts,dtype='f').T
    coords=ij[:2]
    seam=ij[2]>0
    def sample(a):return map_coordinates(a,coords,order=1)
    xf,yf=sample(X),sample(Y)
    zf,zb=sample(f),-sample(b)
    zf[seam]=zb[seam]=(zf[seam]+zb[seam])*.5
    locations=np.vstack((np.stack((xf,yf,zf),1),np.stack((xf,yf,zb),1)))
    v,u=(ij[0]+.5)/nr,(ij[1]+.5)/(2*nc)
    uv=np.vstack((np.stack((u,v),1),np.stack((u+.5,v),1)))
    tri=np.asarray(faces)
    indices=np.vstack((tri,tri[:,::-1]+len(zf)))
    print('Mesh:',len(locations),'vertices,',len(indices),'triangles,',sum(seam),'shared edge points')
    print('Extent:',locations.min(0),locations.max(0))
    # The texture seam duplicates the vertex coordinates. Collapse these
    # for validation of the underlying watertight, consistently wound surface.
    from collections import Counter
    unique,ids=np.unique(locations,axis=0,return_inverse=True)
    edges=Counter()
    for i,j,k in ids[indices]:
        edges[i,j]+=1
        edges[j,k]+=1
        edges[k,i]+=1
    assert len(unique)+len(indices)-len(edges)//2==2
    assert all(n==1 and edges[b,a]==1 for (a,b),n in edges.items())
    assert np.isfinite(locations).all() and np.all((uv>=0)&(uv<=1))
    assert len(locations)<65536
    return locations.astype('<f4'),uv.astype('<f4'),indices.astype('<u2').ravel()


def export():
    back=render(B,-1)
    atlas=np.concatenate([front,back],axis=1)
    # Keep a margin beyond the visible silhouette for mipmaps, compress unused space.
    from scipy.ndimage import maximum_filter
    atlas[~np.tile(maximum_filter(valid,size=33),(1,2))]=[56,49,48]
    jpg=io.BytesIO()
    Image.fromarray(atlas).save(jpg,'JPEG',quality=92,subsampling=0,optimize=True)
    xyz,uv,indices=geometry()
    blob=bytearray()
    views=[]
    def append(data, target=None):
        view=dict(buffer=0,byteOffset=len(blob),byteLength=len(data))
        if target: view['target']=target
        views.append(view)
        blob.extend(data)
        blob.extend(b'\0'*(-len(blob)%4))
    append(xyz.tobytes(),34962)
    append(uv.tobytes(),34962)
    append(indices.tobytes(),34963)
    append(jpg.getvalue())
    ext='KHR_materials_unlit'
    doc={
        "asset":{"version":"2.0","generator":"AnthroEdge Academy · procedural biface"},
        "extensionsUsed":[ext],
        "scene":0,
        "scenes":[{"nodes":[0]}],
        "nodes":[{"mesh":0,"name":"Illustrative Acheulean handaxe"}],
        "meshes":[{"primitives":[{"attributes":{"POSITION":0,"TEXCOORD_0":1},"indices":2,"material":0}]}],
        "materials":[{"name":"Flaked chert · baked exhibit lighting","extensions":{ext:{}},"pbrMetallicRoughness":{"metallicFactor":0,"roughnessFactor":1,"baseColorTexture":{"index":0}}}],
        "textures":[{"source":0}],
        "images":[{"bufferView":3,"mimeType":"image/jpeg"}],
        "accessors":[
            dict(bufferView=0,componentType=5126,count=len(xyz),type='VEC3',min=xyz.min(0).tolist(),max=xyz.max(0).tolist()),
            dict(bufferView=1,componentType=5126,count=len(uv),type='VEC2'),
            dict(bufferView=2,componentType=5123,count=len(indices),type='SCALAR')],
        "bufferViews":views,"buffers":[{"byteLength":len(blob)}]
    }
    obj=json.dumps(doc,separators=(',',':')).encode('utf8')
    obj+=b' '*(-len(obj)%4)
    with open(out/'handaxe.glb','wb') as fp:
        fp.write(struct.pack('<4sIII4s',b'glTF',2,28+len(obj)+len(blob),len(obj),b'JSON'))
        fp.write(obj)
        fp.write(struct.pack('<I4s',len(blob),b'BIN\0'))
        fp.write(blob)
    pic.resize((960,960),Image.Resampling.LANCZOS).save(out/'handaxe.webp','WEBP',quality=88,method=6)
export()
