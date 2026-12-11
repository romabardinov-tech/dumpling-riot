"""Original hidden-room architectural modules. Rebuild with Python and Pillow."""
from pathlib import Path
from math import sin, cos, pi
from random import Random
from PIL import Image, ImageDraw

W, H = 160, 96
sheet = Image.new("RGBA", (W*6, H*6))
palettes = [
    ("#252425","#434242","#65564b","#837364","#97836b","#705143"),
    ("#152428","#2e4247","#455e60","#677974","#84938a","#614f3f"),
    ("#211f29","#38313c","#554854","#7f626c","#97918b","#6d534c"),
    ("#202427","#373e3e","#565954","#76756a","#968779","#6b5144"),
    ("#22242b","#373840","#525257","#79786f","#989287","#575649"),
    ("#112524","#263732","#3d5044","#64715a","#879174","#534b3a")]
def module(col,row,paint,pal):
    im=Image.new("RGBA",(W,H)); d=ImageDraw.Draw(im)
    paint(d,*pal)
    rng=Random(72+col+row*11)
    for y in range(H):
        for x in range(W):
            r,g,b,a=im.getpixel((x,y))
            if a:
                gain=rng.uniform(-2.6,2.6)+2.5*sin((x+y*.3)/14)-2*y/H
                im.putpixel((x,y),tuple(max(0,min(255,round(k+gain))) for k in (r,g,b))+(a,))
    sheet.paste(im,(col*W,row*H))

def bay(k):
    def paint(d,ink,dark,mid,rim,edge,rust):
        if k==5:
            d.polygon([(3,84),(10,46),(26,16),(40,11),(64,19),(76,8),(110,13),(131,23),(145,14),(154,25),(151,82),(123,89),(69,84),(44,93)],fill=dark)
            d.polygon([(12,80),(31,31),(49,21),(62,28),(91,17),(114,28),(139,46),(145,77),(123,81),(80,76)],fill=ink)
            for x,width in [(20,8),(38,14),(118,9),(138,12)]:
                s=1 if x<80 else -1
                pts=[(x-s*14,81),(x,64),(x+s*3,45),(x+s*18,23),(x+s*32,18)]
                d.line(pts,fill=mid,width=width,joint="curve")
                d.line([(a-2,b-2) for a,b in pts[1:]],fill=rim,width=2)
                d.line([(x,66),(x+s*13,57),(x+s*22,55)],fill=mid,width=3)
            for x,y,rad in [(31,61,3),(43,66,2),(118,70,3),(107,67,2)]:
                d.line((x,y+1,x,y+7),fill=rust,width=1);d.ellipse((x-rad,y-2,x+rad,y+2),fill=rim)
            return
        if k==4:
            d.polygon([(7,82),(10,32),(39,10),(77,3),(118,11),(148,31),(152,85)],fill=dark)
            d.polygon([(24,79),(26,36),(47,22),(77,15),(108,23),(132,38),(137,80)],fill=ink)
            for i in range(9):
                a=pi+i*pi/9;b=a+pi/9-.035
                pts=[(int(79+rx*cos(t)),int(48+ry*sin(t))) for rx,ry,t in [(70,43,a),(70,43,b),(55,32,b),(55,32,a)]]
                d.polygon(pts,fill=rim if i in (0,3,7) else mid);d.line(pts[:2],fill=edge)
            for x in [15,131]:
                for j in range(3): d.rectangle((x,46+j*12,x+11,55+j*12),fill=mid,outline=dark)
            for y in [45,62]:
                d.line((37,y,122,y),fill=mid,width=3)
                for x in (45,71,97):
                    d.arc((x,y-15,x+19,y),180,352,fill=rust,width=2)
            return
        d.polygon([(3,83),(5,25),(16,11),(145,10),(156,25),(156,83),(145,91),(11,89)],fill=dark)
        d.polygon([(11,78),(11,28),(21,19),(139,17),(148,26),(148,78)],fill=ink)
        d.line([(6,27),(18,13),(141,12),(151,22)],fill=rim,width=3)
        d.polygon([(12,77),(146,76),(153,82),(9,84)],fill=mid)
        for x in (10,144):
            d.line((x,29,x,74),fill=mid,width=5);d.line((x-2,28,x-2,72),fill=rim)
            for y in (30,69): d.ellipse((x-1,y,x+1,y+2),fill=edge)
        if k==0: # drying racks and staggered trays
            for y in (33,55,72):
                d.line((17,y,142,y-2),fill=mid,width=4);d.line((18,y-2,139,y-4),fill=rim)
                for x in range(22+(y%9),120,27):
                    d.polygon([(x,y-5),(x+18,y-6),(x+15,y-14),(x+4,y-13)],fill=rust)
                    d.line((x+3,y-13,x+15,y-14),fill=edge)
        elif k==1: # rising main, isolator and anchored gauge
            for y in (32,60):
                d.line([(17,y+5),(39,y+5),(44,y),(117,y),(124,y-5),(143,y-5)],fill=mid,width=9)
                d.line([(17,y+2),(39,y+2),(44,y-3),(117,y-3)],fill=rim,width=2)
                for x in (33,63,106,131): d.rectangle((x,y-6,x+3,y+6),fill=rust)
            d.ellipse((70,28,92,50),fill=ink,outline=rim,width=3);d.ellipse((75,33,87,45),fill=edge);d.line((81,39,85,36),fill=ink,width=2)
        elif k==2: # damaged roller shutter above a tiled service sill
            for y in range(24,62,5):
                d.line((18,y,98,y+2,130,y+1,141,y-1),fill=mid,width=3)
                d.line((19,y-1,96,y+1),fill=rim)
            for x in range(23,136,18): d.rectangle((x,64,x+16,72),fill=mid)
            d.line((46,52,84,54,93,49),fill=ink,width=3)
        else: # gantry, hanging chain and guide rail
            for x in range(25,126,28):
                d.line((x,25,x+20,61),fill=mid,width=5)
                d.line((x,24,x+18,57),fill=rim)
            for x in [52,111]:
                for y in range(28,66,6):d.ellipse((x,y,x+4,y+8),outline=rust,width=2)
            d.line((19,63,139,63),fill=rim,width=3);d.line((19,67,139,67),fill=mid,width=2)
    return paint

def footing(k):
    def paint(d,ink,dark,mid,rim,edge,rust):
        if k==0: # buried kiln flue, stepped firebrick and its ash lip
            for y,x,w in [(64,12,133),(55,19,120),(46,27,105)]:
                for n in range(0,w,18):
                    d.polygon([(x+n,y),(min(x+n+17,x+w),y-1),(min(x+n+14,x+w),y+9),(x+n-2,y+9)],fill=mid,outline=dark)
                    d.line((x+n+1,y,x+n+13,y),fill=rim)
            for j in range(6):d.line((38+j*15,55,42+j*15,49),fill=ink,width=3)
        elif k==1: # collector drains to the pump intake, clamp feet, staggered banks
            for j in range(3):
                y=52+j*7;pts=[(5,y+6),(35,y+6),(45,y),(99,y),(119,y+6),(153,y+6)]
                d.line(pts,fill=ink,width=7,joint="curve");d.line(pts,fill=mid,width=4,joint="curve")
                d.line([(x,y-1) for x,y in pts],fill=rim)
            for x in (25,125):d.polygon([(x,54),(x+5,53),(x+8,78),(x+1,79)],fill=rust,outline=dark)
        elif k==2: # broken plates with uneven foil and tarnished lead joints
            plates=[[(6,62),(42,45),(61,48),(36,68)],[(38,69),(65,49),(91,66),(77,76)],[(66,48),(109,44),(129,59),(94,65)],[(95,67),(129,61),(153,66),(111,75)]]
            for i,pts in enumerate(plates):
                d.polygon(pts,fill=mid if i%2 else dark,outline=ink);d.line(pts[:2],fill=rim,width=2)
                xx,yy=pts[0];d.line((xx+7,yy,xx+16,yy-3),fill=edge)
        else: # buried arterial junction with sheaths, tapered tributaries
            for s in (-1,1):
                for i in range(3):
                    a=4+i*8;b=15+i*8
                    pts=[(80,48),(80+s*21,54+a//3),(80+s*34,60+a//2),(80+s*(46+i),53+b//2),(80+s*(74-i*9),57+b//2)]
                    d.line(pts,fill=ink,width=8-i*2,joint="curve");d.line(pts,fill=mid,width=5-i,joint="curve")
                    d.line([(x,y-1) for x,y in pts[1:4]],fill=rust,width=1)
    return paint

def hatch(k,frame):
    def paint(d,ink,dark,mid,rim,edge,rust):
        # The opening shares the existing approach circle and progresses during the real hold.
        if k>=4:
            d.polygon([(21,50),(45,33),(72,28),(120,33),(141,44),(116,66),(75,72),(34,64)],fill=dark)
            d.polygon([(34,51),(51,39),(87,33),(126,42),(108,57),(71,66)],fill=ink)
            for j in range(3):
                y=49+j*5-frame*2
                pts=[(29+j*5,y+11),(49,y-3),(77,y-8),(102,y-10),(129,y-5)]
                d.line(pts,fill=mid,width=6-j);d.line(pts[1:4],fill=rim,width=1)
            if k==4:
                for j in range(4):d.line((43+j*18,60-frame*2,50+j*18,45-frame*2),fill=dark,width=2)
            else:
                for j in range(4):d.line((44+j*21,49-frame*2,40+j*20,42-frame*2,39+j*19,35-frame*2),fill=rust,width=2)
        else:
            d.polygon([(14,52),(41,30),(137,32),(148,42),(121,67),(28,66)],fill=ink)
            d.line([(16,52),(42,31),(135,33)],fill=rim,width=3)
            y=frame*4
            d.polygon([(22,51-y),(45,34-y),(133,36-y),(112,55-y),(31,58-y)],fill=mid,outline=dark,width=2)
            for j in range(6):
                x=38+j*13
                if k in (0,3):d.line((x,52-y,x+15,39-y),fill=ink,width=3)
                elif k==1:d.line((x,52-y,x+6,44-y,x+18,38-y),fill=rust,width=3)
                else:d.line((x,52-y,x+7,46-y),fill=rim,width=2)
            d.line((38,57-y,111,55-y),fill=edge)
            for x in (43,118):d.rectangle((x,32-y,x+6,35-y),fill=rust)
    return paint

portal_pal=[palettes[0],palettes[1],("#302738","#41354a","#65566b","#877a8d","#a69ba2","#746071"),
            ("#271923","#402831","#67414c","#8a6160","#a17b74","#8a5058")]
for k,pal in enumerate(palettes):
    module(k,0,bay(k),pal)
    for f in range(4):module(k,2+f,hatch(k,f),pal)
for k,pal in enumerate(portal_pal):module(k,1,footing(k),pal)
sheet.save(Path(__file__).resolve().parents[2]/"assets"/"side-architecture.webp","WEBP",lossless=True,method=6)
