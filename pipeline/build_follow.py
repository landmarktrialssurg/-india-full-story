# 2-minute "mini episode" reel (Ujjwal, 29 Dec 2026): python3 build_reel.py spec.json out.mp4
# Cuts the chosen narration lines (with picture, voice and music) out of the finished episode,
# frames each in the gold card over a blurred copy, adds header + bilingual caption, ends on a CTA still.
import json, subprocess, sys, os, re
spec = json.load(open(sys.argv[1])); OUT = sys.argv[2]
R='/home/claude/-india-full-story/episodes/'; work = f"work_follow_{spec['name']}"; os.makedirs(work, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))
subprocess.run(['node', 'follow_text.mjs', os.path.abspath(sys.argv[1]), os.path.abspath(work)], cwd=here, check=True)
def run(a): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + a, check=True)
FC = ("[0:v]crop=1920:860:0:110,split[a][b];[a]scale=-2:1920,crop=1080:1920,boxblur=40:4,eq=brightness=-0.35:saturation=0.6[bg];"
      "[b]scale=1000:-2,crop=1000:448,pad=1000:562:0:57:color=0x0a0502,format=rgba[cl];[2:v]format=gray,scale=1000:562[m];[cl][m]alphamerge[clr];"
      "[bg][clr]overlay=40:560[v1];[1:v]format=rgba[tx];[v1][tx]overlay=0:0,fade=in:st=0:d=0.3,fade=out:st={fo}:d=0.3,format=yuv420p[v];"
      "[0:a]afade=t=in:d=0.15,afade=t=out:st={fo}:d=0.3[a]")
parts = []
for k, it in enumerate(spec['items']):
    seg = json.load(open(f"{R}ep{it['ep']}/segments.json")); VID = f"{R}ep{it['ep']}/ep{it['ep']}.mp4"
    s = seg[it['line']]; a = s['start']; d = s['en']['dur'] + 0.35
    out = f'{work}/p{k}.mp4'
    run(['-ss', f'{a:.3f}', '-t', f'{d:.3f}', '-i', VID, '-loop', '1', '-t', f'{d:.3f}', '-i', f'{work}/t{k}.png',
         '-loop', '1', '-t', f'{d:.3f}', '-i', f'{work}/mask.png', '-filter_complex', FC.format(fo=f'{d-0.3:.2f}'),
         '-map', '[v]', '-map', '[a]', '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-c:a', 'aac', '-ar', '48000', '-ac', '2', out])
    parts.append(out)
# CTA: still of the title card + a voice line from the episode's end card if given
vo = spec['cta']['voice']; vd = float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',vo],capture_output=True,text=True).stdout)
d = max(spec['cta'].get('dur', 4.0), vd + 1.0); t = spec['cta']['t']; out = f'{work}/pcta.mp4'
run(['-ss', f'{t:.2f}', '-i', f"{R}ep{spec['cta']['bgep']}/ep{spec['cta']['bgep']}.mp4", '-frames:v', '1', f'{work}/cta_frame.png'])
run(['-loop', '1', '-t', f'{d}', '-i', f'{work}/cta_frame.png', '-loop', '1', '-t', f'{d}', '-i', f'{work}/cta.png', '-loop', '1', '-t', f'{d}', '-i', f'{work}/mask.png',
     '-i', vo,
     '-filter_complex', FC.replace('[0:a]', '[3:a]apad,atrim=0:'+f'{d:.2f}'+',').format(fo=f'{d-0.4:.2f}'), '-map', '[v]', '-map', '[a]', '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-c:a', 'aac', '-ar', '48000', '-ac', '2', out])
parts.append(out)
open(f'{work}/list.txt', 'w').write(''.join(f"file '{os.path.abspath(p)}'\n" for p in parts))
run(['-f', 'concat', '-safe', '0', '-i', f'{work}/list.txt', '-c', 'copy', f'{work}/cat.mp4'])
I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-i', f'{work}/cat.mp4', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
run(['-i', f'{work}/cat.mp4', '-c:v', 'copy', '-af', f'volume={-14-I:.2f}dB,alimiter=limit=0.89', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', OUT])
print('reel', OUT, subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', OUT], capture_output=True, text=True).stdout.strip(), 's')
