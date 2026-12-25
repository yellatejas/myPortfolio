// Run with node tools/build.cjs from any directory.
const fs = require('node:fs');
const path = require('node:path');
global.Bank = require('../questions/source.js');
for (const level of ['easy','medium','hard']) {
  require('../questions/' + level + '.js');
  const questions = Bank.data[level];
  fs.writeFileSync(path.join(__dirname, '../questions', level + '.json'), JSON.stringify(questions,null,2)+'\n');
  console.log(level, questions.length);
}
