import math,random
random.seed(11)
def make(cx,cy,w,h,rot):
 items=[]
 for i in range(40):
  pts=[]
  for j in range(201):
   a=math.pi*j/100
   r=(0.4+i*.039)*(1+.12*math.cos(3*a+i*.015)+.042*math.sin(6*a-i*.04)+.018*math.cos(11*a))
   x=cx+w*r*math.cos(a);y=cy+h*r*math.sin(a)
   pts.append(f'{x:.1f},{y:.1f}')
  items.append('<path d="M'+' '.join(pts)+'Z"/>')
 return f'<g transform="rotate({rot} {cx} {cy})">'+''.join(items)+'</g>'
open("public/terrain.svg","w").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 700" preserveAspectRatio="none" fill="none" stroke="#79a8ad" stroke-width=".78">'+make(1540,110,290,370,26)+make(350,850,640,200,-12)+'</svg>')
