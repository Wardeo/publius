import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const id = process.argv[2];
if (!/^[a-p]{32}$/.test(id || '')) throw Error('Supply your Chrome extension ID.');
const chrome = process.argv.includes('--chromium') ? 'Chromium' : 'Google/Chrome';
const folder = path.join(os.homedir(),'Library/Application Support',chrome,'NativeMessagingHosts');
if (process.platform !== 'darwin') throw Error('This installer targets macOS.');
const name = 'org.wardeo.publius';
const file = path.join(folder,name+'.json');
const launcher = path.join(folder,name);
const origin = 'chrome-extension://'+id+'/';
if (fs.existsSync(file)) {
  let owners;
  try {owners=JSON.parse(fs.readFileSync(file)).allowed_origins;} catch {}
  if (!Array.isArray(owners)) throw Error('The existing registration is unreadable. Inspect and delete '+file);
  if (!owners.includes(origin)) throw Error('A different extension ID is registered. Uninstall that registration first.');
}
if (process.argv.includes('--remove')) {
  for (const item of [file,launcher]) fs.rmSync(item,{force:true});
  console.log('Removed the registration for '+origin);
} else {
  const quote = s => "'"+s.replaceAll("'","'\\''")+"'";
  const host = fileURLToPath(new URL('./host.mjs',import.meta.url));
  // Chrome will run these files as you. Nobody else may be able to change them.
  const guard = item => {
    const {mode,uid} = fs.lstatSync(item);
    const shared = mode & 0o022 && !(mode & 0o1000);
    if (![0,process.getuid()].includes(uid) || (shared && !fs.lstatSync(item).isSymbolicLink()))
      throw Error('Other accounts can change '+item+'. Fix its owner and run chmod go-w on it first.');
  };
  const code = fs.realpathSync(path.dirname(host));
  for (let folder=code;;folder=path.dirname(folder)) {
    guard(folder);
    if (folder===path.dirname(folder)) break;
  }
  for (const item of ['host.mjs','instructions.txt']) guard(path.join(code,item));
  const modules = path.join(code,'node_modules');
  if (fs.existsSync(modules)) {
    guard(modules);
    for (const item of fs.readdirSync(modules,{recursive:true})) guard(path.join(modules,item));
  }
  // Rename into place so neither an old mode nor a planted link survives.
  const put = (target,text,mode) => {
    const draft = target+'.'+process.pid+'.tmp';
    fs.writeFileSync(draft,text,{mode,flag:'wx'});
    fs.chmodSync(draft,mode);
    fs.renameSync(draft,target);
  };
  fs.mkdirSync(folder,{recursive:true,mode:0o700});
  put(launcher,'#!/bin/sh\nexec '+quote(process.execPath)+' '+quote(host)+' "$@"\n',0o700);
  put(file,JSON.stringify({name,description:'PUBLIUS local review',type:'stdio',
    path:launcher,allowed_origins:[origin]},null,2),0o600);
  console.log('Registered for '+origin);
}
