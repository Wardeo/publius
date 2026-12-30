// An original illustrated librarian. Motion is entirely local.
(() => {
  if (window !== top) return;
  const host=document.createElement('div');
  const root=host.attachShadow({mode:'closed'});
  const style=document.createElement('style');
  style.textContent=`
    :host{all:initial!important;position:fixed!important;bottom:18px!important;right:18px!important;z-index:2147483646!important}
    :host([data-left]){right:auto!important;left:18px!important}
    button{cursor:pointer;display:block;padding:0;border:0;border-radius:50%;background:#123f39;box-shadow:0 3px 15px #10262142}
    button:focus-visible{outline:3px solid #d78826;outline-offset:3px}
    canvas{display:block;width:72px;height:72px}
    @media(max-width:600px){canvas{width:52px;height:52px}}`;
  const button=document.createElement('button');
  button.title='PUBLIUS · Move guide to the other side';
  button.ariaLabel=button.title;
  button.onclick=()=>{host.toggleAttribute('data-left');rest();};
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=288;
  button.append(canvas);
  root.append(style,button);
  const c=canvas.getContext('2d');
  c.scale(2,2);
  c.lineCap='round';
  const ink='#352b2a', gold='#edc686', cream='#fffae6';
  function oval(x,y,w,h,color,stroke,width=2){
    c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2);
    c.fillStyle=color; c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function path(d,fill,stroke,width=2){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
  }
  let x=0,y=0,tx=0,ty=0,blink=0,frame=0,alarm,idle;
  function draw(){
    c.clearRect(0,0,144,144);
    c.save();
    oval(72,72,69,69,'#175449',gold,4);
    c.clip();
    oval(72,150,63,43,'#122d34');
    path('M38 115 L72 141 L106 115 L72 106Z',gold);
    c.translate(72+3*x,72+3*y); c.rotate(.06*x); c.translate(-72,-72);
    oval(72,57,44,43,'#b6bbb3');
    for(const i of [-1,1]){
      oval(72+i*41,75,9,13,'#db8963');
      oval(72+i*35,88,9,17,cream);
    }
    oval(72,69,39,45,'#f3b783');
    path('M34 69 Q15 29 47 27 Q52 10 76 15 Q101 19 104 9 Q121 34 97 40 Q73 48 49 37 Q38 41 34 69',cream);
    path('M48 32 Q74 36 94 24 M57 26 Q70 27 81 23',null,'#d4c9ad',3);
    path('M33 76 Q53 102 72 91 Q91 102 111 76 Q116 118 86 123 Q81 130 72 128 Q41 127 34 98Z','#dee1d6');
    path('M34 82 Q51 100 72 93 Q93 100 110 82 Q103 116 82 117 L78 122 Q45 120 34 82',cream);
    c.translate(x*2,y*1.5);
    for(const i of [-1,1]){
      c.save(); c.translate(72+19*i,70);
      oval(2*i,14,10,5,'#e49069');
      c.save();c.scale(1,Math.max(.045,1-blink));
      oval(0,-1,11,8,'#fff7de');
      oval(x*5,y*3-1,5.6,6.4,ink);
      oval(x*5-1.6,y*3-3,1.7,1.7,'white');
      c.restore();
      path('M-10 -13 Q-2 -20 9 -15',null,cream,5);
      oval(0,2,15,14,'#fff7de0c',ink,2.8);
      path('M-11 -3 Q-9 -8 -5 -8',null,'#fff9dd',2);
      c.restore();
    }
    path('M68 71 Q72 68 76 71',null,ink,3);
    path('M59 97 Q72 109 85 97',null,'#80432f',3);
    path('M72 87 Q56 82 47 98 Q60 100 72 93 Q84 100 97 98 Q88 82 72 87',cream);
    oval(72+x,83,9,6,'#df835c');
    oval(70+x,81,4,1.6,'#ffcc92');
    c.restore();
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function step(t){
    frame=0;
    x+=(tx-x)*.18; y+=(ty-y)*.18;
    blink=alarm && t>=alarm ? Math.max(0,1-Math.abs(t-alarm-88)/88) : 0;
    if(alarm && t>=alarm+176){alarm=0;schedule();}
    draw();
    if(alarm || Math.abs(tx-x)+Math.abs(ty-y)>.005) wake();
  }
  function wake(){if(!frame) frame=requestAnimationFrame(step);}
  let timer;
  function schedule(){
    timer=setTimeout(()=>{alarm=performance.now();wake();},3400+Math.random()*3700);
  }
  function rest(){tx=ty=0;wake();}
  function follow(e){
    if(e.pointerType==='touch') return;
    const box=canvas.getBoundingClientRect();
    const dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2;
    const distance=Math.max(64,Math.hypot(dx,dy));
    tx=dx/distance;ty=dy/distance;
    clearTimeout(idle);idle=setTimeout(rest,2200);wake();
  }
  const prefs={guide:false,enabled:true};
  function refresh(){
    document.removeEventListener('pointermove',follow,true);
    clearTimeout(timer);clearTimeout(idle);cancelAnimationFrame(frame);
    x=y=tx=ty=blink=frame=alarm=0;
    if(!prefs.guide || !prefs.enabled || document.hidden || document.fullscreenElement){
      host.remove(); return;
    }
    if(!host.isConnected) document.documentElement.append(host);
    draw();
    if(!reduced.matches){
      document.addEventListener('pointermove',follow,{capture:true,passive:true});
      schedule();
    }
  }
  for(const event of ['visibilitychange','fullscreenchange']) document.addEventListener(event,refresh);
  reduced.addEventListener('change',refresh);
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=='local' || !('guide' in changes || 'enabled' in changes))return;
    for(const key of Object.keys(prefs)) if(key in changes) prefs[key]=changes[key].newValue;
    refresh();
  });
  chrome.storage.local.get(prefs).then(values=>{Object.assign(prefs,values);refresh();});
})();
