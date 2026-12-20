const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

test('Marketplace icon stays within the 1024 KB upload limit',()=>{
  const icon=path.join(__dirname,'..',require('../package.json').icon);
  assert.ok(fs.statSync(icon).size<=1024*1024);
});
