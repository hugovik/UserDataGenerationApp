import { useState } from 'react';
import { Database, Github, Moon, Sun, Download, Copy, Plus, Trash2, ChevronLeft, ChevronRight, Settings2, Play, CheckCircle2, Search } from 'lucide-react';
import { ALL_FIELDS, FIELD_GROUPS, PRESETS, LOCALES, CUSTOM_TYPES, fieldLabel, generateDataset } from '../lib/generator';
import { exportDataset } from '../lib/exporters';

const FORMATS = {json:'JSON',csv:'CSV',sql:'SQL',xlsx:'Excel (.xlsx)',xml:'XML',firebase:'Firebase JSON'};
const STORAGE='mockdata-studio.templates.v2';
const PAGE_SIZE=15;
const today=()=>new Date().toISOString().slice(0,10);
const defaults=()=>({count:'100',locale:'en-CA',fields:[...PRESETS['Basic profile']],customFields:[],seed:'',referenceDate:today(),edgeCases:false,albertaOnly:false});
function readTemplates(){try{return JSON.parse(localStorage.getItem(STORAGE)||'{}');}catch{return {};}}
function download(content, extension, mime){
  const url=URL.createObjectURL(new Blob([content],{type:mime}));
  const a=document.createElement('a');a.href=url;a.download='mock-users.'+extension;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function DataGenerator(){
  const [config,setConfig]=useState(defaults);
  const [templates,setTemplates]=useState(readTemplates);
  const [templateName,setTemplateName]=useState('');
  const [savedName,setSavedName]=useState('');
  const [preset,setPreset]=useState('Basic profile');
  const [format,setFormat]=useState('json');
  const [dialect,setDialect]=useState('sqlite');
  const [tableName,setTableName]=useState('mock_users');
  const [rows,setRows]=useState([]);
  const [snapshot,setSnapshot]=useState('');
  const [page,setPage]=useState(0);
  const [view,setView]=useState('table');
  const [dark,setDark]=useState(false);
  const [search,setSearch]=useState('');
  const [error,setError]=useState('');
  const [status,setStatus]=useState('');
  const patch=update=>{setConfig(c=>({...c,...update}));setPreset('');setError('');setStatus('');};
  const updateField=(name,checked)=>patch({fields:checked?[...config.fields,name]:config.fields.filter(v=>v!==name)});
  const changeGroup=(group,checked)=>patch({fields:checked?[...new Set([...config.fields,...group])]:config.fields.filter(v=>!group.includes(v))});
  const choosePreset=name=>{
    const utility=name==='Canadian utility';
    setConfig(c=>({...c,fields:[...PRESETS[name]],customFields:[],albertaOnly:utility,locale:utility?'en-CA':c.locale}));
    setPreset(name);setError('');setStatus('');
  };
  function generate(){
    try{
      const seed=config.seed.trim()||String(window.crypto?.getRandomValues ? window.crypto.getRandomValues(new Uint32Array(1))[0] : Math.floor(Math.random()*4294967296));
      const effective={...config,seed,count:Number(config.count)};
      setRows(generateDataset(effective));setSnapshot(JSON.stringify(effective));
      setConfig(c=>({...c,seed}));setError('');setStatus('Dataset generated.');setPage(0);
    }catch(e){setError(e.message);setStatus('');}
  }
  const isStale=rows.length>0&&JSON.stringify({...config,count:Number(config.count)})!==snapshot;
  function output(save){
    try{
      const result=exportDataset(rows,format,{table:tableName,dialect});
      if(save){download(result.content,result.extension,result.mime);setStatus('Export prepared.');}
      return result;
    }catch(e){setError(e.message);return null;}
  }
  async function copy(){
    const out=output(false);if(!out)return;
    if(typeof out.content!=='string'){setError('Download the Excel file instead.');return;}
    try{await navigator.clipboard.writeText(out.content);setStatus('Copied to clipboard.');}
    catch{setError('Clipboard access was unavailable. Download your file instead.');}
  }
  const addField=()=>patch({customFields:[...config.customFields,{name:'custom_'+(config.customFields.length+1),type:'text',min:0,max:100,options:'A, B, C'}]});
  const editField=(i,update)=>patch({customFields:config.customFields.map((f,j)=>j===i?{...f,...update}:f)});
  const removeField=i=>patch({customFields:config.customFields.filter((_,j)=>i!==j)});
  function persist(next){try{localStorage.setItem(STORAGE,JSON.stringify(next));setTemplates(next);return true;}catch{setError('Browser storage is unavailable.');return false;}}
  function saveTemplate(){
    const name=templateName.trim();
    if(!name){setError('Enter a template name.');return;}
    if(persist({...templates,[name]:config})){setSavedName(name);setTemplateName('');setStatus('Template saved in this browser.');}
  }
  const keys=Object.keys(rows[0]||{});
  const pageRows=rows.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);
  const pages=Math.max(1,Math.ceil(rows.length/PAGE_SIZE));
  let codePreview='';
  if(rows.length&&view==='code'){
    try { const preview=exportDataset(rows.slice(0,10),format==='xlsx'?'json':format,{table:tableName,dialect});codePreview=String(preview.content); }
    catch(e){codePreview=e.message;}
  }
  return <div className={'studio '+(dark?'dark':'')}>
    <header className="topbar"><div className="brand"><span className="brand-icon"><Database size={23}/></span><div><strong>MockData Studio</strong><small>Mock user data generator</small></div></div><div className="top-actions"><a href="https://github.com/hugovik/UserDataGenerationApp" target="_blank" rel="noreferrer" className="icon-button" aria-label="Source on GitHub"><Github size={19}/></a><button className="icon-button" aria-label={dark?'Light mode':'Dark mode'} onClick={()=>setDark(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button></div></header>
    <main className="workspace">
      <section className="intro"><div><h1>Generate test data</h1><p>Build realistic, synthetic datasets for your software. All generation runs in your browser.</p></div><span className="local"><span/> Local processing</span></section>
      <div className="layout">
        <aside className="panel settings">
          <h2><Settings2 size={18}/> Dataset settings</h2>
          <div className="setting-grid"><label>Records<input type="number" min="1" max="10000" value={config.count} onChange={e=>patch({count:e.target.value})}/></label><label>Locale<select value={config.locale} onChange={e=>patch({locale:e.target.value,albertaOnly:false})}>{Object.entries(LOCALES).map(([key,v])=><option key={key} value={key}>{v.label}</option>)}</select></label></div>
          {config.locale==='en-CA'&&<label className="check-row"><input type="checkbox" checked={config.albertaOnly} onChange={e=>patch({albertaOnly:e.target.checked})}/> Alberta only</label>}
          <div className="setting-grid"><label>Seed<input placeholder="Random" value={config.seed} onChange={e=>patch({seed:e.target.value})}/></label><label>Reference date<input type="date" min="2000-01-01" value={config.referenceDate} onChange={e=>patch({referenceDate:e.target.value})}/></label></div>
          <label className="check-row"><input type="checkbox" checked={config.edgeCases} onChange={e=>patch({edgeCases:e.target.checked})}/> Include edge cases</label>
          <div className="section-rule"/>
          <h3>Presets</h3><div className="presets">{Object.keys(PRESETS).map(name=><button key={name} className={'chip '+(preset===name?'selected':'')} onClick={()=>choosePreset(name)}>{name}</button>)}</div>
          <div className="section-rule"/>
          <div className="field-heading"><h3>Fields <span>{config.fields.length+config.customFields.length}</span></h3><div><button className="link-button" onClick={()=>patch({fields:[...ALL_FIELDS]})}>All</button><button className="link-button" onClick={()=>patch({fields:[]})}>Clear</button></div></div>
          <div className="search"><Search size={15}/><input aria-label="Search fields" placeholder="Find a field" value={search} onChange={e=>setSearch(e.target.value)}/></div>
          {Object.entries(FIELD_GROUPS).map(([group,fields])=>{
            const shown=fields.filter(f=>!search||group.toLowerCase().includes(search.toLowerCase())||fieldLabel(f).toLowerCase().includes(search.toLowerCase()));
            if(!shown.length)return null;
            const selected=fields.filter(f=>config.fields.includes(f)).length;
            return <details className="field-group" key={group} open={search?true:undefined}><summary>{group}<span>{selected}/{fields.length}</span></summary><div className="group-content"><label className="check-row all-check"><input type="checkbox" checked={selected===fields.length} onChange={e=>changeGroup(fields,e.target.checked)}/> Select all</label><div className="fields">{shown.map(f=><label key={f} className="check-row"><input type="checkbox" checked={config.fields.includes(f)} onChange={e=>updateField(f,e.target.checked)}/>{fieldLabel(f)}</label>)}</div></div></details>;
          })}
          <div className="custom-title"><h3>Custom fields</h3><button className="link-button" onClick={addField}><Plus size={14}/> Add</button></div>
          {config.customFields.map((f,i)=><div className="custom-field" key={i}><div className="setting-grid"><label>Name<input value={f.name} onChange={e=>editField(i,{name:e.target.value})}/></label><label>Type<select value={f.type} onChange={e=>editField(i,{type:e.target.value})}>{CUSTOM_TYPES.map(t=><option key={t}>{t}</option>)}</select></label></div>{f.type==='integer'&&<div className="setting-grid"><label>Min<input type="number" value={f.min} onChange={e=>editField(i,{min:e.target.value})}/></label><label>Max<input type="number" value={f.max} onChange={e=>editField(i,{max:e.target.value})}/></label></div>}{f.type==='choice'&&<label>Comma-separated choices<input value={f.options} onChange={e=>editField(i,{options:e.target.value})}/></label>}<button className="link-button delete" onClick={()=>removeField(i)}><Trash2 size={14}/> Remove</button></div>)}
          <div className="section-rule"/><h3>Saved templates</h3>
          <div className="inline"><input aria-label="Template name" placeholder="Template name" value={templateName} onChange={e=>setTemplateName(e.target.value)}/><button className="button secondary" onClick={saveTemplate}>Save</button></div>
          {Object.keys(templates).length>0&&<div className="inline"><select aria-label="Saved template" value={savedName} onChange={e=>{setSavedName(e.target.value);if(e.target.value){setConfig(templates[e.target.value]);setPreset('');}}}><option value="">Load template</option>{Object.keys(templates).map(n=><option key={n}>{n}</option>)}</select><button className="icon-button" disabled={!savedName} aria-label="Delete saved template" onClick={()=>{const next={...templates};delete next[savedName];if(persist(next))setSavedName('');}}><Trash2 size={16}/></button></div>}
          <button className="button primary generate" onClick={generate}><Play size={16} fill="currentColor"/> Generate dataset</button>
        </aside>
        <section className="results">
          <div className="metrics"><div className="panel metric"><small>Generated records</small><strong>{rows.length.toLocaleString()}</strong></div><div className="panel metric"><small>Selected fields</small><strong>{config.fields.length+config.customFields.length}</strong></div><div className="panel metric"><small>Locale</small><strong>{LOCALES[config.locale].label}</strong></div></div>
          <div className="panel result-panel"><div className="result-heading"><div><h2>Dataset preview</h2><p>{rows.length?rows.length.toLocaleString()+' records · '+keys.length+' fields':'Generate a dataset to preview your records.'}</p></div><div className="tabs"><button className={view==='table'?'active':''} onClick={()=>setView('table')}>Table</button><button className={view==='code'?'active':''} onClick={()=>setView('code')}>Code</button></div></div>
          {isStale&&<div className="notice">Settings have changed. Generate again to update this dataset.</div>}
          {error&&<div className="error" role="alert">{error}</div>}
          {rows.length===0?<div className="empty"><span><Database size={38}/></span><h3>Your dataset starts here</h3><p>Choose a preset or fields and click Generate dataset.</p></div>:view==='table'?<><div className="table-scroll"><table><thead><tr>{keys.map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{pageRows.map((row,i)=><tr key={i}>{keys.map(k=><td key={k}>{String(row[k]??'')}</td>)}</tr>)}</tbody></table></div><div className="pagination"><span>{page*PAGE_SIZE+1}–{Math.min((page+1)*PAGE_SIZE,rows.length)} of {rows.length.toLocaleString()}</span><div><button className="icon-button" disabled={page===0} aria-label="Previous page" onClick={()=>setPage(p=>p-1)}><ChevronLeft size={18}/></button><span>{page+1} / {pages}</span><button className="icon-button" disabled={page+1>=pages} aria-label="Next page" onClick={()=>setPage(p=>p+1)}><ChevronRight size={18}/></button></div></div></>:<><pre className="code-preview">{codePreview}</pre><div className="pagination">First {Math.min(10,rows.length)} records · {format==='xlsx'?'JSON preview of spreadsheet data':FORMATS[format]}</div></>}
          </div>
          <div className="panel export-panel"><h2>Export dataset</h2><div className="export-controls"><label>Format<select value={format} onChange={e=>setFormat(e.target.value)}>{Object.entries(FORMATS).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>{format==='sql'&&<><label>SQL dialect<select value={dialect} onChange={e=>setDialect(e.target.value)}>{['sqlite','postgresql','mysql','sqlserver'].map(d=><option key={d} value={d}>{d}</option>)}</select></label><label>Table name<input value={tableName} onChange={e=>setTableName(e.target.value)}/></label></>}</div><div className="export-actions"><button className="button primary" disabled={!rows.length||isStale} onClick={()=>output(true)}><Download size={16}/> Download {FORMATS[format]}</button><button className="button secondary" disabled={!rows.length||isStale||format==='xlsx'} onClick={copy}><Copy size={16}/> Copy</button>{status&&<span className="status" role="status"><CheckCircle2 size={16}/>{status}</span>}</div></div>
          <p className="footnote">Synthetic data for testing only. Addresses are region-compatible mock values, not validated delivery addresses. Financial, utility and email identifiers are test placeholders.</p>
        </section>
      </div>
    </main>
  </div>;
}
