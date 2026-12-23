import numpy as np, soundfile as sf
sr=44100;n=sr*5;a=np.zeros(n);rng=np.random.default_rng(2)
def put(t,x,g):
    i=int(t*sr);x=x[:n-i];a[i:i+len(x)]+=x*g
def thud(f,d,k,no=2):
    t=np.arange(int(d*sr))/sr;w=np.convolve(rng.standard_normal(len(t)),np.ones(60)/60,'same');return(np.sin(2*np.pi*f*t)*.7+w*no)*np.exp(-t*k)*np.minimum(1,t/.004)
def creak(d,f):
    t=np.arange(int(d*sr))/sr;return np.sign(np.sin(2*np.pi*(f*t+6*np.sin(9*t))))*np.sin(np.pi*t/d)**2
put(1.1,creak(.25,70),.05);put(1.65,thud(95,.15,30),.2);put(3.93,thud(85,.28,18),.55);put(3.97,creak(.3,60),.06)
sf.write('mix.wav',a,sr)
