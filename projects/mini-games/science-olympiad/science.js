// Quantitative and qualitative rules used by both challenges and the free lab.
const Science=(()=>{
  const phases=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'];
  const rules={
    lever:(x,p)=>x*p.load,
    solar:(x,p)=>x*p.watts,
    rain:(x,p)=>x*p.hours,
    poles:x=>['Strong pull','Medium pull','Weak pull','Weak push','Medium push','Strong push'][x],
    phase:x=>phases[x],
    zoom:(x,p)=>x*p.eye,
    states:x=>x<0?'Solid':x<100?'Liquid':'Gas',
    rover:(x,p)=>x*p.speed,
    circuit:(x,p)=>x/p.resistance,
    water:x=>x*2,
    offspring:(x,p)=>x*p.ratio/4,
    orbit:x=>Math.sqrt(x**3),
    gear:(x,p)=>x*p.driver/p.driven,
    mirror:x=>x*2,
    seismic:(x,p)=>x*(1/p.s-1/p.p),
    wind:(x,p)=>p.base*x**3,
    drop:(x,p)=>p.g*x*x/2,
    gas:(x,p)=>p.constant/x,
    carbon:(x,p)=>p.rate*x-p.cost,
    decay:x=>100/(2**x),
    gravity:(x,p)=>p.g/x**2,
    induction:(x,p)=>p.volts*x/p.primary,
    acid:x=>14-x,
    motor:(x,p)=>x*p.eff/100,
  };
  const read=(v,x)=>{
    const result=rules[v.rule](Number(x),v.params);
    return typeof result==='number'?Math.round(result*10000)/10000:result;
  };
  const input=(v,x)=>v.params.labels?.[v.values.indexOf(Number(x))]||[x,v.unit].join(' ').trim();
  const format=(v,y)=>[y,v.outUnit].join(' ').trim();
  return {read,input,format,phases};
})();
if(typeof module!=='undefined')module.exports=Science;
