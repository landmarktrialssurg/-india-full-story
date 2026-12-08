# Calm question-style Short: python3 build_q.py spec.json vo.wav vo_tim.json out.mp4
import json, subprocess, sys, os, re
spec = json.load(open(sys.argv[1])); VO = sys.argv[2]; tim = json.load(open(sys.argv[3])); OUT = sys.argv[4]
key = spec['key']; work = f'work_{key}'; os.makedirs(work, exist_ok=True)
subprocess.run(['node', 'shorts_q_text.mjs', os.path.abspath(sys.argv[1]), os.path.abspath(work)], cwd=os.path.dirname(os.path.abspath(__file__)), check=True)
def run(a): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + a, check=True)
beats = [(f'{work}/q{i}.png', q['t'], q.get('cx', 240)) for i, q in enumerate(spec['questions'])] + [(f'{work}/cta.png', spec['cta']['t'], spec['cta'].get('cx', 240))]
parts, starts, t = [], [], 0.0
for i, (png, ts, cx) in enumerate(beats):
    d = tim[i]['dur'] + (1.7 if i < len(beats) - 1 else 2.6); starts.append(t)
    nf = int(round(d * 30)); out = f'{work}/b{i}.mp4'
    fc = (f"[0:v]crop=1920:860:0:110,split[a][b];"
          f"[a]scale=-2:1920,crop=1080:1920,boxblur=40:4,eq=brightness=-0.32:saturation=0.6[bg];"
          f"[b]crop=1440:860:{cx}:0,zoompan=z='1+0.0016*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=960x573:fps=30[cl];"
          f"[2:v]format=gray[m];[cl][m]alphamerge[clr];"
          f"[bg][clr]overlay=60:880[v1];[1:v]format=rgba[tx];[v1][tx]overlay=0:0,"
          f"fade=in:st=0:d=0.45,fade=out:st={d-0.4:.2f}:d=0.4,format=yuv420p[v]")
    is_cta = (i == len(beats) - 1)
    if is_cta:  # hold the title card as a still so the slow zoom stays centred on it
        run(['-ss', f'{ts:.2f}', '-i', spec['video'], '-frames:v', '1', f'{work}/cta_frame.png'])
        src = ['-loop', '1', '-t', f'{d:.3f}', '-i', f'{work}/cta_frame.png']
    else:
        src = ['-ss', f'{ts:.2f}', '-t', f'{d:.3f}', '-i', spec['video']]
    run(src + ['-loop', '1', '-t', f'{d:.3f}', '-i', png, '-loop', '1', '-t', f'{d:.3f}', '-i', f'{work}/mask.png',
         '-filter_complex', fc, '-map', '[v]', '-frames:v', str(nf), '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-an', out])
    parts.append(out); t += nf / 30
D = t
open(f'{work}/list.txt', 'w').write(''.join(f"file '{os.path.abspath(p)}'\n" for p in parts))
run(['-f', 'concat', '-safe', '0', '-i', f'{work}/list.txt', '-c', 'copy', f'{work}/v.mp4'])
# audio: calm pad + soft chime per question + gentle rise into the call to action
pad = ("aevalsrc='0.20*sin(2*PI*73.42*t)*(0.7+0.3*sin(2*PI*0.08*t))+0.12*sin(2*PI*110*t)*(0.6+0.4*sin(2*PI*0.06*t+1))"
       "+0.08*sin(2*PI*164.8*t)*(0.5+0.5*sin(2*PI*0.05*t+2))|0.20*sin(2*PI*73.6*t)*(0.7+0.3*sin(2*PI*0.08*t+0.5))"
       "+0.12*sin(2*PI*110.3*t)*(0.6+0.4*sin(2*PI*0.06*t+1.5))+0.08*sin(2*PI*165.1*t)*(0.5+0.5*sin(2*PI*0.05*t+2.5)):s=48000:d=%.3f'" % D)
chime = "aevalsrc='0.35*sin(2*PI*659.3*t)*exp(-t*3.2)+0.22*sin(2*PI*987.8*t)*exp(-t*4)+0.12*sin(2*PI*1318.5*t)*exp(-t*5)':s=48000:d=1.6"
rise = "aevalsrc='0.25*sin(2*PI*(110+80*t)*t)*min(t/1.4,1)*exp(-max(t-1.4,0)*2)':s=48000:d=2.6"
ins = ['-i', VO, '-f', 'lavfi', '-i', pad]; fl = []; mix = []
for i in range(len(beats)):
    a, d = tim[i]['start'], tim[i]['dur']; ms = int((starts[i] + 0.45) * 1000)
    fl.append(f"[0]atrim={a:.3f}:{a+d:.3f},asetpts=PTS-STARTPTS,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{i}]"); mix.append(f'[v{i}]')
sfx = []
for i in range(len(beats)):
    if i < len(beats) - 1:
        ins += ['-f', 'lavfi', '-i', chime]; n = ins.count('-i') - 1; ms = int((starts[i] + 0.15) * 1000)
        fl.append(f"[{n}]aecho=0.8:0.7:180:0.25,volume=0.5,aformat=channel_layouts=stereo,adelay={ms}|{ms}[s{i}]"); sfx.append(f'[s{i}]')
    else:
        ins += ['-f', 'lavfi', '-i', rise]; n = ins.count('-i') - 1; ms = int(max(0, starts[i] - 1.3) * 1000)
        fl.append(f"[{n}]lowpass=f=900,volume=0.6,aformat=channel_layouts=stereo,adelay={ms}|{ms}[s{i}]"); sfx.append(f'[s{i}]')
fl.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0,apad[vo]")
fl.append(f"[1]aformat=channel_layouts=stereo,volume=0.5,afade=t=in:d=1.5,afade=t=out:st={D-1.5:.2f}:d=1.5[pd]")
fl.append("[vo]asplit[a1][a2];[pd][a1]sidechaincompress=threshold=0.04:ratio=4:attack=20:release=400[pdd]")
fl.append(f"[pdd][a2]{''.join(sfx)}amix=inputs={2+len(sfx)}:normalize=0:duration=first,atrim=0:{D:.3f},alimiter=limit=0.89[a]")
run(ins + ['-filter_complex', ';'.join(fl), '-map', '[a]', '-c:a', 'pcm_s16le', f'{work}/a.wav'])
I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-i', f'{work}/a.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
run(['-i', f'{work}/v.mp4', '-i', f'{work}/a.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', f'volume={-14-I:.2f}dB,alimiter=limit=0.89', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', OUT])
print(key, round(D, 1), 's')
