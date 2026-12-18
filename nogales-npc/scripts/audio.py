import numpy as np, json, subprocess
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
SR=44100
T=json.load(open('scripts/timeline.json')); VO=json.load(open('audio/vo.json'))
N=int(SR*T['total']); rng=np.random.default_rng(7)
music=np.zeros((N,2)); sfx=np.zeros((N,2)); vo=np.zeros(N)
def tt(d): return np.arange(int(SR*d))/SR
def add(buf,x,at,g=1.0,pan=0.0):
    i=int(at*SR)
    if i>=len(buf): return
    x=x[:len(buf)-i]
    if buf.ndim==2:
        if x.ndim==1: x=np.stack([x*(1-pan)**.5*1.0,x*(1+pan)**.5*1.0],1)/1.0
        buf[i:i+len(x)]+=x*g
    else: buf[i:i+len(x)]+=x*g
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
def bp(x,a,b): return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x,axis=0)
def env(n,a=0.002,d=0.2):
    t=np.arange(n)/SR; return np.minimum(t/a,1)*np.exp(-t/d)
# ---------- instruments ----------
def kick():
    t=tt(0.45); f=45+140*np.exp(-t*30); ph=2*np.pi*np.cumsum(f)/SR
    return np.tanh(2.5*np.sin(ph)*np.exp(-t*7))
def b808(freq,d=0.9,glide=None):
    t=tt(d); f=np.full_like(t,freq)
    if glide: f=freq*(1+(glide-1)*np.clip((t-0.12)/0.12,0,1))
    ph=2*np.pi*np.cumsum(f)/SR; e=np.minimum(t/0.004,1)*np.exp(-t*2.2)
    return np.tanh(3.5*np.sin(ph)*e)*0.8
def snare():
    t=tt(0.3); n=rng.standard_normal(len(t))
    return (bp(n,1500,7000)*np.exp(-t*16)*1.4+np.sin(2*np.pi*190*t)*np.exp(-t*25)*0.6)
def clap():
    t=tt(0.25); n=bp(rng.standard_normal(len(t)),900,3500); e=np.zeros_like(t)
    for o in (0,0.011,0.022): e+=np.where(t>=o,np.exp(-(t-o)*60),0)
    return n*(e+np.exp(-t*12)*0.5)*1.2
def hat(d=0.05):
    t=tt(d); return hp(rng.standard_normal(len(t)),7000)*np.exp(-t*90)*0.5
def cowbell(freq,d=0.32):
    t=tt(d); x=np.sign(np.sin(2*np.pi*freq*t))*0.5+np.sign(np.sin(2*np.pi*freq*1.48*t))*0.5
    x=bp(x,freq*0.8,freq*5)*np.exp(-t*9)
    return np.tanh(2.2*x)*0.55
def note(m): return 440*2**((m-69)/12)
# ---------- arrangement ----------
BPM=130; beat=60/BPM; s16=beat/4
def section(a,b,kind):
    t0=a; bar=0
    while t0<b-1e-6:
        for st in range(16):
            tt_=t0+st*s16
            if tt_>=b: break
            if kind in('full','heavy','light2'):
                if st in (0,10) or (kind=='heavy' and st in(6,)): add(music,kick(),tt_,0.95)
                if st in (4,12): add(music,clap(),tt_,0.55); add(music,snare(),tt_,0.35)
            if kind!='none':
                if st%2==0 or (kind=='heavy' and st%1==0): add(music,hat(),tt_,0.35 if st%4 else 0.5,pan=0.3 if st%4==2 else -0.2)
            # cowbell melody (phonk)
            mel=[73,None,73,76,None,73,None,71, 73,None,68,None,71,None,69,None]
            if bar%2==1: mel=[73,None,73,76,None,78,None,76, 73,None,71,None,68,None,66,None]
            m=mel[st]
            if m and kind in('full','heavy','intro','light2'):
                add(music,cowbell(note(m)),tt_,0.42 if kind!='intro' else 0.32,pan=0.15)
            # 808
            if kind in('full','heavy') and st in (0,10):
                root=[37,37,33,35][bar%4]
                add(music,b808(note(root),beat*2.2 if st==0 else beat*1.4,glide=1.06 if st==10 else None),tt_,0.7)
        t0+=beat*4; bar+=1
# pad / drone for intro & ending
def pad(a,b,ms,g=0.08):
    t=tt(b-a); x=sum(np.sin(2*np.pi*note(m)*t+np.sin(2*np.pi*0.3*t)) for m in ms)
    e=np.minimum(t/0.8,1)*np.minimum((b-a-t)/0.6,1); x=lp(x*e,1800); add(music,x,a,g)
pad(0,5.0,[49,56,61]); section(0.0,5.0,'intro')
section(5.0,19.4,'full')
pad(19.4,21.6,[49,52,56],0.12)
section(21.6,26.8,'full'); section(26.8,30.6,'heavy')
pad(30.6,35.2,[49,52,56],0.1); section(30.6,35.2,'light2')
# ---------- SFX ----------
def whoosh(d=0.5):
    t=tt(d); n=rng.standard_normal(len(t)); f=np.linspace(300,4000,len(t))
    y=np.zeros_like(n); # sweep via chunks
    ch=2048; out=[]
    for i in range(0,len(n),ch):
        fc=f[i]; out.append(bp(n[i:i+ch],fc*0.6,min(fc*1.6,20000)))
    y=np.concatenate(out); return y*np.sin(np.pi*t/d)**2*0.6
def boing():
    t=tt(0.45); f=180+420*np.exp(-t*6)*(1+0.3*np.sin(2*np.pi*22*t))
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*5)*0.6
def splash():
    t=tt(0.6); n=rng.standard_normal(len(t)); return bp(n,400,5000)*np.exp(-t*7)*0.9
def horn(f=410,d=0.45):
    t=tt(d); x=np.sign(np.sin(2*np.pi*f*t))+np.sign(np.sin(2*np.pi*f*1.26*t))
    return lp(x,2500)*np.minimum(t/0.01,1)*np.minimum((d-t)/0.03,1)*0.18
def ding():
    t=tt(1.0); return (np.sin(2*np.pi*1320*t)+0.6*np.sin(2*np.pi*990*t*1.0))*np.exp(-t*3)*0.3
def tick():
    t=tt(0.03); return hp(rng.standard_normal(len(t)),3000)*np.exp(-t*200)*0.6
def punch():
    t=tt(0.35); f=90+300*np.exp(-t*40)
    return np.tanh(3*(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*10)+lp(rng.standard_normal(len(t)),3000)*np.exp(-t*30)))*0.9
def scratch():
    t=tt(0.5); f=600+500*np.sin(2*np.pi*4*t); n=rng.standard_normal(len(t))
    return bp(n,500,3000)*np.abs(np.sin(2*np.pi*4*t))*0.8+np.sin(2*np.pi*np.cumsum(f)/SR)*0.15*np.exp(-t*3)
def buzzer():
    t=tt(0.9); x=np.sign(np.sin(2*np.pi*110*t))+np.sign(np.sin(2*np.pi*116*t))
    return lp(x,2000)*np.minimum((0.9-t)/0.05,1)*0.22
def sadtrombone():
    out=[]
    for m,d in [(58,0.45),(57,0.45),(56,0.45),(55,1.3)]:
        t=tt(d); f=note(m)*(1+0.012*np.sin(2*np.pi*5.5*t)*(t>0.3))
        x=sum(np.sin(2*np.pi*np.cumsum(f*k)/SR)/k**0.8 for k in range(1,7))
        out.append(lp(x,1800)*np.minimum(t/0.03,1)*np.minimum((d-t)/0.05,1)*0.16)
    return np.concatenate(out)
def riser(d=1.5):
    t=tt(d); n=rng.standard_normal(len(t)); return hp(n,2000)*(t/d)**2*0.35
def rain(d):
    t=tt(d); n=rng.standard_normal(len(t)); x=bp(n,800,9000)*0.12
    drops=(rng.random(len(t))>0.9993)*rng.random(len(t)); x+=hp(np.convolve(drops,np.exp(-np.arange(200)/30),'same'),2000)*0.5
    return x*np.minimum(t/0.4,1)*np.minimum((d-t)/0.4,1)
def bass_hit():
    t=tt(1.0); return np.tanh(4*np.sin(2*np.pi*np.cumsum(55+80*np.exp(-t*20))/SR)*np.exp(-t*3))*0.8
def glitch():
    t=tt(0.25); return np.sign(np.sin(2*np.pi*np.cumsum(rng.choice([200,800,1600,400],len(t)))/SR))*0.12*(rng.random(len(t))>0.3)
def blip(f=880):
    t=tt(0.12); return np.sign(np.sin(2*np.pi*f*t))*np.exp(-t*25)*0.15
for s in T['scenes'][1:]: add(sfx,whoosh(0.45),s['start']-0.25,0.5)
add(sfx,blip(660),0.9,1); add(sfx,blip(990),1.05,1)  # NPC detect blips
for i,h in enumerate([5.6,6.4,7.3,8.2,8.9]): add(sfx,horn(380+40*(i%3)),h,1,pan=(-0.5 if i%2 else 0.5))
add(sfx,ding(),10.0,1)
for k in range(int((13.6-11.0)/0.09)): add(sfx,tick(),11.0+k*0.09,0.5)
add(sfx,rain(5.6),13.8,1)
for j in T['jumps']: add(sfx,boing(),j,0.7); add(sfx,splash(),j+0.42,0.5)
add(sfx,scratch(),19.35,0.9); add(sfx,riser(2.0),19.6,1)
for h in T['huss']: add(sfx,punch(),h,1); add(sfx,bass_hit(),h,0.55)
for k in range(8): add(sfx,punch(),21.9+k*0.62,0.35)
add(sfx,glitch(),T['blocked']-0.05,1); add(sfx,buzzer(),T['blocked'],1); add(sfx,sadtrombone(),T['blocked']+0.9,1.1)
# record-stop music at blocked
ib=int(T['blocked']*SR); fade=int(0.35*SR)
music[ib:ib+fade]*=np.linspace(1,0,fade)[:,None]; music[ib+fade:]=0
# music silence gap for "Pero yo soy diferente" handled by pads only
# ---------- VO ----------
def load(f):
    sr,x=wavfile.read(f); x=x.astype(float)/32768; return x
for v in T['vo']: add(vo,load(VO[v['i']]['file']),v['at'],1.0)
hx=load('audio/vo_huss.wav')
for h in T['huss']: add(vo,hx,h+0.02,1.3)
# duck music under VO
e=np.abs(vo); k=int(0.05*SR); e=np.convolve(e,np.ones(k)/k,'same'); e=np.clip(e*12,0,1)
sm=np.convolve(e,np.ones(int(0.15*SR))/int(0.15*SR),'same'); duck=1-0.55*sm
music*=duck[:,None]
voS=np.stack([vo,vo],1)
mix=music*0.55+sfx*0.7+voS*1.0
mix=np.tanh(mix*1.1)/1.1
mix/=np.max(np.abs(mix))*1.05
wavfile.write('audio/mix_raw.wav',SR,(mix*32767).astype(np.int16))
subprocess.run(['ffmpeg','-y','-v','error','-i','audio/mix_raw.wav','-af','loudnorm=I=-14:TP=-1.0:LRA=11','-ar','48000','audio/mix.wav'],check=True)
print('done')
