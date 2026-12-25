// Stellarres LLC FZ customer onboarding and UAE e-Invoicing form (browser). Built into public/app.js by scripts/build.mjs.
// Rules for required fields match lib/schema.js, which the server uses to check every submission.
import { validate } from '../lib/schema.js';
import { phoneLengths, phoneProblem, keepsZero } from '../lib/phone.js';
import { SAMPLES } from './phone-samples.js';
import { COUNTRIES as DIALS } from './countries.js';

const $=s=>document.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const CDATA=[["Afghanistan","AF","93"],["Aland Islands","AX","358"],["Albania","AL","355"],["Algeria","DZ","213"],["American Samoa","AS","1"],["Andorra","AD","376"],["Angola","AO","244"],["Anguilla","AI","1"],["Antarctica","AQ","672"],["Antigua And Barbuda","AG","1"],["Argentina","AR","54"],["Armenia","AM","374"],["Aruba","AW","297"],["Australia","AU","61"],["Austria","AT","43"],["Azerbaijan","AZ","994"],["The Bahamas","BS","1"],["Bahrain","BH","973"],["Bangladesh","BD","880"],["Barbados","BB","1"],["Belarus","BY","375"],["Belgium","BE","32"],["Belize","BZ","501"],["Benin","BJ","229"],["Bermuda","BM","1"],["Bhutan","BT","975"],["Bolivia","BO","591"],["Bosnia and Herzegovina","BA","387"],["Botswana","BW","267"],["Bouvet Island","BV","47"],["Brazil","BR","55"],["British Indian Ocean Territory","IO","246"],["Brunei","BN","673"],["Bulgaria","BG","359"],["Burkina Faso","BF","226"],["Burundi","BI","257"],["Cambodia","KH","855"],["Cameroon","CM","237"],["Canada","CA","1"],["Cape Verde","CV","238"],["Cayman Islands","KY","1"],["Central African Republic","CF","236"],["Chad","TD","235"],["Chile","CL","56"],["China","CN","86"],["Christmas Island","CX","61"],["Cocos (Keeling) Islands","CC","61"],["Colombia","CO","57"],["Comoros","KM","269"],["Congo","CG","242"],["Democratic Republic of the Congo","CD","243"],["Cook Islands","CK","682"],["Costa Rica","CR","506"],["Cote D'Ivoire (Ivory Coast)","CI","225"],["Croatia","HR","385"],["Cuba","CU","53"],["Cyprus","CY","357"],["Czech Republic","CZ","420"],["Denmark","DK","45"],["Djibouti","DJ","253"],["Dominica","DM","1"],["Dominican Republic","DO","1"],["East Timor","TL","670"],["Ecuador","EC","593"],["Egypt","EG","20"],["El Salvador","SV","503"],["Equatorial Guinea","GQ","240"],["Eritrea","ER","291"],["Estonia","EE","372"],["Ethiopia","ET","251"],["Falkland Islands","FK","500"],["Faroe Islands","FO","298"],["Fiji Islands","FJ","679"],["Finland","FI","358"],["France","FR","33"],["French Guiana","GF","594"],["French Polynesia","PF","689"],["French Southern Territories","TF","262"],["Gabon","GA","241"],["The Gambia","GM","220"],["Georgia","GE","995"],["Germany","DE","49"],["Ghana","GH","233"],["Gibraltar","GI","350"],["Greece","GR","30"],["Greenland","GL","299"],["Grenada","GD","1"],["Guadeloupe","GP","590"],["Guam","GU","1"],["Guatemala","GT","502"],["Guernsey and Alderney","GG","44"],["Guinea","GN","224"],["Guinea-Bissau","GW","245"],["Guyana","GY","592"],["Haiti","HT","509"],["Heard Island and McDonald Islands","HM","672"],["Honduras","HN","504"],["Hong Kong S.A.R.","HK","852"],["Hungary","HU","36"],["Iceland","IS","354"],["India","IN","91"],["Indonesia","ID","62"],["Iran","IR","98"],["Iraq","IQ","964"],["Ireland","IE","353"],["Israel","IL","972"],["Italy","IT","39"],["Jamaica","JM","1"],["Japan","JP","81"],["Jersey","JE","44"],["Jordan","JO","962"],["Kazakhstan","KZ","7"],["Kenya","KE","254"],["Kiribati","KI","686"],["North Korea","KP","850"],["South Korea","KR","82"],["Kuwait","KW","965"],["Kyrgyzstan","KG","996"],["Laos","LA","856"],["Latvia","LV","371"],["Lebanon","LB","961"],["Lesotho","LS","266"],["Liberia","LR","231"],["Libya","LY","218"],["Liechtenstein","LI","423"],["Lithuania","LT","370"],["Luxembourg","LU","352"],["Macau S.A.R.","MO","853"],["Macedonia","MK","389"],["Madagascar","MG","261"],["Malawi","MW","265"],["Malaysia","MY","60"],["Maldives","MV","960"],["Mali","ML","223"],["Malta","MT","356"],["Man (Isle of)","IM","44"],["Marshall Islands","MH","692"],["Martinique","MQ","596"],["Mauritania","MR","222"],["Mauritius","MU","230"],["Mayotte","YT","262"],["Mexico","MX","52"],["Micronesia","FM","691"],["Moldova","MD","373"],["Monaco","MC","377"],["Mongolia","MN","976"],["Montenegro","ME","382"],["Montserrat","MS","1"],["Morocco","MA","212"],["Mozambique","MZ","258"],["Myanmar","MM","95"],["Namibia","NA","264"],["Nauru","NR","674"],["Nepal","NP","977"],["Bonaire, Sint Eustatius and Saba","BQ","599"],["Netherlands","NL","31"],["New Caledonia","NC","687"],["New Zealand","NZ","64"],["Nicaragua","NI","505"],["Niger","NE","227"],["Nigeria","NG","234"],["Niue","NU","683"],["Norfolk Island","NF","672"],["Northern Mariana Islands","MP","1"],["Norway","NO","47"],["Oman","OM","968"],["Pakistan","PK","92"],["Palau","PW","680"],["Palestinian Territory Occupied","PS","970"],["Panama","PA","507"],["Papua new Guinea","PG","675"],["Paraguay","PY","595"],["Peru","PE","51"],["Philippines","PH","63"],["Pitcairn Island","PN","64"],["Poland","PL","48"],["Portugal","PT","351"],["Puerto Rico","PR","1"],["Qatar","QA","974"],["Reunion","RE","262"],["Romania","RO","40"],["Russia","RU","7"],["Rwanda","RW","250"],["Saint Helena","SH","290"],["Saint Kitts And Nevis","KN","1"],["Saint Lucia","LC","1"],["Saint Pierre and Miquelon","PM","508"],["Saint Vincent And The Grenadines","VC","1"],["Saint-Barthelemy","BL","590"],["Saint-Martin (French part)","MF","590"],["Samoa","WS","685"],["San Marino","SM","378"],["Sao Tome and Principe","ST","239"],["Saudi Arabia","SA","966"],["Senegal","SN","221"],["Serbia","RS","381"],["Seychelles","SC","248"],["Sierra Leone","SL","232"],["Singapore","SG","65"],["Slovakia","SK","421"],["Slovenia","SI","386"],["Solomon Islands","SB","677"],["Somalia","SO","252"],["South Africa","ZA","27"],["South Georgia","GS","500"],["South Sudan","SS","211"],["Spain","ES","34"],["Sri Lanka","LK","94"],["Sudan","SD","249"],["Suriname","SR","597"],["Svalbard And Jan Mayen Islands","SJ","47"],["Swaziland","SZ","268"],["Sweden","SE","46"],["Switzerland","CH","41"],["Syria","SY","963"],["Taiwan","TW","886"],["Tajikistan","TJ","992"],["Tanzania","TZ","255"],["Thailand","TH","66"],["Togo","TG","228"],["Tokelau","TK","690"],["Tonga","TO","676"],["Trinidad And Tobago","TT","1"],["Tunisia","TN","216"],["Turkey","TR","90"],["Turkmenistan","TM","993"],["Turks And Caicos Islands","TC","1"],["Tuvalu","TV","688"],["Uganda","UG","256"],["Ukraine","UA","380"],["United Arab Emirates","AE","971"],["United Kingdom","GB","44"],["United States","US","1"],["United States Minor Outlying Islands","UM","1"],["Uruguay","UY","598"],["Uzbekistan","UZ","998"],["Vanuatu","VU","678"],["Vatican City State (Holy See)","VA","39"],["Venezuela","VE","58"],["Vietnam","VN","84"],["Virgin Islands (British)","VG","1"],["Virgin Islands (US)","VI","1"],["Wallis And Futuna Islands","WF","681"],["Western Sahara","EH","212"],["Yemen","YE","967"],["Zambia","ZM","260"],["Zimbabwe","ZW","263"],["Kosovo","XK","383"],["Curaçao","CW","599"],["Sint Maarten (Dutch part)","SX","1"]];
const CMAP={};CDATA.forEach(([n,i,ph])=>CMAP[n]={iso:i,ph});
const COUNTRIES=['United Arab Emirates',...CDATA.map(c=>c[0]).filter(n=>n!=='United Arab Emirates').sort()];
const UAE_CITY={"Abu Dhabi":"Abu Dhabi","Al Ain":"Abu Dhabi","Al Dhafra (Ruwais, Madinat Zayed)":"Abu Dhabi","Dubai":"Dubai","Sharjah":"Sharjah","Khor Fakkan":"Sharjah","Kalba":"Sharjah","Ajman":"Ajman","Umm Al Quwain":"Umm Al Quwain","Ras Al Khaimah":"Ras Al Khaimah","Fujairah":"Fujairah","Dibba":"Fujairah"};
const NOPOST=new Set(["United Arab Emirates","Qatar","Hong Kong","Bahamas The","Fiji Islands","Yemen","Syria","Bolivia"]);
const PIN_C=new Set(["IN","US"]);
const FZ={"Dubai":["Jebel Ali Free Zone (JAFZA)","Dubai Multi Commodities Centre (DMCC)","Dubai Airport Free Zone (DAFZA)","Dubai Silicon Oasis (DSO)","International Free Zone Authority (IFZA)","Dubai International Financial Centre (DIFC)","Dubai Internet City","Dubai Media City","Dubai Knowledge Park","Dubai Studio City","Dubai Production City","Dubai Science Park","Dubai Outsource City","Dubai Healthcare City","Dubai South","Dubai CommerCity","Dubai Design District (d3)","Dubai Maritime City","Dubai World Trade Centre Free Zone","Meydan Free Zone","Dubai Gold and Diamond Park","Dubai Auto Zone","International Humanitarian City","Expo City Dubai"],
"Abu Dhabi":["Khalifa Economic Zones Abu Dhabi (KEZAD)","Abu Dhabi Global Market (ADGM)","Abu Dhabi Airports Free Zone (ADAFZ)","Masdar City Free Zone","twofour54"],
"Sharjah":["Sharjah Airport International Free Zone (SAIF Zone)","Hamriyah Free Zone (HFZA)","Sharjah Media City (Shams)","Sharjah Publishing City (SPC)","Sharjah Research, Technology and Innovation Park (SRTIP)","Sharjah Healthcare City"],
"Ajman":["Ajman Free Zone (AFZ)","Ajman Media City Free Zone","Ajman NuVentures Centre Free Zone"],
"Umm Al Quwain":["Umm Al Quwain Free Trade Zone (UAQ FTZ)"],
"Ras Al Khaimah":["Ras Al Khaimah Economic Zone (RAKEZ)","RAK Maritime City Free Zone","RAK International Corporate Centre (RAK ICC)","RAK Digital Assets Oasis (RAK DAO)"],
"Fujairah":["Fujairah Free Zone (FFZ)","Creative City Fujairah","Fujairah Oil Industry Zone (FOIZ)"]};
const ENTITY=["Sole Establishment","Limited Liability Company (LLC)","Free Zone Establishment (FZE)","Free Zone Company (FZCO / FZ-LLC)","Branch of a Foreign Company","Branch of a UAE Company","Private Joint Stock Company (PJSC)","Public Joint Stock Company","Civil Company / Partnership","Government Entity","Foreign company (outside UAE)"];
const FZ_ENTITY=new Set(["Free Zone Establishment (FZE)","Free Zone Company (FZCO / FZ-LLC)"]);
const NAT=["Emirati","Indian","Pakistani","Bangladeshi","Sri Lankan","Nepalese","Filipino","Egyptian","Jordanian","Lebanese","Syrian","Iranian","Iraqi","Yemeni","Saudi","Omani","Qatari","Kuwaiti","Bahraini","Turkish","Chinese","British","American","Canadian","German","French","Italian","Spanish","Dutch","Russian","Ukrainian","Australian","South African","Nigerian","Kenyan","Ethiopian","Sudanese","Moroccan","Afghan","Kazakh","Uzbek","Singaporean","Malaysian","Indonesian","Japanese","Korean"];
const OTHER='__other';

// static selects
const opts=(ph,list)=>`<option value="">${ph}</option>`+list.map(x=>`<option>${esc(x)}</option>`).join('')+`<option value="${OTHER}">Other (type it)</option>`;
$('#entity').innerHTML=opts('Select entity type',ENTITY);
const cOpts=opts('Select country',COUNTRIES);
$('#country').innerHTML=cOpts;$('#fz_country').innerHTML=cOpts;$('#country').value='United Arab Emirates';$('#fz_country').value='United Arab Emirates';
document.body.insertAdjacentHTML('beforeend',`<datalist id="nat">${NAT.map(n=>`<option value="${n}">`).join('')}</datalist>`);
const GEO={},PINS={};
const getJSON=async u=>{try{const r=await fetch(u);if(!r.ok)throw 0;return await r.json();}catch(_){return null;}};
const loadGeo=async name=>{const c=CMAP[name];if(!c)return null;if(!(c.iso in GEO))GEO[c.iso]=await getJSON(`/data/geo/${c.iso}.json`);return GEO[c.iso];};
const loadPins=async(cc,st)=>{const k=cc+'/'+st;if(!(k in PINS))PINS[k]=await getJSON(`/data/pin/${k}.json`);return PINS[k];};
const setSel=(id,html,prev)=>{const x=$('#'+id);x.hidden=false;x.innerHTML=html;x.value='';if(prev&&[...x.options].some(o=>o.value===prev))x.value=prev;};
const typeOnly=id=>{const x=$('#'+id);x.innerHTML=`<option value="${OTHER}" selected>Other</option>`;x.value=OTHER;x.hidden=true;};
const ctry=()=>$('#country').value;
const isUAE=()=>ctry()==='United Arab Emirates';
const allCities=g=>[...new Set(g.s.flatMap(x=>x[2]))].sort();
const stateRec=()=>{const g=GEO[(CMAP[ctry()]||{}).iso],v=$('#state').value;return g&&!$('#state').hidden&&g.s.find(x=>x[0]===v)||null;};
const fillState=async keep=>{
 const prev=keep?$('#state').value:'',q=$('#qState'),iso=(CMAP[ctry()]||{}).iso;
 q.dataset.req='pick';
 if(isUAE()||!ctry()){q.hidden=true;typeOnly('state');return;}
 q.hidden=false;
 if(ctry()===OTHER){typeOnly('state');return;}
 const g=await loadGeo(ctry());
 if(g&&g.s.length)setSel('state',opts('Select state / province',g.s.map(x=>x[0])),prev);else{q.hidden=true;typeOnly('state');}
};
const fillCity=async keep=>{
 const prev=keep?$('#city').value:'';
 if(isUAE()){setSel('city',opts('Select city',Object.keys(UAE_CITY)),prev);return;}
 if(ctry()===OTHER||!ctry()){typeOnly('city');return;}
 const g=await loadGeo(ctry());if(!g){typeOnly('city');return;}
 const st=stateRec(),list=st?st[2]:allCities(g);
 if(list.length)setSel('city',opts(st?'Select city in '+esc(st[0]):'Select city',list),prev);else typeOnly('city');
};
const fillPostal=async keep=>{
 const prev=keep?$('#postal').value:'',q=$('#qPostal'),iso=(CMAP[ctry()]||{}).iso;
 if(NOPOST.has(ctry())||!ctry()){q.hidden=true;return;}
 q.hidden=false;q.dataset.req='pick';
 const st=stateRec();
 if(!PIN_C.has(iso)||!st){typeOnly('postal');return;}
 const rows=await loadPins(iso,st[1]);if(!rows){typeOnly('postal');return;}
 const city=($('#city').value===OTHER?$('#city_other').value:$('#city').value).trim().toLowerCase();
 let hit=rows;
 if(city){const m=iso==='IN'?rows.filter(r=>r[1].toLowerCase().split(', ').some(d=>d.startsWith(city))||r[2].toLowerCase().split(', ').some(o=>o.startsWith(city))):rows.filter(r=>r[1].toLowerCase()===city);if(m.length)hit=m;}
 const lab=r=>iso==='IN'?(r[2].length>70?r[2].slice(0,70)+'…':r[2]):r[1];
 const x=$('#postal');x.hidden=false;
 x.innerHTML=`<option value="">${hit===rows?'Select postal code':'Select postal code ('+hit.length+' in '+esc(city.replace(/\b\w/g,c=>c.toUpperCase()))+')'}</option>`+hit.map(r=>`<option value="${r[0]}">${r[0]} · ${esc(lab(r))}</option>`).join('')+`<option value="${OTHER}">Other (type it)</option>`;
 x.value='';if(prev&&[...x.options].some(o=>o.value===prev))x.value=prev;
};
const fillFzCity=async keep=>{
 const prev=keep?$('#fz_city').value:'',c=$('#fz_country').value;
 if(c==='United Arab Emirates'){setSel('fz_city',opts('Select city',Object.keys(UAE_CITY)),prev);return;}
 if(c===OTHER||!c){typeOnly('fz_city');return;}
 const g=await loadGeo(c);const list=g?allCities(g):[];
 if(list.length)setSel('fz_city',opts('Select city',list),prev);else typeOnly('fz_city');
};
const fillZones=keep=>{
 const sel=$('#fz_zone'),prev=keep?sel.value:'';
 const uae=$('#fz_country').value==='United Arab Emirates', em=UAE_CITY[$('#fz_city').value];
 if(uae){
  const groups=em?{[em]:FZ[em]}:FZ;
  sel.hidden=false;
  sel.innerHTML=`<option value="">${em?'Select free zone in '+esc(em):'Select free zone'}</option>`+Object.entries(groups).map(([g,l])=>`<optgroup label="${esc(g)}">${l.map(z=>`<option>${esc(z)}</option>`).join('')}</optgroup>`).join('')+`<option value="${OTHER}">Other (type it)</option>`;
  sel.value='';if(prev&&[...sel.options].some(o=>o.value===prev))sel.value=prev;
 }else typeOnly('fz_zone');
};
let ccTouched=new Set();
const setCC=()=>{const d=(CMAP[ctry()]||{}).ph;const v=d?'+'+d:'+';$$('input.cc').forEach(x=>{if(!ccTouched.has(x.name))x.value=v;});};
const syncOther=()=>$$('select').forEach(x=>{const o=x.parentElement.querySelector(`#${CSS.escape(x.id)}_other`)||$('#'+CSS.escape(x.id)+'_other');if(o)o.hidden=!(x.hidden||x.value===OTHER);});

// searchable dropdowns
const nrm=t=>t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
let openCb=null;
const syncCb=x=>{const w=x._cb;if(!w)return;w.hidden=x.hidden;const o=x.options[x.selectedIndex];const v=w.querySelector('.cb-v');v.textContent=o?o.text:'Select';v.classList.toggle('ph',!o||o.value==='');};
const enhance=x=>{if(x._cb)return;
 const w=document.createElement('div');w.className='cb';
 w.innerHTML=`<button type="button" class="cb-btn" aria-haspopup="listbox" aria-expanded="false"><span class="cb-v"></span><span class="cb-ch" aria-hidden="true"></span></button><div class="cb-pop" hidden><input class="cb-q" type="search" placeholder="Type to search…" aria-label="Search options" autocomplete="off"><ul class="cb-list" role="listbox"></ul></div>`;
 x.after(w);x.classList.add('cb-src');x._cb=w;w._sel=x;
 if(x.id){const btn=w.querySelector('.cb-btn');btn.id=x.id+'__cb';const lab=document.querySelector(`label[for="${x.id}"]`);if(lab)lab.htmlFor=btn.id;}
};
const refreshCbs=()=>$$('select').forEach(x=>{enhance(x);syncCb(x);});
const setAct=(w,li)=>{w.querySelectorAll('.cb-o.act').forEach(y=>y.classList.remove('act'));if(li){li.classList.add('act');li.scrollIntoView({block:'nearest'});}};
const renderList=(w,q)=>{const x=w._sel,ul=w.querySelector('.cb-list'),nq=nrm(q.trim());let h='',oth='',grp=null;const m=[];
 const li=o=>`<li role="option" class="cb-o${o.value===OTHER?' cb-other':''}${o.selected?' sel':''}" data-v="${esc(o.value)}" aria-selected="${o.selected}">${esc(o.text)}</li>`;
 [...x.options].forEach((o,i)=>{if(o.value==='')return;if(o.value===OTHER){oth=li(o);return;}
  if(!nq){m.push([0,i,o]);return;}const t=nrm(o.text);const k=t.indexOf(nq);if(k<0)return;
  m.push([t===nq?0:k===0?1:/[\s(,·\-/]/.test(t[k-1])?2:3,i,o]);});
 if(nq)m.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const shown=m.slice(0,250);
 shown.forEach(([,,o])=>{const g=!nq&&o.parentElement.tagName==='OPTGROUP'?o.parentElement.label:null;if(g&&g!==grp){h+=`<li class="cb-g" role="presentation">${esc(g)}</li>`;grp=g;}h+=li(o);});
 if(m.length>shown.length)h+=`<li class="cb-more" role="presentation">${m.length-shown.length} more. Keep typing to narrow down.</li>`;
 if(!m.length)h+=`<li class="cb-more" role="presentation">No match${oth?'. Choose Other to type it.':'.'}</li>`;
 ul.innerHTML=h+oth;setAct(w,nq?ul.querySelector('.cb-o'):(ul.querySelector('.cb-o.sel')||ul.querySelector('.cb-o')));};
const openC=w=>{if(openCb&&openCb!==w)closeC(openCb);openCb=w;w._sel.dispatchEvent(new Event('cb-open',{bubbles:true}));w.querySelector('.cb-pop').hidden=false;w.querySelector('.cb-btn').setAttribute('aria-expanded','true');const q=w.querySelector('.cb-q');q.value='';renderList(w,'');q.focus({preventScroll:true});};
const closeC=(w,focus)=>{w.querySelector('.cb-pop').hidden=true;w.querySelector('.cb-btn').setAttribute('aria-expanded','false');if(openCb===w)openCb=null;if(focus)w.querySelector('.cb-btn').focus({preventScroll:true});};
const pickC=(w,v)=>{const x=w._sel;x.value=v;syncCb(x);closeC(w,true);x.dispatchEvent(new Event('change',{bubbles:true}));const o=x.parentElement.querySelector('input.other:not([hidden])')||$('#'+CSS.escape(x.id)+'_other');if(v===OTHER&&o)setTimeout(()=>{if(!o.hidden)o.focus();},0);};
document.addEventListener('click',e=>{const b=e.target.closest('.cb-btn');if(b){const w=b.parentElement;w.querySelector('.cb-pop').hidden?openC(w):closeC(w);return;}
 const li=e.target.closest('.cb-o');if(li){pickC(li.closest('.cb'),li.dataset.v);return;}
 if(openCb&&!e.target.closest('.cb'))closeC(openCb);});
document.addEventListener('input',e=>{if(e.target.matches('.cb-q'))renderList(e.target.closest('.cb'),e.target.value);});
document.addEventListener('keydown',e=>{const w=e.target.closest&&e.target.closest('.cb');if(!w)return;
 if(e.target.matches('.cb-btn')&&['ArrowDown','Enter',' '].includes(e.key)){e.preventDefault();openC(w);return;}
 if(!e.target.matches('.cb-q'))return;
 const items=[...w.querySelectorAll('.cb-o')],a=w.querySelector('.cb-o.act'),i=items.indexOf(a);
 if(e.key==='ArrowDown'){e.preventDefault();setAct(w,items[Math.min(i+1,items.length-1)]);}
 else if(e.key==='ArrowUp'){e.preventDefault();setAct(w,items[Math.max(i-1,0)]);}
 else if(e.key==='Enter'){e.preventDefault();if(a)pickC(w,a.dataset.v);}
 else if(e.key==='Escape'){e.preventDefault();closeC(w,true);}
 else if(e.key==='Tab')closeC(w);});
document.addEventListener('cb-open',e=>{if(e.target.matches('[data-copy]'))fillCopy(e.target);});

// conditionals
const radio=n=>($(`input[name="${n}"]:checked`)||{}).value||'';
const update=()=>{
 $('#fzBlock').hidden=radio('ftz')!=='Yes';
 $('#qTrn').hidden=radio('vat_reg')!=='Yes';
 $('#grpWrap').hidden=radio('vat_group')!=='Yes';
 const a=radio('asp');$('#qAsp').hidden=!(a==='Yes'||a==='In progress');$('#qAsp').dataset.req='text';
 $('#qPeppol').hidden=radio('peppol')!=='Yes';
 syncOther();refreshCbs();placeTel();
 $$('.bad[data-req]').forEach(b=>checkBox(b));
 $$('.ent').forEach(en=>{const t=en.querySelector('[data-key=terms]');if(t)$$('.f.credit',en).forEach(f=>f.hidden=t.value!=='Credit');});
};

// person entries
const PERSON=[["name","Share Holder / Partner's Name",'text','p'],["share",'% of Share','pct','p'],["pos",'Position in the Company','text','p'],["nat",'Nationality','nat','p'],["dob",'Date of Birth','date','p'],["nonres",'Not a UAE resident (no Emirates ID or UAE visa)','nonres','i'],["eid",'EID No.','text','i'],["eidx",'EID Expiry Date','date','i'],["pp",'Passport No','text','i'],["ppx",'Passport Expiry Date','date','i'],["mob",'Direct Mobile No','tel','c'],["mail",'Direct Email ID','email','c']];
const TBL={
 own:{p:'Owner / Partner',cols:PERSON,req:1},
 ubo:{p:'Beneficial Owner',cols:PERSON,copy:1},
 sig:{p:'Authorised Signatory',copy:1,req:1,cols:[["name",'Full Name','text','p'],["desig",'Designation','text','p'],["nat",'Nationality','nat','p'],["nonres",'Not a UAE resident (no Emirates ID or UAE visa)','nonres','i'],["eid",'EID No.','text','i'],["eidx",'EID Expiry Date','date','i'],["pp",'Passport No','text','i'],["ppx",'Passport Expiry Date','date','i'],["mob",'Direct Contact Number','tel','c'],["mail",'Direct Email Address','email','c']]},
 apr:{p:'Accounts Contact',req:1,cols:[["name",'Full Name','text','p'],["desig",'Designation','text','p'],["resp",'Responsibility','resp','p'],["nat",'Nationality','nat','p'],["mob",'Contact Number','tel','c'],["mail",'Email Address','email','c']]}};
const CONTACT=[["name",'Full Name','text','p'],["pos",'Position','text','p'],["nat",'Nationality','nat','p'],["mob",'Mobile Number','tel','c'],["cno",'Contact Number','tel','c'],["mail",'Email Address','email','c']];
const TRADE=[["co",'Company Name','text','b'],["name",'Contact Person Full Name','text','b'],["pos",'Position','text','b'],["mob",'Mobile Number','tel','c'],["cno",'Contact Number','tel','c'],["mail",'Email Address','email','c'],["terms",'Terms','terms','t'],["lim",'If credit: approved limit (AED)','num','t'],["days",'If credit: number of days approved','num','t']];
Object.assign(TBL,{
 mcp:{p:'Main Contact Person',req:1,cols:CONTACT,groups:{p:'Details',c:'Contact'}},
 pur:{p:'Purchasing Officer',req:1,cols:CONTACT,groups:{p:'Details',c:'Contact'}},
 wh:{p:'Warehouse Person',req:1,cols:CONTACT,groups:{p:'Details',c:'Contact'}},
 sup:{p:'Supplier',cols:TRADE,lead:'co',max:5,groups:{b:'Company',c:'Contact',t:'Terms'}},
 cus:{p:'Customer',cols:TRADE.map(c=>c[0]==='lim'?['lim','If credit: limit (AED)','num','t']:c[0]==='days'?['days','If credit: number of days','num','t']:c),lead:'co',max:5,groups:{b:'Company',c:'Contact',t:'Terms'}}});
TBL.ubo.lead='name';TBL.apr.groups={p:'Details',c:'Contact'};
const GRP={p:'Personal details',i:'ID documents',c:'Contact'};
const cell=(k,i,[key,l,t])=>{
 const req=TBL[k].req&&t!=='nonres';
 const nm=`${k}_${i}_${key}`,a=`name="${nm}" id="${nm}" data-key="${key}"`;
 if(t==='nonres')return `<label class="nonres"><input type="checkbox" ${a}> ${esc(l)}</label>`;
 let f;
 if(t==='pct')f=`<input type="number" min="0" max="100" step="0.01" inputmode="decimal" placeholder="0 to 100" ${a}>`;
 else if(t==='date')f=`<input type="date" ${a}>`;
 else if(t==='tel')f=`<div class="ph"><input class="cc" readonly role="combobox" aria-haspopup="listbox" aria-expanded="false" title="Change country code" name="${nm}_cc" aria-label="Country code" value="${esc(($('input[name=mobile_cc]')||{}).value||'+971')}"><input type="tel" data-tel="${key==='cno'?'any':'mob'}" inputmode="numeric" ${a}></div>`;
 else if(key==='eid')f=`<input inputmode="numeric" maxlength="18" placeholder="784-0000-0000000-0" ${a}>`;
 else if(t==='email')f=`<input type="email" placeholder="name@company.com" ${a}>`;
 else if(t==='nat')f=`<input list="nat" placeholder="Start typing" ${a}>`;
 else if(t==='terms')f=`<select ${a}><option value="">Select</option><option>Cash</option><option>Credit</option></select>`;
 else if(t==='num')f=`<input type="number" min="0" step="1" inputmode="numeric" ${a}>`;
 else if(t==='resp')f=`<select ${a}><option value="">Select</option><option>Payable</option><option>Receivable</option><option>Both</option><option value="${OTHER}">Other (type it)</option></select><input id="${nm}_other" name="${nm}_other" class="other" placeholder="Type responsibility" hidden>`;
 else f=`<input ${a}>`;
 const kind=key==='eid'?'eid':t==='email'?'email':t==='tel'?'tel':t==='pct'?'pct':t==='resp'?'resp':'text';
 const lead=!req&&TBL[k].lead===key;
 const ereq=req?kind:(lead?'ubo-name':kind==='text'||kind==='resp'?'':kind+'-opt');
 return `<div class="f${key==='eid'||key==='eidx'?' uae':''}${t==='num'?' credit':''}"${ereq?` data-ereq="${ereq}"`:''}><label for="${nm}">${esc(l)}${req?' <span class="req">*</span>':''}</label>${f}<div class="err">${t==='email'?'Enter a valid email.':'Required.'}</div></div>`;
};
const counters={own:0,ubo:0,sig:0,apr:0,mcp:0,pur:0,wh:0,sup:0,cus:0};
const ent=(k,i,canRemove)=>{
 const T=TBL[k],names=T.groups||GRP;
 const copy=T.copy?`<div class="copyrow"><label for="${k}_${i}_copy">Same person as an owner?</label><select id="${k}_${i}_copy" data-copy><option value="">Select…</option><option value="__new">No, other person (blank fields)</option></select></div>`:'';
 const groups=Object.keys(names).map(g=>`<div class="grp"><div class="grp-t">${names[g]}</div><div class="grp-f">${T.cols.filter(c=>c[3]===g).map(c=>cell(k,i,c)).join('')}</div></div>`).join('');
 return `<div class="ent${canRemove?' new':''}" data-i="${i}"><div class="ent-h"><button type="button" class="ent-tg" aria-expanded="true"><i></i><span>${T.p}</span><span class="ent-s"></span><span class="ent-c" aria-hidden="true"></span></button>${canRemove?`<button type="button" class="rmv" data-rm aria-label="Remove ${T.p}">&times; Remove</button>`:''}</div><div class="ent-b">${copy}${groups}</div></div>`;
};
const summary=en=>{const g=en.querySelector('.grp');return $$('input:not([type=checkbox]),select',g).map(x=>{const v=x.value.trim();return v&&(x.type==='number'?v+'%':v)}).filter(Boolean).slice(0,3).join('  ·  ');};
const setOpen=(en,open)=>{en.classList.toggle('shut',!open);en.querySelector('.ent-tg').setAttribute('aria-expanded',open);const s=summary(en);en.querySelector('.ent-s').textContent=open?'':(s||'Not filled yet');en.classList.toggle('filled',!!en.querySelector(`[data-key=${TBL[en.closest('.ents').dataset.k].lead||'name'}]`).value.trim());};
const renum=box=>{[...box.children].forEach((r,j)=>r.querySelector('.ent-tg i').textContent=j+1);const mx=TBL[box.dataset.k].max,b=$(`[data-add="${box.dataset.k}"]`);if(mx&&b)b.hidden=box.children.length>=mx;};
const addEnt=(k,canRemove,collapseOthers)=>{const box=$(`.ents[data-k="${k}"]`);if(collapseOthers)[...box.children].forEach(en=>setOpen(en,false));box.insertAdjacentHTML('beforeend',ent(k,counters[k]++,canRemove));renum(box);refreshCbs();return box.lastElementChild;};
const fillCopy=sel=>{const keep=sel.value,owners=[...$('.ents[data-k=own]').children];sel.innerHTML='<option value="">Select…</option>'+owners.map((o,j)=>{const n=o.querySelector('[data-key=name]').value.trim();return `<option value="${o.dataset.i}">Yes, same as Owner ${j+1}${n?': '+esc(n):''}</option>`}).join('')+'<option value="__new">No, other person (blank fields)</option>';if([...sel.options].some(o=>o.value===keep))sel.value=keep;};
const doCopy=sel=>{const dst=sel.closest('.ent');
 if(sel.value==='__new'){const dcc=($('input[name=mobile_cc]')||{}).value||'+971';$$('[data-key]',dst).forEach(x=>{if(x.type==='checkbox')x.checked=false;else x.value='';const cc=x.type!=='checkbox'&&x.parentElement.querySelector('.cc');if(cc)cc.value=dcc;const f=x.closest('.f');if(f)f.classList.remove('bad');});dst.classList.remove('nr');const first=dst.querySelector('[data-key=name]');if(first)first.focus();save();return;}
 const src=$(`.ents[data-k=own] .ent[data-i="${sel.value}"]`);if(!src)return;
 $$('[data-key]',dst).forEach(x=>{const key=x.dataset.key==='desig'?'pos':x.dataset.key;const s=src.querySelector(`[data-key="${key}"]`);if(s&&x.type==='checkbox'){x.checked=s.checked;x.closest('.ent').classList.toggle('nr',s.checked);}else if(s&&s.value){x.value=s.value;x.closest('.f').classList.remove('bad');}
  const cc=x.type!=='checkbox'&&x.parentElement.querySelector('.cc'),scc=s&&s.parentElement.querySelector('.cc');if(cc&&scc)cc.value=scc.value;});
 syncCb(sel);save();};

// documents
const FILES={}, MAXB=10*1024*1024, ACC='.pdf,.jpg,.jpeg,.png';
const upBox=(id,label,sub,opt)=>{const f=FILES[id]||[];const na=opt&&opt.na,optional=opt&&opt.optional;
 return `<div class="up${na&&naState[id]?' off':''}${optional?' optional':''}" data-up="${id}"${optional?' data-optional="1"':''}><div class="up-l"><b>${label} <span class="req">*</span></b>${sub?`<small>${sub}</small>`:''}</div><div>
 <label class="drop"><input type="file" accept="${ACC}" multiple data-file="${id}" aria-label="${esc(label.replace(/<[^>]+>/g,''))}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--or)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/></svg><span><b>Choose files</b> or drag them here<small class="drop-h">You can add multiple files · PDF, JPEG or PNG · up to 10 MB each</small></span></label>
 <div class="files">${f.map((x,j)=>`<span class="chip ok"><em>${esc(x.name)}</em><i>${x.size<1048576?Math.max(1,Math.round(x.size/1024))+' KB':(x.size/1048576).toFixed(1)+' MB'}</i><button type="button" data-unfile="${id}" data-j="${j}" aria-label="Remove ${esc(x.name)}">&times;</button></span>`).join('')}</div>
 ${na?`<label class="na"><input type="checkbox" data-na="${id}"${naState[id]?' checked':''}> ${na}</label>`:''}
 <div class="err">Please upload this document${na?' or mark it not applicable':''}.</div></div></div>`;};
const naState={};
const ownersSeen=[];
const personKey=en=>{const n=(en.querySelector('[data-key=name]').value||'').trim().toLowerCase().replace(/\s+/g,' ');const pp=(en.querySelector('[data-key=pp]')||{}).value;return {n,pp:(pp||'').trim().toLowerCase()};};
const renderDocs=()=>{
 const uae=$('#country').value==='United Arab Emirates';
 let co=upBox('co_tl','Trade license copy','All pages, including the partners page.');
 if(radio('vat_reg')==='Yes')co+=upBox('co_vat','VAT Registration Certificate','');
 co+=upBox('co_ct','Corporate Tax Certificate','',{na:'Not applicable / not registered yet'});
 co+=upBox('co_ejari','Ejari / tenancy contract copy',uae?'':'Usually only for UAE entities.',{na:'Not applicable (no UAE office)'});
 co+=upBox('co_audit','Audit reports: last 3 years','Optional. Audited financial statements for the last 3 years. You can add several files.',{optional:true});
 $('#docsCo').innerHTML=co;
 const seen=[];let html='';
 const sets=[['own','Owner / Partner'],['sig','Authorised Signatory'],['ubo','Beneficial Owner']];
 sets.forEach(([k,lab])=>{[...$(`.ents[data-k="${k}"]`).children].forEach((en,j)=>{
  const i=en.dataset.i,nm=(en.querySelector('[data-key=name]').value||'').trim(),who=`${lab} ${j+1}`,pk=personKey(en);
  const optional=k==='ubo';if(optional&&!nm)return;
  const dup=pk.n&&seen.find(s=>(s.pp&&s.pp===pk.pp)||s.n===pk.n);
  html+=`<div class="ph-h"><i>${esc(who)}</i>${esc(nm||'Name not entered')}${en.querySelector('[data-key=nonres]').checked?'<span>· Not a UAE resident</span>':''}</div>`;
  if(dup){html+=`<div class="same">Same person as ${esc(dup.who)}. Documents already requested above.</div>`;return;}
  seen.push({...pk,who});
  const who2=esc(nm||who);
  const oo=optional?{optional:1}:null,os=optional?'Optional. ':'';
  html+=upBox(`${k}_${i}_pp`,`${who2}: Passport copy`,os+'Photo page, clearly readable.',oo);
  if(!en.querySelector('[data-key=nonres]').checked){
   html+=upBox(`${k}_${i}_visa`,`${who2}: UAE VISA copy`,os,oo);
   html+=upBox(`${k}_${i}_eid`,`${who2}: Emirates ID copy`,os+'Both sides.',oo);
  }
 });});
 $('#docsPeople').innerHTML=html||'<div class="empty">Add people in Sections 3 to 5 first.</div>';
 $$('.up.optional .err').forEach(e=>e.remove());
};
const addFiles=(id,list)=>{const arr=FILES[id]=FILES[id]||[];let rej=0;
 [...list].forEach(f=>{if(f.size>MAXB||!/\.(pdf|jpe?g|png)$/i.test(f.name)){rej++;return;}if(!arr.some(x=>x.name===f.name&&x.size===f.size))arr.push(f);});
 renderDocs();const box=$(`[data-up="${id}"]`);if(rej&&box){box.classList.add('bad');box.querySelector('.err').textContent='Some files were skipped: only PDF, JPG or PNG up to 10 MB.';}};
const checkDocs=()=>{let bad=0,first=null;$$('.up',steps[DOCS]).forEach(u=>{const id=u.dataset.up,ok=u.dataset.optional||naState[id]||(FILES[id]||[]).length>0;u.classList.toggle('bad',!ok);if(!ok){bad++;first=first||u;}});return [bad,first];};
document.addEventListener('change',e=>{const t=e.target;
 if(t.matches('[data-file]')){addFiles(t.dataset.file,t.files);t.value='';}
 if(t.matches('[data-na]')){naState[t.dataset.na]=t.checked;renderDocs();}
 if(t.matches('[data-key=nonres]'))t.closest('.ent').classList.toggle('nr',t.checked);
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-unfile]');if(b){FILES[b.dataset.unfile].splice(+b.dataset.j,1);renderDocs();}});
['dragover','dragenter'].forEach(ev=>document.addEventListener(ev,e=>{const d=e.target.closest&&e.target.closest('.drop');if(d){e.preventDefault();d.classList.add('over');}}));
['dragleave','drop'].forEach(ev=>document.addEventListener(ev,e=>{const d=e.target.closest&&e.target.closest('.drop');if(d){d.classList.remove('over');if(ev==='drop'){e.preventDefault();addFiles(d.querySelector('input').dataset.file,e.dataTransfer.files);}}}));

// review
const sv=el=>{const h=el.closest('[hidden]');return !h||h.classList.contains('step');};
const clean=t=>t.replace(/\*/g,'').replace(/\s+/g,' ').trim();
const valOf=box=>{
 const r=box.querySelector('input[type=radio]:checked');if(box.querySelector('input[type=radio]'))return r?r.value:'';
 const sel=[...box.querySelectorAll('select')].find(x=>sv(x));
 if(sel){if(sel.value===OTHER){const o=[...box.querySelectorAll('input.other')].find(x=>sv(x));return o?o.value.trim():'';}return sel.value?sel.options[sel.selectedIndex].text:'';}
 const oth=[...box.querySelectorAll('input.other')].find(x=>sv(x));if(oth)return oth.value.trim();
 const el=[...box.querySelectorAll('input:not(.cc):not([type=checkbox]),textarea')].find(x=>sv(x));
 if(!el)return '';const v=el.value.trim();if(!v)return '';
 if(el.type==='date'){const d=new Date(v+'T00:00');return isNaN(d)?v:d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});}
 if(el.type==='number')return el.dataset.key==='share'?v+'%':el.dataset.key==='lim'?'AED '+Number(v).toLocaleString('en-US'):v;
 const cc=el.parentElement.querySelector('.cc');return cc?cc.value+' '+v:v;
};
const kv=rows=>`<dl class="kv">${rows.map(([k,v])=>`<dt>${esc(k)}</dt>${v===''||v==null?'<dd class="none">Not provided</dd>':`<dd>${typeof v==='object'?v.html:esc(v)}</dd>`}`).join('')}</dl>`;
const rvHead=(n,title,tag)=>`<div class="rv-h"><h3><i>${esc(tag)}</i>${esc(title)}</h3><button type="button" class="edit" data-edit="${n}">Edit</button></div>`;
const renderReview=()=>{
 let h='';
 steps.forEach((st,n)=>{if(st.dataset.kind)return;const rows=[];
  $$('.q',st).forEach(q=>{if(!sv(q))return;const t=q.querySelector('.t');if(!t)return;
   const own=q.cloneNode(true);own.querySelectorAll('.sub,#grpWrap').forEach(x=>x.remove());
   let val=valOf(q.querySelector('.sub,#grpWrap')?{querySelector:s2=>own.querySelector(s2),querySelectorAll:s2=>[...q.querySelectorAll(s2)].filter(x=>!x.closest('.sub,#grpWrap'))}:q);
   if(q.querySelector('#sales')&&val)val='AED '+Number($('#sales').value).toLocaleString('en-US');
   rows.push([clean(t.textContent),val]);
   const fz=q.querySelector('#fzBlock');if(fz&&!fz.hidden)[...fz.children].forEach(d=>rows.push(['Free zone: '+clean(d.querySelector('label').textContent),valOf(d)]));
   const g=q.querySelector('#grpWrap');if(g&&!g.hidden)rows.push(['VAT group company name',valOf(g)]);
  });
  let inner=rows.length?kv(rows):'';
  $$('.ents',st).forEach(box=>{const k=box.dataset.k,T=TBL[k];
   [...box.children].forEach((en,j)=>{const nr=en.querySelector('[data-key=nonres]');const rr=[];
    if(T.lead&&!en.querySelector(`[data-key=${T.lead}]`).value.trim()){inner+=`<div class="rv-sub">${esc(T.p)} ${j+1}</div>${kv([['Details','Not provided (optional)']])}`;return;}
    if(nr)rr.push(['UAE resident',nr.checked?'No':'Yes']);
    $$('.f',en).forEach(f=>{if(nr&&nr.checked&&f.classList.contains('uae'))return;if(f.hidden)return;let v=valOf(f);if(f.classList.contains('credit')&&v)v=v.replace(/%$/,'');rr.push([clean(f.querySelector('label').textContent),v]);});
    inner+=`<div class="rv-sub">${esc(T.p)} ${j+1}</div>${kv(rr)}`;});});
  h+=`<div class="rv">${rvHead(n,st.dataset.title,st.dataset.sec)}${inner}</div>`;});
 renderDocs();const drows=$$('.up').map(u=>{const id=u.dataset.up,lab=clean(u.querySelector('.up-l b').textContent),f=FILES[id]||[];
  return [lab,naState[id]?'Not applicable':f.length?{html:f.map(x=>`<span class="fl">${esc(x.name)}</span>`).join('')}:''];});
 h+=`<div class="rv">${rvHead(DOCS,'Supporting Documents','Documents')}${kv(drows)}</div>`;
 const sigRow=signed?{html:`<img src="${cv.toDataURL('image/png')}" alt="Signature">`}:'';
 h+=`<div class="rv">${rvHead(DECL,'Declaration & Signature','Declaration')}${kv([['Declaration accepted',$('#agree').checked?'Yes':''],['Filled by',$('#by_name').value.trim()],['Position',$('#by_pos').value.trim()],['Contact No.',valOf($('#by_tel').closest('[data-req]'))],['Email ID',$('#by_mail').value.trim()],['Signature',sigRow]])}</div>`;
 $('#review').innerHTML=h;
};
let editing=false;
document.addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(b){editing=true;show(+b.dataset.edit,true);}});

// phone and Emirates ID formats
const ccOf=x=>(x.parentElement.querySelector('.cc')||{}).value||'';
const telMsg=x=>phoneProblem({dial:ccOf(x),number:x.value},x.dataset.tel);
// keeps digits only, drops the leading 0 used inside a country, and stops at the longest number that country has
const cutTel=x=>{let v=x.value.replace(/[^\d ]/g,'');const l=phoneLengths(ccOf(x),x.dataset.tel);
 if(!keepsZero(ccOf(x)))v=v.replace(/^[0 ]+/,'');
 const max=l?l[l.length-1]:14;let n=0;v=[...v].filter(c=>c===' '||++n<=max).join('');if(v!==x.value)x.value=v;};
const fmtEid=v=>{const d=v.replace(/\D/g,'').slice(0,15);return [d.slice(0,3),d.slice(3,7),d.slice(7,14),d.slice(14,15)].filter(Boolean).join('-');};
const EID_RE=/^784-\d{4}-\d{7}-\d$/;
// the empty field shows a sample number of the chosen country
const placeTel=()=>$$('input[data-tel]').forEach(x=>{const k=x.dataset.tel,p=SAMPLES[ccOf(x).replace(/\D/g,'')]||[];
 x.placeholder=(k==='mob'?p[1]||p[0]:p[0]||p[1])||(k==='land'?'Landline number':k==='any'?'Phone number':'Mobile number');});
document.addEventListener('input',e=>{const x=e.target;
 if(x.matches('input[data-tel]'))cutTel(x);
 if(x.matches('[data-key=eid]')){const f=fmtEid(x.value);if(f!==x.value)x.value=f;}
},true);

// tells people straight away, not only on Continue, when a number does not fit its country
const showTel=x=>{if(!x.value.trim())return;const m=telMsg(x),box=x.closest('.f,[data-req]');if(!box)return;const er=box.querySelector('.err');if(m&&er)er.textContent=m;box.classList.toggle('bad',!!m);};
document.addEventListener('focusout',e=>{if(e.target.matches('input[data-tel]'))showTel(e.target);});

// country code picker: one searchable list shared by every phone field
const cp=document.createElement('div');cp.className='cb-pop ccp';cp.hidden=true;let cpFor=null;
cp.innerHTML='<input class="cb-q" type="search" placeholder="Country or code" aria-label="Search country or code" autocomplete="off"><ul class="cb-list" role="listbox"></ul>';
const DIAL_LIST=[...DIALS].sort((a,b)=>(b.code==='AE')-(a.code==='AE'));
const cpAct=li=>{$$('.act',cp).forEach(y=>y.classList.remove('act'));if(li){li.classList.add('act');li.scrollIntoView({block:'nearest'});}};
const cpList=q=>{const nq=nrm(q.trim()).replace(/^\+/,''),cur=cpFor.value.replace(/\D/g,''),num=/^\d+$/.test(nq),m=[];
 DIAL_LIST.forEach((c,i)=>{const t=nrm(c.name);let r=0;if(nq){if(num){if(!c.dial.startsWith(nq))return;r=c.dial===nq?0:1;}else{const k=t.indexOf(nq);if(k<0&&c.code.toLowerCase()!==nq)return;r=k===0||k<0?0:/[\s(&-]/.test(t[k-1])?1:2;}}m.push([r,i,c]);});
 if(nq)m.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const ul=cp.querySelector('.cb-list');
 ul.innerHTML=m.map(([,,c])=>`<li role="option" class="cb-o${c.dial===cur?' sel':''}" aria-selected="${c.dial===cur}" data-d="${c.dial}"><span>${esc(c.name)}</span><b>+${c.dial}</b></li>`).join('')||'<li class="cb-more" role="presentation">No match.</li>';
 cpAct(nq?ul.querySelector('.cb-o'):ul.querySelector('.cb-o.sel')||ul.querySelector('.cb-o'));};
const cpClose=focus=>{if(!cpFor)return;const x=cpFor;cpFor=null;cp.hidden=true;x.setAttribute('aria-expanded','false');if(focus)x.focus({preventScroll:true});};
const cpOpen=x=>{if(openCb)closeC(openCb);cpClose();cpFor=x;const b=x.parentElement;b.append(cp);cp.hidden=false;cp.classList.toggle('right',b.getBoundingClientRect().left+300>innerWidth);x.setAttribute('aria-expanded','true');const q=cp.querySelector('.cb-q');q.value='';cpList('');q.focus({preventScroll:true});};
const cpPick=d=>{const x=cpFor,t=x.parentElement.querySelector('input[data-tel]');x.value='+'+d;ccTouched.add(x.name);cpClose();placeTel();
 const box=x.closest('.f,[data-req]');if(box)box.classList.remove('bad');showTel(t);t.focus({preventScroll:true});save();};
document.addEventListener('click',e=>{const x=e.target.closest('input.cc');if(x){cpFor===x?cpClose(true):cpOpen(x);return;}
 const li=e.target.closest('.ccp .cb-o');if(li){e.preventDefault();cpPick(li.dataset.d);return;}
 if(cpFor&&!e.target.closest('.ccp'))cpClose();});
cp.addEventListener('input',e=>{e.stopPropagation();cpList(e.target.value);});
cp.addEventListener('change',e=>e.stopPropagation());
document.addEventListener('keydown',e=>{const t=e.target;
 if(t.matches&&t.matches('input.cc')&&['ArrowDown','Enter',' '].includes(e.key)){e.preventDefault();cpOpen(t);return;}
 if(!cpFor||!cp.contains(t))return;
 const items=$$('.cb-o',cp),i=items.indexOf(cp.querySelector('.act'));
 if(e.key==='ArrowDown'){e.preventDefault();cpAct(items[Math.min(i+1,items.length-1)]);}
 else if(e.key==='ArrowUp'){e.preventDefault();cpAct(items[Math.max(i-1,0)]);}
 else if(e.key==='Enter'){e.preventDefault();if(items[i])cpPick(items[i].dataset.d);}
 else if(e.key==='Escape'){e.preventDefault();cpClose(true);}
 else if(e.key==='Tab')cpClose();});

// share total (owners must total 100%)
const shareSum=()=>Math.round($$('.ents[data-k=own] [data-key=share]').reduce((t,x)=>t+(parseFloat(x.value)||0),0)*100)/100;
const updShare=(strict)=>{const t=shareSum(),b=$('#shareTot');if(!b)return true;const ok=Math.abs(t-100)<0.01;
 $('#shareVal').textContent=t+'%';$('#shareBar').style.width=Math.min(t,100)+'%';
 b.classList.toggle('ok',ok);b.classList.toggle('over',t>100);
 $('#shareMsg').textContent=ok?'Shares add up to 100%.':t>100?`Total is ${t}%, which is ${Math.round((t-100)*100)/100}% over 100%. Please correct the shares.`:`${Math.round((100-t)*100)/100}% still to allocate. All owners / partners together must add up to 100%.`;
 if(strict!==undefined)b.classList.toggle('bad',!ok&&strict);else if(ok)b.classList.remove('bad');return ok;};
document.addEventListener('input',e=>{if(e.target.matches('.ents[data-k=own] [data-key=share]'))updShare();});
document.addEventListener('click',e=>{if(e.target.closest('[data-rm]')||e.target.closest('[data-add=own]'))setTimeout(()=>updShare(),0);});

// steps
const steps=$$('.step');let cur=0,maxSeen=0;
const DOCS=steps.findIndex(s=>s.dataset.kind==='docs'),DECL=steps.findIndex(s=>s.dataset.kind==='decl'),OWN=steps.findIndex(s=>s.querySelector('.ents[data-k=own]'));
steps.forEach((st,i)=>$$('.no',st).forEach(n=>n.dataset.s=i+1));
$('#bars').innerHTML=steps.map((st,i)=>`<li><button type="button" data-go="${i}" aria-label="Step ${i+1}: ${esc(st.dataset.short)}"><i></i><span>${esc(st.dataset.short)}</span></button></li>`).join('');
const show=(n,scroll)=>{
 steps.forEach((st,i)=>{st.hidden=i!==n;st.classList.toggle('in',i===n);});
 cur=n;maxSeen=Math.max(maxSeen,n);
 $$('#bars li').forEach((li,i)=>{li.className=i===n?'cur':(i<=maxSeen?'past':'');li.querySelector('button').disabled=i>maxSeen;});
 $('#stepName').textContent=steps[n].dataset.title;$('#stepCount').textContent=`Step ${n+1} of ${steps.length}`;
 $('#intro').hidden=n!==0;$('#back').hidden=n===0;const last=steps.length-1;if(n===last)editing=false;$('#next').textContent=n===last?'Submit form':(editing?'Save and back to review':(n===last-1?'Review your details':'Continue'));
 if(n===last)renderReview();$('#sum').textContent='';
 if(steps[n].querySelector('.ents'))$$('.ents',steps[n]).forEach(b=>{if(!b.querySelector('.ent:not(.shut)')&&b.lastElementChild)setOpen(b.lastElementChild,true);});
 if(n===DOCS)renderDocs();
 refreshCbs();if(n===OWN)updShare();update();
 if(scroll)$('#prog').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 save();
};

// validation
const okMail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const visible=el=>!el.closest('[hidden]');
const checkBox=box=>{
 const r=box.dataset.req;if(!r||!visible(box))return true;let ok=true;
 const el=box.querySelector('input:not(.cc):not(.cb-q):not([type=radio]),select,textarea');
 if(r==='radio')ok=!!box.querySelector('input[type=radio]:checked');
 else if(r==='check')ok=$('#agree').checked;
 else if(r==='sig')ok=signed;
 else if(r==='pick'){const id=box.dataset.pick,x=$('#'+id),o=$('#'+id+'_other');ok=x.hidden||x.value===OTHER?!!(o&&o.value.trim()):!!x.value;}
 else if(r==='tel-opt'){const m=telMsg(el);ok=!m;if(m)box.querySelector('.err').textContent=m;}
 else if(r==='num-opt'){const v=el.value.trim();ok=!el.validity.badInput&&(!v||parseFloat(v)>=0);}
 else if(r==='email-opt'){const v=el.value.trim();ok=!v||okMail(v);}
 else{const v=el.value.trim();ok=r==='email'?okMail(v):r==='trn'?/^\d{15}$/.test(v):!!v;
  if(ok&&el.dataset.tel){const m=telMsg(el);ok=!m;box.querySelector('.err').textContent=m||'';}
  else if(!ok&&el.dataset.tel)box.querySelector('.err').textContent=el.dataset.tel==='land'?'Please enter a landline number.':'Please enter a mobile number.';}
 box.classList.toggle('bad',!ok);return ok;
};
const entHasData=en=>{const ld=TBL[en.closest('.ents').dataset.k].lead||'name';return $$('[data-key]',en).some(y=>y.type!=='checkbox'&&y.dataset.key!==ld&&y.value.trim()&&y.value!==OTHER);};
const checkF=f=>{const r=f.dataset.ereq,x=f.querySelector('[data-key]');let v=x.value.trim();let ok,msg='';
 if(r==='resp'){const o=f.querySelector('input.other');v=x.value===OTHER?(o?o.value.trim():''):v;ok=!!v;}
 else if(r==='text')ok=!!v;else if(r==='email')ok=okMail(v);else if(r==='email-opt')ok=!v||okMail(v);
 else if(r==='ubo-name'){ok=!!v||!entHasData(f.closest('.ent'));msg=ok?'':(x.dataset.key==='co'?'Enter the company name, or clear this entry.':'Enter the name, or clear this beneficial owner.');}
 else if(r==='num-opt'){ok=!v||parseFloat(v)>=0;msg=ok?'':'Enter a number.';}
 else if(r==='tel'){msg=v?telMsg(x):'Required.';ok=!msg;}
 else if(r==='tel-opt'){msg=telMsg(x);ok=!msg;}
 else if(r==='pct'||r==='pct-opt'){const n=parseFloat(v);ok=(r==='pct-opt'&&!v)||(n>0&&n<=100);msg=ok?'':(v?'Enter 0 to 100.':'Required.');}
 else if(r==='eid'||r==='eid-opt'){ok=(r==='eid-opt'&&!v)||EID_RE.test(v);msg=ok?'':(v?'Use the format 784-0000-0000000-0 (15 digits).':'Required.');}
 const er=f.querySelector('.err');if(er)er.textContent=msg||(r.startsWith('email')?'Enter a valid email.':'Required.');
 f.classList.toggle('bad',!ok);return ok;};
const validStep=n=>{
 const st=steps[n];let bad=0,first=null;
 $$('[data-req]',st).forEach(b=>{if(!checkBox(b)){bad++;first=first||b;}});
 $$('.ent',st).forEach(en=>{let eb=0;$$('.f[data-ereq]',en).forEach(f=>{if(en.classList.contains('nr')&&f.classList.contains('uae'))return;if(f.hidden)return;if(!checkF(f)){eb++;}});en.classList.toggle('bad-in',!!eb);if(eb){bad+=eb;setOpen(en,true);first=first||en.querySelector('.f.bad');}});
 if(n===DOCS){const [db,df]=checkDocs();bad+=db;first=first||df;}
 if(n===OWN&&!updShare(true)){bad++;first=first||$('#shareTot');}
 if(bad){$('#sum').textContent=`${n===OWN&&!updShare()&&bad===1?'Owner / partner shares must add up to 100% before you continue.':`Please complete ${bad} highlighted ${n===DOCS?'upload':'field'}${bad>1?'s':''}.`}`;first.scrollIntoView({behavior:'auto',block:'center'});const fc=first.querySelector&&first.querySelector('input:not(.cc),select,textarea');if(fc)fc.focus({preventScroll:true});}
 return !bad;
};

// events
document.addEventListener('click',e=>{
 const t=e.target;
 const add=t.closest('[data-add]');if(add){const en=addEnt(add.dataset.add,true,true);en.querySelector('[data-key]').focus();save();}
 const rm=t.closest('[data-rm]');if(rm){const box=rm.closest('.ents');rm.closest('.ent').remove();renum(box);if(!box.querySelector('.ent:not(.shut)'))setOpen(box.lastElementChild,true);save();}
 const tg=t.closest('.ent-tg');if(tg){const en=tg.closest('.ent'),open=en.classList.contains('shut');[...en.parentElement.children].forEach(x=>setOpen(x,false));setOpen(en,open);}
 const go=t.closest('[data-go]');if(go&&!go.disabled){const n=+go.dataset.go;if(n<=maxSeen)show(n,true);}
});
document.addEventListener('focusin',e=>{if(e.target.matches('[data-copy]'))fillCopy(e.target);});
document.addEventListener('pointerdown',e=>{if(e.target.matches('[data-copy]'))fillCopy(e.target);});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.matches('[data-copy]')){doCopy(t);return;}
 if(t.id==='country'){(async()=>{await fillState();await fillCity();await fillPostal();setCC();update();save();})();}
 if(t.id==='state'){(async()=>{await fillCity();await fillPostal();update();save();})();}
 if(t.id==='city'||t.id==='city_other'){(async()=>{await fillPostal(true);update();})();}
 if(t.id==='fz_country'){(async()=>{await fillFzCity();fillZones();update();save();})();}
 if(t.id==='fz_city')fillZones();
 if(t.id==='entity'&&FZ_ENTITY.has(t.value)){const y=$('input[name=ftz][value=Yes]');y.checked=true;}
 if(t.name==='ftz'&&t.value==='Yes'&&!$('#fz_name').value.trim())$('#fz_name').value=$('#legal_name').value.trim();
 if(t.id==='entity'&&FZ_ENTITY.has(t.value)&&!$('#fz_name').value.trim())$('#fz_name').value=$('#legal_name').value.trim();
 update();
 const box=t.closest('[data-req]');if(box)box.classList.remove('bad');
 save();
});
document.addEventListener('input',e=>{
 const t=e.target;
 const box=t.closest('[data-req]');if(box)box.classList.remove('bad');
 const f=t.closest('.f');if(f)f.classList.remove('bad');
 save();
});
let sending=false;
$('#f').addEventListener('submit',e=>{
 e.preventDefault();
 if(sending)return;
 if(!validStep(cur))return;
 if(editing&&cur<steps.length-1){show(steps.length-1,true);return;}
 if(cur<steps.length-1){show(cur+1,true);return;}
 submitForm();
});
$('#back').addEventListener('click',()=>{if(!sending)show(Math.max(0,cur-1),true);});

// signature
const cv=$('#sig'),ctx=cv.getContext('2d');let drawing=false,signed=false,last=null;
const size=()=>{const r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;ctx.setTransform(d,0,0,d,0,0);ctx.lineWidth=2.2;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#0b1f5c';ctx.fillStyle='#0b1f5c';signed=false;$('#sigph').style.display='';};
const pt=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
cv.addEventListener('pointerdown',e=>{drawing=true;last=pt(e);cv.setPointerCapture(e.pointerId);ctx.beginPath();ctx.arc(last.x,last.y,1,0,7);ctx.fill();});
cv.addEventListener('pointermove',e=>{if(!drawing)return;const p=pt(e);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();last=p;if(!signed){signed=true;$('#sigph').style.display='none';cv.closest('[data-req]').classList.remove('bad');}});
const end=()=>{drawing=false};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
$('#sigclear').addEventListener('click',size);
let lastW=0;const ro=new ResizeObserver(()=>{const w=cv.clientWidth;if(w&&w!==lastW){lastW=w;size();}});ro.observe(cv);
$('#sigdate').textContent='Date: '+new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});

// save and restore on this device
const KEY='stellarres_einv_v1';let tSave;
const save=()=>{clearTimeout(tSave);tSave=setTimeout(()=>{try{
 const v={};$$('#f [name]').forEach(x=>{if(x.type==='radio'){if(x.checked)v[x.name]=x.value;}else if(x.type==='checkbox')v[x.name]=x.checked;else v[x.name]=x.value;});
 const ents={};Object.keys(counters).forEach(k=>ents[k]=[...$(`.ents[data-k="${k}"]`).children].map(en=>+en.dataset.i));
 localStorage.setItem(KEY,JSON.stringify({v,ents,cur,maxSeen,cc:[...ccTouched]}));
 $('#saved').textContent='Progress saved on this device.';
}catch(_){}},400);};
const setVal=(name,val)=>{const els=$$(`#f [name="${CSS.escape(name)}"]`);els.forEach(x=>{if(x.type==='radio')x.checked=x.value===val;else if(x.type==='checkbox')x.checked=!!val;else x.value=val;});};
let data=null;try{data=JSON.parse(localStorage.getItem(KEY)||'null')}catch(_){}
Object.keys(counters).forEach(k=>{
 const ids=data&&data.ents&&data.ents[k]&&data.ents[k].length?data.ents[k]:[0];
 ids.forEach((id,j)=>{counters[k]=id;addEnt(k,j>0,false);});
 counters[k]=Math.max(...ids)+1;
});
(async()=>{
 const v=data&&data.v;
 if(v){ccTouched=new Set(data.cc||[]);['country','fz_country'].forEach(n=>{if(v[n]!=null)setVal(n,v[n]);});}
 await fillState();if(v&&v.state!=null)setVal('state',v.state);
 await fillCity();if(v&&v.city!=null)setVal('city',v.city);
 if(v&&v.city_other!=null)setVal('city_other',v.city_other);
 await fillPostal();if(v&&v.postal!=null)setVal('postal',v.postal);
 await fillFzCity();if(v&&v.fz_city!=null)setVal('fz_city',v.fz_city);
 fillZones();
 const geoKeys=['country','fz_country','state','city','postal','fz_city'];
 if(v){Object.entries(v).forEach(([n,val])=>{if(!geoKeys.includes(n))setVal(n,val);});maxSeen=Math.min(data.maxSeen||0,steps.length-1);}else setCC();
 $$('.ents').forEach(b=>{[...b.children].forEach((en,j,a)=>{setOpen(en,j===a.length-1);const nr=en.querySelector('[data-key=nonres]');if(nr)en.classList.toggle('nr',nr.checked);});});
 update();
 show(data&&data.cur?Math.min(data.cur,steps.length-1):0,false);
})();

// ---------------- live submission: documents to Stellarres' Google Drive, then /api/submit ----------------
const INVITE=(()=>{try{return(new URLSearchParams(location.search).get('r')||'').replace(/[^A-Za-z0-9-]/g,'').slice(0,40);}catch(_){return '';}})();
const pickVal=id=>{const x=$('#'+id),o=$('#'+id+'_other');if(!x)return '';if(x.hidden||x.value===OTHER)return o?o.value.trim():'';return x.value.trim();};
const val=id=>{const x=$('#'+id);return x?x.value.trim():'';};
const ph=name=>{const x=$(`[name="${name}"]`),cc=$(`[name="${name}_cc"]`);return {dial:((cc&&cc.value)||'').replace(/\D/g,''),number:x?x.value.trim():''};};
// Form keys per section -> field names in lib/schema.js
const PERSON_MAP={name:'fullName',share:'share',pos:'role',nat:'nationality',dob:'dob',nonres:'nonResident',eid:'eid',eidx:'eidExpiry',pp:'passportNo',ppx:'passportExpiry',mob:'phone',mail:'email'};
const CONTACT_MAP={name:'fullName',pos:'position',nat:'nationality',mob:'mobile',cno:'contactNo',mail:'email'};
const TRADE_MAP={co:'company',name:'contactName',pos:'position',mob:'mobile',cno:'contactNo',mail:'email',terms:'terms',lim:'creditLimit',days:'creditDays'};
const GMAP={own:['owners',PERSON_MAP],ubo:['ubo',PERSON_MAP],sig:['signatories',{...PERSON_MAP,desig:'designation'}],apr:['accountDept',{name:'fullName',desig:'designation',resp:'responsibility',nat:'nationality',mob:'phone',mail:'email'}],
 mcp:['mainContacts',CONTACT_MAP],pur:['purchasing',CONTACT_MAP],wh:['warehouse',CONTACT_MAP],sup:['suppliers',TRADE_MAP],cus:['customers',TRADE_MAP]};
const IDX={};
const people=k=>{const out=[],[gname,map]=GMAP[k],lead=TBL[k].lead;
 [...$(`.ents[data-k="${k}"]`).children].forEach(en=>{
  if(lead&&!en.querySelector(`[data-key=${lead}]`).value.trim())return; // optional entry left blank
  const nr=!!(en.querySelector('[data-key=nonres]')||{}).checked,credit=(en.querySelector('[data-key=terms]')||{}).value==='Credit',it={};
  $$('[data-key]',en).forEach(x=>{const key=x.dataset.key,f=map[key];if(!f)return;
   if(x.type==='checkbox'){it[f]=x.checked;return;}
   if((key==='eid'||key==='eidx')&&nr)return;
   if((key==='lim'||key==='days')&&!credit)return;
   if(x.dataset.tel){const cc=x.parentElement.querySelector('.cc');if(x.value.trim())it[f]={dial:((cc&&cc.value)||'').replace(/\D/g,''),number:x.value.trim()};return;}
   let v=x.value.trim();if(x.tagName==='SELECT')v=x.value===OTHER?(($('#'+CSS.escape(x.id)+'_other')||{}).value||'').trim():x.value;
   if(v)it[f]=v;});
  if(k==='sig'||k==='ubo'){const c=en.querySelector('[data-copy]');if(c&&c.value&&c.value!=='__new'){const oi=[...$('.ents[data-k=own]').children].findIndex(o=>o.dataset.i===c.value);if(oi>=0)it.sameAsOwner=`Owner / Partner ${oi+1}`;}}
  IDX[`${k}_${en.dataset.i}`]=[gname,out.length];out.push(it);});
 return out;};
const sigData=()=>{const w=Math.min(600,cv.width),h=Math.max(1,Math.round(cv.height*w/cv.width));const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(cv,0,0,w,h);return c.toDataURL('image/png');};
const collect=()=>{
 const v={legalName:val('legal_name'),tradeLicenceNo:val('tl_no'),entityType:pickVal('entity'),establishmentDate:val('inc_date'),tradeLicenceExpiry:val('tl_exp'),
  address:val('address'),poBox:val('pobox'),country:pickVal('country'),city:pickVal('city'),landline:ph('landline'),mobile:ph('mobile'),
  freeZone:radio('ftz'),contactName:val('pc_name'),designation:val('pc_desig'),companyEmail:val('co_email'),
  vatRegistered:radio('vat_reg'),tin:val('tin'),ctNumber:val('ct_no'),vatGroup:radio('vat_group'),iorNumber:val('ior'),phase:radio('phase'),aspAppointed:radio('asp'),peppol:radio('peppol'),implDate:val('impl_date'),
  annualSales:val('sales'),
  filledByName:val('by_name'),filledByPosition:val('by_pos'),filledByPhone:ph('by_tel'),filledByEmail:val('by_mail'),declaration:$('#agree').checked,signature:signed?sigData():''};
 if(!$('#qState').hidden)v.state=pickVal('state');
 if(!$('#qPostal').hidden)v.postalCode=pickVal('postal');
 if(v.country==='United Arab Emirates'&&UAE_CITY[v.city])v.emirate=UAE_CITY[v.city];
 if(v.freeZone==='Yes'){v.freeZoneEntityName=val('fz_name');v.freeZoneCountry=pickVal('fz_country');v.freeZoneCity=pickVal('fz_city');v.freeZoneUae=pickVal('fz_zone');}
 if(v.vatRegistered==='Yes')v.trn=val('trn');
 if(v.vatGroup==='Yes')v.vatGroupName=val('group_name');
 if(v.aspAppointed==='Yes'||v.aspAppointed==='In progress')v.aspName=val('asp_name');
 if(v.peppol==='Yes')v.peppolId=val('peppol_id');
 Object.keys(IDX).forEach(k=>delete IDX[k]);
 Object.keys(GMAP).forEach(k=>{v[GMAP[k][0]]=people(k);});
 v.docs={};
 return v;};
const COSLOT={co_tl:'tradeLicenceFile',co_vat:'vatCertFile',co_ct:'ctCertFile',co_ejari:'ejariFile',co_audit:'auditFile'};
const slotOf=id=>{if(COSLOT[id])return COSLOT[id];const m=/^(own|ubo|sig)_(\d+)_(pp|visa|eid)$/.exec(id);if(!m)return null;const g=IDX[`${m[1]}_${m[2]}`];
 return g?`${g[0]}.${g[1]}.${{pp:'passport',visa:'visa',eid:'eid'}[m[3]]}`:null;};
const setStatus=h=>{$('#status').innerHTML=h;};
async function mapLimit(items,limit,fn){const out=new Array(items.length);let i=0;
 await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{while(i<items.length){const k=i++;out[k]=await fn(items[k]);}}));return out;}
async function compressImage(file){
 if(!/^image\/(jpeg|png)$/.test(file.type)||file.size<400*1024||typeof createImageBitmap!=='function')return file;
 try{const bmp=await createImageBitmap(file);const s=Math.min(1,2000/Math.max(bmp.width,bmp.height));const c=document.createElement('canvas');
  c.width=Math.round(bmp.width*s);c.height=Math.round(bmp.height*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.82));if(!blob||blob.size>=file.size)return file;
  return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'});}catch(_){return file;}}
// Vercel accepts request bodies up to 4.5 MB, so bigger files go up in parts and are joined again on the server.
const PART=3.5*1024*1024;
async function uploadPart(ticket,q,blob){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),120000);
 try{const r=await fetch('/api/upload?'+new URLSearchParams(q),{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Upload-Ticket':ticket.token},body:blob,signal:ctrl.signal});
  const d=await r.json().catch(()=>null);
  if(!r.ok||!d||!d.ok||!d.id)throw new Error((d&&d.error)||`Upload failed (${r.status})`);return d.id;}
 finally{clearTimeout(timer);}}
async function uploadFile(ticket,slot,n,file,origName,onBytes){
 const parts=Math.max(1,Math.ceil(file.size/PART)),ids=[];
 for(let p=0;p<parts;p++){const blob=file.slice(p*PART,Math.min(file.size,(p+1)*PART));let id;
  for(let a=0;a<2&&!id;a++){try{id=await uploadPart(ticket,{slot,n,part:p+1,parts,name:origName,type:file.type},blob);}catch(e){console.error(e);if(a)throw new Error(`We could not upload your documents (${e.message}).`);}}
  ids.push(id);onBytes(blob.size);}
 return ids;}
async function submitForm(){
 const v=collect();renderDocs();
 const sends=[];
 $$('.up').forEach(u=>{const id=u.dataset.up,slot=slotOf(id);if(!slot)return;
  if(naState[id]&&!u.dataset.optional){v.docs[slot]={na:true};return;}
  const f=FILES[id]||[];if(f.length)v.docs[slot]={files:f.map(x=>({name:x.name}))};
  f.forEach((file,n)=>sends.push([slot,file,n]));});
 const errs=validate(v);
 if(Object.keys(errs).length){console.warn(errs);const k=Object.keys(errs)[0];
  setStatus(`<div class="alert">Some details need another look before submitting (${esc(k)}: ${esc(errs[k])}). Please check the sections above, or email accounts@stellarres.com if this keeps happening.</div>`);return;}
 sending=true;const btn=$('#next'),back=$('#back');btn.disabled=true;back.disabled=true;btn.innerHTML='<span class="spin"></span>Submitting';
 try{
  setStatus('<div class="uploading"><span id="upText">Preparing your documents</span><div class="bar"><span id="upBar"></span></div></div>');
  const r=await fetch('/api/upload-token',{method:'POST'});const ticket=await r.json().catch(()=>null);
  if(!r.ok||!ticket||!ticket.token)throw new Error((ticket&&ticket.error)||'We could not start the document upload.');
  let uploaded=[];
  if(sends.length){
   const prepared=await Promise.all(sends.map(async([slot,file,n])=>[slot,await compressImage(file),n,file.name]));
   const upText=$('#upText'),bar=$('#upBar'),total=prepared.reduce((a,[,f])=>a+f.size,0)||1;let sent=0,done=0;
   upText.textContent=`Uploading documents securely (0 of ${prepared.length} done)`;
   uploaded=await mapLimit(prepared,3,async([slot,file,n,orig])=>{
    const ids=await uploadFile(ticket,slot,n,file,orig,b=>{sent+=b;bar.style.width=Math.min(100,sent/total*100)+'%';});
    done++;upText.textContent=`Uploading documents securely (${done} of ${prepared.length} done)`;
    return {field:slot,n,ids,name:orig,contentType:file.type,size:file.size};});
  }
  setStatus('<div class="uploading"><span id="sendText">Preparing your PDF</span><div class="note">This can take up to a minute. Please keep this page open.</div></div>');
  const tm=setTimeout(()=>{const s=$('#sendText');if(s)s.textContent='Sending your details to Stellarres';},9000);
  const res=await fetch('/api/submit',{method:'POST',headers:{'Content-Type':'application/json','X-Upload-Ticket':ticket.token},
   body:JSON.stringify({values:v,files:uploaded,hp:$('#hp').value,invite:INVITE})});
  clearTimeout(tm);
  const data=await res.json().catch(()=>({}));
  if(!res.ok||!data.ok)throw new Error(data.error||'Something went wrong while submitting.');
  clearTimeout(tSave);try{localStorage.removeItem(KEY)}catch(_){}
  $('#donemsg').textContent=`Stellarres will review the details for ${v.legalName} and update your customer record for UAE e-Invoicing.`;
  $('#doneref').textContent=data.ref;
  const copyTo=data.copyTo||v.filledByEmail;
  $('#donemail').innerHTML=copyTo?`A copy has been sent to <b>${esc(copyTo)}</b>.`:'';
  setStatus('');document.body.classList.add('sent');window.scrollTo(0,0);
 }catch(err){console.error(err);
  setStatus(`<div class="alert">${esc(err.message||'Submission failed.')} Please try again, or email accounts@stellarres.com if it keeps happening.</div>`);
  btn.disabled=false;back.disabled=false;btn.textContent='Submit form';sending=false;}
}
