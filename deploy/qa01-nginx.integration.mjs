import { createServer } from 'node:http';
import https from 'node:https';
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { renderBetaNginx } from './render-beta-nginx.mjs';
const root = path.resolve('tmp/qa01-nginx-test').replaceAll('\\','/');
const executable = path.resolve('tmp/qa01-nginx-bin/nginx-1.24.0/nginx.exe');
await mkdir(root + '/logs', {recursive:true});
await mkdir(root + '/temp', {recursive:true});
const original = await renderBetaNginx({host:'16.179.61.140',panelPort:18081});
const edge = original.replace('listen 80;', 'listen 127.0.0.1:18080;').replace('listen [::]:80;', '').replace('listen 443 ssl;', 'listen 127.0.0.1:18443 ssl;').replace('listen [::]:443 ssl;', '').replace('/etc/letsencrypt/live/16.179.61.140/fullchain.pem', root+'/cert.pem').replace('/etc/letsencrypt/live/16.179.61.140/privkey.pem', root+'/key.pem');
const inner = (await readFile('frontend/nginx.conf','utf8')).replace('listen 80;', 'listen 127.0.0.1:18081;').replaceAll('dlv_backend:4000', '127.0.0.1:18082');
await writeFile(root+'/fixture.conf', `pid logs/nginx.pid;\nevents {}\nhttp {\n${inner}\n${edge}\n}`);
execFileSync(executable,['-p',root+'/','-c','fixture.conf','-t'],{windowsHide:true,stdio:'pipe'});
console.log('PASS Nginx 1.24 validates edge TLS and inner frontend configuration');
const api = createServer((req,res)=>{res.setHeader('content-type','application/json');res.setHeader('set-cookie','qa01_fixture=dummy; HttpOnly; SameSite=Lax');res.end(JSON.stringify({url:req.url,protocol:req.headers['x-forwarded-proto']}));});
await new Promise(resolve=>api.listen(18082,'127.0.0.1',resolve));
const processNginx=spawn(executable,['-p',root+'/','-c','fixture.conf','-g','daemon off;'],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const readSecure=(url)=>new Promise((resolve,reject)=>{https.get(url,{rejectUnauthorized:false},res=>{let body='';res.on('data',value=>body+=value);res.on('end',()=>resolve({headers:res.headers,body}));}).on('error',reject);});
try {
 for(let i=0;i<40;i++){try{await fetch('http://127.0.0.1:18080/',{redirect:'manual'});break;}catch{await delay(100);}}
 const redirect=await fetch('http://127.0.0.1:18080/login?next=%2Fhotel%2Fcategories&qa=QA-01',{redirect:'manual'});
 assert.equal(redirect.status,308);assert.equal(redirect.headers.get('location'),'https://16.179.61.140/login?next=%2Fhotel%2Fcategories&qa=QA-01');
 console.log('PASS HTTP page redirect preserves complete path and query');
 const post=await fetch('http://127.0.0.1:18080/api/v1/auth/login',{method:'POST',body:'dummy',redirect:'manual'});
 assert.equal(post.status,426);console.log('PASS insecure POST is refused without forwarding');
 const result=await readSecure('https://127.0.0.1:18443/api/v1/check?qa=QA-01');
 assert.deepEqual(JSON.parse(result.body),{url:'/api/v1/check?qa=QA-01',protocol:'https'});
 console.log('PASS HTTPS protocol survives host edge and inner HTTP proxy');
 const upload=await readSecure('https://127.0.0.1:18443/uploads/qa01-photo.jpg?v=2');
 assert.deepEqual(JSON.parse(upload.body),{url:'/uploads/qa01-photo.jpg?v=2',protocol:'https'});
 console.log('PASS uploaded image reaches API instead of static-asset regex');
 assert.match(result.headers['set-cookie'][0],/; secure/i);
 console.log('PASS edge adds Secure to fixture upstream cookie');
 assert.match(result.headers['content-security-policy'],/upgrade-insecure-requests/);
 console.log('PASS mixed-content upgrade policy present');
} finally {
 execFileSync(executable,['-p',root+'/','-c','fixture.conf','-s','quit'],{windowsHide:true,stdio:'pipe'});
 await new Promise(resolve=>api.close(resolve));
 processNginx.kill();
}
