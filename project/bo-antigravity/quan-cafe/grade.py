import numpy as np, subprocess, sys, cv2
def smooth(x): return x*x*(3-2*x)
def grade(c):  # c: (...,3) RGB 0..1
    y=(c*[.2126,.7152,.0722]).sum(-1,keepdims=True)
    y2=np.clip((y-.075)/.905,0,1); y2=y2*.55+smooth(y2)*.45          # điểm đen + tương phản
    y2=y2**.80
    o=c*(y2/np.maximum(y,1e-4))
    g=(o*[.2126,.7152,.0722]).sum(-1,keepdims=True)
    hi=np.clip((y2-.75)/.25,0,1)
    o=g+(o-g)*(1.38-.22*hi)                                           # rực hơn, giữ da sáng
    sh=np.clip(1-y2/.55,0,1)**1.5; mid=4*y2*(1-y2)
    o=o+sh*np.array([.006,-.010,.029])+mid*np.array([-.010,0,.020])  # bóng tím, giữa ấm
    return np.clip(o,0,1)
N=33; r=np.linspace(0,1,N)
with open('grade.cube','w') as f:
    f.write(f'LUT_3D_SIZE {N}\n')
    for b in r:
        for gg in r:
            for v in grade(np.stack([r,np.full(N,gg),np.full(N,b)],-1)): f.write('%.5f %.5f %.5f\n'%tuple(v))
def stats(p):
    cap=cv2.VideoCapture(p); A=[]
    while True:
        ok,im=cap.read()
        if not ok: break
        A.append(cv2.cvtColor(cv2.resize(im,(180,320)),cv2.COLOR_BGR2LAB).reshape(-1,3).astype(float))
    a=np.concatenate(A[::5]); L=a[:,0]*100/255; A_=a[:,1]-128; B=a[:,2]-128; C=np.hypot(A_,B)
    print(p.split('/')[-1],'L5 %.0f L50 %.0f L95 %.0f chroma90 %.0f b %.1f shadow_b %.1f'%(*np.percentile(L,[5,50,95]),np.percentile(C,90),B.mean(),B[L<np.percentile(L,10)].mean()))
if len(sys.argv)>1:
    for p in sys.argv[1:]: stats(p)
