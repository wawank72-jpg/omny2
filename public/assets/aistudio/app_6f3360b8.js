'use strict';
const $=i=>document.getElementById(i),NS='http://www.w3.org/2000/svg';
const el=(p,t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e};
let cfg={call:'',ch:'7.070.000',band:'40m LSB',code:'',loc:false};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('qso2')||'{}'))}catch(e){}
if(!cfg.id)cfg.id=Math.random().toString(36).slice(2)+Date.now().toString(36);
const simpan=()=>{try{localStorage.setItem('qso2',JSON.stringify(cfg))}catch(e){}};

/* angka digital */
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
const P={a:'M4 0H44L35 10H13Z',b:'M48 3V39L43 42L38 36V13Z',c:'M48 45V81L38 71V48L43 42Z',d:'M13 74H35L44 84H4Z',e:'M0 45L5 42L10 48V71L0 81Z',f:'M0 3L10 13V36L5 42L0 39Z',g:'M6 42L12 37H36L42 42L36 47H12Z'};
function digits(){const g=$('digits');g.textContent='';const h=el(g,'g',{});let x=0;
  for(const c of cfg.ch){if(c==='.'){el(h,'rect',{x:x+1,y:72,width:12,height:12});x+=23;continue}
    for(const s of SEG[c]||'')el(h,'path',{d:P[s],transform:`translate(${x} 0)`});x+=58}
  if(x>458)h.setAttribute('transform',`scale(${458/x} 1)`);
  $('band').textContent=`MHz (${cfg.band})`}

/* grafik: diam bila tidak ada suara */
const bars=Array.from({length:55},(_,i)=>el($('bars'),'rect',{x:91+i*16.2,y:771,width:9,height:4,rx:2}));
const SC=['#2f6f9c','#3582a3','#3d97a4','#46ac9c','#59bc8b','#80c57a','#bcc86c','#e8b45f','#ee8c5c','#c4475a','#c4475a','#c4475a','#c4475a'];
const seg=SC.map((c,i)=>el($('smeter'),'rect',{x:94+i*67.2,y:893,width:62,height:18,fill:'#2d3c54'}));
const wave=Array.from({length:60},(_,i)=>el($('wave'),'path',{d:`M${95+i*14.35} 1509v4`}));
const hist=new Array(60).fill(0);

/* audio */
let ctx,mic,anaTx,anaRx,out,playAt=0,spkOff=false,micOff=false;
async function siapkanAudio(){
  if(!ctx){ctx=new AudioContext();out=ctx.createGain();anaRx=ctx.createAnalyser();anaRx.fftSize=512;anaRx.connect(out);out.connect(ctx.destination)}
  await ctx.resume();
  if(mic)return;
  try{
    mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    await ctx.audioWorklet.addModule('mic-worklet.js');
    const src=ctx.createMediaStreamSource(mic),node=new AudioWorkletNode(ctx,'mic'),bisu=ctx.createGain();
    anaTx=ctx.createAnalyser();anaTx.fftSize=512;bisu.gain.value=0;
    src.connect(anaTx);src.connect(node);node.connect(bisu);bisu.connect(ctx.destination);
    node.port.onmessage=e=>{if(tx&&!micOff&&ws?.readyState===1)ws.send(enc(e.data))};
  }catch(e){mic=null;pesan('Mic tidak diizinkan. Anda hanya bisa mendengar.')}
}
/* kompresi mu-law: 16 kB per detik */
const L=Math.log(256);
const enc=f=>Uint8Array.from(f,v=>{v=Math.max(-1,Math.min(1,v));return Math.round((Math.sign(v)*Math.log1p(255*Math.abs(v))/L+1)*127.5)});
const dec=b=>Float32Array.from(b,u=>{const y=u/127.5-1;return Math.sign(y)*Math.expm1(Math.abs(y)*L)/255});
function putar(ab){if(!ctx)return;const f=dec(new Uint8Array(ab));if(!f.length)return;
  const b=ctx.createBuffer(1,f.length,16000);b.copyToChannel(f,0);const s=ctx.createBufferSource();s.buffer=b;s.connect(anaRx);
  if(playAt<ctx.currentTime||playAt>ctx.currentTime+1)playAt=ctx.currentTime+.15;
  s.start(playAt);playAt+=b.duration}

/* koneksi */
let ws,pernah=false,masuk=false,ingin=false,tx=false,tekan=false,users=[],talker=null,ulang,kunciLayar;
function sambung(){
  clearTimeout(ulang);
  const s=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
  s.binaryType='arraybuffer';
  s.onopen=()=>s.send(JSON.stringify({t:'join',call:cfg.call,code:cfg.code,id:cfg.id,ch:cfg.ch,pos:cfg.pos||null}));
  s.onmessage=e=>{if(s!==ws)return;if(typeof e.data!=='string')return putar(e.data);
    const m=JSON.parse(e.data);
    if(m.t==='joined'){tombol(false);clearTimeout(tunggu);pernah=true;masuk=true;$('set').close();status();navigator.wakeLock?.request('screen').then(k=>kunciLayar=k).catch(()=>{})}
    else if(m.t==='state'){users=m.users;talker=m.talker;status();peta()}
    else if(m.t==='list')daftar(m.kanal)
    else if(m.t==='granted'){if(!tekan)return kirim('release');tx=true;status();navigator.vibrate?.(30)}
    else if(m.t==='busy'){pesan('Kanal sedang dipakai.')}
    else if(m.t==='timeout'){pesan('Batas waktu bicara habis. Lepas PTT.');tx=false;status()}
    else if(m.t==='error'){if(m.ulang&&pernah)return s.close();ingin=false;tombol(false);clearTimeout(tunggu);bukaSet();pesan(m.msg)}};
  s.onclose=()=>{if(s!==ws)return;masuk=tx=false;users=[];talker=null;status();peta();if(ingin)ulang=setTimeout(sambung,3000)};
}
const kirim=t=>ws?.readyState===1&&ws.send(JSON.stringify({t}));
function putus(){pernah=false;ingin=false;clearTimeout(ulang);const s=ws;ws=null;s?.close();masuk=tx=false;users=[];talker=null;status();peta()}

function status(){
  const rx=talker&&!tx&&!tekan;
  const t=!masuk?'OFFLINE':tx?`${cfg.call} / TX`:rx?`${talker} / RX`:`${cfg.call} / QRV`;
  $('call').textContent=t;$('call').setAttribute('textLength',Math.min(820,t.length*33));
  $('grup').textContent='TALKGROUP / FREQUENCY'+(masuk?` · ${users.length} ONLINE`:'');
  $('grup').setAttribute('textLength',masuk?620:471);
  $('led').setAttribute('fill',!masuk?'#66758c':tx?'#ff6b62':rx?'#f0b35c':'#4dea8c');
  $('led2').setAttribute('fill',talker?'#f0b35c':'#3f8f79');
  $('ptt').classList.toggle('tx',tx);$('pttl').textContent=tx?'TX':'PTT';
}
let toastT;function pesan(m){const t=$('toast');(document.querySelector('dialog[open]')||document.body).appendChild(t);t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,4000)}

/* peta: hanya anggota yang membagikan lokasi */
const xy=([la,lo])=>[520+(lo-10)*2.6,1649+(70-Math.max(-45,Math.min(68,la)))*2.58];
function peta(){const g=$('titik');g.textContent='';
  const dari=users.find(u=>u.call===talker&&u.pos);
  for(const u of users){if(!u.pos)continue;const[x,y]=xy(u.pos);
    if(dari&&u!==dari){const[a,b]=xy(dari.pos);el(g,'path',{d:`M${a} ${b}Q${(a+x)/2} ${Math.min(b,y)-70} ${x} ${y}`,fill:'none',stroke:'#72dcef','stroke-width':3})}
    el(g,'circle',{cx:x,cy:y,r:18,fill:u.call===talker?'#f0b35c':'#54d8ee',opacity:.55});el(g,'circle',{cx:x,cy:y,r:8,fill:'#c8f8ff'});
    el(g,'text',{x,y:y-24,'text-anchor':'middle','font-size':26,fill:'#fff'}).textContent=u.call}
}

/* gambar dari suara asli */
setInterval(()=>{
  const a=tx&&!micOff?anaTx:talker&&!tx&&!tekan?anaRx:null;let level=0,f=null;
  if(a){const w=new Uint8Array(a.fftSize);a.getByteTimeDomainData(w);
    level=Math.min(1,Math.sqrt(w.reduce((s,v)=>s+(v-128)**2,0)/w.length)/40);
    f=new Uint8Array(a.frequencyBinCount);a.getByteFrequencyData(f)}
  bars.forEach((b,i)=>{const h=f?Math.max(4,f[1+i]/255*180):4;b.setAttribute('y',775-h);b.setAttribute('height',h)});
  const n=Math.round(level*13);seg.forEach((s,i)=>s.setAttribute('fill',i<n?SC[i]:'#2d3c54'));
  hist.push(level);hist.shift();
  wave.forEach((p,i)=>{const h=4+hist[i]*140;p.setAttribute('d',`M${95+i*14.35} ${1511-h/2}v${h}`)});
},80);

/* tombol */
const ptt=$('ptt');
async function mulai(){if(tekan)return;if(!masuk)return bukaSet();tekan=true;await siapkanAudio();
  if(!tekan)return;if(!mic||micOff){tekan=false;return pesan(micOff?'Mic sedang dimatikan.':'Mic belum diizinkan.')}kirim('ptt')}
function henti(){if(!tekan&&!tx)return;tekan=false;tx=false;kirim('release');status()}
ptt.addEventListener('pointerdown',e=>{e.preventDefault();try{ptt.setPointerCapture(e.pointerId)}catch(x){}mulai()});
for(const n of ['pointerup','pointercancel','lostpointercapture','blur'])ptt.addEventListener(n,henti);
ptt.addEventListener('keydown',e=>{if(e.key===' '&&!e.repeat){e.preventDefault();mulai()}});ptt.addEventListener('keyup',henti);
ptt.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('blur',henti);document.addEventListener('visibilitychange',()=>{if(document.hidden)henti();else ctx?.resume()});
const tap=(i,f)=>{$(i).addEventListener('click',f);if($(i) instanceof SVGElement)$(i).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();f()}})};
tap('mon',()=>{spkOff=!spkOff;if(out)out.gain.value=spkOff?0:1;$('mon').classList.toggle('on',spkOff);pesan(spkOff?'Speaker dimatikan.':'Speaker aktif.')});
tap('mic',()=>{micOff=!micOff;if(micOff)henti();$('mic').classList.toggle('on',micOff);micOff?$('slash').removeAttribute('hidden'):$('slash').setAttribute('hidden','')});
tap('close',()=>$('live').setAttribute('display','none'));
function bukaSet(){$('ic').value=cfg.call;$('if').value=cfg.ch;$('ib').value=cfg.band;$('ik').value=cfg.code;$('il').checked=cfg.loc;if(!$('set').open)$('set').showModal()}
tap('gear',bukaSet);tap('menu',()=>$('mn').showModal());
tap('m1',()=>{$('live').removeAttribute('display');$('mn').close()});
tap('m2',()=>{$('mn').close();bukaSet()});tap('m3',()=>$('mn').close());tap('m4',()=>{putus();$('mn').close()});
function mintaLokasi(){if(!cfg.loc||!navigator.geolocation)return;
  navigator.geolocation.getCurrentPosition(p=>{cfg.pos=[p.coords.latitude,p.coords.longitude].map(v=>Math.round(v*10)/10);simpan();if(masuk)ws.send(JSON.stringify({t:'pos',pos:cfg.pos}))},()=>{},{timeout:15000,maximumAge:600000})}
let tunggu;
function tombol(sibuk){$('go').textContent=sibuk?'Menyambungkan…':'Sambungkan'}
function hubungkan(){putus();digits();simpan();ingin=true;tombol(true);
  clearTimeout(tunggu);tunggu=setTimeout(()=>{if(!masuk){tombol(false);pesan('Belum tersambung. Cek internet, lalu coba lagi.')}},10000);
  sambung();siapkanAudio();mintaLokasi()}
$('f').addEventListener('submit',e=>{e.preventDefault();
  const ch=$('if').value.replace(/,/g,'.').replace(/[^0-9.]/g,'');
  if(!ch)return pesan('Isi frekuensi dengan angka.');
  Object.assign(cfg,{call:$('ic').value.trim().toUpperCase(),ch,band:$('ib').value.trim(),code:$('ik').value.trim(),loc:$('il').checked});
  if(!cfg.loc)cfg.pos=null;hubungkan()});
/* sentuh angka frekuensi untuk pindah kanal */
el($('digits').parentNode,'rect',{id:'kanal',x:67,y:190,width:922,height:149,fill:'transparent',class:'btn',role:'button',tabindex:0,'aria-label':'Pindah kanal'});
tap('kanal',()=>{if(!cfg.call||!cfg.code)return bukaSet();$('kn').showModal()});
for(const b of document.querySelectorAll('[data-ch]'))b.addEventListener('click',()=>{cfg.ch=b.dataset.ch;cfg.band=b.dataset.band;$('kn').close();hubungkan();pesan('Pindah ke '+cfg.ch)});
$('k1').addEventListener('click',()=>{$('kn').close();bukaSet()});$('k2').addEventListener('click',()=>$('kn').close());
/* daftar siapa yang online di semua kanal */
function daftar(kanal){const d=$('isi');d.textContent='';let total=0;
  for(const ch of Object.keys(kanal).sort((a,b)=>parseFloat(a)-parseFloat(b))){const l=kanal[ch];total+=l.length;
    const t=document.createElement('button');t.type='button';t.textContent=`${ch} MHz · ${l.length} orang${ch===cfg.ch?' (kanal Anda)':' · pindah ke sini'}`;
    t.addEventListener('click',()=>{$('on').close();if(ch!==cfg.ch){cfg.ch=ch;hubungkan();pesan('Pindah ke '+ch)}});d.appendChild(t);
    for(const u of l){const p=document.createElement('div');p.textContent=(u.talk?'🔴 ':'🟢 ')+u.call+(u.talk?' (sedang bicara)':'');p.style.padding='6px 4px';d.appendChild(p)}}
  $('jml').textContent=`Online: ${total} orang`}
let cek;
function bukaDaftar(){if(!masuk)return pesan('Sambungkan dulu.');$('isi').textContent='Memuat…';$('jml').textContent='Online';$('on').showModal();kirim('list');
  clearInterval(cek);cek=setInterval(()=>$('on').open?kirim('list'):clearInterval(cek),3000)}
el($('grup').parentNode,'rect',{id:'siapa',x:67,y:376,width:922,height:167,fill:'transparent',class:'btn',role:'button',tabindex:0,'aria-label':'Lihat yang online'});
tap('siapa',bukaDaftar);tap('m5',()=>{$('mn').close();bukaDaftar()});$('o1').addEventListener('click',()=>$('on').close());
digits();status();bukaSet();
navigator.serviceWorker?.register('sw.js');
