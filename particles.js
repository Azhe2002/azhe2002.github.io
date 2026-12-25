(() => {
  const canvas = document.querySelector('#space');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = canvas.closest('.hero');
  const lens = hero.querySelector('.instrument');
  let lightMode = document.documentElement.dataset.theme !== 'dark';
  const buttons = [...document.querySelectorAll('.forms button')];
  const pause = document.querySelector('#pause');
  const gl = canvas.getContext('webgl', {alpha:true, antialias:false, depth:false, powerPreference:'low-power'});
  const context = gl ? null : canvas.getContext('2d');
  const {sin,cos,pow,sqrt,PI,random} = Math, tau=PI*2;
  let seed=731;
  function rand(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296 }
  const bell=()=>rand()+rand()+rand()-1.5;
  const lite = matchMedia('(pointer: coarse)').matches;
  const N = gl ? lite ? 78000 : 158000 : 36000;
  // Each point has a position in each of the three formations.
  const data = new Float32Array(N*13);
  function build(){
    for(let i=0;i<N;i++){
      const t=rand()*tau, layer=rand(), u=rand(), v=rand(), w=rand();
      let x,y,z, intensity=.2+v*v*.77, size=.65+1.45*pow(w,3), tone=rand();
      if(layer<.72){
        // Fold the lines of latitude into flowing ribbons on a sphere.
        const l=rand(), group=l<.21?0:l<.41?1:l<.58?2:-1;
        const band=group===0?-.58:group===1?.12:.71;
        let a=group<0 ? (rand()-.5)*PI : band+bell()*.17;
        const strand=rand()<.56;
        if(strand) a=Math.round(a*66)/66+bell()*.002;
        const b=a + cos(a)*(.31*sin(2*t+a*3.2+.2)+.15*sin(3*t-a*4)+.06*sin(5*t+2*a));
        const r=1+.055*sin(t*3+4*a)+.028*sin(7*a-4*t)+bell()*(strand?.006:.045);
        x=r*cos(b)*sin(t); y=r*sin(b); z=r*cos(b)*cos(t);
        const phi=.44*sin(3*a+t);
        const xx=x*cos(phi)-y*sin(phi);
        y=x*sin(phi)+y*cos(phi); x=xx;
        intensity*= (.42+.92*pow(.5+.5*cos(a*15+t*2),2))*(strand?1.15:.82);
        tone=.48+.34*sin(a*6+2*t)+.16*bell();
      }else if(layer<.91){
        // A tilted equatorial stream with a dense core and a diffuse outer edge.
        const f=rand(), r=1.08+1.16*pow(f,3)+.12*sin(3*t+2*f)+bell()*.033;
        x=r*cos(t); z=r*sin(t);
        y=.16*z+.16*sin(2*t+f*3)+.05*sin(4*t)+bell()*.042;
        intensity*=(1.3-.95*f);
        tone=.58+.3*sin(t*2);
      }else{
        const r=1+pow(rand(),2)*1.25, b=Math.asin(2*rand()-1);
        x=r*cos(b)*sin(t); y=r*sin(b); z=r*cos(b)*cos(t);
        intensity*=.82; size*=1.35;
      }
      if(rand()<.018){size*=2.1;intensity*=1.85}
      const radius=pow(u,.7)*1.66, angle=radius*3.9+Math.floor(rand()*4)*PI/2+bell()*(.28+u*.35);
      const wx=(rand()-.5)*3.8,wz=(rand()-.5)*2.42;
      const wy=.36*sin(wx*2.3+1.9*wz)+.24*cos(3*wz-wx*1.5)+bell()*.036;
      data.set([x,y,z,radius*sin(angle),radius*cos(angle),bell()*(.14+.36*(1-u)),
        wx,wy,wz,size,intensity,tone,rand()],i*13);
    }
  }
  let width,height,cx,cy,r,dpr,program,buffer,stars;
  let prev=0,next=0,time=0,blend=1,paused=motion.matches,visible=true,raf=0,last=0;
  let turn=0,tilt=0,yaw=0,pitch=0,drag=null,mx=-500,my=-500,pulse=2;
  const vert=`
    attribute vec3 sphere,galaxy,wave;
    attribute vec4 info;
    uniform vec2 viewport,center,mouse,rotation;
    uniform float daylight,size,clock,dpr,pulse,glow,oldForm,newForm,blend;
    varying vec3 tint;
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    vec3 form(float n){
      vec3 p=sphere;
      if(n<.5){
        p.xz=rot(clock*.09+rotation.x)*p.xz;
        p.yz=rot(.22*sin(clock*.22)+rotation.y)*p.yz;
        p.xy=rot(-.4)*p.xy;
        p*=1.+.025*sin(p.y*6.+clock*.7+p.x*3.);
      }else if(n<1.5){
        p=galaxy;
        p.xy=rot(clock*.13+rotation.x)*p.xy;
        p.yz=rot(.86+rotation.y)*p.yz;
        p.xy=rot(-.45)*p.xy;
      }else{
        p=wave;
        p.y+=.21*sin(clock+p.x*2.5+p.z*3.);
        p.xz=rot(rotation.x+.25*sin(clock*.18))*p.xz;
        p.yz=rot(.36+rotation.y)*p.yz;
        p.xy=rot(-.17)*p.xy;
      }
      return p;
    }
    void main(){
      vec3 p=form(newForm);
      if(blend<1.){
        p=mix(form(oldForm),p,blend);
        p*=1.+sin(blend*3.14159)*info.w*.65;
      }
      float front=smoothstep(-1.,1.,p.z);
      vec2 pos=center+p.xy*size*(1.+.055*p.z);
      vec2 delta=(pos-mouse)/size;
      float d=length(delta);
      float wake=exp(-d*d*14.);
      float ring=exp(-pow(abs(d-pulse*1.7)*8.,2.))*max(0.,1.-pulse);
      pos+=size*delta/(.03+d)*(.18*wake*(.4+info.w)+.22*ring);
      vec2 clip=2.*pos/viewport-1.;
      gl_Position=vec4(clip.x,-clip.y,0.,1.);
      float s=info.x*(.78+.52*front)*clamp(size/275.,.68,1.42);
      gl_PointSize=max(1.,dpr*s*(glow>.5?9.:1.35));
      float hue=clamp(.54-.46*p.y+.12*p.x+.51*(info.z-.5)+.16*sin(p.z*3.+p.x*3.+clock*.3),0.,1.);
      vec3 blue=vec3(.055,.33,1.);
      vec3 c=mix(vec3(.32,.14,1.),blue,smoothstep(.02,.48,hue));
      c=mix(c,vec3(.18,.86,1.),smoothstep(.47,.97,hue));
      c+=vec3(.41,.36,.23)*smoothstep(2.1,3.9,info.x);
      float light=info.y*(.24+.93*front)*(.87+.23*sin(info.w*235.+clock*1.5));
      light+=wake*.55+ring*.95;
      if(daylight>.5){
        // Accumulate ink on white, leaving the glass visible through the gaps.
        float h=clamp(.5+.34*p.x+.23*p.y+.18*sin(p.z*2.+p.y*4.+clock*.21)+.22*(info.z-.5),0.,1.);
        vec3 ink=mix(vec3(.99,.27,.018),vec3(.98,.67,.012),smoothstep(.02,.46,h));
        ink=mix(ink,vec3(.49,.83,.016),smoothstep(.38,.73,h));
        ink=mix(ink,vec3(.035,.84,.29),smoothstep(.68,.99,h));
        tint=ink*min(1.,light*1.5)*(glow>.5?.044:1.32);
      }else{
        tint=c*light*(glow>.5?.036:1.15);
      }
    }`;
  const frag=`
    precision highp float;
    varying vec3 tint;
    uniform float glow;
    void main(){
      vec2 q=gl_PointCoord*2.-1.;
      float k=max(0.,1.-dot(q,q));
      gl_FragColor=vec4(tint*(glow>.5?k*k*k:k),0.);
    }`;
  const uniform={};
  function setupGL(){
    program=gl.createProgram();
    for(const [kind,source] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    ['sphere','galaxy','wave','info'].forEach((name,i)=>{
      const attr=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,i===3?4:3,gl.FLOAT,false,52,i*12);
    });
    for(const key of 'daylight viewport center mouse rotation size clock dpr pulse glow oldForm newForm blend'.split(' '))
      uniform[key]=gl.getUniformLocation(program,key);
    gl.enable(gl.BLEND);
    configureTheme();
  }
  function configureTheme(){
    lightMode=document.documentElement.dataset.theme!=='dark';
    if(!gl)return;
    gl.uniform1f(uniform.daylight,lightMode?1:0);
    if(lightMode){
      gl.clearColor(1,1,1,1);gl.blendFunc(gl.ZERO,gl.ONE_MINUS_SRC_COLOR);
    }else{
      gl.clearColor(0,0,0,0);gl.blendFunc(gl.ONE,gl.ONE);
    }
  }
  function renderGL(f){
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniform.viewport,width,height);gl.uniform2f(uniform.center,cx,cy);
    gl.uniform2f(uniform.mouse,mx,my);gl.uniform2f(uniform.rotation,yaw,pitch);
    gl.uniform1f(uniform.size,r);gl.uniform1f(uniform.dpr,dpr);gl.uniform1f(uniform.clock,time);
    gl.uniform1f(uniform.pulse,pulse);gl.uniform1f(uniform.blend,f);
    gl.uniform1f(uniform.oldForm,prev);gl.uniform1f(uniform.newForm,next);
    gl.uniform1f(uniform.glow,0);gl.drawArrays(gl.POINTS,0,N);
    gl.uniform1f(uniform.glow,1);gl.drawArrays(gl.POINTS,0,Math.floor(N*.24));
  }
  // Canvas fallback for browsers with WebGL disabled.
  function render2D(f){
    const c=context;
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,width,height);
    c.globalCompositeOperation=lightMode?'source-over':'lighter';
    const a=time*.09+yaw,b=pitch+[0,.92,.36][next];
    const co=cos(a),si=sin(a),ct=cos(b),st=sin(b),k=next*3;
    const palette=lightMode?['#ed369f','#9334ff','#4036ec','#0c74ff','#02b4ea']:['#789aff','#516aff','#418dff','#42bdff','#6ae7ff'];
    for(let i=0;i<data.length;i+=13){
      const x=data[i+k],y=data[i+k+1],z=data[i+k+2];
      const xx=x*co+(next===1?y:z)*si,zz=(next===1?y:z)*co-x*si;
      const yy=(next===1?zz:y)*ct-(next===1?z:zz)*st;
      let px=cx+r*(xx*.92+yy*.39),py=cy+r*(yy*.92-xx*.39);
      const dx=px-mx,dy=py-my;
      const push=.9*Math.max(0,1-(dx*dx+dy*dy)/(r*r*.16));
      px+=dx*push;py+=dy*push;
      const s=data[i+9]*1.2;
      c.fillStyle=palette[Math.max(0,Math.min(4,Math.floor(2.5-(lightMode?xx:yy)*2+data[i+11]-.5)))];
      c.globalAlpha=Math.min(1,data[i+10]*(.85+.38*zz));c.fillRect(px,py,s,s);
      if(s>2){c.globalAlpha*=.06;c.fillRect(px-s,py-s,3*s,3*s)}
    }
  }
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    dpr=Math.min(devicePixelRatio,1.7,2280/width);
    canvas.width=width*dpr;canvas.height=height*dpr;
    const box=lens.getBoundingClientRect(), area=canvas.getBoundingClientRect();
    cx=box.left-area.left+box.width/2;cy=box.top-area.top+box.height/2;
    r=box.width*.467;
    if(!stars){
      stars=document.createElement('canvas');stars.className='stars';
      canvas.before(stars);
    }
    stars.width=canvas.width;stars.height=canvas.height;
    const ctx=stars.getContext('2d');ctx.scale(dpr,dpr);
    for(let i=0;i<width*height/810;i++){
      let x=random()*width,y=random()*height,s=.25+pow(random(),6)*1.12;
      ctx.globalAlpha=(.19+random()*.68)*(x<width*.45?.63:1);
      ctx.fillStyle=random()>.45?'#729fff':'#d7ebff';
      if(s>1.1){ctx.shadowColor='#389aff';ctx.shadowBlur=7}
      ctx.beginPath();ctx.arc(x,y,s,0,tau);ctx.fill();ctx.shadowBlur=0;
    }
    draw();
  }
  function draw(){
    const f=blend*blend*(3-2*blend);
    if(gl)renderGL(f);else render2D(f);
  }
  function animate(now){
    raf=0;
    if(!visible||document.hidden)return;
    const dt=Math.min(.055,(now-last)/1000);
    if(dt>=(gl&&!lite?.015:.03)){
      last=now;
      if(!paused)time+=dt;
      yaw+=(turn-yaw)*.105;pitch+=(tilt-pitch)*.105;
      blend=Math.min(1,blend+dt*.84);pulse+=dt;
      draw();
    }
    if(!paused||blend<1||Math.abs(turn-yaw)+Math.abs(tilt-pitch)>.003)start();
  }
  function start(){if(!raf)raf=requestAnimationFrame(animate)}
  canvas.onpointermove=e=>{
    if(paused||!e.isPrimary)return;
    const box=canvas.getBoundingClientRect();
    mx=e.clientX-box.left;my=e.clientY-box.top;
    if(drag){turn+=(mx-drag.x)*.008;tilt+=(my-drag.y)*.006;drag={x:mx,y:my}}
  };
  canvas.onpointerdown=e=>{
    if(paused||!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);canvas.onpointermove(e);
    drag={x:mx,y:my};pulse=0;
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null};
  canvas.onpointerleave=()=>{mx=my=-500;drag=null};
  buttons.forEach((button,i)=>button.onclick=()=>{
    if(next===i)return;
    hero.dataset.shape=i;
    prev=next; next=i;blend=paused?1:0;turn=tilt=0;
    if(paused)yaw=pitch=0;
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    draw();start();
  });
  function label(){
    const en=document.documentElement.lang==='en';
    pause.title=paused?(en?'Play':'播放动画'):(en?'Pause':'暂停动画');
    pause.setAttribute('aria-label',pause.title);
    pause.querySelector('svg').innerHTML=paused?'<path d="M6 4L20 12 6 20Z" fill="currentColor"/>':'<path d="M8 5v14M16 5v14" stroke-width="3"/>';
  }
  function setPaused(value){
    paused=value;drag=null;mx=my=-500;label();
    if(paused){blend=1;turn=yaw;tilt=pitch;pulse=2;draw()}
    else start();
  }
  pause.onclick=()=>setPaused(!paused);
  motion.onchange=e=>setPaused(e.matches);
  document.addEventListener('language',label);
  document.addEventListener('theme',()=>{configureTheme();draw()});
  document.addEventListener('visibilitychange',start);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)start()}).observe(canvas);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();visible=false});
  canvas.addEventListener('webglcontextrestored',()=>{setupGL();resize();visible=true;start()});
  build();if(gl)setupGL();
  label();resize();start();
  window.addEventListener('resize',resize);
})();
