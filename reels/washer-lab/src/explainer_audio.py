import numpy as np, wave
SR=44100; D=15.0; n=int(SR*D); L=np.zeros(n); R=np.zeros(n); rng=np.random.default_rng(11)
def T(d): return np.arange(int(d*SR))/SR
def add(t0,x,pan=0.5,g=1.0):
    i=int(t0*SR)
    if i<0 or i>=n: return
    x=x[:n-i]; L[i:i+len(x)]+=x*(1-pan)*1.4*g; R[i:i+len(x)]+=x*pan*1.4*g
def bp(d,lo,hi):
    x=rng.standard_normal(len(T(d))); X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0
    y=np.fft.irfft(X,len(x)); return y/(np.max(np.abs(y))+1e-9)
def whoosh(a=0.25,d=0.3): t=T(d); return a*bp(d,600,5000)*np.sin(np.pi*t/d)**1.5
def slap(a=0.4): t=T(0.12); return a*bp(0.12,300,4000)*np.exp(-t*45)
def thud(a=0.6,f=90): t=T(0.4); fr=f*(1+1.5*np.exp(-t*30)); ph=2*np.pi*np.cumsum(fr)/SR; return a*(np.sin(ph)*np.exp(-t*10)+bp(0.4,100,1200)*np.exp(-t*30)*0.4)
def pop(a=0.3,f=700): t=T(0.1); fr=f*(1+1.4*np.exp(-t*60)); ph=2*np.pi*np.cumsum(fr)/SR; return a*np.sin(ph)*np.exp(-t*35)
def pluck(f,d=0.5,a=0.1): t=T(d); return a*sum(np.sin(2*np.pi*f*k*t)/k**1.7*np.exp(-t*(5+k*4)) for k in range(1,5))*np.minimum(t/0.003,1)
def chime(f,d=1.2,a=0.15): t=T(d); return a*(np.sin(2*np.pi*f*t)+0.3*np.sin(2*np.pi*f*2.76*t))*np.exp(-t*3)
hz=lambda m: 440*2**((m-69)/12)
bpm=112; b=60/bpm
mel=[72,76,79,76,74,72,69,72, 72,76,79,81,79,76,74,76]; bass=[48,45,41,43]
t0=0; k=0
while t0<D-0.4:
    add(t0,pluck(hz(mel[k%16]),0.45,0.085),0.35+0.3*(k%2))
    if k%4==0: add(t0,pluck(hz(bass[(k//8)%4]),0.9,0.16),0.5)
    if k%2==1: add(t0,bp(0.04,5000,9000)*np.exp(-T(0.04)*90)*0.035,0.6)
    t0+=b/2; k+=1
F=lambda fr: fr/30
add(F(2),whoosh()); add(F(10),thud(0.5,110)); add(F(8),pop(0.3,600)); add(F(20),thud(0.7,70)); add(F(21),slap(0.35))
for at in [90,150,210,270]:
    add(F(at)-0.05,whoosh(0.22,0.25),0.4); add(F(at+6),slap(0.45),0.5); add(F(at+12),pop(0.3,760),0.6)
s=336
add(F(s),whoosh(0.25)); add(F(s+6),thud(0.5,110)); add(F(s+16),thud(0.8,60)); add(F(s+17),slap(0.4))
add(F(s+28),pop(0.3,650)); add(F(s+34),pop(0.3,800)); add(F(s+40),bp(0.6,200,2500)*np.sin(np.pi*T(0.6)/0.6)*0.2)
for j,m in enumerate([72,76,79,84]): add(F(408)+j*0.07,chime(hz(m),1.0,0.1),0.5)
mix=np.stack([L,R],1); mix*=np.minimum(1,(D-np.arange(n)/SR)/0.5)[:,None]; mix/=np.max(np.abs(mix))*1.12
with wave.open('explainer_audio.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
