import math
lip=(-1541,96,-333); land=(-1764,74,-339); apex=8.6
T=(-1960,66,-258)  # temple platform centre (layout)
def glide(t):
    x=lip[0]+(land[0]-lip[0])*t; z=lip[2]+(land[2]-lip[2])*t
    y=lip[1]+(land[1]-lip[1])*t+4*apex*t*(1-t)
    return x,y,z
def bearing(dx,dz): return math.degrees(math.atan2(dx,dz))
def corners(cx,cz,L,W,axis_deg):
    # axis_deg: bearing of the long axis (game convention); return 4 corners
    a=math.radians(axis_deg); ux,uz=math.sin(a),math.cos(a); vx,vz=uz,-ux
    out=[]
    for s in (-1,1):
        for r in (-1,1):
            out.append((cx+ux*L/2*s+vx*W/2*r, cz+uz*L/2*s+vz*W/2*r))
    return out
for (L,W,colH,crep,ent,label) in [(32,14,9,1.5,2.2,'layout 32x14, col 9'),(36,16,10.5,1.8,2.6,'proposed 36x16, col 10.5')]:
  print('==',label)
  for axis in (-90,-60):
    print(' axis bearing',axis)
    for t in (0,0.25,0.5,0.75,1.0):
        x,y,z=glide(t); ey=y+2.5
        cs=corners(T[0],T[2],L,W,axis)
        bs=[bearing(cx-x,cz-z) for cx,cz in cs]
        d=math.hypot(T[0]-x,T[2]-z)
        base=T[1]+crep; top=T[1]+crep+colH; roof=top+ent
        el=lambda h: math.degrees(math.atan2(h-ey,d))
        print('  t=%.2f eye(%.0f,%.1f,%.0f) d=%.0f bearing %.1f..%.1f  elev base %.2f colTop %.2f entTop %.2f'%(t,x,ey,z,d,min(bs),max(bs),el(base),el(top),el(roof)))
# from the cape straight / finish: finish line (-1962,67.8,-336) temple 78 m left
for p in [(-1785,74,-338),(-1840,72,-336),(-1900,70,-335),(-1962,67.8,-336)]:
    x,y,z=p; ey=y+2.0; d=math.hypot(T[0]-x,T[2]-z)
    print('road',p,'d=%.0f bearing %.1f elev colTop(66+1.8+10.5) %.2f'%(d,bearing(T[0]-x,T[2]-z),math.degrees(math.atan2(66+1.8+10.5-ey,d))))
