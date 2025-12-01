const fs = require('fs');
const os = require('os');
const https = require('https');

function pickIP(){
  const ifs = os.networkInterfaces();
  for(const name of Object.keys(ifs)){
    for(const info of ifs[name]){
      if(info.family === 'IPv4' && !info.internal){
        const ip = info.address;
        if(!ip.startsWith('169.')) return ip;
      }
    }
  }
  return null;
}

function download(url, out){
  return new Promise((resolve, reject)=>{
    const file = fs.createWriteStream(out);
    https.get(url, (res)=>{
      if(res.statusCode !== 200){ reject(new Error('HTTP '+res.statusCode)); return; }
      res.pipe(file);
      file.on('finish', ()=> file.close(resolve));
    }).on('error', reject);
  });
}

(async ()=>{
  const ip = pickIP() || '127.0.0.1';
  const target = `http://${ip}:3001/love_heart.html`;
  const api = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&ecc=H&format=png&data=${encodeURIComponent(target)}`;
  const out = 'qr_lan.png';
  await download(api, out);
  console.log('Saved', out, 'for URL', target);
})();
