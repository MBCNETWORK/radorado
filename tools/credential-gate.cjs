'use strict';
// The Geeky Nerd | Private build and release tooling. Never serve this file.
const fs = require('node:fs');
const path = require('node:path');
const {tmpdir} = require('node:os');
const {randomBytes, createHash} = require('node:crypto');
const {spawnSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const policy = {
  "up": "..",
  "exclude": [
    "releases",
    "CHECKPOINT.md",
    ".openai",
    ".DS_Store",
    ".source",
    "previews"
  ],
  "entries": {
    "tools/validate.js": "build"
  },
  "plans": {
    "build": {
      "steps": [
        [
          "entry",
          "tools/validate.js"
        ]
      ],
      "outputs": [
        "public",
        "content"
      ],
      "write": [],
      "fresh": []
    }
  }
};
const root = path.resolve(__dirname, policy.up);
const self = path.relative(root, __filename);
const digest = b => createHash('sha256').update(b).digest('hex');
const nonce = () => randomBytes(24).toString('hex');
const fail = message => { throw Object.assign(new Error(message), {redacted:true}); };
const key = /sk-(?:proj-|svcacct-|ant-)?[\w-]{24,}|(?:sk|rk)_(?:live|test)_[a-zA-Z0-9]{16,}|gh[pousr]_[\w]{32,}|github_pat_\w{40,}|-{5}B[E]GIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-{5}|(?:AKIA|ASIA)[A-Z0-9]{16}|AIza[\w-]{35}|xox[baprs]-[\w-]{24,}|re_\w{8,}\.\w{15,}|(?:https?|postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^/:\s@]{1,128}:[^/\s@]{4,512}@|TEST_SK_[a-f0-9]{32,}/;
const names = /^(?:SK|SECRET_KEY|.*(?:_SK|API_?KEY|PRIVATE_KEY|SECRET|TOKEN|PASSWORD|ADMIN_KEY|DATABASE_URL|ACCESS_KEY|AUTHORIZATION|DB_PASS))$/i;
const literal = /\b((?:[a-z0-9]{1,24}_){0,5}(?:SK|API_?KEY|API_SECRET|ADMIN_KEY|SECRET(?:_KEY)?|PRIVATE_KEY|ACCESS_KEY|PASSWORD|DB_PASS|TOKEN))["']?\s*[:=]\s*(?:["'`]([^"'\s`]{8,})["'`]|([\w+-]{10,})[ \t]*(?:\r?$|[,;}]))/gim;
const client = /\b(?:VITE_|NEXT_PUBLIC_|REACT_APP_|NUXT_PUBLIC_|PUBLIC_|EXPO_PUBLIC_|GATSBY_)(?:\w+_)?(?:SK|API_?KEY|SECRET|TOKEN|PRIVATE_KEY|PASSWORD)\b|\b(?:process|import\.meta)\.env\s*(?:\.\s*|\[\s*["'])(?:SK|\w*(?:SECRET|TOKEN|PASSWORD|API_?KEY|PRIVATE_KEY|ADMIN_KEY))\b/i;
const privateName = /^(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.pypirc|\.dev\.vars.*|\.git|\.ssh|id_(?:rsa|ed25519)|credentials(?:\.json)?|.*\.(?:p12|pfx|key|jks|pem|sqlite3?|db|sql\.gz))$/i;
const compressed = /\.(?:br|gz|zip|tgz|xz|zst|tar|7z|bz2|rar)$/i;
function inspect(b, file, web, marks=[]) {
  const text = b.toString('latin1');
  if (key.test(text) || marks.some(m => b.includes(m))) fail('Credential pattern or build marker detected.');
  if (!text.slice(0,4096).includes('\0')) {
    if ((web || policy.clientSource?.some(r=>file.startsWith(r+'/'))) && client.test(text)) fail('Private configuration reference in browser code.');
    for (const m of text.matchAll(literal)) {
      const value=m[2]||m[3];
      if (!web && /(?:^|\/)(?:test[s]?\/|[^/]+\.test\.)/.test(file)
          && /^(?:mock|fake|fixture|test|example|dummy|ignored|unused|not-|invalid|local)/i.test(value)) continue;
      if (!web && /^(?:\.env\.(?:example|sample)|.*\.md)$/.test(file)
          && /^(?:\$\{|<|replace-|your-|example-|change-)/i.test(value)) continue;
      fail('Possible embedded credential.');
    }
  }
  if (file.endsWith('/tour.json')) {
    const tour = JSON.parse(b);
    for (const [,data] of Object.values(tour.files)) inspect(Buffer.from(data,'base64'),'asset',true,marks);
  }
}
function safe(base, rel) {
  if (typeof rel!=='string' || !rel || rel.includes('\\') || path.isAbsolute(rel)) fail('Invalid path.');
  let out=base;
  for (const piece of rel.split('/')) {
    if (!piece || piece==='.' || piece==='..') fail('Unsafe path.');
    out=path.join(out,piece);
    if (fs.lstatSync(out,{throwIfNoEntry:false})?.isSymbolicLink()) fail('Unsafe link.');
  }
  return out;
}
function snapshot(base, outputs, marks=[], optional=false) {
  const files=new Map();
  for (const rel of policy.forbid || []) {
    if (fs.existsSync(safe(base,rel))) fail('Unexpected public directory.');
  }
  const web=!!outputs;
  function walk(rel) {
    const name=path.basename(rel);
    if (!web && !policy.empty?.some(r=>rel===r || rel.startsWith(r+'/')) &&
        (name==='.DS_Store' || name==='node_modules' || rel==='.git' || policy.exclude.includes(rel))) return;
    const file=safe(base,rel);
    const st=fs.lstatSync(file);
    if (!web && policy.empty?.includes(rel) && !st.isDirectory()) fail('Invalid document root.');
    if (!web && policy.empty?.some(p=>rel.startsWith(p+'/')) && !st.isDirectory()) fail('Unexpected public content.');
    if (web && name==='.DS_Store') fail('Metadata in browser output.');
    if (privateName.test(name) && (web || !/^\.env\.(example|sample)$/.test(rel))) fail('Private file or directory.');
    if ((compressed.test(name) && (web || !policy.gzip?.includes(rel))) || (web && name==='node_modules')) fail('Inspect unpacked files only.');
    inspect(Buffer.from(name),'filename',web,marks);
    if (st.isDirectory()) {
      for (const child of fs.readdirSync(file)) walk(rel+'/'+child);
      return;
    }
    if (!st.isFile() || (web && !st.size) || st.size>128*1024*1024) fail('Unsupported input.');
    const b=fs.readFileSync(file);
    inspect(b,rel,web,marks);
    if (!web && policy.gzip?.includes(rel))
      inspect(require('node:zlib').gunzipSync(b,{maxOutputLength:64*1024*1024}),rel,true,marks);
    files.set(rel,digest(b));
  }
  for (const rel of outputs || fs.readdirSync(base)) {
    if (optional && !fs.existsSync(safe(base,rel))) continue;
    const before=files.size;
    walk(rel);
    if (web && files.size===before && !optional) fail('Missing or empty output.');
  }
  if (!optional && !files.size) fail('No files checked.');
  return files;
}
function markers(sk) {
  const bytes=Buffer.from(sk);
  return [bytes,Buffer.from(sk,'utf16le'),Buffer.from(bytes.toString('hex')),
    Buffer.from(bytes.toString('hex').toUpperCase()),Buffer.from(bytes.toString('base64').replace(/=+$/,'')),
    Buffer.from([...bytes].map(c=>'%'+c.toString(16)).join(''))];
}
function cleanEnv(home) {
  return {PATH:path.dirname(process.execPath)+path.delimiter+'/usr/local/bin:/usr/bin:/bin',
    HOME:home,TMPDIR:home,LANG:'en_US.UTF-8',npm_config_userconfig:'/dev/null'};
}
function run(cmd,args,cwd,env,marks=[]) {
  const p=spawnSync(cmd,args,{cwd,env,stdio:['ignore','pipe','pipe'],timeout:120000,
    killSignal:'SIGKILL',maxBuffer:8*1024*1024});
  if (p.error || p.status!==0) fail('Build step failed or timed out. Child output withheld.');
  for (const stream of [p.stdout,p.stderr]) inspect(stream,'log',true,marks);
}
function validateEnv() {
  if (Object.keys(process.env).some(n=>names.test(n))) fail('Remove private variables from the build environment.');
}
function build(plan) {
  validateEnv();
  const src=snapshot(root);
  const old=snapshot(root,plan.outputs,[],true);
  const scratch=fs.mkdtempSync(path.join(tmpdir(),'credential-check-'));
  const stage=path.join(scratch,'stage');
  const sk='TEST_'+'SK_'+nonce(), marks=markers(sk);
  try {
    fs.mkdirSync(stage);
    for (const [rel,h] of old) {
      if (plan.keep?.includes(rel)) src.set(rel,h);
    }
    for (const [rel,h] of src) {
      if ((plan.fresh||[]).some(n=>rel===n||rel.startsWith(n+'/'))) continue;
      const b=fs.readFileSync(safe(root,rel));
      if (digest(b)!==h) fail('Source changed during build.');
      const dest=path.join(stage,rel);
      fs.mkdirSync(path.dirname(dest),{recursive:true});
      fs.writeFileSync(dest,b);
    }
    for (const rel of policy.dependencies || ['node_modules']) {
      const deps=safe(root,rel);
      if (fs.existsSync(deps)) fs.symlinkSync(deps,path.join(stage,rel),'dir');
    }
    const env={...cleanEnv(scratch),SK:sk};
    for (const args of plan.steps) {
      if (args[0]==='python3') run('python3',['-IB',...args.slice(1)],stage,env,marks);
      else if (args[0]==='entry') run(process.execPath,[self,'--isolated',args[1]],stage,env,marks);
      else run(process.execPath,args,stage,env,marks);
    }
    snapshot(stage,null,marks);
    const checked=snapshot(stage,plan.outputs,marks);
    for (const [rel,h] of old) {
      if (!checked.has(rel) && plan.preserve?.some(r=>rel.startsWith(r+'/'))) {
        checked.set(rel,h);
        continue;
      }
      if (checked.get(rel)!==h && !(plan.write||[]).some(w=>rel===w||rel.startsWith(w+'/')))
        fail('Unexpected change to a read-only asset.');
      if (!checked.has(rel)) fail('Stale output. Inspect existing files before building.');
    }
    const updates=[];
    for (const [rel,h] of checked) {
      if (old.get(rel)===h) continue;
      if (!(plan.write||[]).some(w=>rel===w||rel.startsWith(w+'/'))) fail('Unexpected output.');
      const dest=safe(root,rel);
      const b=fs.readFileSync(safe(stage,rel));
      if (digest(b)!==h || (fs.existsSync(dest)?digest(fs.readFileSync(dest)):undefined)!==old.get(rel))
        fail('Concurrent output change.');
      updates.push([dest,b]);
    }
    for (const [dest,b] of updates) {
      fs.mkdirSync(path.dirname(dest),{recursive:true});
      const candidate=dest+'.'+nonce();
      fs.writeFileSync(candidate,b,{flag:'wx'});
      fs.renameSync(candidate,dest);
    }
    const final=snapshot(root,plan.outputs,marks);
    if (final.size!==checked.size || [...final].some(([r,h])=>checked.get(r)!==h)) fail('Output changed.');
    console.log('Checked source and '+final.size+' files.');
  } finally { fs.rmSync(scratch,{recursive:true,force:true}); }
}
function main() {
  const direct=path.relative(root,path.resolve(process.argv[1]));
  const action=require.main===module?process.argv[2]:policy.entries[direct];
  if (action==='--isolated') {
    const entry=process.argv[3];
    if (!path.basename(path.dirname(root)).startsWith('credential-check-') ||
        path.basename(root)!=='stage' || Object.keys(process.env).some(k=>names.test(k)&&k!=='SK') ||
        !Object.hasOwn(policy.entries,entry) || !/^TEST_SK_[a-f0-9]{48}$/.test(process.env.SK||'')) fail('Invalid worker.');
    process.argv=[process.execPath,path.resolve(root,entry)];
    return import(pathToFileURL(safe(root,entry)).href);
  }
  if (action==='source') {validateEnv();snapshot(root);return;}
  if (action==='check' || action==='receipt') {
    if (action==='receipt') validateEnv();
    const plan=policy.plans[process.argv[3]||'build'];
    if (!plan?.outputs?.length) fail('Missing policy.');
    const files=snapshot(root);
    for (const [r,h] of snapshot(root,plan.outputs)) files.set(r,h);
    if (action==='receipt') process.stdout.write(JSON.stringify(Object.fromEntries(files)));
    return;
  }
  if (action==='stdin') {
    const bytes=fs.readFileSync(0);
    if (!bytes.length) fail('No input.');
    inspect(bytes,'payload',true);
    process.stdout.write(digest(bytes));
    return;
  }
  if (action==='install') {
    validateEnv();snapshot(root);
    safe(root,policy.install?policy.install+'/node_modules':'node_modules');
    const home=fs.mkdtempSync(path.join(tmpdir(),'guard-install-'));
    try {
      const env=cleanEnv(home);
      // Optional offline installs reuse the local package cache without inheriting user configuration.
      if (process.argv[3]==='--offline') {
        env.npm_config_offline='true';
        env.npm_config_cache=path.join(require('node:os').homedir(),'.npm');
      }
      run('npm',['ci','--ignore-scripts','--no-fund','--no-audit'],path.resolve(root,policy.install||'.'),env);
    } finally { fs.rmSync(home,{recursive:true,force:true}); }
    return;
  }
  if (!Object.hasOwn(policy.plans,action)) fail('Unknown build entry.');
  build(policy.plans[action]);
  if (require.main!==module) process.exit(0);
}
function blocked(e) {
  console.error('Credential check blocked. '+(e.redacted?e.message:'Inspection could not finish.'));
  process.exit(1);
}
try { main()?.catch(blocked); } catch(e) { blocked(e); }
