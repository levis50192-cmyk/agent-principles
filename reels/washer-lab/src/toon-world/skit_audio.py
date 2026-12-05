import numpy as np, wave
SR=44100; D=30.0; n=int(SR*D); L=np.zeros(n); R=np.zeros(n); rng=np.random.default_rng(21)
def T(d): return np.arange(int(d*SR))/SR
def add(t0,x,pan=0.5,g=1.0):
    i=int(t0*SR)
    if i<0 or i>=n: return
    x=x[:n-i]; L[i:i+len(x)]+=x*(1-pan)*1.4*g; R[i:i+len(x)]+=x*pan*1.4*g
def bp(d,lo,hi):
    x=rng.standard_normal(len(T(d))); X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0
    y=np.fft.irfft(X,len(x)); return y/(np.max(np.abs(y))+1e-9)
def env(d,a=0.01,r=0.1): t=T(d); return np.minimum(t/a,1)*np.minimum((d-t)/r,1)
def sweep(f0,f1,d,a=0.2): t=T(d); fr=f0*(f1/f0)**(t/d); return a*np.sin(2*np.pi*np.cumsum(fr)/SR)
def whoosh(a=0.25,d=0.4,lo=500,hi=5000): t=T(d); return a*bp(d,lo,hi)*np.sin(np.pi*t/d)**1.5
def pop(a=0.3,f=700): t=T(0.1); fr=f*(1+1.4*np.exp(-t*60)); return a*np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*35)
def bloop(a=0.2,f=320): t=T(0.18); fr=f*(1+1.3*t/0.18); return a*np.sin(2*np.pi*np.cumsum(fr)/SR)*np.sin(np.pi*t/0.18)**1.2
def thud(a=0.6,f=80,d=0.45): t=T(d); fr=f*(1+1.6*np.exp(-t*28)); return a*(np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*8)+bp(d,100,1500)*np.exp(-t*25)*0.4)
def clank(a=0.35): t=T(0.5); return a*(sum(np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,k in [(820,9),(1370,12),(2210,16)])/2+bp(0.5,1500,7000)*np.exp(-t*40)*0.4)
def splat(a=0.5): t=T(0.35); return a*(bp(0.35,150,2500)*np.exp(-t*14)+sweep(500,120,0.35,0.6)*np.exp(-t*9))
def beep(a=0.15,f=1500): t=T(0.12); return a*np.sign(np.sin(2*np.pi*f*t))*0.5*env(0.12,0.005,0.03)
def chirp(f,a=0.12): d=0.075; t=T(d); fr=f*(1+0.25*np.sin(2*np.pi*14*t)); return a*(np.sin(2*np.pi*np.cumsum(fr)/SR)+0.3*np.sin(4*np.pi*np.cumsum(fr)/SR))*np.sin(np.pi*t/d)
def babble(t0,dur,base,pan,a=0.12,trem=False):
    k=0; tt=t0
    while tt<t0+dur:
        f=base*(1+0.35*rng.random()); add(tt,chirp(f,a*(0.7+0.3*rng.random())),pan); tt+=0.085+0.04*rng.random(); k+=1
def pluck(f,d=0.45,a=0.1): t=T(d); return a*sum(np.sin(2*np.pi*f*k*t)/k**1.7*np.exp(-t*(6+k*4)) for k in range(1,5))*np.minimum(t/0.003,1)
def chime(f,d=1.2,a=0.13): t=T(d); return a*(np.sin(2*np.pi*f*t)+0.3*np.sin(2*np.pi*f*2.76*t))*np.exp(-t*3)
hz=lambda m: 440*2**((m-69)/12)
# ---- music: bouncy pizzicato, 124 bpm; stops for the burst beat
bpm=124; b=60/bpm
mel=[72,79,76,79,74,79,76,74, 72,76,79,84,81,79,76,79, 74,77,81,77,76,79,83,79, 72,76,79,76,74,72,71,72]
bass=[48,45,50,43]
t0=0; k=0
while t0<D-0.5:
    if not (18.45<t0<19.1):
        add(t0,pluck(hz(mel[k%32]),0.4,0.075),0.3+0.4*(k%2))
        if k%4==0: add(t0,pluck(hz(bass[(k//8)%4]),0.8,0.15),0.5)
        if k%2==1: add(t0,bp(0.04,5000,9000)*np.exp(-T(0.04)*90)*0.03,0.65)
    t0+=b/2; k+=1
# ---- story SFX
add(0.05,whoosh(0.25,0.6)); add(0.6,sweep(300,260,0.8,0.05)*np.sin(2*np.pi*5*T(0.8)))   # stink wobble
LINES=[(1.5,'交給我！','w'),(3.4,'開始加水～','w'),(5.1,'咕嚕嚕嚕！','a'),(8.6,'嘿咻…嘿咻…','w'),(10.4,'衣服掉不下來…','w'),(12.8,'那就脫水！','a'),(15.0,'哇啊啊啊——','a'),(21.3,'嗯…還不錯喝','a'),(25.3,'我…也要被丟掉嗎？','w')]
for a0,txt,who in LINES:
    babble(a0+0.05,len(txt)*0.06,230 if who=='w' else 480,0.62 if who=='w' else 0.38,0.11 if who=='w' else 0.1)
add(2.35,whoosh(0.2,0.6)); add(3.1,bloop(0.35,180)); add(3.15,pop(0.25,400))
for i in range(7): add(3.6+i*0.26,bloop(0.17,280+i*30),0.6)
add(4.0,sweep(400,900,0.9,0.06)); add(5.0,splat(0.55),0.4)
g=bp(2.3,120,700)*(0.5+0.5*np.sign(np.sin(2*np.pi*7*T(2.3))))*env(2.3,0.05,0.3); add(5.1,g*0.18,0.4)   # gurgle
add(7.4,pop(0.35,520),0.3); add(7.45,whoosh(0.15,0.4),0.3)
add(8.2,bp(4.3,80,260)*(0.6+0.4*np.sin(2*np.pi*0.7*T(4.3)))*env(4.3,0.3,0.3)*0.12)
for tt in [9.2,10.3,11.4]: add(tt,sweep(140,110,0.35,0.08)*env(0.35,0.02,0.15),0.6)   # strain grunts
add(12.75,beep()); add(12.95,beep(0.15,2000))
d=5.6; tt=T(d); fr=90+560*np.minimum(tt/3.0,1)**1.5; ph=2*np.pi*np.cumsum(fr)/SR
add(13.2,(np.sin(ph)*0.06+np.sin(2*ph)*0.03)*env(d,0.3,0.25))
add(13.6,thud(0.5,120,0.3),0.4)
for k2 in range(10): add(14.2+k2*0.42,whoosh(0.12+0.012*k2,0.38,250,2500),0.25+0.5*(k2%2))
add(18.6,thud(0.9,60,0.8)); add(18.62,bp(1.0,200,7000)*env(1.0,0.005,0.8)*0.3)
for k2 in range(16): add(18.7+k2*0.08+rng.random()*0.05,bloop(0.13,220+rng.random()*420),rng.random())
add(20.3,bp(0.7,800,4000)*np.linspace(0.2,1,int(0.7*SR))*env(0.7,0.05,0.1)*0.18,0.4); add(21.05,bloop(0.3,140),0.4)
add(24.8,clank(0.35),0.8); add(26.75,thud(0.5,150,0.3),0.8); add(27.6,clank(0.3),0.8)
for j,m in enumerate([72,76,79,84,88]): add(28.4+j*0.08,chime(hz(m),1.3,0.11),0.5)
mix=np.stack([L,R],1); mix*=np.minimum(1,(D-np.arange(n)/SR)/0.6)[:,None]; mix/=np.max(np.abs(mix))*1.12
with wave.open('skit_audio.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
