// Pixel budgets for the road surface. HTML and the map keep their own resolution.
// Settings are ordered from least to most expensive, so adaptive changes can only
// reduce the load during a session.
const RenderBudget = (() => {
  const tiers = [
    {name:'Battery saver', fps:20, pixels:640*360},
    {name:'Eco', fps:30, pixels:960*540},
    {name:'Smooth', fps:60, pixels:1280*720}
  ];
  // Protect the input cadence in Lite. Reduce resolution first. Only cap
  // the simulation display at 30 when the smaller canvas also falls behind.
  const lite=[
    {name:'Lite',fps:30,pixels:640*360},
    {name:'Lite',fps:60,pixels:704*396},
    {name:'Lite',fps:60,pixels:960*540}
  ];
  class Budget {
    constructor(mode){this.set(mode)}
    set(mode){
      this.measured=0;this.longest=0;
      this.levels=mode==='Lite'?lite:tiers;
      this.tier=mode==='Lite'?2:tiers.findIndex(t=>t.name===mode);
      if(this.tier<0)this.tier=1;
      this.restart();
    }
    get preset(){return this.levels[this.tier]}
    restart(){this.remainder=0;this.next=0;this.count=0;this.since=null;this.peak=0;this.previous=null}
    size(width,height){
      const w=Math.max(1,width),h=Math.max(1,height);
      const scale=Math.min(1,Math.sqrt(this.preset.pixels/(w*h)),1600/w,1200/h);
      return [Math.max(1,Math.floor(w*scale)),Math.max(1,Math.floor(h*scale))];
    }
    due(now,showroom=false){
      const interval=1000/(showroom?Math.min(24,this.preset.fps):this.preset.fps);
      // A slightly early display callback is still the only chance to draw
      // that refresh. Keep the phase across small variations in vsync.
      const tolerance=Math.min(4.5,interval*.27);
      if(now<this.next-tolerance)return false;
      const late=now-this.next;
      this.next=(this.next&&late<interval-tolerance?this.next:now)+interval;
      return true;
    }
    delta(seconds){
      // Spread minor timestamp jitter across frames. Never try to render
      // a long suspension as one sudden leap down the road.
      const step=1/this.preset.fps;
      const dt=Math.min(.05,Math.max(0,seconds))+this.remainder;
      if(Math.abs(dt-step)<step*.45){
        this.remainder=(dt-step)*.72;
        return dt-this.remainder;
      }
      this.remainder=0;
      return Math.max(0,Math.min(.05,dt));
    }
    sample(now){
      if(this.since===null){this.previous=this.since=now;return false}
      this.peak=Math.max(this.peak,now-this.previous);
      this.previous=now;
      this.count++;
      const elapsed=now-this.since;
      if(elapsed<2000)return false;
      this.measured=Math.round(this.count*1000/elapsed);
      this.longest=Math.round(this.peak);this.peak=0;
      const threshold=this.levels===lite&&this.tier===1?35:this.preset.fps*.78;
      const slow=this.tier>0&&this.count*1000<elapsed*threshold;
      this.since=now;this.count=0;
      if(slow){this.tier--;this.restart()}
      return slow;
    }
  }
  return {Budget,tiers};
})();
if(typeof module!=='undefined')module.exports=RenderBudget;
