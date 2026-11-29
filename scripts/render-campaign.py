"""Build the original AUREN creative assets from the project's four source plates."""
from pathlib import Path
import wave, math, struct, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageOps
out = Path("public/samples")
out.mkdir(parents=True, exist_ok=True)
plates = Image.open("artwork/contact-print.jpg")
w,h=plates.size
names=["portrait","courtyard","jacket","dunes"]
for i,name in enumerate(names):
    x,y=(i%2)*w//2,(i//2)*h//2
    plates.crop((x+1,y+1,x+w//2-1,y+h//2-1)).convert("RGB").save(out/(name+".jpg"),quality=94)
for title,source,box in [("textile","jacket",(0.32,0.28,.82,.76)),("sleeve","jacket",(0.05,.43,.65,.9)),("ridge","dunes",(0,.34,1,.72)),("social","portrait",(.4,.12,.97,.96))]:
    im=Image.open(out/(source+".jpg"))
    im.crop(tuple(int(n*im.width) for n in box)).save(out/(title+".jpg"),quality=94)
try: font=ImageFont.truetype("C:/Windows/Fonts/georgia.ttf",106)
except OSError: font=ImageFont.load_default(size=106)
for title,word,bg,fg in [("end","Motion 2027","#a23f19","#fff1d7"),("wordmark","A U R E N","#ede8d8","#252819")]:
    im=Image.new("RGB",(1152,720),bg); draw=ImageDraw.Draw(im)
    draw.text((576,360),word,font=font,anchor="mm",fill=fg)
    im.save(out/(title+".jpg"),quality=94)
rate=22050
duration=15
with wave.open(str(out/"silt.wav"),"wb") as wav:
    wav.setparams((1,2,rate,0,"NONE",""))
    signal=bytearray()
    for i in range(rate*duration):
        t=i/rate; beat=t%0.64; freq=[146.83,174.61,220,196][int(t/1.92)%4]
        bass=math.sin(2*math.pi*freq*t)*math.exp(-2.1*beat)
        bell=math.sin(2*math.pi*freq*3*t+.4*math.sin(2*math.pi*t))*math.exp(-4.5*(t%.96))
        kick=math.sin(2*math.pi*(48*beat+1.2*(1-math.exp(-22*beat))))*math.exp(-22*beat)
        v=(.19*bass+.12*bell+.20*kick)*min(1,t/.4,(duration-t)/1.2)
        signal+=struct.pack("<h",int(v*32767))
    wav.writeframes(signal)
with tempfile.TemporaryDirectory() as temp:
    paths=[]
    for i,name in enumerate(["portrait","jacket","dunes","social","end"]):
        p=Path(temp)/(str(i)+".mp4")
        vf="scale=1280:800:force_original_aspect_ratio=increase,crop=1280:800,zoompan=z='1.02+on*0.0007':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=72:s=960x600:fps=24,setsar=1"
        subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(out/(name+".jpg")),"-vf",vf,"-frames:v","72","-c:v","libx264","-pix_fmt","yuv420p",str(p)],check=True)
        paths.append("file '"+p.as_posix()+"'")
    playlist=Path(temp)/"shots.txt";playlist.write_text("\n".join(paths))
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-f","concat","-safe","0","-i",str(playlist),"-i",str(out/"silt.wav"),"-c:v","copy","-c:a","aac","-shortest","-movflags","+faststart",str(out/"motion.mp4")],check=True)
