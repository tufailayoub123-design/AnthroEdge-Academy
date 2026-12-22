"""Original architectural pen illustrations. Run with Python 3, no dependencies."""
from math import *
from random import Random
from pathlib import Path
R=Random(35)
r=R.uniform
choose=R.choice
paper='#fbf9f1'
res=Path(__file__).resolve().parents[2]/'public'
def f(n):return str(round(float(n),1)).removesuffix('.0')
def pt(x,y):return f(x)+' '+f(y)
def begin(color):
 global elements,ink,defs
 ink=color
 defs=[]
 elements=[f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 480 320" stroke="{ink}" stroke-linecap="round" stroke-linejoin="round" fill="none">
<defs>
<radialGradient id="fade"><stop offset="0.63" stop-color="white"/><stop offset="0.83" stop-color="white" stop-opacity="0.96"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
<mask id="edge" x="0" y="0" width="480" height="320" maskUnits="userSpaceOnUse"><rect width="480" height="320" fill="url(#fade)" stroke="none" transform="translate(0 -93) scale(1 1.70)"/></mask>
</defs>
<g mask="url(#edge)">''']
def finish(name):
 elements.append('</g></svg>')
 elements.insert(1,'<defs>'+''.join(defs)+'</defs>')
 (res/(name+'.svg')).write_text('\n'.join(elements))
def stamp(name,fn):
 n=len(elements)
 fn()
 defs.append('<g id="'+name+'">' + ''.join(elements[n:])+'</g>')
 del elements[n:]
def use(name,x,y,s=1):
 elements.append(f'<use xlink:href="#{name}" transform="translate({pt(x,y)}) scale({f(s)})"/>')
def path(d,w=1,a=1,fill='none'):
 s=f'<path d="{d}"'
 if w!=1:s+=' stroke-width="'+f(w)+'"'
 if a!=1:s+=' opacity="'+f(a)+'"'
 if fill!='none':s+=' fill="'+fill+'"'
 elements.append(s+'/>')
def points(ps):return 'M'+' '.join(pt(x,y) for x,y in ps)
def poly(ps,w=1,a=1,fill='none'):path(points(ps)+'Z',w,a,fill)
def line(*ps,w=1,a=1):path(points(ps),w,a)
def h(x,y,z,w=.9,a=1):line((x+r(-.7,.7),y+r(-.3,.3)),(z+r(-.7,.7),y+r(-.3,.3)),w=w,a=a)
def v(x,y,z,w=.9,a=1):line((x+r(-.3,.3),y+r(-.7,.7)),(x+r(-.3,.3),z+r(-.7,.7)),w=w,a=a)
def box(x,y,z,t,w=1,a=1,fill='none'):path('M'+pt(x,y)+'h'+f(z-x)+'v'+f(t-y)+'H'+f(x)+'Z',w,a,fill)
def wash(x,y,z,t,a):box(x,y,z,t,0,a,ink)
def dot(x,y,s=1,a=1):path(f'M{pt(x-s,y)}a{f(s)} {f(s)} 0 1 0 {f(2*s)} 0a{f(s)} {f(s)} 0 1 0 -{f(2*s)} 0',0,a,ink)
def hatch(x,y,z,t,d=3,w=.9,a=.7):
 p=''
 for i in range(int((z-x+t-y)/d)):
  l=i*d+r(-.3,.3);u=min(l,t-y);k=min(l,z-x)
  p+='M'+pt(x+l-u,y+u)+'L'+pt(x+k,y+l-k)
 path(p,w,a)
def stripe(x,y,z,t,d=3,w=.9,a=.7):
 p=''
 for i in range(int((z-x)/d)+1):
  k=x+i*d
  p+='M'+pt(k,y+r(-.5,.5))+'L'+pt(k+r(-.3,.3),t+r(-.5,.5))
 path(p,w,a)
def band(x,y,z,ls):
 for delta,w,a in ls:h(x,y+delta,z,w,a)
def yard():
 # Perspective grass, paths, and plinth shadows
 for i in range(104):
  x=r(27,438);y=r(250,307);l=r(3,37)
  if 118<x<345 and y<287:continue
  h(x,y,x+l,r(.6,1.7),r(.3,.8))
 for x in [33,68,110,345,406,430]:
  y=r(266,288)
  d=''
  for j in range(26):
   X,Y=x+r(-30,30),y+r(-7,8)
   d+='M'+pt(X,Y)+'l'+pt(r(-3,4),r(-6,-1))
  path(d,1,.7)
 for x,y in [(13,149),(38,236),(48,135),(408,139),(428,241),(425,150)]:
  h(x,y,x+36,.8,.5)
def sky():
 for x,y,s in [(44,107,1),(318,91,1),(135,65,.7)]:
  elements.append(f'<g transform="translate({pt(x,y)}) scale({f(s)})" opacity=".5">')
  path('M0 0q6 -7 16 -4q-1 -11 14 -12q10 -29 37 -12q10 -5 14 6q9 -2 13 6q8 0 12 6l13 2',1)
  path('M31 -16q12 -6 19 4q9 -7 16 -5m-17 -11q6 -2 12 1M9 -1q10 -3 20 -2',.8)
  for i in range(25):
   u=r(0,98);Y=r(-max(5,16-abs(50-u)*.25),6)
   h(u,Y,u+r(3,23),r(.4,1.3),r(.4,1))
  elements.append('</g>')
 for x,y,s in [(77,56,.95),(98,44,.6),(366,45,1),(388,60,.65),(414,50,.45)]:
  elements.append(f'<g transform="translate({pt(x+r(-7,7),y+r(-9,9))}) rotate({f(r(-22,22))}) scale({f(s)})">')
  path('M-14 -5 Q-5 -5 0 0 Q6 -8 14 -6 Q6 -4 1 3H-1 Q-5 -2 -14 -5Z',.7,.9,ink)
  elements.append('</g>')
def foliage():
 # Leaf clusters with stippling and deep angled undercut
 for j in range(9):
  x=r(-16,16);y=r(-11,10)
  ps=[]
  for i in range(28):
   radius=r(.65,1.18)
   ps.append((x+12*radius*cos(2*pi*i/28),y+8*radius*sin(2*pi*i/28)))
  poly(ps,.9,.95,paper);poly(ps,0,r(.1,.4),ink)
  d=''
  for i in range(14):
   X=x+r(-8,6);Y=y+r(-4,5)
   d+='M'+pt(X,Y)+'l'+pt(r(1,4),r(-3,-.5))
  path(d,r(.7,1.7),.8)
  line(*ps[1:12],w=1.6,a=.7)
def tree(x,y,s=1):
 elements.append(f'<g transform="translate({pt(x,y)}) scale({f(s)})">')
 path('M-9 0 Q-2 -3 -3 -25 L-6 -48 L-23 -72 L-5 -55 L-9 -93 L-1 -72 L18 -91 L3 -63 L0 -43 L22 -64 L3 -38 Q5 -16 5 -6 L12 0Z',1.5,1,paper)
 path('M-2 -51 L1 -35 Q1 -10 4 -2L-1 -1Z',1,.8,ink)
 for i in range(10):
  u=r(-29,29)
  path(f'M0 {f(r(-61,-38))}l{pt(u,r(-34,-17))}',r(.8,1.7),.8)
 for i,(u,vv) in enumerate([(-14,-89),(24,-87),(-32,-69),(0,-66),(3,-106),(30,-58),(-14,-50)]):
  use('leaves'+str(i%3),u,vv,r(.7,1))
 elements.append('</g>')
def landscape():
 sky()
 for i in range(3):stamp('leaves'+str(i),foliage)
 yard()
def arch(x,y,w,t,shadow=.45):
 d='M'+pt(x-w/2,t)+f'V{f(y+w/2)}a{f(w/2)} {f(w/2)} 0 0 1 {f(w)} 0V{f(t)}Z'
 path(d,1.4,1,paper);path(d,1,shadow,ink)
 stripe(x-w/2+1,y+w/2,x+w/2-1,t,3,.9,.8)
 v(x-w/2+1,y+w/2,t,1.8)
 h(x-w/2,y+w/2+2,x+w/2,1.1)
 for a in range(0,181,20):
  line((x,y+w/2),(x+w/2*cos(radians(a)),y+w/2-w/2*sin(radians(a))),w=.8,a=.9)
def stairs(wid,y,n,height,dx):
 for i in range(n):
  x=240-wid/2-i*dx;z=480-x
  Y=y+i*height
  box(x,Y,z,Y+height+1,.8,1,paper)
  h(x,Y+height-.4,z,1.5,.85)
  for _ in range(4):
   u=r(x,z-14)
   h(u,Y+r(1,height-1),u+r(6,16),.7,.6)
def classical_column():
 # Ionic volutes, neck, ridged shaft, stepped base
 poly([(-8,11),(8,11),(10,91),(-10,91)],1.6,1,paper)
 poly([(-8,11),(-2,11),(-4,91),(-10,91)],0,.2,ink)
 for i in range(-3,4):
  line((i*2,14),(i*2.4,90),w=1 if i<1 else .6,a=.9 if i<2 else .6)
 box(-11,89,11,94,1.3,1,paper);h(-10,91,10)
 box(-13,94,13,100,1.3,1,paper);wash(-13,96,13,100,.25)
 hatch(-13,94,-2,99,2)
 box(-13,0,13,5,1.6,1,paper)
 box(-9,5,9,12,1.1,1,paper);stripe(-8,6,8,10,2,1.2)
 h(-9,10,9,1.5);h(-10,13,10)
 for i in [-1,1]:
  path('M'+pt(i*6,5)+f'a4 4 0 1 0 {i*3} -3a2 2 0 1 0 {i*1} 3',1.5,1,paper)
def wing():
 box(-4,125,130,253,1,1,paper)
 wash(-4,125,130,253,.11)
 for y in range(139,252,7):
  h(0,y,125,.75,.65)
  for x in range((y%2)*12,130,24):v(x,y,y+7,.7,.6)
 box(-4,123,130,138,1,1,paper)
 band(0,123,130,[(1,2,1),(5,1,1),(13,1,1),(15,2,1),(18,1,.8)])
 stripe(0,128,130,135,4,2,.8)
 wash(0,138,130,145,.18)
 for x in [12,43,74,105]:
  box(x-9,150,x+9,180,1.5,1,paper)
  wash(x-8,151,x+8,179,.35);stripe(x-7,151,x+7,179,3,.9,.9)
  for y in range(154,180,7):h(x-8,y,x+8)
  v(x,150,179,2)
  h(x-11,149,x+11,1.4)
  h(x-11,181,x+11,2)
  arch(x,199,18,239)
  h(x-12,241,x+12,1.8)
  v(x,210,239,1.9)
 band(0,184,130,[(0,1.5,1),(4,1,1),(7,2.4,1),(10,1,.7),(63,2,1),(69,2,1)])
 hatch(1,247,130,252,3)
def finial(x,y):
 path(f'M{pt(x-5,y)}q3 -5 0 -10q5 -2 5 -9q1 8 5 9q-2 8 1 10Z',1,1,paper)
 dot(x,y-7,2)
def uni():
 begin('#23615f')
 landscape()
 stamp('col',classical_column)
 stamp('wing',wing)
 use('wing',0,0);use('wing',355,0)
 box(120,124,360,251,1,1,paper)
 wash(120,124,360,251,.3)
 hatch(120,124,360,251,3,1,.65)
 for y in range(140,250,9):h(120,y,360,.8,.8)
 for x in [156,198,240,282,324]:
  arch(x,166,25,239,.62);h(x-16,181,x+16,2)
  v(x,181,238,2)
  for y in [193,212,231]:h(x-12,y,x+12,2)
 wash(120,135,360,160,.38)
 for x in [135,177,219,261,303,345]:use('col',x,142)
 stairs(250,242,9,4,4)
 for x in [93,365]:
  box(x,232,x+22,271,1.3,1,paper)
  box(x-3,230,x+25,236,1.7,1,paper)
  hatch(x+2,238,x+20,268,4,.9,.65)
  box(x-1,267,x+23,274,1.7,1,paper)
  dot(x+11,224,6.8)
 box(115,108,365,141,1.6,1,paper)
 band(113,107,367,[(2,2,1),(7,1.5,1),(10,1,1),(16,1.8,1),(18,1,1),(30,1,1),(33,2,1),(36,1.5,.9)])
 stripe(117,118,363,123,5,3)
 for x in range(120,363,21):
  stripe(x,126,x+8,136,3,1.5,1)
  dot(x+14,131,2,.7)
 for x in [110,370]:finial(x,106)
 finial(240,48)
 for w,y,W in [(140,45,1.8),(130,50,1.1),(121,55,1.4),(107,61,1.3)]:
  poly([(240-w,110-(140-w)*.25),(240,y),(240+w,110-(140-w)*.25)],W,1,paper)
 # inset sculpted tympanum
 for i in range(-99,100,4):
  h(240+i,99,240+i+1)
  v(240+i,63+abs(i)*.36,100,1.4,.75)
 # wreath and open book
 for s in [-1,1]:
  for i in range(6):
   x=240+s*(12+i*4);y=98-i**1.5
   poly([(x,y),(x+s*1,y-8),(x+s*4,y-4),(x+s*4,y-3)],1,1,paper)
  poly([(240,95),(240,79),(240+s*7,76),(240+s*16,77),(240+s*16,91),(240+s*8,91)],1.5,1,paper)
  for i in [80,83,86]:h(240+s*4,i,240+s*12,.9,.8)
  for j in range(5):
   x=240+s*(46+j*10);y=96
   poly([(x-4,y),(x,y+2),(x+4,y),(x,y-3)],1,1,paper)
 tree(53,266,1.12);tree(20,263,.78);tree(429,264,1.03);tree(465,265,.8)
 for x in [13,53,81,406,443,460]:use('leaves1',x,r(246,256),r(.5,.85))
 finish('net')
def india():
 begin('#9c512c')
 landscape()
 # Rashtrapati Bhavan, broad sandstone wings
 for rev in [False,True]:
  if rev:elements.append('<g transform="translate(480 0) scale(-1 1)">')
  box(-5,158,178,253,1,1,paper)
  wash(0,159,178,251,.14)
  for i in range(12):
   y=163+i*8
   h(0,y,155,.8,.8)
   for x in range(14*(i%2),160,28):v(x,y,y+8,.7,.5)
  for k in range(7):
   x=7+20*k
   box(x,178,x+9,197,1.2,1,paper);wash(x,178,x+9,197,.47)
   stripe(x+1,178,x+8,197,2,.9)
   h(x-2,177,x+11,1.6)
   arch(x+5,210,12,238,.55)
   h(x-3,240,x+13,1.5)
  band(0,158,158,[(0,2,1),(6,1,1),(10,2.3,1),(13,1.3,1),(42,1,1),(45,2,1),(47,1,1),(85,1,1),(89,1.8,1),(96,1.5,1)])
  stripe(0,159,157,164,4,1.2)
  wash(0,169,158,175,.2);hatch(0,247,150,253,3)
  # sandstone corner pavilion
  box(63,145,115,255,1.7,1,paper)
  wash(63,147,115,255,.11)
  for i in range(12):h(63,156+i*8,115,.85,.8)
  band(56,143,122,[(0,1.9,1),(3,1.2,1),(7,2.3,1)])
  stripe(61,147,116,150,4,2)
  wash(63,150,115,163,.2);hatch(63,150,115,159)
  for x in [75,89,103]:
   box(x-3,166,x+3,186,1.3,1,ink);v(x,167,185,1.1,.8)
   box(x-3,193,x+3,199,1,1,paper);stripe(x-3,193,x+2,199,2,1.2)
  arch(89,207,17,246,.6)
  band(62,201,116,[(0,1.3,1),(4,2,1),(46,2,1),(49,.9,1),(54,1.8,1)])
  for x in [67,111]:v(x,160,245,1.4)
  # Chhatri
  box(70,111,108,143,1.3,1,paper)
  wash(70,115,108,139,.52)
  for x in [71,80,89,98,107]:
   box(x-1.4,117,x+1.4,139,.9,1,paper)
  band(65,112,113,[(0,2,1),(3,2,1),(6,1,1),(27,1.7,1),(30,1,1)])
  path('M70 112Q73 100 79 99Q87 95 89 88Q91 95 99 99Q105 101 108 112Z',1.6,1,paper)
  for j in range(-16,17,4):
   path(f'M{pt(89+j,111)} Q{pt(89+j*.85,102)} 89 94',1,.9)
  dot(89,91,2.4)
  v(89,82,93,1.4)
  for x in [67,111]:
   dot(x,108,2);v(x,102,112,1.1)
  # domed portico extensions
  box(116,170,160,256,1.3,1,paper)
  wash(116,173,160,256,.13)
  for y in range(178,257,7):h(116,y,160,.8,.8)
  for x in [126,142]:
   box(x-4,182,x+4,200,1.3,1,ink)
   arch(x,215,9,246)
  band(115,168,160,[(0,2,1),(4,1.4,1),(6,2.3,1),(39,1.2,1),(41,1.3,1),(44,1,1),(81,1.3,1),(87,1.7,1)])
  if rev:elements.append('</g>')
 # Stupa-inspired central dome
 path('M169 117C169 36 311 36 311 117Z',2,1,paper)
 for j in range(-68,70,4):
  X=240+j
  path(f'M{pt(X,115)} C{pt(X,78)} {pt(240+j*.53,58)} 240 57',.85 if j<24 else 1.35,.7 if j<24 else .95)
 path('M240 56 Q304 58 310 108L310 111H269Q273 68 240 56Z',0,.29,ink)
 for i in range(14):
  y=61+i*4
  w=70*sqrt(1-((y-116)/57)**2)
  h(240-w,y,240+w,.75,.65)
  if i%2:
   h(240+w*.57,y+2,240+w,.85,.8)
 box(170,107,310,144,1.6,1,paper)
 wash(171,108,310,142,.12)
 for i in range(21):v(171+i*6.9,109,121,2.4,.95)
 band(166,107,314,[(0,2.5,1),(4,1.4,1),(10,1.3,1),(14,2,1),(17,1.3,1),(21,2,1),(25,1,1),(31,2,1)])
 stripe(172,129,309,136,3.5,1.2,.8)
 for x in [171,178,184,194,207,220,234,246,260,273,286,296,302,309]:
  box(x-2,126,x+2,140,.8,1,paper)
 box(227,52,253,60,1.3,1,paper)
 stripe(228,52,253,60,3,1.25)
 h(225,51,255,1.7);h(224,60,256,1.4);dot(240,47,3.4)
 v(240,9,53,1.6)
 dot(240,9,1.75)
 # Indian flag, faint watercolor details
 for i,c in enumerate(['#d58b40',paper,'#4f7860']):
  y=11+i*5
  path(f'M240 {y}q8 -5 18 -2t12 -2v5q-6 4 -12 2t-18 2Z',.5,1,c)
 path("M252 16a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",0,1,"#233760")
 # Central block and colonnade
 box(144,143,336,254,1.7,1,paper)
 wash(145,143,335,254,.14)
 for y in range(145,255,7):h(145,y,335,.7,.75)
 box(152,168,328,248,1.7,1,paper)
 wash(152,168,328,248,.48)
 hatch(152,168,328,248,3,1,.95)
 for x in [166,187,209,230,250,271,293,314]:
  box(x-4,181,x+4,199,.8,.65,ink)
  arch(x,210,14,245,.68)
  v(x,216,243,1.7)
 wash(152,162,328,177,.3)
 for x in [155,174,193,212,229,251,268,287,306,325]:
  poly([(x-4,168),(x+4,168),(x+5,243),(x-5,243)],1.4,1,paper)
  v(x+2,170,241,1.2,.95)
  v(x-2,170,241,.7,.7)
  wash(x+1,169,x+4,241,.22)
  box(x-6,164,x+6,170,1.25,1,paper)
  h(x-5,167,x+5,1.5)
  dot(x,166,1.6)
  box(x-6,241,x+6,247,1.25,1,paper)
  h(x-6,243,x+6,1.4)
 box(141,139,339,164,1.8,1,paper)
 band(137,139,343,[(0,1.9,1),(4,1.2,1),(11,1.8,1),(14,1,1),(20,1.5,1),(24,2.8,1)])
 stripe(142,144,338,149,4,1.7)
 for x in range(149,340,13):dot(x,156,1.65,.9)
 # roof lanterns
 for x in [152,328]:
  box(x-8,121,x+8,138,1.3,1,paper)
  stripe(x-6,122,x+6,138,4,2)
  h(x-12,122,x+12,1.8)
  path(f'M{x-9} 120q4 -9 9 -11q6 4 9 11Z',1.4,1,paper)
  dot(x,110,2);v(x,103,111,1.3)
 stairs(194,247,7,4,5)
 for x in [135,345]:
  box(x-8,244,x+8,266,1.2,1,paper)
  hatch(x-8,244,x+8,266,3)
  h(x-10,243,x+10,2);dot(x,237,4.5)
 tree(38,265,.92);tree(450,266,1)
 for x in [19,47,83,109,371,398,423,460]:use('leaves1',x,r(249,258),r(.45,.8))
 finish('upsc')
if __name__=='__main__':uni();india()
