import json, subprocess, os
SH=json.load(open('spec.json')); tim=json.load(open('vo_tim.json'))
os.makedirs('seg',exist_ok=True); os.makedirs('out',exist_ok=True)
def run(a): subprocess.run(['ffmpeg','-y','-loglevel','error']+a,check=True)
li=0
for key,sh in SH.items():
    parts=[]; events=[]; t=0.0; vo=[]
    for i,b in enumerate(sh['beats']):
        d=tim[li]['dur']; bl=d+(0.35 if not b.get('end') else 1.6); 
        if i==0: bl+=0.3
        vo.append((li, t+(0.3 if i==0 else 0.1))); li+=1
        n=len(b['clips']); sub=bl/n
        if b.get('boom'): events.append(('boom',t))
        for k,(src,ts) in enumerate(b['clips']):
            events.append(('whoosh',max(0,t-0.25)))
            out=f'seg/{key}_{i}_{k}.mp4'
            fc=(f"[0:v]crop=1920:860:0:110,split[a][b];"
                f"[a]scale=-2:1920,crop=1080:1920,boxblur=30:3,eq=brightness=-0.18:saturation=0.8[bg];"
                f"[b]crop=1440:860:'240+60*t':0,scale=1080:645[fg];"
                f"[bg][fg]overlay=0:640,fade=in:st=0:d=0.12:color=white[v0];"
                f"[1:v]format=rgba,fade=in:st=0:d=0.2:alpha=1[tx];[v0][tx]overlay=0:0,format=yuv420p[v]")
            run(['-ss',f'{ts:.2f}','-t',f'{sub:.3f}','-i',src,'-loop','1','-t',f'{sub:.3f}','-i',f'txt/{key}_{i}.png','-filter_complex',fc,'-map','[v]','-r','30','-c:v','libx264','-preset','veryfast','-crf','19','-an',out])
            parts.append(out); t+=sub
    open('list.txt','w').write(''.join(f"file '{p}'\n" for p in parts))
    run(['-f','concat','-safe','0','-i','list.txt','-c','copy',f'{key}_v.mp4'])
    D=t
    # --- audio: beat bed + whooshes + booms + VO ---
    beat=("aevalsrc='0.9*sin(2*PI*(45+110*exp(-mod(t,0.5)*28))*mod(t,0.5))*exp(-mod(t,0.5)*7)"
          "+0.12*(random(1)*2-1)*exp(-mod(t+0.25,0.5)*45)"
          "+0.10*sin(2*PI*55*t)*(0.6+0.4*sin(2*PI*0.5*t))"
          "+0.05*sin(2*PI*110*t)*exp(-mod(t,2)*1.5):s=48000:d=%.3f'"%D)
    inputs=['-i','vo.wav','-f','lavfi','-i',beat]; fl=[]; mix=[]
    for j,(lid,st) in enumerate(vo):
        a=tim[lid]['start']; d=tim[lid]['dur']; ms=int(st*1000)
        fl.append(f"[0]atrim={a:.3f}:{a+d:.3f},asetpts=PTS-STARTPTS,adelay={ms}|{ms}[vo{j}]"); mix.append(f"[vo{j}]")
    fl.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0,aformat=channel_layouts=stereo,apad[vo]")
    sfx=[]
    for j,(kind,st) in enumerate(events):
        ms=int(st*1000)
        if kind=='whoosh':
            inputs+=['-f','lavfi','-i','anoisesrc=c=pink:a=0.6:d=0.55:r=48000']
            fl.append(f"[{len(inputs)//2-1 if False else 0}]anull[dummy{j}]") if False else None
            idx=sum(1 for x in inputs if x=='-i')-1
            fl.append(f"[{idx}]highpass=f=600,lowpass=f=6000,afade=t=in:d=0.35,afade=t=out:st=0.35:d=0.2,volume=0.55,aformat=channel_layouts=stereo,adelay={ms}|{ms}[s{j}]")
        else:
            inputs+=['-f','lavfi','-i',"aevalsrc='sin(2*PI*(38+70*exp(-t*5))*t)*exp(-t*2.2)+0.3*(random(2)*2-1)*exp(-t*12)':s=48000:d=1.8"]
            idx=sum(1 for x in inputs if x=='-i')-1
            fl.append(f"[{idx}]volume=0.9,aformat=channel_layouts=stereo,adelay={ms}|{ms}[s{j}]")
        sfx.append(f"[s{j}]")
    fl.append(f"[1]aformat=channel_layouts=stereo,volume=0.45,afade=t=out:st={D-1.2:.2f}:d=1.2[bd]")
    fl.append(f"[vo]asplit[v1][v2];[bd][v1]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=300[bdd]")
    fl.append(f"[bdd][v2]{''.join(sfx)}amix=inputs={2+len(sfx)}:normalize=0:duration=first,atrim=0:{D:.3f},alimiter=limit=0.89[a]")
    run(inputs+['-filter_complex',';'.join(fl),'-map','[a]','-c:a','pcm_s16le',f'{key}_a.wav'])
    I=subprocess.run(['ffmpeg','-i',f'{key}_a.wav','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
    import re; Iv=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',I)[-1]); g=-14-Iv
    run(['-i',f'{key}_v.mp4','-i',f'{key}_a.wav','-map','0:v','-map','1:a','-c:v','copy','-af',f'volume={g:.2f}dB,alimiter=limit=0.89','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',f'out/Short_{key}.mp4'])
    print(key, round(D,1),'s', 'gain',round(g,1))
