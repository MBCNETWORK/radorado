"""Build a reproducible, allowlisted managed Node.js upload for RadoRado."""
# Check the original source before staging. Do not pass host credentials to build or install jobs.
import subprocess, os, json, hashlib
from pathlib import Path
_guard_root = Path(__file__).resolve().parent.parent
_guard = 'tools/credential-gate.cjs'
if not __debug__:
    raise SystemExit('Release verification requires Python assertions.')
def _gate(action, directory=_guard_root):
    cmd = ['node', _guard, action]
    if action == 'install' and os.getenv('npm_config_offline', '').lower() == 'true':
        cmd.append('--offline')
    env = {k:v for k,v in os.environ.items() if k in ('PATH','HOME','TMPDIR','LANG','USER','LOGNAME','SYSTEMROOT')}
    result = subprocess.run(cmd, cwd=directory, env=env, check=True, timeout=240,
                            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    if action == 'receipt':
        return json.loads(result.stdout)
def _checked(receipt, name, data):
    if receipt.get(name) != hashlib.sha256(data).hexdigest():
        raise SystemExit('Inspected files changed. Release blocked.')
    return data
_gate('source')
for _setting in list(os.environ):
    if _setting not in ('PATH','HOME','TMPDIR','LANG','USER','LOGNAME','SYSTEMROOT',
                        'npm_config_offline'):
        del os.environ[_setting]
os.environ['npm_config_userconfig'] = '/dev/null'
os.environ['npm_config_ignore_scripts'] = 'true'
_gate('build')
_receipt = _gate('receipt')

from pathlib import Path
import hashlib,json,re,io,zipfile,datetime,os,shutil
def digest(blob):
    return hashlib.sha256(blob).hexdigest()
def check(ok, message):
    if not ok: raise SystemExit(message)
def emit(path,data):
    if path.exists():
        check(path.read_bytes()==data,'Existing release differs. Bump the version first.')
    else:
        with path.open('xb') as f:f.write(data)

root=Path.cwd()
check(shutil.disk_usage(root).free>=15_300_000_000,'Insufficient working headroom')
pkg=json.loads(Path('package.json').read_text())
version=pkg['version']
check(re.fullmatch(r'\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?',version),'Invalid version')
check(pkg['name']=='radorado','Product mismatch')
stem='RadoRado-v'+version
out=Path('releases')
out.mkdir(exist_ok=True)
archive=out/(stem+'.zip')
manifest=out/(stem+'.manifest.json')
names='tools/credential-gate.cjs tools/host-build.js package.json package-lock.json catalog.js views.js icons.js server.js tools/validate.js tools/site.test.js tools/package.py content/pages.json content/work.json content/destinations.json public/app.js public/discovery.js public/style.css public/mark.svg public/grain.png'.split()
for directory,pattern in [('media',r'[a-z0-9_-]+\.webp'),('fonts',r'(anton|caveat|dmsans)(-LICENSE\.txt|\.woff2)')]:
    for path in (Path('public')/directory).iterdir():
        check(re.fullmatch(pattern,path.name),'Unexpected asset '+str(path))
        names.append(path.as_posix())
files={}
buf=io.BytesIO()
with zipfile.ZipFile(buf,'w') as z:
    for name in sorted(names):
        p=Path(name)
        check(p.resolve()==root/p and p.is_file(),'Invalid file '+name)
        data=_checked(_receipt,name,p.read_bytes())
        check(not any(part.lower() in data.lower() for part in [
            os.fsencode(Path.home().name),b'/Use'+b'rs/',b'/ho'+b'me/',b'file'+b'://',b'-----BE'+b'GIN PRIVATE',b'aws_sec'+b'ret_access_key',
            b'subscribe_auth'+b'_token',b'sk'+b'_live_',b'AK'+b'IA'+b'IOSFODNN7']), 'Sensitive metadata in '+name)
        if p.suffix in ['.webp','.png']:
            check(not any(k in data for k in [b'EXIF',b'XMP ',b'iTXt',b'tEXt',b'zTXt']),'Review metadata '+name)
        files[name]=digest(data)
        info=zipfile.ZipInfo(name)
        info.create_system=3
        info.external_attr=0o100644<<16
        z.writestr(info,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
blob=buf.getvalue()
check(len(blob)<100_000_000,'Upload limit exceeded')
with zipfile.ZipFile(io.BytesIO(blob)) as z:
    check(z.testzip() is None and 'package.json' in z.namelist(),'Archive check failed')
    check({s:digest(z.read(s)) for s in z.namelist()}==files,'File mismatch')
    check(all(not item.extra and not item.comment for item in z.infolist()),'Unexpected archive metadata')
timestamp=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
if manifest.exists():timestamp=json.loads(manifest.read_text())['builtUTC']
meta=dict(product='RadoRado',developer='The Geeky Nerd',version=version,archive=archive.name,builtUTC=timestamp,
          destination='Private GoDaddy Node.js Hosting, domain pending',runtime='Node.js >=22, npm',schema='Read-only content v1, no database',
          source='sha256:'+digest(json.dumps(files,sort_keys=True).encode()),sha256=digest(blob),bytes=len(blob),files=files)
emit(archive,blob)
emit(manifest,(json.dumps(meta,indent=2)+'\n').encode())
emit(out/(stem+'.sha256'),(digest(blob)+'  '+archive.name+'\n').encode())
print(archive,len(files),'files',len(blob),'bytes',digest(blob))
