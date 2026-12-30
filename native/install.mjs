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
if (fs.existsSync(file) && !JSON.parse(fs.readFileSync(file)).allowed_origins.includes(origin))
  throw Error('A different extension ID is registered. Uninstall that registration first.');
if (process.argv.includes('--remove')) {
  for (const item of [file,launcher]) fs.rmSync(item,{force:true});
} else {
  const quote = s => "'"+s.replaceAll("'","'\\''")+"'";
  const host = fileURLToPath(new URL('./host.mjs',import.meta.url));
  fs.mkdirSync(folder,{recursive:true});
  fs.writeFileSync(launcher,'#!/bin/sh\nexec '+quote(process.execPath)+' '+quote(host)+' "$@"\n',{mode:0o700});
  fs.writeFileSync(file, JSON.stringify({name,description:'PUBLIUS local review',type:'stdio',
    path:launcher,allowed_origins:[origin]},null,2),{mode:0o600});
  console.log('Registered for '+origin);
}
