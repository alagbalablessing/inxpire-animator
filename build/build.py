#!/usr/bin/env python3
"""Builds InXpire Animator as a folder that needs nothing from the internet.
   python3 build/build.py web|desktop|android OUT      (first: cd build/fonts && npm ci)"""
import shutil,os,re,sys,json,hashlib,glob
kind,OUT=sys.argv[1:3]; ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; A=ROOT+'app/'; F=ROOT+'build/fonts/node_modules/'
if not os.path.isdir(F): raise SystemExit('The fonts are missing. Run: cd build/fonts && npm ci')
H=os.path.abspath(OUT)+'/'; shutil.rmtree(H,ignore_errors=True); os.makedirs(H+'lib'); os.makedirs(H+'models'); os.makedirs(H+'fonts')
h=open(A+'index.html').read(); JS=re.findall(r'<script src="([a-z0-9]+\.js)(?:\?[^"]*)?"></script>',h); assert 'app.js' in JS and 'figread.js' in JS and 'home.js' in JS,JS
def put(f,subs=()):
    s=open(A+f).read()
    for a,b in subs: assert s.count(a)==1,(f,a,s.count(a)); s=s.replace(a,b)
    open(H+f,'w').write(s)
SUB={'pdfread.js':[("'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + V + '/build/'","'lib/'")],'app.js':[('https://cdn.jsdelivr.net/npm/ag-psd@34.2.4/dist/bundle.js','lib/ag-psd.js')],'vision.js':[('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js','lib/tf.min.js')]}
for f in JS: put(f,SUB.get(f,()))
LAZY={x for f in JS for x in re.findall(r"\.src = '([a-z0-9]+\.js)'",open(A+f).read())}-set(JS); assert 'sfxbank.js' in LAZY,LAZY
for f in LAZY: put(f)   # files the app fetches later: without sfxbank.js there is no sound
shutil.copy(A+'ui.css',H+'ui.css'); shutil.copytree(A+'previews',H+'previews'); shutil.copytree(A+'demo',H+'demo')
for f in os.listdir(ROOT+'vendor'): shutil.copy(ROOT+'vendor/'+f,H+'lib/'+f)
for f in ('icon-180.png','icon-192.png','icon-512.png'): shutil.copy(ROOT+'icons/'+f,H+f)
for f in ['layerai.json','layerai.bin','NOTICE.txt']+(['layerai-plus.json'] if kind!='android' else []): shutil.copy(A+'models/'+f,H+'models/'+f)
# the big model is kept in parts, so that no file is above 25 MB: the website loads the parts, the desktop app gets one file
PARTS=sorted(glob.glob(A+'models/layerai-plus.*.bin'))
if kind=='desktop': open(H+'models/layerai-plus.bin','wb').write(b''.join(open(p,'rb').read() for p in PARTS))
if kind=='web':
    for p in PARTS: shutil.copy(p,H+'models/'+os.path.basename(p))
    mj=json.load(open(H+'models/layerai-plus.json')); mj['bins']=len(PARTS); json.dump(mj,open(H+'models/layerai-plus.json','w'))
# fonts: only the Latin letters (with the Naira sign), each family under its own name
FAM=[('Plus Jakarta Sans','v',0),('Inter Tight','v',1),('Inter','v',0),('Space Grotesk','v',0),('Oswald','v',0),('Outfit','v',0),('Urbanist','v',0),('Montserrat','v',0),('Sora','v',0),('Figtree','v',0),('Bricolage Grotesque','v',0),('Playfair Display','v',0),('Caveat','v',0),('Anton',[400],0),('Bebas Neue',[400],0),('Archivo Black',[400],0),('Poppins',[600,700,800],0),('Instrument Serif',[400],1),('Permanent Marker',[400],0)]
css=[]; notes=[]
for name,w,ital in FAM:
    slug=name.lower().replace(' ','-'); d=F+('@fontsource-variable/' if w=='v' else '@fontsource/')+slug+'/'; S=[]
    for f in ([('wght' if w=='v' else str(x)) for x in ([0] if w=='v' else w)]):
        for it in ['']+(['-italic'] if ital else []): S.append(open(d+f+it+'.css').read())
    n=0
    for b in re.findall(r'/\*[^*]*\*/\s*@font-face \{.*?\}','\n'.join(S),re.S):
        if not re.match(r'/\* [a-z0-9-]*-latin(-ext)?-',b): continue
        u=re.search(r'url\(\./files/([^)]+\.woff2)\)',b).group(1); shutil.copy(d+'files/'+u,H+'fonts/'+u); r=re.search(r'unicode-range: ([^;]+);',b); st=re.search(r'font-style: ([^;]+);',b).group(1); wt=re.search(r'font-weight: ([^;]+);',b).group(1)
        css.append(f"@font-face{{font-family:'{name}';font-style:{st};font-display:swap;font-weight:{wt};src:url(fonts/{u}) format('woff2');{'unicode-range:'+r.group(1)+';' if r else ''}}}"); n+=1
    assert n,name; notes.append(f'{name}: SIL Open Font License'+(' / Apache 2.0' if name=='Permanent Marker' else ''))
open(H+'fonts.css','w').write('\n'.join(css)); open(H+'fonts/LICENCES.txt','w').write('Fonts in this folder, from the Fontsource project.\n'+'\n'.join(notes)+'\n')
def sub(a,b,rx=False):
    global h; n=len(re.findall(a,h)) if rx else h.count(a); assert n==1,(a,n); h=re.sub(a,lambda m:b,h) if rx else h.replace(a,b)
sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^"]*">','<link rel="stylesheet" href="fonts.css">',True); h=re.sub(r'<link rel="(?:preconnect|artifact-thumbnail)"[^>]*>\n?','',h)
flag={'web':'window.INXPIRE_HOSTED=true;','desktop':"window.INXPIRE_HOSTED=true;window.INXPIRE_APP='desktop';",'android':"window.INXPIRE_HOSTED=true;window.INXPIRE_APP='android';"}[kind]
sub('<script src="https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.js"></script>','<script src="lib/mp4-muxer.js"></script>\n<script>'+flag+'</script>')
t=re.search(r'<title>.*?</title>\n',h).group(0); h=h.replace(t,t+'<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-180.png">\n<meta name="theme-color" content="#0e0f0d">\n' if kind=='web' else t,1)
if 'viewport' not in h: raise SystemExit('no viewport tag')
if kind=='web':
    vs=open(H+'vision.js').read(); o="read(`${base}${file}.bin`, onP) : text,"; assert vs.count(o)==1
    vs=vs.replace("window.INXPIRE_HOSTED ? () => read(`${base}${file}.bin`, onP) : text,","window.INXPIRE_HOSTED ? async () => { const n = man.bins || 1; if (n === 1) return read(`${base}${file}.bin`, onP); const P = []; for (let i = 0; i < n; i++) P.push(await read(`${base}${file}.${i + 1}.bin`, q => onP && onP((i + q) / n))); const u = new Uint8Array(P.reduce((a, q) => a + q.length, 0)); let o = 0; for (const q of P) { u.set(q, o); o += q.length; } return u; } : text,")
    assert 'man.bins' in vs; open(H+'vision.js','w').write(vs)
    a=re.search(r'<script src="app\.js[^"]*"></script>',h).group(0); h=h.replace(a,a+"\n<script>if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});</script>")
if not re.match(r'\s*<!doctype html',h,re.I): h='<!doctype html>\n'+h
if kind=='desktop': assert '<html lang="en">' in h; h=h.replace('<html lang="en">','<html lang="en" class="desk">')
open(H+'index.html','w').write(h)
if kind=='web':
    core=['./','ui.css','fonts.css']+JS+['lib/mp4-muxer.js','previews/still.webp','previews/still-s.webp','manifest.webmanifest','icon-192.png','icon-512.png']+['fonts/'+f for f in sorted(os.listdir(H+'fonts')) if re.match(r'(plus-jakarta|inter-tight).*latin-wght-normal',f)]
    for f in core: assert f=='./' or f=='manifest.webmanifest' or os.path.exists(H+f),f
    v=hashlib.sha256(b''.join(open(p,'rb').read() for p in sorted(glob.glob(H+'**',recursive=True)) if os.path.isfile(p))).hexdigest()[:10]
    open(H+'sw.js','w').write('''// Keeps the app working with no internet after the first visit. Everything the app has opened once is kept on the device.
const C='inxpire-%s', CORE=%s;
// Browsers refuse a saved page that came through a redirect (some hosts send /index.html to /), so any redirect mark is removed first.
const clean=r=>r.redirected?new Response(r.body,{status:r.status,statusText:r.statusText,headers:r.headers}):r;
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(CORE.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return c.put(u,clean(r));})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='inxpire-ai').map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/models/layerai-plus')||u.pathname.endsWith('.mp4'))return;
  const page=e.request.mode==='navigate',at='./';
  e.respondWith(caches.open(C).then(c=>c.match(page?at:e.request,{ignoreSearch:true}).then(h=>h||fetch(e.request).then(r=>{if(r.ok&&r.status===200)c.put(e.request,clean(r.clone()));return r;}).catch(()=>c.match(at).then(m=>page&&m||Response.error())))));});
'''%(v,json.dumps(core)))
    json.dump({'id':'./','name':'InXpire Animator','short_name':'InXpire','description':'Turn flyers and designs into animated videos.','start_url':'./','scope':'./','display':'standalone','background_color':'#0b0c0a','theme_color':'#0e0f0d','categories':['design','photo','productivity'],'icons':[{'src':'icon-192.png','sizes':'192x192','type':'image/png'},{'src':'icon-512.png','sizes':'512x512','type':'image/png'},{'src':'icon-512.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open(H+'manifest.webmanifest','w'),indent=1)
left=[(f,m) for f in glob.glob(H+'*.*') if f.endswith(('.js','.html','.css')) for m in re.findall(r'https://(?:cdn|fonts)[^\s"\')]+',open(f).read())]; assert not left,left
print(kind,'ok',round(sum(os.path.getsize(p) for p in glob.glob(H+'**',recursive=True) if os.path.isfile(p))/1e6,1),'MB',len(JS),'scripts')
