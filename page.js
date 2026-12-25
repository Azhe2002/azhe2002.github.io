(() => {
  const $=selector=>document.querySelector(selector);
  const projects=[
    ['AI_face_Discriminator','AI 生成人脸检测','Detecting AI-generated faces',
      '用 GAN 图像训练，再用扩散模型生成的人脸测试。对比 XGBoost 和卷积神经网络能否识别新的合成痕迹。',
      'I trained detectors on GAN images and tested them on diffusion-generated faces to compare how handcrafted features and CNNs generalize.','XGBoost  /  CNN  /  GAN'],
    ['rk3588-vlm','RK3588 工业视觉检测','Industrial inspection on RK3588',
      '让视觉语言模型在开发板上持续检查相机画面。从采集到推理，图像全程留在内存中。',
      'A camera feeds frames directly to a resident vision-language model on the RK3588. The pipeline keeps the images in memory throughout inspection.','C  /  V4L2  /  llama.cpp'],
    ['ShowPly','三维点云查看器','3D point cloud viewer',
      '用 Unity 按深度显示 DAT 和 PLY 点云。旋转、平移和缩放视角，检查物体轮廓和深度缺失的位置。',
      'Explore DAT and PLY point clouds shaded by depth. Orbit, pan and zoom to inspect object contours and find gaps in the depth data.','Unity  /  C#  /  URP'],
    ['Agent','美食小助手 Agent','Food assistant agent',
      '同一个美食助手，三种实现方式。对照 Python、LangGraph 和 TypeScript 版本，看看智能体如何调用工具。',
      'Three implementations of one food assistant in Python, LangGraph and TypeScript. A local test interface shows retrieval and tool calls in the Python version.','Python  /  LangGraph  /  TypeScript']
  ];
  const cards=projects.map(([repo],i)=>{
    const link=document.createElement('a');
    link.className='project';link.href='https://github.com/Azhe2002/'+repo;link.target='_blank';link.rel='noopener';
    link.innerHTML='<canvas width="1200" height="500" aria-hidden="true"></canvas><div><h3></h3><p></p><span class="repo"><svg><use href="#github"/></svg><span data-en="View on GitHub">查看源码</span></span></div>';
    link.title=projects[i][5];
    $('#works').append(link);
    return link;
  });
  const translations=[...document.querySelectorAll('[data-en]')].map(el=>[el,el.textContent]);
  const labels=[...document.querySelectorAll('[data-en-label]')].map(el=>[el,el.ariaLabel||el.getAttribute('aria-label')]);
  let en=false;
  const root=document.documentElement;
  const theme=$('#theme');
  function themeLabel(){
    const dark=root.dataset.theme==='dark';
    const label=dark?(en?'Switch to light mode':'切换到浅色模式'):(en?'Switch to dark mode':'切换到深色模式');
    theme.title=label;
    theme.setAttribute('aria-label',label);
    $('meta[name="theme-color"]').content=dark?'#070912':'#f5f6fa';
  }
  theme.onclick=()=>{
    root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
    try{localStorage.setItem('azhe-theme',root.dataset.theme)} catch {}
    themeLabel();
    document.dispatchEvent(new Event('theme'));
  };
  function translate(){
    document.documentElement.lang=en?'en':'zh-CN';
    document.title=en?'Azhe | Computer Vision & AI':'Azhe · 阿哲 | 个人主页';
    $('#locale span').textContent=en?'中':'EN';
    $('#locale').setAttribute('aria-label',en?'切换到中文':'Switch to English');
    themeLabel();
    $('.forms').setAttribute('aria-label',en?'Particle shapes':'粒子形态');
    translations.forEach(([el,zh])=>el.textContent=en?el.dataset.en:zh);
    labels.forEach(([el,zh])=>el.setAttribute('aria-label',el.title=en?el.dataset.enLabel:zh));
    cards.forEach((link,i)=>{
      link.querySelector('h3').textContent=projects[i][en?2:1];
      link.querySelector('p').textContent=projects[i][en?4:3];
    });
    document.dispatchEvent(new Event('language'));
  }
  $('#locale').onclick=()=>{en=!en;translate()};
  translate();
  const clock=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'Asia/Shanghai'});
  function tick(){$('time').textContent=clock.format(new Date())+' UTC+8'}
  tick();setInterval(tick,1000);
  const nav=[...document.querySelectorAll('nav a')];
  function scroll(){
    const end=scrollY+innerHeight>=document.documentElement.scrollHeight-3;
    const active=end||$('#about').getBoundingClientRect().top<innerHeight*.42?2:
      $('#projects').getBoundingClientRect().top<innerHeight*.42?1:0;
    nav.forEach((a,i)=>i===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  }
  addEventListener('scroll',scroll,{passive:true});addEventListener('resize',scroll);scroll();

  // Draw project covers locally, without fetching external art or fonts.
  function cover(canvas,id){
    const c=canvas.getContext('2d'),{sin,cos,PI,random}=Math;
    const tau=2*PI;
    c.translate(600,250);
    const ink=['#2545be','#8584ff','#47ebdf','#622adc'][id];
    function path(points,color,width=1){
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();
      points.forEach(([x,y])=>c.lineTo(x,y));c.stroke();
    }
    function dot(x,y,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    }
    const pale=id===0||id===3;
    const g=c.createRadialGradient(0,0,0,0,0,650);
    g.addColorStop(0,pale?'#fbfdff':ink+'36');
    g.addColorStop(1,pale?(id===0?'#c3d6f3':'#ded2f4'):'#040919');
    c.fillStyle=g;c.fillRect(-600,-250,1200,500);
    c.globalCompositeOperation=pale?'source-over':'lighter';
    if(pale){
      for(let i=-600;i<=600;i+=60){
        path([[i,-250],[i,250]],'#5066a814');
        path([[-600,i],[600,i]],'#5066a814');
      }
    }
    for(let i=0;i<650;i++)dot(random()*1200-600,random()*500-250,random()*1.7,ink+'88');
    if(id===0){
      // Radial iris fibres and optical reticle.
      for(let i=0;i<3000;i++){
        const a=random()*tau,l=72+random()*55,r=l+random()*89;
        path([[cos(a)*l,sin(a)*l],[cos(a+.045)*r,sin(a+.045)*r]],'hsla('+(218+55*cos(a))+',95%,48%,.32)',random()*2.2);
      }
      for(const radius of [69,82,188,198,222]){
        c.setLineDash(radius===222?[2,7]:[]);c.beginPath();c.arc(0,0,radius,0,tau);c.strokeStyle=ink+'9a';c.stroke();
      }
      c.setLineDash([]);
      for(let i=-1;i<=1;i+=2){
        for(let j=0;j<20;j++){
          c.beginPath();c.moveTo(-438,0);c.quadraticCurveTo(0,i*(348+j*5),438,0);c.strokeStyle=ink+'33';c.stroke();
        }
        path([[255*i,0],[500*i,0]],ink+'88');
      }
      const lens=c.createRadialGradient(-23,-40,3,0,0,70);
      lens.addColorStop(0,'#6294ff');lens.addColorStop(.6,'#163dc1');lens.addColorStop(1,'#061463');
      dot(0,0,67,lens);dot(-22,-28,13,'#ffffffae');dot(-2,-18,4,'#fff');
    }else if(id===1){
      c.scale(1,.58);c.rotate(-PI/4);
      for(let i=0;i<4;i++){
        for(let k=-7;k<=7;k++){
          const x=k*20,y=200+random()*190;
          path([[x,185],[x,y],[x*2.5,y+Math.abs(x*1.5)],[x*2.5,950]],ink+'8d',2);
          dot(x,y,4,ink);dot(x*2.5,y+Math.abs(x*1.5)+random()*240,5,ink);
        }
        c.rotate(PI/2);
      }
      for(let s=124;s<194;s+=5){
        c.strokeStyle=ink+(s%20===4?'cc':'24');c.lineWidth=2;c.strokeRect(-s,-s,2*s,2*s);
      }
      c.font='bold 54px Consolas,monospace';c.fillStyle='#e3f3ff';c.textAlign='center';c.fillText('RK3588',0,19);
    }else if(id===2){
      for(let z=-95;z<100;z++){
        for(let i=-130;i<130;i++){
          const x=i*5,y=z*2.1+48*cos(i*.034+z*.03)+95*sin(i*.025-z*.042)+38*cos(i*.053+z*.059);
          dot(x+z*.6,y+40,1.1+sin(i*.042+z*.08)*.68,ink+'91');
        }
      }
    }else{
      for(let i=0;i<110;i++){
        const p=[];
        for(let j=0;j<=180;j++){
          const a=j*tau/180,b=i*.012,r=146+41*cos(a*3+b*4)+24*sin(6*a+b*2);
          p.push([r*cos(a)*1.23,r*sin(a)]);
        }
        path(p,i%9?'hsla('+(182+i*1.45)+',92%,48%,.55)':'#fff',2.4);
      }
      for(let j=-1;j<=1;j++)dot(24*j,0,8,ink);
    }
  }
  cards.forEach((card,i)=>cover(card.querySelector('canvas'),i));
})();
