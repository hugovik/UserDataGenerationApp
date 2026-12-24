import { Faker, en, en_CA, en_US, en_GB, de, uk, base } from '@faker-js/faker';

export const LOCALES = {
  'en-CA': { label: 'Canada', locale: en_CA, country: 'Canada', regions: [['Calgary','Alberta','T2P'],['Edmonton','Alberta','T5J'],['Toronto','Ontario','M5V'],['Vancouver','British Columbia','V6B'],['Ottawa','Ontario','K1P'],['Halifax','Nova Scotia','B3J']] },
  'en-US': { label: 'United States', locale: en_US, country: 'United States', regions: [['Seattle','Washington','98101'],['Chicago','Illinois','60601'],['Austin','Texas','78701'],['Boston','Massachusetts','02108'],['Denver','Colorado','80202']] },
  'en-GB': { label: 'United Kingdom', locale: en_GB, country: 'United Kingdom', regions: [['London','England','SW1A'],['Edinburgh','Scotland','EH1'],['Cardiff','Wales','CF10'],['Belfast','Northern Ireland','BT1']] },
  'de-DE': { label: 'Germany', locale: de, country: 'Germany', regions: [['Berlin','Berlin','10115'],['München','Bayern','80331'],['Hamburg','Hamburg','20095'],['Köln','Nordrhein-Westfalen','50667']] },
  'uk-UA': { label: 'Ukraine', locale: uk, country: 'Ukraine', regions: [['Київ','Київ','01001'],['Львів','Львівська область','79000'],['Одеса','Одеська область','65000'],['Ужгород','Закарпатська область','88000']] },
};

export const FIELD_GROUPS = {
  'Personal': ['id','first_name','last_name','middle_name','gender','dob','age','bio','avatar'],
  'Contact': ['email','phone','address','city','state','zip_code','country'],
  'Professional': ['company','job_title','department','salary','job_area'],
  'Internet & tech': ['username','password','website','ip_address','user_agent','mac_address'],
  'Financial (test only)': ['credit_card_number','credit_card_cvv','bitcoin_address','bank_account','routing_number'],
  'Vehicle': ['vehicle','manufacturer','vin','license_plate','fuel','model','type'],
  'Other': ['color','time_zone','locale'],
  'Utility customer': ['customer_type','electricity_account','gas_account','service_status'],
};
export const ALL_FIELDS = Object.values(FIELD_GROUPS).flat();
export const PRESETS = {
  'Basic profile': ['id','first_name','last_name','email','phone'],
  'Full contact': ['id','first_name','last_name','email','phone','address','city','state','zip_code','country'],
  'Professional': ['id','first_name','last_name','email','company','job_title','department','salary'],
  'Canadian utility': ['id','customer_type','first_name','last_name','company','email','phone','address','city','state','zip_code','country','electricity_account','gas_account','service_status'],
};
export const CUSTOM_TYPES = ['text','integer','boolean','date','uuid','choice'];
const letters = 'ABCEGHJKLMNPRSTVWXYZ';
const pad = (v,n=6) => String(v).padStart(n,'0');
export const fieldLabel = field => ({dob:'Date of birth',zip_code:'Postal / ZIP code',ip_address:'IP address',mac_address:'MAC address',vin:'VIN',credit_card_cvv:'Credit card CVV',id:'ID'}[field] || field.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase()));
export function ageOn(dob, referenceDate) {
  const [y,m,d] = dob.split('-').map(Number);
  const [ry,rm,rd] = referenceDate.split('-').map(Number);
  return ry-y-Number(rm<m || (rm===m && rd<d));
}
function iso(date){ return date.toISOString().slice(0,10); }
function ascii(s){ return s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,''); }
function customValue(f, field, reference) {
  switch(field.type) {
    case 'integer': return f.number.int({min:Number(field.min ?? 0),max:Number(field.max ?? 100)});
    case 'boolean': return f.datatype.boolean();
    case 'date': return iso(f.date.between({from:'2000-01-01',to:reference+'T00:00:00Z'}));
    case 'uuid': return f.string.uuid();
    case 'choice': return f.helpers.arrayElement(field.options.split(',').map(v=>v.trim()).filter(Boolean));
    default: return f.lorem.words(3);
  }
}
export function validateConfig({count, fields, customFields=[], locale, referenceDate}) {
  if(!Number.isInteger(count)||count<1||count>10000) throw Error('Enter a whole record count from 1 to 10,000.');
  if(!fields.length&&!customFields.length) throw Error('Select at least one field.');
  if(!LOCALES[locale]) throw Error('Select a supported locale.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(referenceDate) || referenceDate<'2000-01-01' || Number.isNaN(Date.parse(referenceDate)) || iso(new Date(referenceDate))!==referenceDate) throw Error('Choose a valid reference date (2000 or later).');
  const names = new Set(fields);
  for(const field of customFields){
    if(!/^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(field.name)||names.has(field.name)||['__proto__','constructor','prototype'].includes(field.name)) throw Error('Custom field names must be unique and use letters, numbers or underscores, starting with a letter or underscore.');
    if(!CUSTOM_TYPES.includes(field.type)) throw Error('Choose a valid custom field type.');
    if(field.type==='integer'&&(!Number.isSafeInteger(Number(field.min))||!Number.isSafeInteger(Number(field.max))||Number(field.min)>Number(field.max))) throw Error('Enter a valid integer range for '+field.name+'.');
    if(field.type==='choice'&&!field.options?.split(',').some(v=>v.trim())) throw Error('Enter at least one choice for '+field.name+'.');
    names.add(field.name);
  }
}
export function generateDataset(config) {
  validateConfig(config);
  const {count, fields, customFields=[], locale, seed='', referenceDate, edgeCases=false, albertaOnly=false}=config;
  const profile=LOCALES[locale];
  const f=new Faker({locale:[profile.locale,en,base]});
  if(String(seed).trim()) {
    const hash=Array.from(String(seed)).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
    f.seed(hash);
  }
  const records=[];
  const regions=albertaOnly&&locale==='en-CA'?profile.regions.filter(r=>r[1]==='Alberta'):profile.regions;
  const needed=new Set(fields);
  for(let i=0;i<count;i++){
    const sex=f.person.sexType();
    const first=f.person.firstName(sex), last=f.person.lastName();
    const [city,state,prefix]=f.helpers.arrayElement(regions);
    const dob=iso(f.date.birthdate({min:18,max:80,mode:'age',refDate:referenceDate+'T00:00:00Z'}));
    const stem=[ascii(first),ascii(last)].filter(Boolean).join('.')||'user';
    const handle=stem+'.'+(i+1);
    const areaCode=({'Calgary':'403','Edmonton':'780','Toronto':'416','Vancouver':'604','Ottawa':'613','Halifax':'902','Seattle':'206','Chicago':'312','Austin':'512','Boston':'617','Denver':'303'})[city];
    const postal=locale==='en-CA' ? prefix+' '+f.number.int({min:0,max:9})+f.helpers.arrayElement([...letters])+f.number.int({min:0,max:9}) : locale==='en-GB'?prefix+' '+f.number.int({min:0,max:9})+f.string.alpha({length:2,casing:'upper'}):prefix;
    const customer=f.helpers.arrayElement(['Residential','Commercial']);
    const manufacturer=f.vehicle.manufacturer(), model=f.vehicle.model();
    const values={
      id:i+1,first_name:first,last_name:last,middle_name:()=>f.person.middleName(sex),gender:sex,dob,age:ageOn(dob,referenceDate),
      bio:()=>f.person.bio(),avatar:'',email:handle+'@example.com',phone:()=>locale==='en-CA'||locale==='en-US'?areaCode+'-555-01'+pad(i%100,2):f.phone.number(),
      address:()=>f.location.streetAddress(),city,state,zip_code:postal,country:profile.country,
      company:()=>customer==='Residential'&&needed.has('customer_type')?'':f.company.name(),job_title:()=>f.person.jobTitle(),department:()=>f.commerce.department(),salary:()=>f.number.int({min:30000,max:150000}),job_area:()=>f.person.jobArea(),
      username:handle,password:()=>f.internet.password(),website:'https://example.com',ip_address:'192.0.2.'+(i%254+1),user_agent:()=>f.internet.userAgent(),mac_address:()=>f.internet.mac(),
      credit_card_number:'4111111111111111',credit_card_cvv:'000',bitcoin_address:'TEST-BTC-'+pad(i+1),bank_account:'TEST-BANK-'+pad(i+1),routing_number:'000000000',
      vehicle:manufacturer+' '+model,manufacturer,model,vin:()=>f.vehicle.vin(),license_plate:()=>f.vehicle.vrm(),fuel:()=>f.vehicle.fuel(),type:()=>f.vehicle.type(),
      color:()=>f.color.human(),time_zone:()=>locale==='en-CA'?({'Alberta':'America/Edmonton','British Columbia':'America/Vancouver','Ontario':'America/Toronto','Nova Scotia':'America/Halifax'}[state]):locale==='en-US'?({'Washington':'America/Los_Angeles','Illinois':'America/Chicago','Texas':'America/Chicago','Massachusetts':'America/New_York','Colorado':'America/Denver'}[state]):({'en-GB':'Europe/London','de-DE':'Europe/Berlin','uk-UA':'Europe/Kyiv'}[locale]),locale,
      customer_type:customer,electricity_account:'TEST-EL-'+pad(i+1),gas_account:'TEST-NG-'+pad(i+1),service_status:()=>f.helpers.arrayElement(['Active','Pending','Inactive'])
    };
    const row=Object.fromEntries(fields.map(name=>[name,typeof values[name]==='function'?values[name]():values[name]]));
    if(needed.has('avatar')) row.avatar='https://example.com/avatars/'+(i+1)+'.png';
    for(const field of customFields) row[field.name]=customValue(f,field,referenceDate);
    if(edgeCases){
      if(i%10===1&&needed.has('first_name'))row.first_name='Zoë';
      if(i%10===2&&needed.has('bio'))row.bio='Unicode: Україна • & < > "';
      if(i%10===3&&needed.has('middle_name'))row.middle_name='';
      if(i%10===4&&needed.has('address'))row.address='Long address '.repeat(18).trim();
    }
    records.push(row);
  }
  return records;
}
