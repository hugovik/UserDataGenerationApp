import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_FIELDS, LOCALES, PRESETS, ageOn, generateDataset } from '../src/lib/generator.js';
import { toCSV, toXML, toSQL, toXLSX, exportDataset } from '../src/lib/exporters.js';
import { unzipSync, strFromU8 } from 'fflate';
const config = {count:100,fields:ALL_FIELDS,seed:'test',locale:'en-CA',referenceDate:'2026-12-24'};
test('all fields generate in every locale, geography and ages agree',()=>{
  for(const locale of Object.keys(LOCALES)){
    const rows=generateDataset({...config,locale});
    assert.equal(rows.length,100);
    for(const row of rows){
      assert.equal(Object.keys(row).length,ALL_FIELDS.length);
      assert(Object.values(row).every(v=>v!==undefined));
      assert.equal(ageOn(row.dob,config.referenceDate),row.age);
      assert(row.age>=18&&row.age<=80);
      assert(LOCALES[locale].regions.some(([city,state,prefix])=>row.city===city&&row.state===state&&row.zip_code.startsWith(prefix)));
      assert(row.email.endsWith('@example.com'));
    }
    assert.equal(new Set(rows.map(row=>row.email)).size,100);
  }
});
test('seed and reference date reproduce results',()=>{assert.deepEqual(generateDataset(config),generateDataset(config));});
test('utility preset restricts geography to Alberta',()=>{
  const rows=generateDataset({...config,fields:PRESETS['Canadian utility'],albertaOnly:true});
  assert(rows.every(r=>r.state==='Alberta'&&r.electricity_account.startsWith('TEST-EL-')));
});
test('fields work without names or DOB selected',()=>{const rows=generateDataset({...config,fields:['email','age','ip_address','locale']});assert(rows.every(r=>r.email&&r.age&&r.ip_address&&r.locale));});
test('custom fields, edge cases, bounds and validation',()=>{
  const rows=generateDataset({...config,fields:['bio'],edgeCases:true,customFields:[{name:'quantity',type:'integer',min:0,max:0},{name:'flag',type:'boolean'},{name:'plan',type:'choice',options:'A,B'}]});
  assert(rows.every(r=>r.quantity===0&&typeof r.flag==='boolean'&&['A','B'].includes(r.plan)));
  assert(rows[2].bio.includes('Україна'));
  assert.throws(()=>generateDataset({...config,count:10001}));
  assert.throws(()=>generateDataset({...config,fields:[]}));
  assert.throws(()=>generateDataset({...config,customFields:[{name:'age',type:'text'}]}));
});
test('export escapes XML, SQL, CSV and preserves zero / false',()=>{
  const rows=[{name:"O'Reilly & <test>",age:0,active:false,formula:'=1+1'}];
  assert(toCSV(rows).includes('"0","false","\'=1+1"'));
  assert(toXML(rows).includes('O&apos;Reilly &amp; &lt;test&gt;'));
  for(const dialect of ['mysql','postgresql','sqlite','sqlserver'])assert(toSQL(rows,'mock_users',dialect).includes("O''Reilly"));
  assert.throws(()=>toSQL(rows,'bad;table'));
  assert.equal(JSON.parse(exportDataset(rows,'firebase').content).users.user_1.age,0);
});
test('XLSX is a real ZIP workbook with escaped text and typed cells',()=>{
  const files=unzipSync(toXLSX([{id:1,name:'A & <B>',flag:false}]));
  assert(files['[Content_Types].xml']);
  const sheet=strFromU8(files['xl/worksheets/sheet1.xml']);
  assert(sheet.includes('A &amp; &lt;B&gt;'));
  assert(sheet.includes('<c r="A2"><v>1</v></c>'));
  assert(sheet.includes('t="b"><v>0</v>'));
});
