import numpy as np, os, subprocess, sherpa_onnx, json
sr=16000
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voice.mp3','-f','f32le','-ac','1','-ar',str(sr),'-'],capture_output=True).stdout,dtype=np.float32).copy()
_here=os.path.dirname(os.path.abspath(__file__))
d='asr/sherpa-onnx-whisper-base.en/base.en-' if os.path.exists('asr/sherpa-onnx-whisper-base.en/base.en-encoder.onnx') else os.path.join(_here,'asr','sherpa-onnx-whisper-base.en','base.en-')
r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'encoder.onnx',decoder=d+'decoder.onnx',tokens=d+'tokens.txt',num_threads=2)
# cắt theo khoảng lặng
h=int(.02*sr); e=np.array([np.sqrt(np.mean(x[i:i+h]**2)) for i in range(0,len(x)-h,h)])
q=e<max(e)*.03
sil=[];i=0
while i<len(q):
    if q[i]:
        j=i
        while j<len(q) and q[j]: j+=1
        if (j-i)*.02>=.16: sil.append((i*.02,j*.02))
        i=j
    else:i+=1
segs=[];a=0
for s0,s1 in sil+[(len(x)/sr,len(x)/sr)]:
    if s0-a>.2: segs.append([round(a,2),round(s0,2)])
    a=s1
for g in segs:
    s=r.create_stream(); s.accept_waveform(sr,x[int(max(0,g[0]-.08)*sr):int((g[1]+.1)*sr)]); r.decode_stream(s); g.append(s.result.text.strip())
    print(g,flush=True)
json.dump(segs,open('segs.json','w'))
