import numpy as np, wave
SR=44100; D=24.0; n=int(SR*D)
L=np.zeros(n); R=np.zeros(n); rng=np.random.default_rng(3)
def T(d): return np.arange(int(d*SR))/SR
def add(t0,x,pan=0.5,g=1.0):
    i=int(t0*SR)
    if i<0 or i>=n: return
    x=x[:n-i]; L[i:i+len(x)]+=x*(1-pan)*1.4*g; R[i:i+len(x)]+=x*pan*1.4*g
def bp(d,lo,hi):
    x=rng.standard_normal(len(T(d))); X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0
    y=np.fft.irfft(X,len(x)); return y/(np.max(np.abs(y))+1e-9)
def env(d,a=0.01,r=0.2):
    t=T(d); return np.minimum(t/a,1)*np.minimum((d-t)/r,1)
def whoosh(a=0.35,d=0.5,lo=300,hi=5000):
    t=T(d); return a*bp(d,lo,hi)*(t/d)**2*np.exp(-((t/d)-0.8)**2*0)*np.sin(np.pi*t/d)
def hit(a=0.7,f=55,d=1.2):
    t=T(d); fr=f*(1+2*np.exp(-t*18)); ph=2*np.pi*np.cumsum(fr)/SR
    return a*(np.sin(ph)*np.exp(-t*3.5)+bp(d,80,2500)*np.exp(-t*14)*0.5)
def bloop(a=0.2,f=300):
    t=T(0.18); fr=f*(1+1.2*t/0.18); ph=2*np.pi*np.cumsum(fr)/SR
    return a*np.sin(ph)*np.sin(np.pi*t/0.18)**1.2
def tone(fs,d,a=0.05,att=1.0,rel=1.0):
    t=T(d); x=sum(np.sin(2*np.pi*f*t)+0.25*np.sin(2*np.pi*f*2.003*t)+0.12*np.sin(2*np.pi*f*3.01*t) for f in fs)
    return a*x*np.minimum(t/att,1)*np.minimum((d-t)/rel,1)
def hz(m): return 440*2**((m-69)/12)
def pluck(f,d=0.5,a=0.1):
    t=T(d); x=sum(np.sin(2*np.pi*f*k*t)/k**1.8*np.exp(-t*(6+k*4)) for k in range(1,5)); return a*x*np.minimum(t/0.003,1)
# cabin ambience (fans) for interior shots
amb=bp(D,80,1200)*0.05; amb2=bp(D,1500,5000)*0.012
m=np.zeros(n); t=np.arange(n)/SR
interior=((t<1.8)|(t>=5.0)).astype(float)
k=np.convolve(interior,np.ones(2205)/2205,'same')
L+=(amb+amb2)*k; R+=(amb[::-1]+amb2)*k
# music: pulsing synth, 110 bpm, Am - F - C - G
bpm=110; beat=60/bpm
chords=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]
bar=4*beat; t0=0; b=0
while t0<D-0.3:
    ch=chords[b%4]
    add(t0,tone([hz(x) for x in ch],bar+0.3,0.022,0.3,0.4),0.5)
    add(t0,tone([hz(ch[0]-24)],bar,0.07,0.05,0.3),0.5)
    for k8 in range(8):
        tt=t0+k8*beat/2
        if tt<D-0.4: add(tt,pluck(hz(ch[k8%3]+12+(12 if k8%4==3 else 0)),0.35,0.07),0.3+0.4*(k8%2))
    if t0>11.5 and t0<17.6:
        for k16 in range(16): add(t0+k16*beat/4,bp(0.05,4000,9000)*np.exp(-T(0.05)*80)*0.05,0.6)
    t0+=bar; b+=1
# cut whooshes + title hits
for c in [1.8,5.0,8.5,11.5,20.0]: add(c-0.45,whoosh(0.32,0.5),0.5); add(c,hit(0.35,60,0.9),0.5)
add(0.0,hit(0.5,50,1.2)); add(0.0,whoosh(0.25,0.6,800,7000))
# reentry roar + flash
add(3.2,bp(1.8,40,900)*env(1.8,0.6,0.5)*0.4); add(3.6,bp(1.4,1200,6000)*env(1.4,0.3,0.6)*0.08)
# water blobs forming
for i in range(9): add(5.3+i*0.17,bloop(0.16,260+i*35),0.3+0.05*i)
# slow drum creak during tumble
add(8.5,bp(3.0,90,300)*(0.5+0.5*np.sin(2*np.pi*0.6*T(3.0)))*env(3.0,0.3,0.4)*0.1)
# spin motor whine ramp
d=4.6; tt=T(d); fr=90+520*np.minimum(tt/2.6,1)**1.5; ph=2*np.pi*np.cumsum(fr)/SR
add(11.5,(np.sin(ph)*0.06+np.sin(2*ph)*0.03)*env(d,0.3,0.3))
for k in range(9): add(12.6+k*0.45,whoosh(0.12+0.015*k,0.42,200,2000),0.25+0.5*(k%2))
# works: droplet ticks; door pop + splash
for k in range(14): add(16.05+k*0.1,np.sin(2*np.pi*(2200+rng.random()*800)*T(0.05))*np.exp(-T(0.05)*90)*0.08,rng.random())
add(17.6,hit(0.45,90,0.6)); add(17.62,bp(1.2,200,6000)*env(1.2,0.01,0.9)*0.25)
for k in range(14): add(17.7+k*0.08+rng.random()*0.05,bloop(0.13,220+rng.random()*400),rng.random())
# ending sting
for j,mm in enumerate([69,72,76,81]): add(20.0+j*0.08,pluck(hz(mm),1.2,0.12),0.5)
mix=np.stack([L,R],1); fade=np.minimum(1,(D-np.arange(n)/SR)/0.8)[:,None]; mix*=fade
mix/=np.max(np.abs(mix))*1.12
with wave.open('real_audio.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
