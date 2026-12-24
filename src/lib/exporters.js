import { zipSync, strToU8 } from 'fflate';
// eslint-disable-next-line no-control-regex -- XML 1.0 excludes these characters.
const escapeXml = v => String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const csvCell = value => {
  let text=String(value??'');
  if(typeof value==='string'&&/^[\s]*[=+\-@\t\r]/.test(text)) text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
};
const headers = rows => Object.keys(rows[0]||{});
export const toCSV = rows => {const keys=headers(rows);return [keys.map(csvCell).join(','),...rows.map(row=>keys.map(key=>csvCell(row[key])).join(','))].join('\r\n');};
export const toXML = rows => '<?xml version="1.0" encoding="UTF-8"?>\n<users>\n'+rows.map((row,i)=>'  <user id="'+(i+1)+'">\n'+Object.entries(row).map(([k,v])=>'    <'+k+'>'+escapeXml(v)+'</'+k+'>').join('\n')+'\n  </user>').join('\n')+'\n</users>';
export function toSQL(rows,table='mock_users',dialect='sqlite'){
  if(!rows.length)return '';
  if(!/^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(table))throw Error('Use a simple SQL table name.');
  const quote = s=>dialect==='mysql'?'\x60'+s+'\x60':dialect==='sqlserver'?'['+s+']':'"'+s+'"';
  const keys=headers(rows);
  const types=key=>{
    const value=rows.find(row=>row[key]!=null)?.[key];
    if(typeof value==='number')return 'BIGINT';
    if(typeof value==='boolean')return dialect==='sqlserver'?'BIT':dialect==='sqlite'?'INTEGER':'BOOLEAN';
    if(key==='dob')return 'DATE';
    return dialect==='sqlserver'?'NVARCHAR(MAX)':'TEXT';
  };
  const val=v=>{
    if(v==null)return 'NULL';
    if(typeof v==='number')return String(v);
    if(typeof v==='boolean')return ['sqlite','sqlserver'].includes(dialect)?String(Number(v)):v?'TRUE':'FALSE';
    let s=String(v).replace(/'/g,"''");if(dialect==='mysql')s=s.replace(/\\/g,'\\\\');
    return (dialect==='sqlserver'?'N':'')+"'"+s+"'";
  };
  return 'CREATE TABLE '+quote(table)+' (\n  '+keys.map(k=>quote(k)+' '+types(k)).join(',\n  ')+'\n);\n\n'+rows.map(row=>'INSERT INTO '+quote(table)+' ('+keys.map(quote).join(', ')+') VALUES ('+keys.map(k=>val(row[k])).join(', ')+');').join('\n');
}
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const sheetNs='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const relNs='http://schemas.openxmlformats.org/package/2006/relationships';
const officeRel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
function colName(n){let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;}
export function toXLSX(rows){
  const keys=headers(rows);
  const table=[keys,...rows.map(row=>keys.map(k=>row[k]))];
  const sheet=XML+'<worksheet xmlns="'+sheetNs+'"><sheetData>'+table.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((v,c)=>{
    const ref=colName(c)+(r+1);
    if(typeof v==='number')return '<c r="'+ref+'"><v>'+v+'</v></c>';
    if(typeof v==='boolean')return '<c r="'+ref+'" t="b"><v>'+Number(v)+'</v></c>';
    return '<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+escapeXml(v)+'</t></is></c>';
  }).join('')+'</row>').join('')+'</sheetData></worksheet>';
  const files={
    '[Content_Types].xml':XML+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels':XML+'<Relationships xmlns="'+relNs+'"><Relationship Id="rId1" Type="'+officeRel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':XML+'<workbook xmlns="'+sheetNs+'" xmlns:r="'+officeRel+'"><sheets><sheet name="Users" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':XML+'<Relationships xmlns="'+relNs+'"><Relationship Id="rId1" Type="'+officeRel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml':sheet
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([name,body])=>[name,strToU8(body)])));
}
export function exportDataset(rows,format,options={}){
  const formats={
    json:()=>[JSON.stringify(rows,null,2),'json','application/json'],
    csv:()=>['\uFEFF'+toCSV(rows),'csv','text/csv;charset=utf-8'],
    sql:()=>[toSQL(rows,options.table,options.dialect),'sql','application/sql'],
    firebase:()=>[JSON.stringify({users:Object.fromEntries(rows.map((row,i)=>['user_'+(i+1),row]))},null,2),'json','application/json'],
    xml:()=>[toXML(rows),'xml','application/xml'],
    xlsx:()=>[toXLSX(rows),'xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
  };
  const [content,extension,mime]=formats[format]();
  return {content,extension,mime};
}
