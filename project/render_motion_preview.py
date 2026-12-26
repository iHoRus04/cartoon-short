import os, subprocess, shutil
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
ranges=[(0,150),(396,486),(615,720),(1185,1290),(1509,1629)]
base=Path('motion_preview_frames')
base.mkdir(exist_ok=True)
index=0
for j,(a,b) in enumerate(ranges):
 folder=Path(f'motion_segment_{j}')
 subprocess.run(['node','shot.mjs','full',str(a),str(b),str(folder)],check=True)
 for f in range(a,b):
  target=base/f'f{index:04}.jpg'
  if not target.exists(): shutil.copyfile(folder/f'f{f:04}.jpg',target)
  index+=1
parts=[f'[1:a]asplit={len(ranges)}'+''.join(f'[a{i}]' for i in range(len(ranges)))]
for i,(a,b) in enumerate(ranges):
 dur=(b-a)/30
 parts.append(f'[a{i}]atrim=start={a/30}:end={b/30},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.025,afade=t=out:st={dur-0.025}:d=0.025[b{i}]')
parts.append(''.join(f'[b{i}]' for i in range(len(ranges)))+f'concat=n={len(ranges)}:v=0:a=1[out]')
subprocess.run(['ffmpeg','-y','-v','error','-framerate','30','-i',str(base/'f%04d.jpg'),
                '-i','audio_united_v2_sfx.m4a','-filter_complex',';'.join(parts),
                '-map','0:v','-map','[out]','-vf','scale=720:1280',
                '-c:v','libx264','-preset','fast','-crf','22','-pix_fmt','yuv420p',
                '-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',
                'preview_motion_united_v3.mp4'],check=True)
print('Preview ready',index,'frames',flush=True)


