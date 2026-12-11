#!/usr/bin/env python3
"""Local, non-destructive media preparation. Requires Pillow, ffmpeg and ffprobe."""
import argparse, hashlib, json, re, shutil, subprocess, sys
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageOps, ImageCms

IMAGE_EXT = {'.jpg','.jpeg','.png','.webp','.tif','.tiff','.bmp','.heic','.heif'}
VIDEO_EXT = {'.mp4','.mov','.m4v','.mkv','.webm','.avi'}

def run(args):
    return subprocess.run(args, check=True, capture_output=True, text=True).stdout

def probe(path):
    return json.loads(run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(path)]))

def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1024*1024), b''):
            h.update(chunk)
    return h.hexdigest()

def make_id(path, sha):
    return (re.sub(r'[^a-z0-9]+','-',path.stem.lower()).strip('-')[:50] or 'asset')+'-'+sha[:12]

def variant(path, root, **extra):
    return {'path':path.relative_to(root).as_posix(),'bytes':path.stat().st_size,**extra}

def photos(src, dest, ident):
    with Image.open(src) as raw:
        im=ImageOps.exif_transpose(raw)
        alpha='A' in im.getbands() or 'transparency' in im.info
        mode='RGBA' if alpha else 'RGB'
        icc=im.info.get('icc_profile')
        if icc:
            try:
                im=ImageCms.profileToProfile(im.convert(mode),ImageCms.ImageCmsProfile(BytesIO(icc)),ImageCms.createProfile('sRGB'),outputMode=mode)
            except Exception as e:
                raise RuntimeError('ICC conversion failed; inspect color profile: '+str(e)) from e
        else: im=im.convert(mode)
        if im.width < 1 or im.height < 1: raise ValueError('Invalid dimensions')
        out=[]
        for w in sorted({min(w,im.width) for w in (480,768,1200,1600)}):
            h=max(1,round(im.height*w/im.width)); scaled=im.resize((w,h),Image.Resampling.LANCZOS)
            p=dest/'images'/f'{ident}-{w}.webp'; scaled.save(p,'WEBP',quality=80,method=6)
            out.append(variant(p,dest,width=w,height=h))
        return out

def films(src,dest,ident):
    meta=probe(src); v=next(s for s in meta['streams'] if s['codec_type']=='video' and not s.get('disposition',{}).get('attached_pic'))
    w,h=v['width'],v['height']
    angle=next((float(x['rotation']) for x in v.get('side_data_list',[]) if 'rotation' in x),float(v.get('tags',{}).get('rotate',0)))
    sar=v.get('sample_aspect_ratio','1:1').split(':')
    ratio=float(sar[0])/float(sar[1]) if len(sar)==2 and float(sar[1]) else 1
    dw=w*ratio; dh=h
    if round(angle)%180==90: dw,dh=dh,dw
    duration=float(meta['format'].get('duration',v.get('duration',0)) or 0)
    if duration<=0: raise ValueError('Could not determine video duration')
    out=[]; seen=set()
    for short,long,crf,rate in [(360,640,27,'650k'),(540,960,24,'1100k'),(720,1280,23,'2200k')]:
        bw,bh=(long,short) if dw>=dh else (short,long)
        f=min(1,bw/dw,bh/dh); tw=max(2,int(dw*f)//2*2); th=max(2,int(dh*f)//2*2)
        if (tw,th) in seen: continue
        seen.add((tw,th)); p=dest/'videos'/f'{ident}-{short}p.mp4'
        # FFmpeg auto-rotates input by default. Square-pixel output, explicit fit.
        run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(src),'-map',f"0:{v['index']}",'-map','0:a:0?', '-vf',f'scale={tw}:{th}:flags=lanczos,setsar=1','-fpsmax','30','-c:v','libx264','-preset','medium','-crf',str(crf),'-maxrate',rate,'-bufsize',str(int(rate[:-1])*2)+'k','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-ac','2','-movflags','+faststart','-map_metadata','-1','-map_chapters','-1','-sn','-dn',str(p)])
        check=probe(p); vs=next(s for s in check['streams'] if s['codec_type']=='video')
        out.append(variant(p,dest,width=vs['width'],height=vs['height'],qualityLabel=f'{short}p target',durationSeconds=float(check['format']['duration'])))
    # Use normalized output to avoid differing rotation/stream behavior.
    base=dest/out[-1]['path']; poster=dest/'posters'/f'{ident}.webp'
    run(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss',str(min(1,duration/4)),'-i',str(base),'-frames:v','1','-vf',"scale='min(768,iw)':-2",'-c:v','libwebp','-quality','80',str(poster)])
    if not poster.is_file(): raise RuntimeError('Poster extraction failed')
    with Image.open(poster) as im: post=variant(poster,dest,width=im.width,height=im.height)
    return out,post,duration

def main():
    ap=argparse.ArgumentParser(description=__doc__); ap.add_argument('--input',type=Path,default=Path('assets'));ap.add_argument('--output',type=Path,default=Path('processed')); a=ap.parse_args()
    src=a.input.resolve(); dest=a.output.resolve()
    if not src.is_dir() or src==dest or src in dest.parents or dest in src.parents: ap.error('Use separate, non-overlapping input and output directories')
    for d in ('images','videos','posters','brand'): (dest/d).mkdir(parents=True,exist_ok=True)
    entries=[]; errors=[]; skipped=[]; seen=set()
    logo=src/'brand'/'logo-original.png'
    if logo.exists():
        with Image.open(logo) as im: im.save(dest/'brand'/'logo.webp',lossless=True,method=6)
    for sub,exts,kind in [('images',IMAGE_EXT,'image'),('videos',VIDEO_EXT,'video')]:
        for p in sorted((src/sub).rglob('*')):
            if not p.is_file() or p.is_symlink() or p.name.lower()=='readme.txt': continue
            rel=p.relative_to(src).as_posix()
            if p.suffix.lower() not in exts: skipped.append({'file':rel,'reason':'unsupported extension'}); continue
            sha=digest(p)
            if sha in seen: skipped.append({'file':rel,'reason':'identical duplicate'}); continue
            ident=make_id(p,sha)
            item={'id':ident,'type':kind,'original':rel,'sourceBytes':p.stat().st_size,'sha256':sha,'approved':False,'title':'','description':'','alt':'','role':'unassigned'}
            try:
                if kind=='image': item['variants']=photos(p,dest,ident)
                else:
                    if not shutil.which('ffmpeg') or not shutil.which('ffprobe'): raise RuntimeError('Install FFmpeg and ffprobe on PATH')
                    item['variants'],item['poster'],item['durationSeconds']=films(p,dest,ident)
                entries.append(item);seen.add(sha)
                print('OK',rel)
            except Exception as e:
                detail=e.stderr[-1500:] if isinstance(e,subprocess.CalledProcessError) and e.stderr else str(e)
                errors.append({'file':rel,'error':detail});print('ERROR',rel,detail,file=sys.stderr)
    manifest={'schemaVersion':1,'assets':entries,'skipped':skipped,'errors':errors,'notice':'Unapproved derivatives. Curate metadata and review consent/rights before publishing.'}
    (dest/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    print(f'{len(entries)} converted, {len(skipped)} skipped, {len(errors)} failed. Manifest: {dest / "manifest.json"}')
    return 1 if errors else 0
if __name__=='__main__': sys.exit(main())
