from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, subprocess, pathlib, numpy as np
OUT=pathlib.Path('dist/assets/campaigns');W,H=1024,512;FPS=24;DUR=8
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';SERIF='/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
def font(s,b=False,serif=False):return ImageFont.truetype(SERIF if serif else BOLD if b else FONT,s)
def text(im,xy,s,size,col,b=False,spacing=4):
 d=ImageDraw.Draw(im);d.multiline_text(xy,s,font=font(size,b),fill=col,spacing=spacing)
def spaced(im,xy,s,size,col,tracking=3):
 d=ImageDraw.Draw(im);x,y=xy;f=font(size)
 for ch in s:d.text((x,y),ch,font=f,fill=col);x+=d.textlength(ch,font=f)+tracking

def gradient(a,b):
 ar=np.empty((H,W,3),dtype=np.uint8)
 for y in range(H):
  t=y/H;ar[y,:,:]=np.array(a)*(1-t)+np.array(b)*t
 return Image.fromarray(ar).convert('RGBA')
baseA=gradient((8,18,25),(17,36,41));baseT=gradient((237,233,217),(223,222,204));baseD=gradient((19,41,38),(42,62,48))
car=Image.open(OUT/'aster-car.png').convert('RGBA');bb=car.getbbox();car=car.crop(bb)
villa=Image.open(OUT/'tideline-villa.png').convert('RGB')
# Soft vignette and dark podium below original Blender car render.
shadow=Image.new('RGBA',(650,130));sd=ImageDraw.Draw(shadow);sd.ellipse((30,25,620,95),fill=(0,0,0,185));shadow=shadow.filter(ImageFilter.GaussianBlur(20))
def aster(t):
 im=baseA.copy();d=ImageDraw.Draw(im)
 # Moving light trails sit behind the vehicle, communicating a video screen at a glance.
 for i in range(4):
  x=(-t*90+i*420)%1500-300;d.line((x,350,x+290,285),fill=(63,125,130,45),width=2)
 spaced(im,(52,35),'ASTER',26,'#e5eeec',7);spaced(im,(54,78),'ELECTRIC GT',10,'#89a8a6',2)
 text(im,(50,143),'Quiet\npower.',79,'#f2f4e9',False,0)
 text(im,(54,352),'A new way forward.',17,'#a7c0bc')
 im.alpha_composite(shadow,(390,329))
 cw=665;ch=int(car.height*cw/car.width);obj=car.resize((cw,ch),Image.Resampling.LANCZOS);x=405+int(math.sin(t*math.pi/4)*7);y=193-ch//5
 im.alpha_composite(obj,(x,y))
 d=ImageDraw.Draw(im);d.line((54,428,260,428),fill='#95cfbf',width=2);d.line((54,428,54+int(206*(t/DUR)),428),fill='#f0f5db',width=3)
 spaced(im,(54,455),'THE JOURNEY IS YOURS.',11,'#d8e4d9',2)
 text(im,(738,468),'FICTIONAL DEMO CAMPAIGN',9,'#81968e')
 return im.convert('RGB')
def tideline(t):
 im=baseT.copy();z=1.035+.015*math.sin(2*math.pi*t/DUR);rw=int(770*z);rh=int(villa.height*rw/villa.width);p=villa.resize((rw,rh),Image.Resampling.LANCZOS);im.paste(p,(387-int(12*math.sin(t*math.pi/4)),H-rh))
 # Architectural paper panel slides subtly against the scene.
 paper=Image.new('RGBA',(420,H),(235,232,214,255));im.alpha_composite(paper,(0,0));d=ImageDraw.Draw(im);d.line((420,0,420,H),fill='#c4c3ac',width=2)
 spaced(im,(44,36),'TIDELINE',22,'#203d35',4);spaced(im,(46,74),'RESIDENCES',9,'#687563',3)
 text(im,(42,139),'Room for\nwhat matters.',51,'#233b30',False,3)
 text(im,(46,288),'A life with more space.',17,'#64705f')
 d.line((46,361,132,361),fill='#7c8b69',width=2);spaced(im,(46,393),'FIND YOUR HORIZON',10,'#365342',1.4)
 text(im,(46,470),'FICTIONAL DEMO CAMPAIGN',9,'#7d8270')
 return im.convert('RGB')
def daybreak(t):
 im=baseD.copy();d=ImageDraw.Draw(im)
 sunx=820+math.sin(t*math.pi/4)*9;suny=153-math.sin(t*math.pi/4)*12
 # Raised sun and layered landscape move independently for measured parallax.
 d.ellipse((sunx-78,suny-78,sunx+78,suny+78),fill='#e2c69c')
 layers=[('#6a7d64',240,28,0),('#4f6959',290,40,1.7),('#355448',365,34,3.1)]
 for color,y,a,phase in layers:
  pts=[(430,H)]+[(x,y+math.sin(x/110+phase+t*.07)*a+math.cos(x/61+phase)*a*.3)for x in range(430,W+20,12)]+[(W,H)];d.polygon(pts,fill=color)
 for i in range(4):
  yy=405+i*18;d.arc((550,yy-100,1200,yy+90),5,172,fill='#6e847034',width=1)
 spaced(im,(48,34),'DAYBREAK',24,'#e3e8d2',4);spaced(im,(50,76),'OUTDOOR LIVING',9,'#91aa91',2)
 text(im,(46,146),'Out there.\nFeel alive.',67,'#edf0da',False,4)
 text(im,(50,340),'Take the long way.',18,'#b4c5aa')
 d.line((50,421,205,421),fill='#b4c599',width=2);spaced(im,(50,449),'MAKE ROOM FOR OUTSIDE.',10,'#d5e0bc',1.4)
 text(im,(738,472),'FICTIONAL DEMO CAMPAIGN',9,'#b2c0a5')
 return im.convert('RGB')
for name,func in [('aster',aster),('tideline',tideline),('daybreak',daybreak)]:
 cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart','-metadata',f'title={name.upper()} — Original fictional demo campaign',str(OUT/f'{name}.mp4')]
 proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(FPS*DUR):
  frame=func(i/FPS)
  if i==36:frame.save(OUT/f'{name}.jpg',quality=94)
  proc.stdin.write(frame.tobytes())
 proc.stdin.close();code=proc.wait()
 if code:raise RuntimeError(name)
 print(name,'complete',flush=True)
