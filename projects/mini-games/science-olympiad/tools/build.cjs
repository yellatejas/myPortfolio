const path=require('node:path');
const fs=require('node:fs');
global.Science=require('../science');
global.Bank=require('../questions/source');
for(const name of ['plates','instruments','charts','field'])require('../questions/'+name);
if(require.main===module){
  for(const [level,list] of Object.entries(Bank.data)){
    console.log(level,list.length,new Set(list.map(p=>p.question)).size,'distinct prompts');
    for(const p of list){
      if(!p.application||!p.fact||p.hints.some(h=>!h)||p.solution.some(s=>!s)||/undefined|NaN/.test(JSON.stringify(p)))throw Error(p.id);
    }
    fs.writeFileSync(path.join(__dirname,'../questions',level+'.json'),JSON.stringify(list,null,2)+'\n');
  }
}
module.exports=Bank;
