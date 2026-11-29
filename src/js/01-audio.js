/* ============================== AUDIO ============================== */
const AUD={ctx:null,thr:null,thrGain:null,muted:false,
  init(){ if(this.ctx) return; try{
    this.ctx=new (window.AudioContext||window.webkitAudioContext)();
    const len=this.ctx.sampleRate*1.2, buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate);
    const ch=buf.getChannelData(0); for(let i=0;i<len;i++) ch[i]=Math.random()*2-1;
    this.thr=this.ctx.createBufferSource(); this.thr.buffer=buf; this.thr.loop=true;
    const lp=this.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=320;
    this.thrGain=this.ctx.createGain(); this.thrGain.gain.value=0;
    this.thr.connect(lp); lp.connect(this.thrGain); this.thrGain.connect(this.ctx.destination);
    this.thr.start();
  }catch(e){} },
  thrust(on){ if(!this.ctx||this.muted&&on) return;
    if(this.thrGain) this.thrGain.gain.linearRampToValueAtTime(on&&!this.muted?0.16:0,this.ctx.currentTime+0.08);},
  blip(f,d,type,g){ if(!this.ctx||this.muted) return; try{
    const o=this.ctx.createOscillator(), gn=this.ctx.createGain();
    o.type=type||'sine'; o.frequency.value=f; gn.gain.value=g||0.08;
    gn.gain.exponentialRampToValueAtTime(0.0001,this.ctx.currentTime+(d||0.12));
    o.connect(gn); gn.connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime+(d||0.12));}catch(e){} },
  win(){ [523,659,784,1047].forEach((f,i)=>setTimeout(()=>this.blip(f,0.35,'triangle',0.1),i*130)); },
  fail(){ this.blip(180,0.5,'sawtooth',0.09); setTimeout(()=>this.blip(110,0.7,'sawtooth',0.09),180); },
  click(){ this.blip(700,0.05,'square',0.03); }
};

