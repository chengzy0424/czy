"""Build the selected films as 2s aligned VOD. Run in a clean staging directory.
Usage: python tools/encode-films.py <parent of collection folders> <staging directory>
Set NVENC=1 to accelerate the 1080p encode. Originals and game streams stay intact.
"""
import base64, json, os, re, subprocess, sys
from pathlib import Path

source, stage = (Path(p).resolve() for p in sys.argv[1:3])
version = 'media/stream-v4-films'
specs = [('saving',240,30,116,48,25), ('mobile',360,30,260,72,23),
         ('balanced',720,30,870,96,22), ('hd',1080,60,3100,128,19)]
folders = {
    'AE Vibe Coding': {'echo-factory':'回声工厂', 'shift':'SHIFT', 'ai-history':'AI发展史',
                       'murphy':'墨菲定律', 'hyrum':'海勒姆定律', 'familiar':'熟悉的陷阱'},
    'AIGC视觉': {'town':'空格里的小镇', 'red-bean':'红豆', 'arc':'一弧之间', 'sword-dance':'女侠剑舞'}}
sources = {}
for folder, films in folders.items():
    for key, prefix in films.items():
        (sources[key],) = (source/folder).glob(prefix+'*.mp4')

def encode(folder, file, profiles=specs):
    command = ['ffmpeg','-y','-hide_banner','-loglevel','error','-nostdin','-threads','4','-i',str(file)]
    for name,h,fps,rate,audio,crf in profiles:
        if name=='hd' and folder.name in ('ai-history','hyrum','murphy','familiar'):
            # More static typography than the action shorts. Reserve bandwidth
            # for fine motion in the short films and the 3D music video.
            rate=2490
        (folder/name).mkdir(parents=True,exist_ok=True)
        gpu = name=='hd' and os.getenv('NVENC')=='1'
        encoder = (['-c:v','h264_nvenc','-preset','p6','-tune','hq','-rc','vbr','-cq',str(crf),
                    '-b:v','0','-multipass','fullres','-spatial-aq','1','-rc-lookahead','24',
                    '-bf','3','-forced-idr','1','-no-scenecut','1'] if gpu else
                   ['-c:v','libx264','-preset','fast','-threads','4','-crf',str(crf),
                    '-sc_threshold','0','-keyint_min',str(fps*2)])
        command += ['-map','0:v:0','-map','0:a:0','-map_metadata','-1',
                    '-vf',f'fps={fps},scale=-2:{h}:flags=lanczos,setsar=1',*encoder,
                    '-maxrate',f'{rate}k','-bufsize',f'{int(rate*(1.4 if h>=720 else .8))}k',
                    '-pix_fmt','yuv420p','-profile:v','high','-g',str(fps*2),
                    '-force_key_frames','expr:gte(t,n_forced*2)','-c:a','aac','-ac','2','-ar','48000','-b:a',f'{audio}k',
                    '-f','hls','-hls_time','2','-hls_playlist_type','vod','-hls_segment_type','fmp4',
                    '-hls_flags','independent_segments','-hls_fmp4_init_filename','init.mp4',
                    '-hls_segment_filename',name+'/part-%03d.m4s',name+'/index.m3u8']
    subprocess.run(command,cwd=folder,check=True)
    if not any(row[0]=='mobile' for row in profiles):return
    subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i','mobile/index.m3u8',
                    '-map','0:v','-map','0:a','-c','copy','-movflags','+faststart','mobile/fallback.mp4'],cwd=folder,check=True)

def inspect(key,folder,spec):
    name,h,fps,*_ = spec
    playlist = (folder/name/'index.m3u8').read_text()
    assert '#EXT-X-ENDLIST' in playlist
    spans = [float(t) for t in re.findall(r'#EXTINF:([\d.]+)',playlist)]
    assert all(t==2 for t in spans[:-1]) and 0<spans[-1]<=2.01
    sizes = [(folder/name/p).stat().st_size for p in playlist.splitlines() if p and not p.startswith('#')]
    assert len(sizes)==len(spans)
    init = (folder/name/'init.mp4').read_bytes()
    avc, config = init.index(b'avc1'), init.index(b'avcC')
    w = int.from_bytes(init[avc+28:avc+30],'big')
    assert h==int.from_bytes(init[avc+30:avc+32],'big')
    peak = max(s*8/t for s,t in zip(sizes,spans) if t>=1)
    return dict(id=key,level=name,width=w,height=h,fps=fps,codec='avc1.'+init[config+5:config+8].hex(),
                seconds=round(sum(spans),6),average=round(sum(sizes)*8/sum(spans)),peak=round(peak*1.08),
                bytes=sum(sizes)+len(init),firstBytes=sizes[0]+len(init),parts=len(sizes),audio='AAC stereo')

if __name__=='__main__':
    catalog, startup = {}, {}
    for key, path in sources.items():
        folder = stage/version/key
        if not (folder/'mobile/fallback.mp4').exists():
            encode(folder, path)
        levels = [inspect(key,folder,spec) for spec in specs]
        lines = ['#EXTM3U','#EXT-X-VERSION:7','#EXT-X-INDEPENDENT-SEGMENTS']
        for r in levels:
            lines += [f'#EXT-X-STREAM-INF:BANDWIDTH={r["peak"]},AVERAGE-BANDWIDTH={r["average"]},RESOLUTION={r["width"]}x{r["height"]},FRAME-RATE={r["fps"]:.3f},CODECS="{r["codec"]},mp4a.40.2"',r['level']+'/index.m3u8']
        (folder/'master.m3u8').write_text('\n'.join(lines)+'\n',encoding='utf8',newline='\n')
        # Native HLS on phones offers up to 720p automatically. Manual HD stays available.
        (folder/'mobile.m3u8').write_text('\n'.join(lines[:-2])+'\n',encoding='utf8',newline='\n')
        catalog[key] = dict(path=f'{version}/{key}/master.m3u8',fallback=f'{version}/{key}/mobile/fallback.mp4',levels=levels)
        for p in [folder/'master.m3u8',*(folder/s[0]/n for s in specs for n in ('index.m3u8','init.mp4'))]:
            binary = p.suffix=='.mp4'
            startup[p.relative_to(stage).as_posix()] = dict(data=base64.b64encode(p.read_bytes()).decode() if binary else p.read_text(),binary=binary)
        print(key, [r['peak'] for r in levels], [r['firstBytes'] for r in levels], sum(p.stat().st_size for p in folder.rglob('*') if p.is_file()),flush=True)
    for name, data in [('catalog',catalog),('startup',startup)]:
        (stage/(name+'.json')).write_text(json.dumps(data),encoding='utf8')
