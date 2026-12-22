/* منصة تحليل الاختبارات المعيارية والمعالجة — المعالجة تتم داخل المتصفح فقط */
(function(){
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const MEAS=[{k:'diag',name:'القياس التشخيصي',short:'التشخيصي',date:'١ ديسمبر'},{k:'prog',name:'قياس التقدم',short:'التقدم',date:'١٥ ديسمبر'},{k:'impact',name:'قياس الأثر',short:'الأثر',date:'٢٩ ديسمبر'}];
const MK={diag:0,prog:1,impact:2};
const LS_DATA='stdtest_data_v1', LS_FOL='stdtest_follow_v1', LS_FB='stdtest_fb_v1';
const CREDIT='فكرة وتصميم: عضو الفريق التنفيذي بمحافظة الدوادمي - قطاع السر - عبدالله خالد العتيبي';
const COPY='© ١٤٤٨هـ عبدالله خالد العتيبي – جميع الحقوق محفوظة، يُمنع النسخ أو إعادة النشر دون إذن';

/* ---------- أدوات ---------- */
const ARD='٠١٢٣٤٥٦٧٨٩';
function ar(v){ if(v===null||v===undefined) return '—'; return String(v).replace(/[0-9]/g,d=>ARD[+d]); }
function pct(v,d=1){ if(v===null||v===undefined||isNaN(v)) return '—'; const r=Math.round(v*Math.pow(10,d))/Math.pow(10,d); let s=(d===0||Number.isInteger(r))?String(Math.round(r*10)/10):r.toFixed(d); return ar(s)+'٪'; }
function diff(v){ if(v===null||v===undefined||isNaN(v)) return '—'; const r=Math.round(v*10)/10; if(r===0) return '٠'; return (r>0?'+':'−')+ar(Math.abs(r)); }
function diffCls(v){ if(v===null||v===undefined||isNaN(v)) return ''; const r=Math.round(v*10)/10; return r>0?'up':r<0?'down':'flat'; }
function esc(s){ return String(s===null||s===undefined?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function toast(m){ const t=$('#toast'); t.textContent=m; t.style.display='block'; clearTimeout(toast._t); toast._t=setTimeout(()=>t.style.display='none',3200); }
function normTxt(s){ return String(s||'').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim(); }
function cleanName(s){ return String(s||'').replace(/[⚑●⚠•*]/g,'').replace(/\s+/g,' ').trim(); }
function normName(s){ return normTxt(cleanName(s)).replace(/[^ء-ي ]/g,'').replace(/\s+/g,' ').trim(); }
function idKey(id){ const d=ar2en(String(id||'')).replace(/[^0-9]/g,''); return d.slice(-4); }
function ar2en(s){ return String(s).replace(/[٠-٩]/g,d=>String(ARD.indexOf(d))); }
function catOf(v){ if(v===null||v===undefined||isNaN(v)) return 'na'; return v>=80?'ok':v>=50?'mid':'bad'; }
const CATN={ok:'متمكن',mid:'قريب من التمكن',bad:'يحتاج دعمًا',na:'غير مرصود'};
function pill(c){ return '<span class="pill c-'+c+'">'+CATN[c]+'</span>'; }
function load(k,def){ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):def; }catch(e){ return def; } }
function save(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ toast('تعذر الحفظ على هذا الجهاز'); return false; } }

const LS_DATA2='stdtest_data_v2';
const ORDS=['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر','الحادي عشر','الثاني عشر','الثالث عشر','الرابع عشر','الخامس عشر','السادس عشر','السابع عشر','الثامن عشر','التاسع عشر','العشرون'];
const SLOT_DATES=['١ ديسمبر','١٥ ديسمبر','٢٩ ديسمبر'];
const TYPE_IDX={diag:0,prog:1,impact:2};
const TYPE_NAME={diag:'القياس التشخيصي',prog:'قياس التقدم',impact:'قياس الأثر'};
function ordOf(i){ return ORDS[i]||ar(i+1); }
function slotTitle(i){ return 'الاختبار '+ordOf(i)+(i<3?' ('+TYPE_NAME[['diag','prog','impact'][i]]+')':''); }
let SLOTSEQ=0;
function newSlot(){ SLOTSEQ++; return {key:'s'+Date.now().toString(36)+'_'+SLOTSEQ, parsed:null}; }
function initStore(){
  let d=load(LS_DATA2,null);
  if(!d||!Array.isArray(d.slots)){
    const old=load(LS_DATA,{});
    d={slots:[0,1,2].map(()=>newSlot())};
    ['diag','prog','impact'].forEach((k,i)=>{ if(old&&old[k]&&old[k].students) d.slots[i].parsed=old[k]; });
  }
  while(d.slots.length<3) d.slots.push(newSlot());
  return d;
}
let DATA=initStore();   // {slots:[{key, parsed}]}
function saveData(){ save(LS_DATA2,DATA); }
function DP(k){ const s=DATA.slots.find(x=>x.key===k); return s?s.parsed:null; }
function slotIdx(k){ return DATA.slots.findIndex(x=>x.key===k); }

let FOL=load(LS_FOL,{});     // {studentKey:[sessions]}
let FBS=load(LS_FB,{});      // feedback documentation fields

/* ---------- قراءة ملف الإكسل ---------- */
const MATH_DOMS=['الاعداد','القياس والهندسه','الجبر','البيانات والاحتمالات','الجبر والدوال','الهندسه','الاحصاء'];
const SCI_DOMS=['علم الاحياء','الكيمياء','الفيزياء','العلوم الفيزيائيه','علوم الارض','علوم البيئه'];
function isBlank(v){ return v===null||v===undefined||(typeof v==='string'&&v.trim()===''); }
function toNum(v){ if(isBlank(v)) return null; if(typeof v==='number') return v<=1.0001&&v>0? v*100 : v; const n=parseFloat(ar2en(String(v)).replace(/[٪%]/g,'')); return isNaN(n)?null:n; }
function isUngradedTxt(v){ const t=normTxt(v); return /لم ترصد|غير مرصود|لم يرصد|لم ترصد درجته/.test(t); }

function parseWorkbook(wb, fileName, slot){
  const sheets=wb.SheetNames.map(n=>({name:n, rows:XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null})}));
  let meta={school:'',id:'',grade:'',gender:'',type:'',authority:''};
  let allText='';
  sheets.forEach(s=>s.rows.slice(0,12).forEach(r=>r.forEach(c=>{ if(typeof c==='string') allText+=' '+c; })));
  // raw sheet school row
  for(const s of sheets){
    const hi=s.rows.findIndex(r=>r.some(c=>normTxt(c)==='الرقم الوزاري')&&r.some(c=>normTxt(c)==='المدرسه'));
    if(hi>=0 && s.rows[hi+1]){
      const h=s.rows[hi].map(c=>normTxt(c)), r=s.rows[hi+1];
      const g=k=>{const i=h.indexOf(k); return i>=0?r[i]:null;};
      meta.gender=g('الجنس')||''; meta.school=g('المدرسه')||''; meta.id=g('الرقم الوزاري')!=null?String(g('الرقم الوزاري')):''; meta.grade=g('الصف')||''; meta.authority=g('سلطه المدرسه')||'';
      meta.schoolRow={}; h.forEach((c,i)=>{ if(c) meta.schoolRow[c]=r[i]; });
    }
  }
  // title line
  let title='';
  for(const s of sheets){ for(const r of s.rows.slice(0,8)){ for(const c of r){ if(typeof c==='string'&&/نتائج/.test(c)&&/–|-|—/.test(c)&&c.length>15){ if(!title||/نتائج (القياس|قياس)/.test(c)) title=c; } } } }
  if(title){
    const parts=title.split(/\s*[–—-]\s*/).map(x=>x.trim()).filter(Boolean);
    if(!meta.school && parts[1]) meta.school=parts[1];
    if(!meta.grade && parts[2]) meta.grade=parts[2].replace(/\(.*?\)/,'').trim();
    const gm=title.match(/\((بنين|بنات)\)/); if(!meta.gender && gm) meta.gender=gm[1];
  }
  if(!meta.gender){ const gm=(title+' '+meta.school).match(/(بنين|بنات)/); if(gm) meta.gender=gm[1]; }
  // measurement type
  const tN=normTxt(title||'');
  if(/تشخيص/.test(tN)) meta.type='diag'; else if(/تقدم/.test(tN)) meta.type='prog'; else if(/اثر/.test(tN)) meta.type='impact';
  if(!meta.type){ const fn=normTxt(fileName||''); if(/تشخيص/.test(fn)) meta.type='diag'; else if(/تقدم/.test(fn)) meta.type='prog'; else if(/اثر/.test(fn)) meta.type='impact'; }
  if(!meta.type){ const a=normTxt(allText); if(/تشخيص/.test(a)&&!/تقدم/.test(a)) meta.type='diag'; else if(/قياس التقدم|نتائج التقدم/.test(a)) meta.type='prog'; }
  const detected=meta.type; if(!meta.type) meta.type=slot;
  // students: prefer «نتائج الطلاب»
  let stu=null, hdr=null, hdrIdx=-1;
  const order=sheets.slice().sort((a,b)=>(normTxt(a.name)==='نتائج الطلاب'?-1:0)-(normTxt(b.name)==='نتائج الطلاب'?-1:0));
  for(const s of order){
    const i=s.rows.findIndex(r=>r.some(c=>normTxt(c)==='اسم الطالب'));
    if(i>=0){ stu=s; hdrIdx=i; hdr=s.rows[i].map(c=>String(c||'').trim()); break; }
  }
  if(!stu) throw new Error('لم يُعثر على جدول «اسم الطالب» في الملف. تأكد من رفع ملف نتائج الاختبار المعياري بصيغة الوزارة.');
  const H=hdr.map(h=>normTxt(h).replace(/[%٪]/g,'').trim());
  const find=(...names)=>{ for(const n of names){ const i=H.indexOf(n); if(i>=0) return i; } return -1; };
  const cName=find('اسم الطالب'), cId=find('رقم الهويه','رقم الهوية','السجل المدني');
  const cMath=find('الرياضيات','نسبه الرياضيات'), cSci=find('العلوم','نسبه العلوم');
  const cMathCat=find('فئه الرياضيات'), cSciCat=find('فئه العلوم');
  const cTot=find('النسبه الاجماليه'), cTotCat=find('الفئه العامه','الفئه');
  if(cMath<0||cSci<0) throw new Error('لم يُعثر على عمودَي الرياضيات والعلوم في الملف.');
  // group header row above (الرياضيات / العلوم) if present
  const grp=hdrIdx>0?stu.rows[hdrIdx-1]:null;
  const domains=[]; // {name, col, subj}
  H.forEach((h,i)=>{
    if(!h||i===cName||i===cId||i===cMath||i===cSci||i===cMathCat||i===cSciCat||i===cTot||i===cTotCat) return;
    if(/الفئه|فئه|الهويه|الجنس|الفصل|الصف/.test(h)) return;
    const dn=h.replace(/^مجال /,'').trim();
    let subj=null;
    if(MATH_DOMS.includes(dn)) subj='math'; else if(SCI_DOMS.includes(dn)) subj='sci';
    else if(cMathCat>=0){ if(i>cMathCat && i<cSci) subj='math'; else if(i>cSciCat && (cTot<0||i<cTot)) subj='sci'; }
    else { if(i>cTot && domains.filter(d=>d.subj==='math').length<2 && !SCI_DOMS.includes(dn)) subj = (MATH_DOMS.some(m=>dn.includes(m))?'math':'sci'); }
    if(!subj) return;
    // check the column is numeric
    const vals=stu.rows.slice(hdrIdx+1).map(r=>r[i]).filter(v=>!isBlank(v));
    if(!vals.length || !vals.some(v=>typeof v==='number'||/^[\d٠-٩.]+%?$/.test(String(v).trim()))) return;
    const orig=hdr[i].replace(/[%٪]/g,'').replace(/^مجال\s+/,'').trim();
    domains.push({name:orig,col:i,subj});
  });
  const students=[];
  for(let r=hdrIdx+1;r<stu.rows.length;r++){
    const row=stu.rows[r]; const nm=row[cName];
    if(isBlank(nm)||typeof nm!=='string') continue;
    if(/^(نتيجه|النتائج|اسم الطالب)/.test(normTxt(nm)) && nm.length<20) continue;
    const st={name:cleanName(nm), id:isBlank(row[cId])?'':String(row[cId]).trim(), math:null, sci:null, total:null, dom:{}, ungMath:false, ungSci:false};
    st.math=toNum(row[cMath]); st.sci=toNum(row[cSci]); st.total=cTot>=0?toNum(row[cTot]):null;
    st.rawMath=st.math; st.rawSci=st.sci; st.rawTotal=st.total; st.rawDom={};
    if(cMathCat>=0 && isUngradedTxt(row[cMathCat])) st.ungMath=true;
    if(cSciCat>=0 && isUngradedTxt(row[cSciCat])) st.ungSci=true;
    if(isBlank(row[cMath])) st.ungMath=true;
    if(isBlank(row[cSci])) st.ungSci=true;
    domains.forEach(d=>{ st.dom[d.name]=toNum(row[d.col]); st.rawDom[d.name]=st.dom[d.name]; });
    const domAllZero=sub=>{ const ds=domains.filter(d=>d.subj===sub); return ds.length>0 && ds.every(d=>st.dom[d.name]===0||st.dom[d.name]===null); };
    // raw sheet without category columns: zero in subject and all its domains = unrecorded
    if(cMathCat<0 && st.math===0 && domAllZero('math')) st.ungMath=true;
    if(cSciCat<0 && st.sci===0 && domAllZero('sci')) st.ungSci=true;
    if(cTotCat>=0 && isUngradedTxt(row[cTotCat]) && !st.ungMath && !st.ungSci){ if(st.sci===0) st.ungSci=true; else if(st.math===0) st.ungMath=true; }
    if(st.ungMath){ st.math=null; domains.filter(d=>d.subj==='math').forEach(d=>st.dom[d.name]=null); }
    if(st.ungSci){ st.sci=null; domains.filter(d=>d.subj==='sci').forEach(d=>st.dom[d.name]=null); }
    if(st.total===null && st.rawMath!==null && st.rawSci!==null) st.total=(st.rawMath+st.rawSci)/2;
    st.rawTotal=st.total;
    if(st.ungMath||st.ungSci) st.total=null;
    st.mathCat=st.ungMath?'na':catOf(st.math); st.sciCat=st.ungSci?'na':catOf(st.sci);
    st.cat=(st.ungMath||st.ungSci)?'na':catOf(st.total);
    st.nname=normName(st.name); st.idk=idKey(st.id);
    students.push(st);
  }
  if(!students.length) throw new Error('لا توجد نتائج طلاب في الملف.');
  const stage=normTxt(meta.grade).includes('متوسط')?'متوسط':normTxt(meta.grade).includes('ابتدائ')?'ابتدائي':'';
  return {meta:{school:String(meta.school||'').trim(), id:meta.id, grade:String(meta.grade||'').trim(), gender:String(meta.gender||'').trim(), type:meta.type, detected, stage, fileName:fileName||'', schoolRow:meta.schoolRow||null},
    domains:domains.map(d=>({name:d.name,subj:d.subj})), students, uploadedAt:new Date().toISOString()};
}

/* ---------- دمج القياسات ---------- */
function activeKeys(){ return DATA.slots.filter(s=>s.parsed).map(s=>s.key); }
function latestKey(){ const a=activeKeys(); return a.length?a[a.length-1]:null; }
function prevKeyOf(k){ const a=activeKeys(); const i=a.indexOf(k); return i>0?a[i-1]:null; }
function measName(k){ const i=slotIdx(k); if(i<0) return '—'; const P=DP(k); const t=P&&P.meta.detected?TYPE_NAME[P.meta.detected]:''; return 'الاختبار '+ordOf(i)+(t&&i>=3?' ('+t+')':i<3?' ('+TYPE_NAME[['diag','prog','impact'][i]]+')':''); }
function measShort(k){ const i=slotIdx(k); return i<0?'—':'الاختبار '+ordOf(i); }
function buildStudents(){
  const keys=activeKeys(); const list=[];
  keys.forEach(k=>{
    DP(k).students.forEach(s=>{
      let m=null;
      if(s.idk) m=list.find(x=>x.idk===s.idk && x.nname===s.nname);
      if(!m && s.idk){ const c=list.filter(x=>x.idk===s.idk && !x.recs[k]); if(c.length===1 && similar(c[0].nname,s.nname)) m=c[0]; }
      if(!m){ const c=list.filter(x=>x.nname===s.nname && !x.recs[k]); if(c.length===1 && (!s.idk||!c[0].idk||c[0].idk===s.idk)) m=c[0]; }
      if(!m){ const c=list.filter(x=>!x.recs[k] && (!s.idk||!x.idk) && similar(x.nname,s.nname)); if(c.length===1) m=c[0]; }
      if(!m){ m={key:(s.nname+'|'+(s.idk||'')), name:s.name, nname:s.nname, id:s.id, idk:s.idk, recs:{}}; list.push(m); }
      if(!m.id && s.id){ m.id=s.id; m.idk=s.idk; }
      m.recs[k]=s;
    });
  });
  // ensure unique keys
  const seen={}; list.forEach(m=>{ if(seen[m.key]){ m.key=m.key+'#'+(++seen[m.key]); } else seen[m.key]=1; });
  list.forEach(m=>{ m.latest=null; for(let i=keys.length-1;i>=0;i--){ if(m.recs[keys[i]]){ m.latest=keys[i]; break; } } m.status=progressStatus(m); });
  return list;
}
function similar(a,b){ if(a===b) return true; const wa=a.split(' '), wb=b.split(' '); if(wa[0]!==wb[0]) return false; const sa=new Set(wa), sb=new Set(wb); let c=0; sa.forEach(w=>{ if(sb.has(w)) c++; }); return c>=Math.min(sa.size,sb.size)-1 && c>=2; }
function progressStatus(m){
  const keys=activeKeys().filter(k=>m.recs[k]);
  if(keys.length<2) return null;
  const a=m.recs[keys[keys.length-2]], b=m.recs[keys[keys.length-1]];
  if(a.total===null||b.total===null) return {code:'na',label:'غير مرصود في أحد القياسين',delta:null,from:keys[keys.length-2],to:keys[keys.length-1]};
  const d=b.total-a.total;
  let code=d>0?'up':d<0?'down':'flat';
  const stillSupport = b.cat==='bad' || b.mathCat==='bad' || b.sciCat==='bad';
  const notImproved = d<=0 && b.cat!=='ok';
  return {code, delta:d, from:keys[keys.length-2], to:keys[keys.length-1], stillSupport, notImproved, target: stillSupport || notImproved, a, b};
}
const STN={up:'تحسّن',flat:'ثبت',down:'تراجع',na:'غير مرصود'};

function schoolOf(){ const k=latestKey()||activeKeys()[0]; return k?DP(k).meta:{}; }
function allDomains(){ const out=[]; activeKeys().forEach(k=>DP(k).domains.forEach(d=>{ if(!out.some(x=>x.name===d.name)) out.push(d); })); return out; }
function mean(arr){ const a=arr.filter(v=>v!==null&&v!==undefined&&!isNaN(v)); return a.length?a.reduce((x,y)=>x+y,0)/a.length:null; }
function measStats(k){
  const D=DP(k); const S=D.students;
  const cnt=c=>S.filter(s=>s.cat===c).length;
  const doms={}; D.domains.forEach(d=>{ doms[d.name]=mean(S.map(s=>s.rawDom?s.rawDom[d.name]:s.dom[d.name])); });
  return {n:S.length, total:mean(S.map(s=>s.total!==null?s.total:(s.math!==null&&s.sci===null?null:null))), totalAll:mean(S.map(s=>s.rawTotal!==undefined?s.rawTotal:s.total)),
    math:mean(S.map(s=>s.rawMath!==undefined?s.rawMath:s.math)), sci:mean(S.map(s=>s.rawSci!==undefined?s.rawSci:s.sci)), doms,
    cats:{ok:cnt('ok'),mid:cnt('mid'),bad:cnt('bad'),na:cnt('na')},
    mathBad:S.filter(s=>s.mathCat==='bad').length, sciBad:S.filter(s=>s.sciCat==='bad').length,
    anyBad:S.filter(s=>s.mathCat==='bad'||s.sciCat==='bad').length,
    ungraded:S.filter(s=>s.cat==='na').length};
}
function genderWord(){ const g=normTxt(schoolOf().gender||''); const fem=g==='بنات'; return {st:fem?'الطالبة':'الطالب', sts:fem?'الطالبات':'الطلاب', one:fem?'طالبة':'طالب', parent:fem?'ولية أمر الطالبة':'ولي أمر الطالب', fem}; }

/* ---------- المسار الزمني ---------- */
const PHASES=[
 {n:'١',name:'القياس التشخيصي',d:'١ ديسمبر',h:'٢١ جمادى الآخرة',day:'الثلاثاء',x:'يؤدي الطالب الاختبار',test:true,from:[12,1],to:[12,1],
  tasks:['رفع ملف نتائج القياس التشخيصي في المنصة فور وصوله.','تحديد الطلاب الذين يحتاجون دعمًا في الرياضيات والعلوم.','ترتيب المجالات من الأضعف إلى الأقوى وتحديد أولويات المعالجة.','إصدار تقرير فردي وخطة معالجة لكل طالب، وتغذية راجعة للمعلمين.']},
 {n:'٢',name:'المعالجة الموجهة',d:'٢ – ١٤ ديسمبر',h:'٢٢ جمادى الآخرة – ٥ رجب',day:'أسبوعان',x:'يعلم المعلم المهارات الأضعف',from:[12,2],to:[12,14],
  tasks:['تنفيذ المعالجة الموجهة للمهارات الأضعف داخل الصف.','تسجيل جلسات المعالجة لكل طالب في «متابعة المعالجة».','التواصل مع أولياء أمور الطلاب الذين يحتاجون دعمًا.','إعادة تقييم قصيرة قبل قياس التقدم.']},
 {n:'٣',name:'قياس التقدم',d:'١٥ ديسمبر',h:'٦ رجب',day:'الثلاثاء',x:'يؤدي الطالب الاختبار',test:true,from:[12,15],to:[12,15],
  tasks:['رفع ملف نتائج قياس التقدم ومقارنته بالتشخيصي.','حصر الطلاب الذين تحسّنوا والذين ثبتوا أو تراجعوا.','تحديد الطلاب الذين ما زالوا يحتاجون دعمًا أو لم يتحسنوا.']},
 {n:'٤',name:'المعالجة المعمقة',d:'١٦ – ٢٨ ديسمبر',h:'٧ – ١٩ رجب',day:'أسبوعان',x:'يعلم المعلم ما لم يتحسن',from:[12,16],to:[12,28],
  tasks:['توجيه المعالجة المعمقة للطلاب الذين لم يتحسنوا وللمهارات التي لم تتحسن.','تحديث خطط المعالجة الفردية وسجل المتابعة.','إصدار التغذية الراجعة الداخلية للمعلمين وإدارة المدرسة وأولياء الأمور.','إعادة التقييم قبل قياس الأثر وتوثيق تاريخه.']},
 {n:'٥',name:'قياس الأثر',d:'٢٩ ديسمبر',h:'٢٠ رجب',day:'الثلاثاء',x:'يؤدي الطالب الاختبار',test:true,from:[12,29],to:[12,29],
  tasks:['رفع ملف نتائج قياس الأثر في الخانة المخصصة له.','مقارنة القياسات الثلاثة لكل طالب ولكل مجال.','قياس أثر المعالجة على الطلاب المستهدفين.']},
 {n:'٦',name:'التحليل والتحسين',d:'٣٠ – ٣١ ديسمبر',h:'٢١ – ٢٢ رجب',day:'يومان',x:'مقارنة القياسات الثلاثة',from:[12,30],to:[12,31],
  tasks:['مقارنة القياسات الثلاثة على مستوى المدرسة والمجالات والطلاب.','توثيق الممارسات الناجحة ونقاط التحسين.','إعداد تقرير ختامي وخطة تحسين للحلقة القادمة.']}
];
function phaseIndexToday(){
  const t=new Date(); const y=t.getFullYear(), m=t.getMonth()+1, d=t.getDate();
  if(y<2026||(y===2026&&m<12)) return -1;
  if(y>2026||m>12) return 6;
  for(let i=0;i<PHASES.length;i++){ if(d>=PHASES[i].from[1]&&d<=PHASES[i].to[1]) return i; }
  return 6;
}
let selPhase=null;
function renderRoad(){
  const cur=phaseIndexToday();
  $('#road').innerHTML=PHASES.map((p,i)=>'<div class="ph '+(p.test?'test ':'')+(i===cur?'now ':'')+(i<cur?'done ':'')+(i===selPhase?'sel':'')+'" data-i="'+i+'"><div class="pn">'+p.n+' '+p.name+'</div><div class="pd">'+p.d+'</div><div class="ph2">'+p.h+'</div><div class="ph2">'+p.day+'</div><div class="px">'+p.x+'</div></div>').join('');
  $$('#road .ph').forEach(el=>el.onclick=()=>{ selPhase=+el.dataset.i; renderRoad(); });
  // countdown
  const today=new Date(); today.setHours(0,0,0,0);
  const tests=[{n:'القياس التشخيصي',dt:new Date(2026,11,1)},{n:'قياس التقدم',dt:new Date(2026,11,15)},{n:'قياس الأثر',dt:new Date(2026,11,29)}];
  const nx=tests.find(t=>t.dt>=today);
  let cb='';
  const curName=cur<0?'لم تبدأ الدورة بعد':cur>=6?'انتهت الحلقة الأولى':'المرحلة الحالية: '+PHASES[cur].n+' '+PHASES[cur].name;
  if(nx){ const days=Math.round((nx.dt-today)/86400000); cb='<div class="countdown"><div><div class="muted small">'+curName+'</div><div><b>الاختبار القادم: '+nx.n+'</b> — '+ar(nx.dt.getDate())+' ديسمبر ٢٠٢٦م</div></div><div style="margin-right:auto;text-align:center"><div class="big">'+(days===0?'اليوم':ar(days))+'</div><div class="small muted">'+(days===0?'موعد الاختبار':'يوم متبقٍ')+'</div></div></div>'; }
  else cb='<div class="countdown"><div><b>'+curName+'</b></div></div>';
  $('#countBox').innerHTML=cb;
  const si=selPhase!==null?selPhase:(cur>=0&&cur<6?cur:0);
  const p=PHASES[si];
  $('#phaseDetailTitle').textContent='تفاصيل المرحلة '+p.n+': '+p.name+' — قائمة الاستعداد والمهام';
  $('#phaseDetail').innerHTML='<div class="info"><b>'+p.d+'</b> ('+p.h+'، '+p.day+') — '+p.x+(p.test?' — تصل النتائج للمدرسة خلال يوم عمل.':'.')+'</div><ul class="check">'+p.tasks.map(t=>'<li>'+t+'</li>').join('')+'</ul><div class="small muted">اضغط على أي مرحلة في المسار لعرض تفاصيلها.</div>';
}

/* ---------- التبويبات ---------- */
function show(v){
  $$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  $$('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  if(v==='home') renderRoad();
  if(v==='up') renderUpload();
  if(v==='ana') renderAna();
  if(v==='stu') renderStu();
  if(v==='fol') renderFol();
  if(v==='fb') renderFb();
  wrapTables(document.querySelector('main'));
  window.scrollTo({top:0});
}
$$('.tabs button').forEach(b=>b.onclick=()=>show(b.dataset.v));

/* ---------- رفع الملفات ---------- */
let pendingSlot=null;
function slotTypeGuess(i){ return i<3?['diag','prog','impact'][i]:null; }
function renderUpload(){
  $('#slots').innerHTML=DATA.slots.map((sl,i)=>{
    const D=sl.parsed; const k=sl.key;
    const det=D&&D.meta.detected?TYPE_NAME[D.meta.detected]:'';
    return '<div class="slot '+(D?'filled ':'')+(i>=3?'future':'')+'"><h3>'+slotTitle(i)+'</h3><div class="small muted">'+(i<3?SLOT_DATES[i]+' ٢٠٢٦م':'اختبار إضافي')+'</div>'+
      (D?'<div class="st"><b>'+esc(D.meta.school||'—')+'</b><br>'+esc(D.meta.grade||'')+(D.meta.gender?' ('+esc(D.meta.gender)+')':'')+(det?'<br><span class="tag">'+det+'</span>':'')+'<br>عدد الطلاب: '+ar(D.students.length)+'<br><span class="small muted fname" dir="auto">'+esc(D.meta.fileName)+'</span></div>'+
          '<div class="slotbtns"><button class="btn sm" data-slot="'+k+'">استبدال الملف</button> <button class="btn sm red" data-rm="'+k+'">إزالة</button>'+
          (i>0?' <button class="btn sm gray" data-mv="-1" data-k="'+k+'" title="تقديم">◀ تقديم</button>':'')+(i<DATA.slots.length-1?' <button class="btn sm gray" data-mv="1" data-k="'+k+'">تأخير ▶</button>':'')+'</div>'
        :'<div class="st muted">'+(i===2?'جاهز لاستقبال ملف قياس الأثر عند وصوله':'لم يُرفع بعد')+'</div><button class="btn gold" data-slot="'+k+'">اختيار ملف إكسل</button>'+(i>=3?' <button class="btn sm red" data-del="'+k+'">حذف الخانة</button>':'')+'</div>');
  }).join('');
  $$('#slots [data-slot]').forEach(b=>b.onclick=()=>{ pendingSlot=b.dataset.slot; const fi=$('#fileInput'); fi.multiple=false; fi.value=''; fi.click(); });
  $$('#slots [data-rm]').forEach(b=>b.onclick=()=>{ const sl=DATA.slots.find(x=>x.key===b.dataset.rm); if(sl) sl.parsed=null; saveData(); renderUpload(); toast('تمت إزالة الملف'); });
  $$('#slots [data-del]').forEach(b=>b.onclick=()=>{ DATA.slots=DATA.slots.filter(x=>x.key!==b.dataset.del); saveData(); renderUpload(); });
  $$('#slots [data-mv]').forEach(b=>b.onclick=()=>{ const i=slotIdx(b.dataset.k), j=i+(+b.dataset.mv); if(j<0||j>=DATA.slots.length) return; const t=DATA.slots[i]; DATA.slots[i]=DATA.slots[j]; DATA.slots[j]=t; saveData(); renderUpload(); });
  renderFileSummary();
}
function placeParsed(P, slotKey){
  // returns {key, msg}
  let msg='';
  const det=P.meta.detected;
  if(slotKey){
    const i=slotIdx(slotKey);
    if(det && i<3 && TYPE_IDX[det]!==i) msg='<div class="note">عنوان الملف يشير إلى «'+TYPE_NAME[det]+'»، وقد وُضع في «'+slotTitle(i)+'» كما اخترت. يمكنك تغيير ترتيبه بأزرار التقديم والتأخير.</div>';
    DATA.slots[i].parsed=P; return {key:slotKey,msg};
  }
  if(det){
    const i=TYPE_IDX[det];
    if(!DATA.slots[i].parsed){ DATA.slots[i].parsed=P; return {key:DATA.slots[i].key,msg}; }
    msg='<div class="note">خانة «'+slotTitle(i)+'» مشغولة، فوُضع الملف في أول خانة فارغة.</div>';
  }
  let j=DATA.slots.findIndex(x=>!x.parsed);
  if(j<0){ DATA.slots.push(newSlot()); j=DATA.slots.length-1; }
  DATA.slots[j].parsed=P; return {key:DATA.slots[j].key,msg};
}
function consistencyMsg(k){
  let msg=''; const P=DP(k);
  const others=activeKeys().filter(x=>x!==k).map(x=>DP(x).meta);
  const warn=others.filter(o=>o.school&&P.meta.school&&normTxt(o.school)!==normTxt(P.meta.school));
  if(warn.length) msg+='<div class="warn">تنبيه: اسم المدرسة في هذا الملف ('+esc(P.meta.school)+') يختلف عن الملف المرفوع سابقًا ('+esc(warn[0].school)+'). تأكد أن الملفات لمدرسة واحدة.</div>';
  const wg=others.filter(o=>o.grade&&P.meta.grade&&normTxt(o.grade)!==normTxt(P.meta.grade));
  if(wg.length) msg+='<div class="warn">تنبيه: الصف في هذا الملف ('+esc(P.meta.grade)+') يختلف عن الصف في ملف آخر ('+esc(wg[0].grade)+').</div>';
  return msg;
}
async function readFile(f){ const buf=await f.arrayBuffer(); const wb=XLSX.read(buf,{type:'array'}); return parseWorkbook(wb,f.name,null); }
$('#fileInput').onchange=async e=>{
  const files=Array.from(e.target.files||[]); if(!files.length) return;
  let out='';
  if(pendingSlot && files.length===1){
    try{ const P=await readFile(files[0]); const r=placeParsed(P,pendingSlot); saveData(); renderUpload();
      out='<div class="info">تم رفع ملف «'+measName(r.key)+'» بنجاح: '+ar(P.students.length)+' طالبًا، والمجالات: '+P.domains.map(d=>esc(d.name)).join('، ')+'.</div>'+r.msg+consistencyMsg(r.key);
    }catch(err){ out='<div class="warn">تعذرت قراءة الملف: '+esc(err.message||err)+'</div>'; }
  } else {
    // multiple files in sequence: order by detected type, then by file name
    const parsed=[];
    for(const f of files){ try{ parsed.push({f,P:await readFile(f)}); }catch(err){ out+='<div class="warn">تعذرت قراءة «'+esc(f.name)+'»: '+esc(err.message||err)+'</div>'; } }
    parsed.sort((a,b)=>{ const x=a.P.meta.detected?TYPE_IDX[a.P.meta.detected]:9, y=b.P.meta.detected?TYPE_IDX[b.P.meta.detected]:9; return x-y || a.f.name.localeCompare(b.f.name,'ar',{numeric:true}); });
    for(const {P} of parsed){ const r=placeParsed(P,null); out+='<div class="info">تم رفع ملف «'+measName(r.key)+'» بنجاح: '+ar(P.students.length)+' طالبًا.</div>'+r.msg+consistencyMsg(r.key); }
    saveData(); renderUpload();
  }
  pendingSlot=null;
  $('#upMsg').innerHTML=out;
  toast('تم رفع الملفات وتحليلها');
};
$('#goAna').onclick=()=>show('ana');
$('#clearAll').onclick=()=>{ if(!activeKeys().length) return; if(confirm('هل تريد مسح جميع الملفات المرفوعة من هذا الجهاز؟ (سجلات المتابعة لن تُمسح)')){ DATA={slots:[0,1,2].map(()=>newSlot())}; saveData(); renderUpload(); $('#upMsg').innerHTML=''; } };
$('#addSlot').onclick=()=>{ DATA.slots.push(newSlot()); saveData(); renderUpload(); toast('أُضيفت خانة «'+slotTitle(DATA.slots.length-1)+'»'); };
$('#multiUp').onclick=()=>{ pendingSlot=null; const fi=$('#fileInput'); fi.multiple=true; fi.value=''; fi.click(); };

function renderFileSummary(){
  const ks=activeKeys();
  if(!ks.length){ $('#fileSummary').innerHTML='<h2>الملفات المرفوعة</h2><div class="empty">لم يُرفع أي ملف بعد.</div>'; return; }
  const st=buildStudents();
  let h='<h2>الملفات المرفوعة والتعرّف عليها</h2><div class="tblwrap"><table><thead><tr><th>الترتيب</th><th>نوع القياس</th><th>المدرسة</th><th>الرقم الوزاري</th><th>الصف</th><th>الجنس</th><th>عدد الطلاب</th><th>مجالات الرياضيات</th><th>مجالات العلوم</th><th>غير مرصود</th></tr></thead><tbody>';
  ks.forEach(k=>{ const D=DP(k), m=D.meta; h+='<tr><td>'+measShort(k)+'</td><td>'+(m.detected?TYPE_NAME[m.detected]:'—')+'</td><td>'+esc(m.school||'—')+'</td><td>'+ar(m.id||'—')+'</td><td>'+esc(m.grade||'—')+'</td><td>'+esc(m.gender||'—')+'</td><td>'+ar(D.students.length)+'</td><td>'+D.domains.filter(d=>d.subj==='math').map(d=>esc(d.name)).join('، ')+'</td><td>'+D.domains.filter(d=>d.subj==='sci').map(d=>esc(d.name)).join('، ')+'</td><td>'+ar(D.students.filter(s=>s.cat==='na').length)+'</td></tr>'; });
  h+='</tbody></table></div><div class="small muted" style="margin-top:6px">إجمالي الطلاب في جميع الاختبارات بعد المطابقة: '+ar(st.length)+'</div>';
  if(ks.length>=2){
    for(let i=1;i<ks.length;i++){
      const a=ks[i-1], b=ks[i];
      const both=st.filter(s=>s.recs[a]&&s.recs[b]).length, oa=st.filter(s=>s.recs[a]&&!s.recs[b]), ob=st.filter(s=>s.recs[b]&&!s.recs[a]);
      h+='<div class="info">مطابقة الطلاب بين '+measName(a)+' و'+measName(b)+': <b>'+ar(both)+'</b> طالبًا في الاختبارين'+(oa.length?'، و'+ar(oa.length)+' في '+measShort(a)+' فقط':'')+(ob.length?'، و'+ar(ob.length)+' في '+measShort(b)+' فقط':'')+'.</div>';
    }
  }
  $('#fileSummary').innerHTML=h;
}

window.STD={parseWorkbook, get DATA(){return DATA;}, buildStudents};

/* ---------- ترويسة وتذييل المستندات ---------- */
function docHead(){
  return '<div class="doc-head"><div class="hl"><div>المملكة العربية السعودية</div><div>وزارة التعليم</div><div>الفريق التنفيذي بمحافظة الدوادمي – قطاع السر</div></div><img src="assets/moe_logo.png" alt="شعار وزارة التعليم"><div class="hl" style="text-align:left"><div>الاختبارات المعيارية</div><div>الحلقة الأولى ١٤٤٨هـ</div></div></div>';
}
function docFoot(){ return '<div class="doc-foot"><div>'+CREDIT+'</div><div>'+COPY+'</div></div>'; }
function schoolLine(){ const m=schoolOf(); return esc(m.school||'')+(m.grade?' — '+esc(m.grade):'')+(m.gender?' ('+esc(m.gender)+')':'')+(m.id?' — الرقم الوزاري: '+ar(m.id):''); }
function noData(title){ return '<div class="card"><h2>'+title+'</h2><div class="empty">لم يُرفع أي ملف نتائج بعد.<br><button class="btn gold" onclick="document.querySelector(\'.tabs button[data-v=up]\').click()">الانتقال إلى رفع الملفات</button></div></div>'; }

/* ---------- التحليل والمقارنة ---------- */
function distBar(c,n){ const t=n||1; return '<div class="dist">'+[['ok',c.ok],['mid',c.mid],['bad',c.bad],['na',c.na]].map(([k,v])=>v?'<div class="d-'+k+'" style="width:'+(v/t*100)+'%" title="'+CATN[k]+'">'+ar(v)+'</div>':'').join('')+'</div>'; }
function legendDist(){ return '<div class="legend"><span><i style="background:#1f8a5b"></i>متمكن</span><span><i style="background:#d1a11a"></i>قريب من التمكن</span><span><i style="background:#c0392b"></i>يحتاج دعمًا</span><span><i style="background:#9aa3b2"></i>غير مرصود</span></div>'; }
const PAL=['linear-gradient(to left,#13306b,#2f63b5)','linear-gradient(to left,#9c7a12,#e0bd4e)','linear-gradient(to left,#155e3a,#35a06f)','linear-gradient(to left,#5b3a8e,#8a63c4)','linear-gradient(to left,#8e1f18,#d0554a)','linear-gradient(to left,#0e6b75,#2aa3ad)','linear-gradient(to left,#7a4b12,#c48a3a)','linear-gradient(to left,#374151,#6b7280)'];
function pal(j){ return PAL[((j%PAL.length)+PAL.length)%PAL.length]; }
function measLegend(ks){ const cls=['','m2','m3']; return '<div class="legend">'+ks.map((k,i)=>'<span><i class="track '+cls[i]+'" style="background:'+pal(slotIdx(k))+'"></i>'+measName(k)+'</span>').join('')+'<span><i style="background:#b3261e"></i>حد التمكن ٨٠٪</span><span><i style="background:#a8740a"></i>حد الدعم ٥٠٪</span></div>'; }

function renderAna(){
  const ks=activeKeys(); const box=$('#anaBox');
  if(!ks.length){ box.innerHTML=noData('التحليل والمقارنة'); return; }
  const W=genderWord(); const last=ks[ks.length-1], prev=ks.length>1?ks[ks.length-2]:null;
  const S={}; ks.forEach(k=>S[k]=measStats(k));
  let h='<div class="card"><h2>التحليل الشامل — '+schoolLine()+'</h2><div class="muted">القياسات المرفوعة: '+ks.map(measName).join('، ')+(ks.length===1?' — ارفع قياسًا آخر للمقارنة بين القياسات.':'')+'</div></div>';
  // KPIs for latest
  const L=S[last];
  const kchg=(f)=>{ if(!prev) return ''; const a=S[prev][f], b=L[f]; if(a===null||b===null) return ''; const d=b-a; return '<small class="'+diffCls(d)+'">التغير عن '+measName(prev)+': '+diff(d)+'</small>'; };
  h+='<div class="card"><h2>مؤشرات المدرسة في '+measName(last)+'</h2><div class="kpis">'+
    '<div class="kpi"><b>'+ar(L.n)+'</b><span>عدد '+W.sts+'</span>'+(prev?'<small class="muted">'+measName(prev)+': '+ar(S[prev].n)+'</small>':'')+'</div>'+
    '<div class="kpi gold"><b>'+pct(L.totalAll)+'</b><span>النسبة الإجمالية</span>'+kchg('totalAll')+'</div>'+
    '<div class="kpi"><b>'+pct(L.math)+'</b><span>متوسط الرياضيات</span>'+kchg('math')+'</div>'+
    '<div class="kpi"><b>'+pct(L.sci)+'</b><span>متوسط العلوم</span>'+kchg('sci')+'</div>'+
    '<div class="kpi"><b style="color:var(--bad)">'+ar(L.anyBad)+'</b><span>'+W.sts+' يحتاجون دعمًا في مادة أو أكثر</span><small class="muted">الرياضيات: '+ar(L.mathBad)+' — العلوم: '+ar(L.sciBad)+'</small></div>'+
    '<div class="kpi"><b style="color:var(--na)">'+ar(L.ungraded)+'</b><span>غير مرصود</span><small class="muted">لا يُحسب ضمن من يحتاجون دعمًا</small></div>'+
    '</div>';
  h+='<h3>توزيع الفئات العامة</h3>'+legendDist();
  ks.forEach(k=>{ h+='<div class="distrow"><b>'+measName(k)+'</b>'+distBar(S[k].cats,S[k].n)+'</div>'; });
  h+='</div>';
  // comparison table
  if(ks.length>=1){
    h+='<div class="card"><h2>مقارنة نتائج المدرسة بين القياسات</h2><div class="tblwrap"><table><thead><tr><th>المؤشر</th>'+ks.map(k=>'<th>'+measName(k)+'</th>').join('')+(ks.length>1?'<th>التغير ('+measName(ks[0])+' ← '+measName(last)+')</th>':'')+'</tr></thead><tbody>';
    const rows=[['عدد '+W.sts,s=>ar(s.n),false],['النسبة الإجمالية',s=>pct(s.totalAll),true,'totalAll'],['متوسط الرياضيات',s=>pct(s.math),true,'math'],['متوسط العلوم',s=>pct(s.sci),true,'sci'],['متمكن',s=>ar(s.cats.ok),false],['قريب من التمكن',s=>ar(s.cats.mid),false],['يحتاج دعمًا (الفئة العامة)',s=>ar(s.cats.bad),false],['غير مرصود',s=>ar(s.cats.na),false],['يحتاج دعمًا في الرياضيات',s=>ar(s.mathBad),false],['يحتاج دعمًا في العلوم',s=>ar(s.sciBad),false]];
    rows.forEach(r=>{ h+='<tr><td class="name"><b>'+r[0]+'</b></td>'+ks.map(k=>'<td>'+r[1](S[k])+'</td>').join(''); if(ks.length>1){ if(r[2]){ const d=S[last][r[3]]-S[ks[0]][r[3]]; h+='<td class="'+diffCls(d)+'">'+diff(d)+'</td>'; } else h+='<td>—</td>'; } h+='</tr>'; });
    h+='</tbody></table></div></div>';
  }
  // domains ranked weakest to strongest by latest
  const doms=allDomains();
  const dvals=doms.map(d=>({...d, vals:ks.map(k=>S[k].doms[d.name]!==undefined?S[k].doms[d.name]:null)}));
  const sorted=dvals.slice().sort((a,b)=>{ const x=a.vals[ks.length-1], y=b.vals[ks.length-1]; return (x===null?999:x)-(y===null?999:y); });
  h+='<div class="card"><h2>مجالات الرياضيات والعلوم — مرتبة من الأضعف إلى الأقوى</h2><p class="muted small">الترتيب حسب متوسط المجال في '+measName(last)+'، لتظهر مجالات الأولوية في المعالجة أولًا.</p>'+measLegend(ks)+'<div class="bars">';
  const cls=['','m2','m3'];
  sorted.forEach((d,i)=>{
    const lv=d.vals[ks.length-1];
    h+='<div class="bar"><div class="bl"><span class="rank '+(i===0?'p1':i===1?'p2':'')+'">'+ar(i+1)+'</span>'+esc(d.name)+'<small>'+(d.subj==='math'?'الرياضيات':'العلوم')+(lv!==null?' — '+CATN[catOf(lv)]:'')+'</small></div><div class="tracks">';
    ks.forEach((k,j)=>{ const v=d.vals[j]; h+='<div class="track"><i style="background:'+pal(slotIdx(k))+';width:'+(v===null?0:Math.max(0,Math.min(100,v)))+'%"></i><span class="ml">'+measName(k)+'</span><span>'+pct(v)+'</span><b class="thr t50"></b><b class="thr t80"></b></div>'; });
    h+='</div></div>';
  });
  h+='</div>';
  h+='<div class="tblwrap" style="margin-top:12px"><table><thead><tr><th>الأولوية</th><th>المجال</th><th>المادة</th>'+ks.map(k=>'<th>'+measName(k)+'</th>').join('')+(ks.length>1?'<th>التغير</th>':'')+'<th>الفئة</th><th>عدد غير المتقنين (أقل من ٨٠٪)</th></tr></thead><tbody>';
  sorted.forEach((d,i)=>{ const lv=d.vals[ks.length-1]; const nm=DP(last).students.filter(s=>s.dom[d.name]!==null&&s.dom[d.name]!==undefined&&s.dom[d.name]<80).length;
    h+='<tr><td>'+ar(i+1)+'</td><td class="name">'+esc(d.name)+'</td><td>'+(d.subj==='math'?'الرياضيات':'العلوم')+'</td>'+d.vals.map(v=>'<td>'+pct(v)+'</td>').join('');
    if(ks.length>1){ const a=d.vals[0], b=lv; const dd=(a===null||b===null)?null:b-a; h+='<td class="'+diffCls(dd)+'">'+diff(dd)+'</td>'; }
    h+='<td>'+(lv===null?'—':pill(catOf(lv)))+'</td><td>'+ar(nm)+'</td></tr>'; });
  h+='</tbody></table></div></div>';
  // subjects bars
  h+='<div class="card"><h2>متوسط المادتين</h2>'+measLegend(ks)+'<div class="bars">';
  [['الرياضيات','math'],['العلوم','sci'],['النسبة الإجمالية','totalAll']].forEach(([nm,f])=>{ h+='<div class="bar"><div class="bl">'+nm+'</div><div class="tracks">'+ks.map((k,j)=>'<div class="track"><i style="background:'+pal(slotIdx(k))+';width:'+(S[k][f]||0)+'%"></i><span class="ml">'+measName(k)+'</span><span>'+pct(S[k][f])+'</span><b class="thr t50"></b><b class="thr t80"></b></div>').join('')+'</div></div>'; });
  h+='</div></div>';
  // longitudinal
  if(ks.length>=2){
    const st=buildStudents();
    h+='<div class="card"><h2>تقدم '+W.sts+' بين القياسات</h2>';
    for(let i=1;i<ks.length;i++){
      const a=ks[i-1], b=ks[i];
      const both=st.filter(s=>s.recs[a]&&s.recs[b]);
      const cmp=both.map(s=>{ const x=s.recs[a], y=s.recs[b]; if(x.total===null||y.total===null) return {s,c:'na'}; const d=y.total-x.total; return {s,c:d>0?'up':d<0?'down':'flat',d}; });
      const up=cmp.filter(x=>x.c==='up').length, fl=cmp.filter(x=>x.c==='flat').length, dn=cmp.filter(x=>x.c==='down').length, na=cmp.filter(x=>x.c==='na').length;
      const target=both.filter(s=>{ const x=s.recs[a], y=s.recs[b]; if(y.total===null) return false; const d=x.total===null?null:y.total-x.total; return y.cat==='bad'||y.mathCat==='bad'||y.sciCat==='bad'||(d!==null&&d<=0&&y.cat!=='ok'); });
      h+='<h3>من '+measName(a)+' إلى '+measName(b)+' ('+ar(both.length)+' '+W.one+' في القياسين)</h3><div class="kpis">'+
        '<div class="kpi"><b class="up">'+ar(up)+'</b><span>تحسّن</span></div><div class="kpi"><b>'+ar(fl)+'</b><span>ثبت</span></div><div class="kpi"><b class="down">'+ar(dn)+'</b><span>تراجع</span></div>'+(na?'<div class="kpi"><b class="muted">'+ar(na)+'</b><span>غير مرصود</span></div>':'')+
        '<div class="kpi gold"><b style="color:#6b3fa0">'+ar(target.length)+'</b><span>لم يتحسن / ما زال يحتاج دعمًا</span><small class="muted">المستهدفون بالمعالجة المعمقة</small></div></div>';
      const onlyA=st.filter(s=>s.recs[a]&&!s.recs[b]).length, onlyB=st.filter(s=>!s.recs[a]&&s.recs[b]).length;
      if(onlyA||onlyB) h+='<div class="small muted">'+(onlyA?ar(onlyA)+' في '+measName(a)+' فقط. ':'')+(onlyB?ar(onlyB)+' في '+measName(b)+' فقط.':'')+'</div>';
      h+='<div class="tblwrap" style="margin-top:8px"><table><thead><tr><th>م</th><th>اسم '+W.st+'</th><th>'+measName(a)+'</th><th>'+measName(b)+'</th><th>التغير</th><th>الحالة</th><th>الفئة في '+measName(b)+'</th><th>ملاحظة</th><th>التقرير</th></tr></thead><tbody>';
      both.slice().sort((x,y)=>{ const dx=x.recs[b].total===null?999:x.recs[b].total, dy=y.recs[b].total===null?999:y.recs[b].total; return dx-dy; }).forEach((s,j)=>{
        const x=s.recs[a], y=s.recs[b]; const ok=x.total!==null&&y.total!==null; const d=ok?y.total-x.total:null;
        const c=cmp.find(z=>z.s===s).c; const tg=target.includes(s);
        h+='<tr><td>'+ar(j+1)+'</td><td class="name">'+esc(s.name)+'</td><td>'+(x.total===null?'<span class="pill c-na">غير مرصود</span>':pct(x.total))+'</td><td>'+(y.total===null?'<span class="pill c-na">غير مرصود</span>':pct(y.total))+'</td><td class="'+diffCls(d)+'">'+diff(d)+'</td><td>'+(c==='na'?'<span class="pill c-na">غير مرصود</span>':'<span class="pill c-'+c+'">'+STN[c]+'</span>')+'</td><td>'+pill(y.cat)+'</td><td>'+(tg?'<span class="tag">مستهدف بالمعالجة المعمقة</span>':'')+'</td><td><button class="btn sm" data-open="'+esc(s.key)+'">التقرير</button></td></tr>';
      });
      h+='</tbody></table></div>';
    }
    h+='</div>';
  }
  box.innerHTML=h;
  $$('#anaBox [data-open]').forEach(b=>b.onclick=()=>openStudent(b.dataset.open));
}

/* ---------- الطلاب ---------- */
let stuFilter={q:'',cat:'all',subj:'all',dom:'all'};
function weakDomains(s, k){
  const r=s.recs[k||s.latest]; if(!r) return [];
  const D=DP(k||s.latest);
  return D.domains.filter(d=>r.dom[d.name]!==null&&r.dom[d.name]!==undefined&&r.dom[d.name]<80).map(d=>({...d,v:r.dom[d.name]})).sort((a,b)=>a.v-b.v);
}
function weakestDomain(s){ const w=weakDomains(s); return w.length?w[0].name:''; }
function renderStu(){
  const ks=activeKeys(); const box=$('#stuBox');
  if(!ks.length){ box.innerHTML=noData('الطلاب والتقارير'); return; }
  const W=genderWord(); const st=buildStudents(); const last=ks[ks.length-1];
  const doms=allDomains();
  let h='<div class="card"><h2>'+W.sts+' والتقارير الفردية — '+schoolLine()+'</h2><div class="filters">'+
    '<div><label class="f">بحث بالاسم أو رقم الهوية</label><input type="search" id="fQ" value="'+esc(stuFilter.q)+'"></div>'+
    '<div><label class="f">الفئة</label><select id="fCat">'+[['all','الكل'],['bad','يحتاج دعمًا'],['mid','قريب من التمكن'],['ok','متمكن'],['na','غير مرصود'],['subjbad','يحتاج دعمًا في مادة أو أكثر'],['notimp','لم يتحسن / ما زال يحتاج دعمًا'],['up','تحسّن'],['down','تراجع']].map(([v,t])=>'<option value="'+v+'"'+(stuFilter.cat===v?' selected':'')+'>'+t+'</option>').join('')+'</select></div>'+
    '<div><label class="f">المادة</label><select id="fSubj">'+[['all','المادتان'],['math','الرياضيات'],['sci','العلوم']].map(([v,t])=>'<option value="'+v+'"'+(stuFilter.subj===v?' selected':'')+'>'+t+'</option>').join('')+'</select></div>'+
    '<div><label class="f">المجال الأضعف</label><select id="fDom"><option value="all">كل المجالات</option>'+doms.map(d=>'<option value="'+esc(d.name)+'"'+(stuFilter.dom===d.name?' selected':'')+'>'+esc(d.name)+'</option>').join('')+'</select></div>'+
    '</div><div style="margin-bottom:8px"><button class="btn gold" id="batchPrint">طباعة تقارير '+W.sts+' الدعم دفعة واحدة</button> <button class="btn" id="printList">طباعة قائمة '+W.sts+'</button> <span class="muted small" id="stuCount"></span></div><div class="tblwrap" id="stuTable"></div></div>';
  box.innerHTML=h;
  const draw=()=>{
    const q=normName(stuFilter.q), qd=ar2en(stuFilter.q).replace(/\D/g,'');
    let rows=st.filter(s=>{
      if(stuFilter.q){ if(!(q&&s.nname.includes(q)) && !(qd&&String(s.id).includes(qd))) return false; }
      const r=s.recs[s.latest];
      switch(stuFilter.cat){
        case 'bad': if(r.cat!=='bad') return false; break;
        case 'mid': if(r.cat!=='mid') return false; break;
        case 'ok': if(r.cat!=='ok') return false; break;
        case 'na': if(r.cat!=='na') return false; break;
        case 'subjbad': if(!(r.mathCat==='bad'||r.sciCat==='bad')) return false; break;
        case 'notimp': if(!(s.status&&s.status.target)) return false; break;
        case 'up': if(!(s.status&&s.status.code==='up')) return false; break;
        case 'down': if(!(s.status&&s.status.code==='down')) return false; break;
      }
      if(stuFilter.subj!=='all'){ const c=stuFilter.subj==='math'?r.mathCat:r.sciCat; if(!(c==='bad'||c==='mid')) return false; }
      if(stuFilter.dom!=='all' && weakestDomain(s)!==stuFilter.dom) return false;
      return true;
    });
    rows.sort((a,b)=>{ const x=a.recs[a.latest].total, y=b.recs[b.latest].total; return (x===null?999:x)-(y===null?999:y); });
    let t='<table><thead><tr><th>م</th><th>اسم '+W.st+'</th><th>رقم الهوية</th>'+ks.map(k=>'<th>'+measName(k)+'<br><span class="small">النسبة الإجمالية</span></th>').join('')+'<th>الرياضيات</th><th>العلوم</th><th>الفئة العامة</th>'+(ks.length>1?'<th>الحالة</th>':'')+'<th>المجال الأضعف</th><th>جلسات المتابعة</th><th>التقرير</th></tr></thead><tbody>';
    rows.forEach((s,i)=>{ const r=s.recs[s.latest]; const wd=weakDomains(s); const nf=(FOL[s.key]||[]).length;
      t+='<tr class="click" data-open="'+esc(s.key)+'"><td>'+ar(i+1)+'</td><td class="name">'+esc(s.name)+(s.status&&s.status.target?' <span class="tag">مستهدف بالمعالجة المعمقة</span>':'')+'</td><td>'+ar(s.id||'—')+'</td>'+
        ks.map(k=>{ const x=s.recs[k]; if(!x) return '<td class="muted">—</td>'; return '<td>'+(x.total===null?'<span class="pill c-na">غير مرصود</span>':pct(x.total))+'</td>'; }).join('')+
        '<td>'+(r.math===null?'<span class="pill c-na">غير مرصود</span>':pct(r.math)+' '+pill(r.mathCat))+'</td><td>'+(r.sci===null?'<span class="pill c-na">غير مرصود</span>':pct(r.sci)+' '+pill(r.sciCat))+'</td><td>'+pill(r.cat)+'</td>'+
        (ks.length>1?'<td>'+(s.status?'<span class="pill c-'+s.status.code+'">'+STN[s.status.code]+'</span>':'<span class="muted">—</span>')+'</td>':'')+
        '<td>'+(wd.length?esc(wd[0].name)+' ('+pct(wd[0].v)+')':'<span class="muted">لا يوجد</span>')+'</td><td>'+ar(nf)+'</td><td><button class="btn sm" data-open="'+esc(s.key)+'">فتح التقرير</button></td></tr>';
    });
    t+='</tbody></table>';
    if(!rows.length) t='<div class="empty">لا يوجد '+W.sts+' مطابقون للتصفية.</div>';
    $('#stuTable').innerHTML=t;
    wrapTables($('#stuTable'));
    $('#stuCount').textContent='العدد المعروض: '+ar(rows.length)+' من '+ar(st.length);
    $$('#stuTable tr[data-open]').forEach(tr=>tr.onclick=()=>openStudent(tr.dataset.open));
    window._stuRows=rows;
  };
  $('#fQ').oninput=e=>{ stuFilter.q=e.target.value; draw(); };
  $('#fCat').onchange=e=>{ stuFilter.cat=e.target.value; draw(); };
  $('#fSubj').onchange=e=>{ stuFilter.subj=e.target.value; draw(); };
  $('#fDom').onchange=e=>{ stuFilter.dom=e.target.value; draw(); };
  $('#batchPrint').onclick=()=>batchPrint();
  $('#printList').onclick=()=>printList();
  draw();
}

/* ---------- توصيات المعالجة ---------- */
const REC={
 'الأعداد':{p:['استخدام المحسوسات وخط الأعداد لتمثيل الأعداد ومقارنتها وترتيبها.','تدريب يومي قصير (عشر دقائق) على الحقائق الأساسية والعمليات الحسابية الأربع.','حل مسائل لفظية متدرجة من خطوة واحدة إلى خطوتين مع شرح خطوات الحل.'],m:['مراجعة الأعداد الصحيحة والكسور والأعداد العشرية والنسب المئوية وربطها بمواقف حياتية.','تدريب على ترتيب العمليات وخصائصها، وتقدير ناتج العملية قبل حسابه.','حل مسائل متعددة الخطوات وتطبيق استراتيجيات حل المسألة.']},
 'القياس والهندسة':{p:['استخدام أدوات القياس الفعلية (المسطرة، الميزان، الساعة) في أنشطة عملية.','التعرف على الأشكال والمجسمات وخصائصها بالرسم والقص والتركيب.','حل مسائل على المحيط والمساحة والزمن بالوحدات المناسبة.']},
 'البيانات والاحتمالات':{p:['قراءة الجداول والتمثيلات البيانية وتفسيرها بأسئلة متدرجة.','جمع بيانات من الصف وتمثيلها بالأعمدة والقطاعات.','تجارب احتمالية بسيطة (قطع النقد، المكعب) لتقدير الاحتمال.'],m:['تمثيل البيانات بالجداول والأعمدة والخطوط والقطاعات الدائرية واختيار التمثيل المناسب.','حساب المتوسط والوسيط والمنوال والمدى وتفسيرها.','حل مسائل الاحتمال النظري والتجريبي والعدّ ومبدأ العد الأساسي.']},
 'الجبر':{p:[],m:['بناء المفهوم الجبري بالملموس (ميزان المعادلات) قبل الرمز.','تدريب متدرج على تبسيط العبارات الجبرية وحل المعادلات والمتباينات.','تمثيل الأنماط والمتتاليات بجداول ومعادلات وتمثيلها بيانيًا.']},
 'علم الأحياء':{p:['استخدام الصور والمجسمات والملاحظة المباشرة لتصنيف الكائنات الحية وخصائصها.','تجارب مبسطة عن النباتات واحتياجاتها ودورات الحياة.','خرائط مفاهيم تربط بين تركيب الكائن ووظيفته.'],m:['خرائط مفاهيم للخلايا وأجهزتها ووظائفها.','تجارب استقصائية عن العمليات الحيوية (البناء الضوئي، التنفس).','ربط المفاهيم البيئية بالسلاسل والشبكات الغذائية.']},
 'الكيمياء':{m:['تجارب معملية آمنة لتمييز العناصر والمركبات والمخاليط وخصائص المادة.','جداول مقارنة لحالات المادة والتغيرات الفيزيائية والكيميائية.','حل مسائل مفاهيمية قصيرة مع تفسير الإجابة.']},
 'الفيزياء':{m:['أنشطة عملية لقياس الحركة والقوة والطاقة وتسجيل النتائج.','تفسير الرسوم البيانية للحركة وربطها بالمفاهيم.','حل مسائل تطبيقية متدرجة مع توضيح القوانين المستخدمة.']},
 'العلوم الفيزيائية':{p:['استكشاف خصائص المادة وحالاتها بالتجارب الحسية.','أنشطة عن القوة والحركة والطاقة من البيئة المحيطة.','تسجيل الملاحظات في جدول ومناقشتها.']},
 'علوم الأرض':{p:['ملاحظة عينات من الصخور والتربة وتصنيفها.','متابعة الطقس وتسجيل التغيرات في جدول أسبوعي.','مجسمات وصور لطبقات الأرض ودورة الماء.','أنشطة عن الموارد الطبيعية والمحافظة عليها.'],m:['تفسير الخرائط والقطاعات الجيولوجية وطبقات الأرض.','مشروعات مصغرة عن الطقس والمناخ والغلاف الجوي.','مناقشة قضايا الموارد الطبيعية والبيئة بأدلة علمية.']}
};
function recFor(dom, stage, v){
  const r=REC[dom]||{}; const st=stage==='متوسط'?'m':'p';
  let list=r[st]||r.p||r.m||['تدريب موجه على مهارات المجال مع أمثلة متدرجة التدرج، وتغذية راجعة فورية.'];
  const extra = v<50 ? 'يوصى بمعالجة فردية أو في مجموعة صغيرة مكثفة، والبدء بالمهارات الأساسية للمجال، مع إعادة تقييم أسبوعية.' : 'يوصى بتدريب إثرائي موجه داخل الصف، ومتابعة تقدم المجال في التقييمات القصيرة.';
  return {list, extra};
}

/* ---------- تقرير الطالب ---------- */
let currentStu=null;
function fmtDate(s){ if(!s) return '—'; const m=String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/); return m?ar(+m[3])+'/'+ar(+m[2])+'/'+ar(m[1]):ar(s); }
function studentDoc(s, forPrint){
  const ks=activeKeys(); const W=genderWord(); const m=schoolOf(); const stage=m.stage||'';
  const L=s.recs[s.latest];
  let h='<div class="stu-doc">'+docHead()+'<div class="doc-title">تقرير '+W.st+' الفردي وخطة معالجة القصور</div><div class="doc-sub">الاختبارات المعيارية — الرياضيات والعلوم</div>';
  // info
  h+='<table class="kv"><tr><th>اسم '+W.st+'</th><td>'+esc(s.name)+'</td><th>رقم الهوية</th><td>'+ar(s.id||'—')+'</td></tr><tr><th>المدرسة</th><td>'+esc(m.school||'—')+'</td><th>الصف</th><td>'+esc(m.grade||'—')+'</td></tr><tr><th>حالة القياسات</th><td colspan="3">'+ks.map(k=>measName(k)+': '+(s.recs[k]?(s.recs[k].total===null?'غير مرصود':'مرصود'):'لم يؤدِّ / غير موجود')).join(' — ')+'</td></tr>';
  if(s.status) h+='<tr><th>التقدم</th><td colspan="3">من '+measName(s.status.from)+' إلى '+measName(s.status.to)+': <span class="pill c-'+s.status.code+'">'+STN[s.status.code]+'</span>'+(s.status.delta!==null?' ('+diff(s.status.delta)+')':'')+(s.status.target?' <span class="tag">مستهدف بالمعالجة المعمقة</span>':'')+'</td></tr>';
  h+='</table>';
  // scores table
  const doms=allDomains();
  const rows=[['الرياضيات',r=>r.math,'mathCat'],...doms.filter(d=>d.subj==='math').map(d=>['— '+d.name,r=>r.dom[d.name],null]),['العلوم',r=>r.sci,'sciCat'],...doms.filter(d=>d.subj==='sci').map(d=>['— '+d.name,r=>r.dom[d.name],null]),['النسبة الإجمالية',r=>r.total,'cat']];
  const first=ks.find(k=>s.recs[k]);
  h+='<div class="sec"><h3>درجات '+W.st+' في القياسات</h3><table><thead><tr><th>المادة / المجال</th>'+ks.map(k=>'<th>'+measName(k)+'</th><th>الفئة</th>').join('')+(ks.length>1?'<th>التغير</th>':'')+'</tr></thead><tbody>';
  rows.forEach(([nm,f,cf])=>{
    const main=!nm.startsWith('—');
    h+='<tr'+(main?' style="font-weight:700;background:#eef3fa"':'')+'><td class="name">'+nm+'</td>';
    ks.forEach(k=>{ const r=s.recs[k]; if(!r){ h+='<td class="muted">—</td><td class="muted">—</td>'; return; } const v=f(r); const c=v===null||v===undefined?'na':catOf(v); h+='<td>'+(c==='na'?'<span class="pill c-na">غير مرصود</span>':pct(v))+'</td><td>'+pill(c)+'</td>'; });
    if(ks.length>1){ const a=s.recs[first], b=L; const va=a?f(a):null, vb=b?f(b):null; const d=(va===null||va===undefined||vb===null||vb===undefined||first===s.latest)?null:vb-va; h+='<td class="'+diffCls(d)+'">'+diff(d)+'</td>'; }
    h+='</tr>';
  });
  h+='</tbody></table></div>';
  // bars per domain latest
  h+='<div class="sec"><h3>مخطط المجالات في '+measName(s.latest)+'</h3>'+measLegend(ks.filter(k=>s.recs[k]))+'<div class="bars">';
  const cls=['','m2','m3']; const sk=ks.filter(k=>s.recs[k]);
  [['الرياضيات',r=>r.math,'']].concat(doms.filter(d=>d.subj==='math').map(d=>[d.name,r=>r.dom[d.name],'']),[['العلوم',r=>r.sci,'']],doms.filter(d=>d.subj==='sci').map(d=>[d.name,r=>r.dom[d.name],''])).forEach(([nm,f])=>{
    h+='<div class="bar"><div class="bl">'+esc(nm)+'</div><div class="tracks">'+sk.map(k=>{ const v=f(s.recs[k]); const j=ks.indexOf(k); return '<div class="track"><i style="background:'+pal(slotIdx(k))+';width:'+(v===null||v===undefined?0:v)+'%"></i><span class="ml">'+measName(k)+'</span><span>'+(v===null||v===undefined?'غير مرصود':pct(v))+'</span><b class="thr t50"></b><b class="thr t80"></b></div>'; }).join('')+'</div></div>';
  });
  h+='</div></div>';
  // weak skills
  const weak=weakDomains(s);
  h+='<div class="sec"><h3>المهارات والمجالات غير المتقنة (أقل من ٨٠٪) في '+measName(s.latest)+'</h3>';
  if(L.cat==='na') h+='<div class="note">لم تُرصد درجة '+W.st+' في مادة أو أكثر؛ يُرجى التحقق من حالته، ولا يُحسب ضمن من يحتاجون دعمًا.</div>';
  if(!weak.length) h+='<div class="info">أتقن '+W.st+' جميع المجالات المقاسة (٨٠٪ فأعلى). يوصى بأنشطة إثرائية للحفاظ على المستوى.</div>';
  else {
    h+='<table><thead><tr><th>المجال</th><th>المادة</th><th>النسبة</th><th>مستوى القصور</th><th>تشخيص مواطن القصور</th></tr></thead><tbody>';
    weak.forEach(d=>{
      const crit=d.v<50;
      let diag=crit?'قصور حرج: لم يحقق '+W.st+' نصف مهارات المجال، ويحتاج بناءً للمفاهيم الأساسية.':'قصور جزئي: '+W.st+' قريب من التمكن ويحتاج معالجة مهارات محددة للوصول إلى ٨٠٪.';
      if(ks.length>1){ const fk=ks.find(k=>s.recs[k]&&s.recs[k].dom[d.name]!==null&&s.recs[k].dom[d.name]!==undefined); if(fk&&fk!==s.latest){ const dd=d.v-s.recs[fk].dom[d.name]; diag+=' التغير عن '+measName(fk)+': '+diff(dd)+(dd<=0?' (لم يتحسن).':'.'); } }
      h+='<tr><td class="name">'+esc(d.name)+'</td><td>'+(d.subj==='math'?'الرياضيات':'العلوم')+'</td><td>'+pct(d.v)+'</td><td>'+(crit?'<span class="pill c-bad">حرج (أقل من ٥٠٪)</span>':'<span class="pill c-mid">جزئي</span>')+'</td><td style="text-align:right">'+diag+'</td></tr>';
    });
    h+='</tbody></table>';
  }
  h+='</div>';
  // recommendations
  if(weak.length){
    h+='<div class="sec"><h3>توصيات وإجراءات المعالجة المقترحة</h3>';
    weak.forEach(d=>{ const r=recFor(d.name,stage,d.v); h+='<div class="rec'+(d.v<50?' crit':'')+'"><b class="dn">'+esc(d.name)+' ('+(d.subj==='math'?'الرياضيات':'العلوم')+') — '+pct(d.v)+'</b><ul>'+r.list.map(x=>'<li>'+x+'</li>').join('')+'<li>'+r.extra+'</li></ul></div>'; });
    h+='<div class="note">خطة الأسبوعين المقترحة: الأسبوع الأول — معالجة المجال الأضعف ('+esc(weak[0].name)+') بأنشطة متدرجة وقياس قصير في نهايته. الأسبوع الثاني — معالجة بقية المجالات غير المتقنة، وإعادة تقييم قبل القياس القادم، وتوثيق النتائج في سجل المتابعة.</div>';
    h+='</div>';
  }
  // follow-up
  const F=FOL[s.key]||[];
  h+='<div class="sec"><h3>سجل متابعة معالجة القصور</h3>';
  if(!F.length) h+='<div class="muted">لم تُسجَّل جلسات معالجة بعد.</div>';
  else { h+='<table><thead><tr><th>م</th><th>المجال المستهدف</th><th>الإجراء العلاجي</th><th>تاريخ التنفيذ</th><th>المسؤول / المعلم</th><th>الحالة</th><th>ملاحظات التغذية الراجعة</th><th>التواصل مع ولي الأمر</th><th>إعادة التقييم</th></tr></thead><tbody>';
    F.forEach((f,i)=>{ h+='<tr><td>'+ar(i+1)+'</td><td>'+esc(f.dom)+'</td><td style="text-align:right">'+esc(f.action)+'</td><td>'+fmtDate(f.date)+'</td><td>'+esc(f.teacher)+'</td><td>'+esc(f.status)+'</td><td style="text-align:right">'+esc(f.notes)+'</td><td style="text-align:right">'+esc(f.parent)+'</td><td>'+fmtDate(f.reassess)+(f.reassessResult?'<br>'+esc(f.reassessResult):'')+'</td></tr>'; });
    h+='</tbody></table>'; }
  h+='</div>';
  if(!forPrint){
    h+='<div class="sec noprint"><h3>إضافة جلسة معالجة</h3><div class="follow"><div class="grid g3">'+
      '<div><label class="f">المجال المستهدف</label><select id="nDom">'+(weak.length?weak:doms).map(d=>'<option>'+esc(d.name)+'</option>').join('')+'<option>الرياضيات (عام)</option><option>العلوم (عام)</option></select></div>'+
      '<div><label class="f">تاريخ التنفيذ</label><input type="date" id="nDate"></div>'+
      '<div><label class="f">المسؤول / المعلم</label><input type="text" id="nTeacher"></div>'+
      '<div><label class="f">حالة التنفيذ</label><select id="nStatus"><option>مخطط</option><option>قيد التنفيذ</option><option>تم الإتقان</option></select></div>'+
      '<div><label class="f">التواصل مع ولي الأمر</label><input type="text" id="nParent" placeholder="مثال: تم التواصل هاتفيًا"></div>'+
      '<div><label class="f">تاريخ إعادة التقييم قبل القياس القادم</label><input type="date" id="nRe"></div>'+
      '<div style="grid-column:1/-1"><label class="f">الإجراء العلاجي</label><textarea id="nAction"></textarea></div>'+
      '<div style="grid-column:1/-1"><label class="f">ملاحظات التغذية الراجعة</label><textarea id="nNotes"></textarea></div>'+
      '<div><label class="f">نتيجة إعادة التقييم (اختياري)</label><input type="text" id="nReRes"></div>'+
      '</div><div style="margin-top:8px"><button class="btn green" id="addFol">حفظ الجلسة</button></div></div>';
    if(F.length){ h+='<div class="small muted">لتعديل حالة جلسة: </div><div>'+F.map((f,i)=>'<span class="follow" style="display:inline-block;margin:3px"><b>جلسة '+ar(i+1)+':</b> '+esc(f.dom)+' <select data-fst="'+i+'" style="width:auto">'+['مخطط','قيد التنفيذ','تم الإتقان'].map(x=>'<option'+(f.status===x?' selected':'')+'>'+x+'</option>').join('')+'</select> <button class="btn sm red" data-fdel="'+i+'">حذف</button></span>').join('')+'</div>'; }
    h+='</div>';
  }
  h+='<div class="sign"><div>معلم الرياضيات</div><div>معلم العلوم</div><div>مدير المدرسة</div></div>';
  h+=docFoot()+'</div>';
  return h;
}
function findStu(key){ return buildStudents().find(s=>s.key===key); }
function openStudent(key){
  const s=findStu(key); if(!s) return; currentStu=key;
  $('#modalBody').innerHTML=studentDoc(s,false); wrapTables($('#modalBody'));
  $('#modal').classList.add('on'); document.body.style.overflow='hidden';
  bindFolForm(s);
}
function closeModal(){ $('#modal').classList.remove('on'); document.body.style.overflow=''; const v=$$('.tabs button.on')[0].dataset.v; if(v==='stu') renderStu(); if(v==='fol') renderFol(); if(v==='ana') renderAna(); }
$('#closeModal').onclick=closeModal;
$('#modal').onclick=e=>{ if(e.target.id==='modal') closeModal(); };
$('#printStu').onclick=()=>{ const s=findStu(currentStu); if(!s) return; printHTML(studentDoc(s,true)); };
function bindFolForm(s){
  const b=$('#addFol'); if(!b) return;
  b.onclick=()=>{
    const f={dom:$('#nDom').value, date:$('#nDate').value, teacher:$('#nTeacher').value.trim(), status:$('#nStatus').value, parent:$('#nParent').value.trim(), reassess:$('#nRe').value, action:$('#nAction').value.trim(), notes:$('#nNotes').value.trim(), reassessResult:$('#nReRes').value.trim(), name:s.name, created:new Date().toISOString()};
    if(!f.action){ toast('اكتب الإجراء العلاجي أولًا'); return; }
    FOL[s.key]=FOL[s.key]||[]; FOL[s.key].push(f); save(LS_FOL,FOL);
    openStudent(s.key); toast('تم حفظ جلسة المعالجة');
  };
  $$('#modalBody [data-fst]').forEach(sel=>sel.onchange=()=>{ FOL[s.key][+sel.dataset.fst].status=sel.value; save(LS_FOL,FOL); toast('تم تحديث حالة الجلسة'); });
  $$('#modalBody [data-fdel]').forEach(btn=>btn.onclick=()=>{ if(confirm('حذف هذه الجلسة؟')){ FOL[s.key].splice(+btn.dataset.fdel,1); save(LS_FOL,FOL); openStudent(s.key); } });
}
function wrapTables(root){
  root.querySelectorAll('table').forEach(t=>{
    if(t.parentElement && t.parentElement.classList.contains('tblwrap')) return;
    const w=document.createElement('div'); w.className='tblwrap';
    t.parentNode.insertBefore(w,t); w.appendChild(t);
  });
  if(window.innerWidth<=640){
    root.querySelectorAll('.tblwrap').forEach(w=>{
      if(w.scrollWidth>w.clientWidth+2 && !(w.nextElementSibling&&w.nextElementSibling.classList.contains('scrollhint'))){
        const h=document.createElement('div'); h.className='scrollhint'; h.textContent='اسحب الجدول يمينًا ويسارًا لعرض بقية الأعمدة';
        w.parentNode.insertBefore(h,w.nextSibling);
      }
    });
  }
}
function printHTML(html){ const p=$('#printArea'); p.innerHTML=html; wrapTables(p); window.print(); }
function supportStudents(){ return buildStudents().filter(s=>{ const r=s.recs[s.latest]; return r.cat==='bad'||r.mathCat==='bad'||r.sciCat==='bad'||(s.status&&s.status.target); }).sort((a,b)=>(a.recs[a.latest].total??999)-(b.recs[b.latest].total??999)); }
function batchPrint(){ const L=supportStudents(); if(!L.length){ toast('لا يوجد طلاب دعم وفق النتائج المرفوعة'); return; } printHTML(L.map((s,i)=>'<div class="'+(i?'pb':'')+'">'+studentDoc(s,true)+'</div>').join('')); }
function printList(){
  const rows=window._stuRows||buildStudents(); const ks=activeKeys(); const W=genderWord();
  let h='<div class="stu-doc">'+docHead()+'<div class="doc-title">قائمة '+W.sts+' ونتائجهم</div><div class="doc-sub">'+schoolLine()+'</div><table><thead><tr><th>م</th><th>اسم '+W.st+'</th>'+ks.map(k=>'<th>'+measName(k)+'</th>').join('')+'<th>الرياضيات</th><th>العلوم</th><th>الفئة العامة</th>'+(ks.length>1?'<th>الحالة</th>':'')+'<th>المجال الأضعف</th></tr></thead><tbody>';
  rows.forEach((s,i)=>{ const r=s.recs[s.latest]; const wd=weakDomains(s); h+='<tr><td>'+ar(i+1)+'</td><td class="name">'+esc(s.name)+'</td>'+ks.map(k=>{ const x=s.recs[k]; return '<td>'+(!x?'—':x.total===null?'غير مرصود':pct(x.total))+'</td>'; }).join('')+'<td>'+(r.math===null?'غير مرصود':pct(r.math))+'</td><td>'+(r.sci===null?'غير مرصود':pct(r.sci))+'</td><td>'+CATN[r.cat]+'</td>'+(ks.length>1?'<td>'+(s.status?STN[s.status.code]:'—')+'</td>':'')+'<td>'+(wd.length?esc(wd[0].name):'—')+'</td></tr>'; });
  h+='</tbody></table>'+docFoot()+'</div>';
  printHTML(h);
}

/* ---------- متابعة المعالجة ---------- */
function allSessions(){ const out=[]; const st=buildStudents(); Object.keys(FOL).forEach(k=>(FOL[k]||[]).forEach((f,i)=>out.push({...f,key:k,idx:i,stu:st.find(s=>s.key===k)}))); return out; }
function renderFol(){
  const box=$('#folBox'); const W=genderWord();
  const ss=allSessions();
  const c=x=>ss.filter(f=>f.status===x).length;
  const support=activeKeys().length?supportStudents():[];
  const covered=support.filter(s=>(FOL[s.key]||[]).length).length;
  let h='<div class="card"><h2>متابعة معالجة القصور</h2><p class="muted">تُحفظ سجلات المتابعة على هذا الجهاز فقط. افتح تقرير '+W.st+' من تبويب «الطلاب والتقارير» لإضافة جلسة معالجة له.</p>'+
   '<div class="kpis"><div class="kpi"><b>'+ar(ss.length)+'</b><span>إجمالي جلسات المعالجة</span></div><div class="kpi"><b>'+ar(c('مخطط'))+'</b><span>مخطط</span></div><div class="kpi"><b style="color:var(--mid)">'+ar(c('قيد التنفيذ'))+'</b><span>قيد التنفيذ</span></div><div class="kpi"><b style="color:var(--ok)">'+ar(c('تم الإتقان'))+'</b><span>تم الإتقان</span></div>'+
   (activeKeys().length?'<div class="kpi gold"><b>'+ar(covered)+' / '+ar(support.length)+'</b><span>'+W.sts+' الدعم الذين لديهم جلسات متابعة</span></div>':'')+'</div>'+
   '<div style="margin-top:10px"><button class="btn gold" id="expFol">تصدير نسخة احتياطية من سجل المتابعة</button> <button class="btn" id="impFol">استيراد نسخة احتياطية</button> <button class="btn" id="printFol">طباعة سجل المتابعة</button> <input type="file" id="impFolFile" class="hidden" accept=".json,application/json"></div></div>';
  if(activeKeys().length && support.length){
    h+='<div class="card"><h2>'+W.sts+' المستهدفون بالمعالجة</h2><div class="tblwrap"><table><thead><tr><th>م</th><th>اسم '+W.st+'</th><th>الفئة العامة</th><th>المجالات غير المتقنة</th><th>عدد الجلسات</th><th>آخر حالة</th><th>التقرير</th></tr></thead><tbody>';
    support.forEach((s,i)=>{ const r=s.recs[s.latest]; const F=FOL[s.key]||[]; const wd=weakDomains(s); h+='<tr><td>'+ar(i+1)+'</td><td class="name">'+esc(s.name)+'</td><td>'+pill(r.cat)+'</td><td>'+(wd.map(d=>esc(d.name)+' ('+pct(d.v)+')').join('، ')||'—')+'</td><td>'+ar(F.length)+'</td><td>'+(F.length?esc(F[F.length-1].status):'<span class="muted">لم تبدأ</span>')+'</td><td><button class="btn sm" data-open="'+esc(s.key)+'">فتح</button></td></tr>'; });
    h+='</tbody></table></div></div>';
  }
  h+='<div class="card"><h2>جميع جلسات المعالجة المسجلة</h2>';
  if(!ss.length) h+='<div class="empty">لا توجد جلسات مسجلة بعد.</div>';
  else { h+='<div class="tblwrap"><table><thead><tr><th>م</th><th>اسم '+W.st+'</th><th>المجال المستهدف</th><th>الإجراء العلاجي</th><th>تاريخ التنفيذ</th><th>المسؤول</th><th>الحالة</th><th>إعادة التقييم</th></tr></thead><tbody>';
    ss.forEach((f,i)=>{ h+='<tr><td>'+ar(i+1)+'</td><td class="name">'+esc(f.stu?f.stu.name:(f.name||'—'))+'</td><td>'+esc(f.dom)+'</td><td style="text-align:right">'+esc(f.action)+'</td><td>'+fmtDate(f.date)+'</td><td>'+esc(f.teacher)+'</td><td>'+esc(f.status)+'</td><td>'+fmtDate(f.reassess)+'</td></tr>'; });
    h+='</tbody></table></div>'; }
  h+='</div>';
  box.innerHTML=h;
  $$('#folBox [data-open]').forEach(b=>b.onclick=()=>openStudent(b.dataset.open));
  $('#expFol').onclick=()=>{ const blob=new Blob([JSON.stringify({app:'standard-test-analysis',version:1,exported:new Date().toISOString(),follow:FOL},null,1)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='remediation_follow_up_backup.json'; a.click(); toast('تم تنزيل النسخة الاحتياطية'); };
  $('#impFol').onclick=()=>$('#impFolFile').click();
  $('#impFolFile').onchange=async e=>{ const f=e.target.files[0]; if(!f) return; try{ const j=JSON.parse(await f.text()); const fol=j.follow||j; if(typeof fol!=='object') throw new Error('bad'); let n=0; Object.keys(fol).forEach(k=>{ if(Array.isArray(fol[k])){ FOL[k]=(FOL[k]||[]).concat(fol[k]); n+=fol[k].length; } }); save(LS_FOL,FOL); renderFol(); toast('تم استيراد '+ar(n)+' جلسة'); }catch(err){ toast('الملف غير صالح للاستيراد'); } };
  $('#printFol').onclick=()=>{ const m=schoolOf(); let p='<div class="stu-doc">'+docHead()+'<div class="doc-title">سجل متابعة معالجة القصور</div><div class="doc-sub">'+schoolLine()+'</div><table><thead><tr><th>م</th><th>اسم '+W.st+'</th><th>المجال</th><th>الإجراء العلاجي</th><th>تاريخ التنفيذ</th><th>المسؤول</th><th>الحالة</th><th>ملاحظات التغذية الراجعة</th><th>التواصل مع ولي الأمر</th><th>إعادة التقييم</th></tr></thead><tbody>'+ss.map((f,i)=>'<tr><td>'+ar(i+1)+'</td><td class="name">'+esc(f.stu?f.stu.name:(f.name||'—'))+'</td><td>'+esc(f.dom)+'</td><td style="text-align:right">'+esc(f.action)+'</td><td>'+fmtDate(f.date)+'</td><td>'+esc(f.teacher)+'</td><td>'+esc(f.status)+'</td><td style="text-align:right">'+esc(f.notes)+'</td><td style="text-align:right">'+esc(f.parent)+'</td><td>'+fmtDate(f.reassess)+'</td></tr>').join('')+'</tbody></table><div class="sign"><div>المعلم</div><div>وكيل المدرسة</div><div>مدير المدرسة</div></div>'+docFoot()+'</div>'; printHTML(p); };
}

/* ---------- التغذية الراجعة الداخلية ---------- */
let fbType='math';
function fv(k,def){ return FBS[k]!==undefined?FBS[k]:(def||''); }
function ed(k,def,block){ return '<span contenteditable="true" data-fb="'+k+'">'+(fv(k,def)||'................')+'</span>'; }
function bindEd(root){ root.querySelectorAll('[contenteditable][data-fb]').forEach(el=>{ el.oninput=()=>{ FBS[el.dataset.fb]=el.textContent.trim(); save(LS_FB,FBS); }; }); }
function lastIdx(){ const k=latestKey(); return k?slotIdx(k):-1; }
function nextPhaseText(){ const i=lastIdx(); if(i>=3) return 'الاختبار '+ordOf(i+1); if(i===2) return 'مرحلة التحليل والتحسين'; if(i===1) return 'قياس الأثر (٢٩ ديسمبر)'; return 'قياس التقدم (١٥ ديسمبر)'; }
function planWeeks(){ const i=lastIdx(); if(i>=3) return 'فترة المعالجة قبل الاختبار '+ordOf(i+1); if(i===2) return 'فترة التحليل والتحسين'; if(i===1) return 'الأسبوعين قبل قياس الأثر (١٦ – ٢٨ ديسمبر)'; return 'الأسبوعين قبل قياس التقدم (٢ – ١٤ ديسمبر)'; }
function deepWord(){ return lastIdx()>=1?'المعالجة المعمقة':'المعالجة الموجهة'; }

function teacherFeedback(subj){
  const ks=activeKeys(); const W=genderWord(); const last=ks[ks.length-1]; const S={}; ks.forEach(k=>S[k]=measStats(k));
  const doms=allDomains().filter(d=>d.subj===subj);
  const sorted=doms.map(d=>({...d,vals:ks.map(k=>S[k].doms[d.name]??null)})).sort((a,b)=>(a.vals[ks.length-1]??999)-(b.vals[ks.length-1]??999));
  const st=buildStudents();
  const catKey=subj==='math'?'mathCat':'sciCat', scKey=subj==='math'?'math':'sci';
  const targets=st.filter(s=>{ const r=s.recs[s.latest]; const c=r[catKey]; if(c==='bad') return true; if(ks.length>1&&s.status){ const prev=s.recs[s.status.from]; if(prev&&prev[scKey]!==null&&r[scKey]!==null&&r[scKey]-prev[scKey]<=0&&c!=='ok') return true; } return false; }).sort((a,b)=>(a.recs[a.latest][scKey]??999)-(b.recs[b.latest][scKey]??999));
  const subjName=subj==='math'?'الرياضيات':'العلوم';
  const tkey='teacher_'+subj;
  let h='<div class="fb-doc">'+docHead()+'<div class="doc-title">تغذية راجعة من داخل المدرسة — معلم '+subjName+'</div><div class="doc-sub">'+schoolLine()+'</div>';
  h+='<table class="kv"><tr><th>إلى معلم '+subjName+'</th><td>'+ed(tkey)+'</td><th>القياس المرجعي</th><td>'+measName(last)+'</td></tr><tr><th>تاريخ المتابعة</th><td>'+ed('date_'+subj)+'</td><th>المرحلة</th><td>'+deepWord()+' — قبل '+nextPhaseText()+'</td></tr></table>';
  h+='<div class="sec"><h3>أولًا: مؤشرات المادة</h3><table><thead><tr><th>المؤشر</th>'+ks.map(k=>'<th>'+measName(k)+'</th>').join('')+(ks.length>1?'<th>التغير</th>':'')+'</tr></thead><tbody>';
  h+='<tr><td class="name">متوسط '+subjName+'</td>'+ks.map(k=>'<td>'+pct(S[k][scKey])+'</td>').join('')+(ks.length>1?'<td class="'+diffCls(S[last][scKey]-S[ks[0]][scKey])+'">'+diff(S[last][scKey]-S[ks[0]][scKey])+'</td>':'')+'</tr>';
  h+='<tr><td class="name">عدد '+W.sts+' الذين يحتاجون دعمًا في '+subjName+'</td>'+ks.map(k=>'<td>'+ar(subj==='math'?S[k].mathBad:S[k].sciBad)+'</td>').join('')+(ks.length>1?'<td>—</td>':'')+'</tr>';
  h+='</tbody></table></div>';
  h+='<div class="sec"><h3>ثانيًا: المجالات ذات الأولوية</h3><table><thead><tr><th>الأولوية</th><th>المجال</th>'+ks.map(k=>'<th>'+measName(k)+'</th>').join('')+(ks.length>1?'<th>التغير</th>':'')+'<th>الفئة</th><th>الإجراء المقترح</th></tr></thead><tbody>';
  sorted.forEach((d,i)=>{ const lv=d.vals[ks.length-1]; const r=recFor(d.name,schoolOf().stage,lv??0); h+='<tr><td>'+ar(i+1)+'</td><td class="name">'+esc(d.name)+'</td>'+d.vals.map(v=>'<td>'+pct(v)+'</td>').join('')+(ks.length>1?'<td class="'+diffCls((lv??0)-(d.vals[0]??0))+'">'+diff(d.vals[0]===null||lv===null?null:lv-d.vals[0])+'</td>':'')+'<td>'+(lv===null?'—':pill(catOf(lv)))+'</td><td style="text-align:right">'+r.list[0]+'</td></tr>'; });
  h+='</tbody></table></div>';
  h+='<div class="sec"><h3>ثالثًا: '+W.sts+' المستهدفون ب'+deepWord()+' ('+ar(targets.length)+')</h3>';
  if(!targets.length) h+='<div class="info">لا يوجد '+W.sts+' مستهدفون في هذه المادة وفق المعايير.</div>';
  else { h+='<table><thead><tr><th>م</th><th>اسم '+W.st+'</th>'+ks.map(k=>'<th>'+subjName+' — '+measName(k)+'</th>').join('')+'<th>المجالات غير المتقنة</th><th>جلسات المتابعة</th></tr></thead><tbody>';
    targets.forEach((s,i)=>{ const wd=weakDomains(s).filter(d=>d.subj===subj); h+='<tr><td>'+ar(i+1)+'</td><td class="name">'+esc(s.name)+'</td>'+ks.map(k=>{ const r=s.recs[k]; return '<td>'+(!r?'—':r[scKey]===null?'غير مرصود':pct(r[scKey]))+'</td>'; }).join('')+'<td>'+(wd.map(d=>esc(d.name)).join('، ')||'—')+'</td><td>'+ar((FOL[s.key]||[]).filter(f=>f.dom&&(doms.some(d=>d.name===f.dom)||f.dom.includes(subjName))).length)+'</td></tr>'; });
    h+='</tbody></table>'; }
  h+='</div>';
  h+='<div class="sec"><h3>رابعًا: خطة '+planWeeks()+'</h3><ol><li>تخصيص وقت يومي ثابت لمعالجة المجال الأضعف'+(sorted.length?' ('+esc(sorted[0].name)+')':'')+'.</li><li>تجميع '+W.sts+' المستهدفين في مجموعات صغيرة وفق المجال غير المتقن.</li><li>تنفيذ الأنشطة العلاجية المتدرجة، وتوثيق كل جلسة في سجل متابعة معالجة القصور.</li><li>إعادة تقييم قصيرة قبل '+nextPhaseText()+'، والتواصل مع أولياء الأمور.</li></ol></div>';
  h+='<div class="sec"><h3>خامسًا: الملاحظات التربوية</h3><div contenteditable="true" data-fb="notes_'+subj+'" style="min-height:60px;border:1px solid #ccc;border-radius:6px;padding:6px">'+(fv('notes_'+subj)||'اكتب الملاحظات التربوية هنا...')+'</div></div>';
  h+='<div class="sign"><div>معلم '+subjName+'<br>'+ed(tkey)+'</div><div>وكيل الشؤون التعليمية<br>'+ed('deputy')+'</div><div>مدير المدرسة<br>'+ed('principal')+'</div></div>'+docFoot()+'</div>';
  return h;
}
function adminFeedback(){
  const ks=activeKeys(); const W=genderWord(); const last=ks[ks.length-1]; const S={}; ks.forEach(k=>S[k]=measStats(k)); const L=S[last];
  const support=supportStudents(); const covered=support.filter(s=>(FOL[s.key]||[]).length).length;
  const ss=allSessions(); const mastered=ss.filter(f=>f.status==='تم الإتقان').length;
  const doms=allDomains().map(d=>({...d,v:S[last].doms[d.name]??null})).sort((a,b)=>(a.v??999)-(b.v??999));
  let h='<div class="fb-doc">'+docHead()+'<div class="doc-title">تغذية راجعة من داخل المدرسة — إدارة المدرسة</div><div class="doc-sub">'+schoolLine()+'</div>';
  h+='<table class="kv"><tr><th>مدير المدرسة</th><td>'+ed('principal')+'</td><th>تاريخ المتابعة</th><td>'+ed('date_admin')+'</td></tr><tr><th>القياس المرجعي</th><td>'+measName(last)+'</td><th>القياس القادم</th><td>'+nextPhaseText()+'</td></tr></table>';
  h+='<div class="sec"><h3>أولًا: ملخص جاهزية المدرسة</h3><table><thead><tr><th>المؤشر</th>'+ks.map(k=>'<th>'+measName(k)+'</th>').join('')+(ks.length>1?'<th>التغير</th>':'')+'</tr></thead><tbody>';
  [['عدد '+W.sts,'n',false],['النسبة الإجمالية','totalAll',true],['متوسط الرياضيات','math',true],['متوسط العلوم','sci',true]].forEach(([nm,f,p])=>{ h+='<tr><td class="name">'+nm+'</td>'+ks.map(k=>'<td>'+(p?pct(S[k][f]):ar(S[k][f]))+'</td>').join('')+(ks.length>1?'<td class="'+(p?diffCls(S[last][f]-S[ks[0]][f]):'')+'">'+(p?diff(S[last][f]-S[ks[0]][f]):'—')+'</td>':'')+'</tr>'; });
  [['نسبة المتمكنين',s=>s.n?s.cats.ok/s.n*100:null],['نسبة القريبين من التمكن',s=>s.n?s.cats.mid/s.n*100:null],['نسبة من يحتاجون دعمًا (الفئة العامة)',s=>s.n?s.cats.bad/s.n*100:null]].forEach(([nm,f])=>{ h+='<tr><td class="name">'+nm+'</td>'+ks.map(k=>'<td>'+pct(f(S[k]))+'</td>').join('')+(ks.length>1?'<td class="'+diffCls(f(L)-f(S[ks[0]]))+'">'+diff(f(L)-f(S[ks[0]]))+'</td>':'')+'</tr>'; });
  h+='</tbody></table>'+legendDist();
  ks.forEach(k=>{ h+='<div class="distrow"><b>'+measName(k)+'</b>'+distBar(S[k].cats,S[k].n)+'</div>'; });
  h+='</div>';
  h+='<div class="sec"><h3>ثانيًا: المجالات ذات الأولوية</h3><ol>'+doms.slice(0,3).map(d=>'<li>'+esc(d.name)+' ('+(d.subj==='math'?'الرياضيات':'العلوم')+'): '+pct(d.v)+' — '+CATN[catOf(d.v)]+'</li>').join('')+'</ol></div>';
  h+='<div class="sec"><h3>ثالثًا: متابعة إغلاق فجوات المعالجة</h3><table><tbody>'+
    '<tr><td class="name">'+W.sts+' المستهدفون بالمعالجة</td><td>'+ar(support.length)+'</td></tr>'+
    '<tr><td class="name">منهم لديهم جلسات متابعة مسجلة</td><td>'+ar(covered)+'</td></tr>'+
    '<tr><td class="name">إجمالي جلسات المعالجة</td><td>'+ar(ss.length)+'</td></tr>'+
    '<tr><td class="name">جلسات انتهت بالإتقان</td><td>'+ar(mastered)+'</td></tr>'+
    '<tr><td class="name">نسبة تغطية المتابعة</td><td>'+pct(support.length?covered/support.length*100:null)+'</td></tr></tbody></table>';
  const notCovered=support.filter(s=>!(FOL[s.key]||[]).length);
  if(notCovered.length) h+='<div class="note">'+W.sts+' مستهدفون لم تُسجَّل لهم جلسات متابعة بعد: '+notCovered.map(s=>esc(s.name)).join('، ')+'.</div>';
  h+='</div>';
  if(ks.length>1){
    const st=buildStudents(); let up=0,dn=0,fl=0,tg=0;
    st.forEach(s=>{ if(s.status){ if(s.status.code==='up') up++; else if(s.status.code==='down') dn++; else if(s.status.code==='flat') fl++; if(s.status.target) tg++; } });
    h+='<div class="sec"><h3>رابعًا: تقدم '+W.sts+' بين '+measName(ks[ks.length-2])+' و'+measName(last)+'</h3><div>تحسّن: <b>'+ar(up)+'</b> — ثبت: <b>'+ar(fl)+'</b> — تراجع: <b>'+ar(dn)+'</b> — لم يتحسن / ما زال يحتاج دعمًا: <b>'+ar(tg)+'</b></div></div>';
  }
  h+='<div class="sec"><h3>التوصيات</h3><ol><li>متابعة تنفيذ خطط المعالجة الفردية وتوثيقها أسبوعيًا.</li><li>عقد لقاء قصير مع معلمي الرياضيات والعلوم لمراجعة المجالات ذات الأولوية.</li><li>تفعيل التواصل مع أولياء أمور '+W.sts+' المستهدفين.</li><li>الاستعداد ل'+nextPhaseText()+' والتأكد من دخول جميع '+W.sts+'.</li></ol></div>';
  h+='<div class="sec"><h3>الملاحظات التربوية</h3><div contenteditable="true" data-fb="notes_admin" style="min-height:60px;border:1px solid #ccc;border-radius:6px;padding:6px">'+(fv('notes_admin')||'اكتب الملاحظات التربوية هنا...')+'</div></div>';
  h+='<div class="sign"><div>وكيل الشؤون التعليمية<br>'+ed('deputy')+'</div><div>مدير المدرسة<br>'+ed('principal')+'</div><div>عضو الفريق التنفيذي</div></div>'+docFoot()+'</div>';
  return h;
}
function parentCard(s){
  const ks=activeKeys(); const W=genderWord(); const L=s.recs[s.latest]; const weak=weakDomains(s);
  let h='<div class="parent-card">'+docHead()+'<div class="doc-title" style="font-size:1.25rem">إشعار تغذية راجعة ل'+W.parent+'</div><div class="doc-sub">'+schoolLine()+'</div>';
  h+='<p>المكرم '+W.parent+' '+W.st+' / <b>'+esc(s.name)+'</b> &nbsp; حفظه الله</p><p>السلام عليكم ورحمة الله وبركاته،،،</p>';
  h+='<p>نأمل منكم الاطلاع على مستوى '+W.st+' في الاختبارات المعيارية لمادتي الرياضيات والعلوم، ونسعد بشراكتكم في دعمه للوصول إلى التمكن.</p>';
  h+='<table><thead><tr><th>المادة</th>'+ks.map(k=>'<th>'+measName(k)+'</th>').join('')+'<th>المستوى في '+measName(s.latest)+'</th></tr></thead><tbody>';
  [['الرياضيات','math','mathCat'],['العلوم','sci','sciCat'],['النسبة الإجمالية','total','cat']].forEach(([nm,f,c])=>{ h+='<tr><td class="name">'+nm+'</td>'+ks.map(k=>{ const r=s.recs[k]; return '<td>'+(!r?'—':r[f]===null?'غير مرصود':pct(r[f]))+'</td>'; }).join('')+'<td>'+CATN[L[c]]+'</td></tr>'; });
  h+='</tbody></table>';
  if(s.status&&s.status.delta!==null) h+='<p>مستوى التقدم بين '+measName(s.status.from)+' و'+measName(s.status.to)+': <b>'+(s.status.code==='up'?'تحسّن ملحوظ، نشكر له جهده ونشجع على الاستمرار.':s.status.code==='flat'?'مستوى ثابت، ويحتاج مزيدًا من التدريب للارتقاء.':'تراجع في النتيجة، ونعمل معه على خطة دعم ومتابعة.')+'</b></p>';
  if(weak.length){ h+='<p><b>المجالات التي تحتاج مزيدًا من التدريب:</b> '+weak.map(d=>esc(d.name)+' ('+(d.subj==='math'?'الرياضيات':'العلوم')+')').join('، ')+'.</p>';
    h+='<p><b>ما تقوم به المدرسة:</b></p><ul>'+weak.slice(0,3).map(d=>'<li>'+esc(d.name)+': '+recFor(d.name,schoolOf().stage,d.v).list[0]+'</li>').join('')+'</ul>'; }
  h+='<p><b>ما نأمل منكم في المنزل:</b></p><ul><li>تخصيص وقت يومي قصير (١٥ – ٢٠ دقيقة) للمراجعة والتدريب.</li><li>تشجيع '+W.st+' ومتابعة حل الواجبات والأنشطة العلاجية.</li><li>التواصل مع معلم المادة لمتابعة التقدم.</li></ul>';
  h+='<p>الملاحظات: '+'<span contenteditable="true" data-fb="pn_'+esc(s.key)+'">'+(fv('pn_'+s.key)||'................................................')+'</span></p>';
  h+='<div class="sign"><div>معلم المادة</div><div>مدير المدرسة<br>'+ed('principal')+'</div><div>توقيع '+W.parent+'</div></div>'+docFoot()+'</div>';
  return h;
}
function parentFeedback(){ const L=supportStudents(); if(!L.length) return '<div class="empty">لا يوجد طلاب دعم وفق النتائج المرفوعة.</div>'; return '<div class="fb-doc" style="max-width:none">'+L.map((s,i)=>'<div class="'+(i?'pb ':'')+'pcwrap">'+parentCard(s)+'</div>').join('')+'</div>'; }
function renderFb(){
  const box=$('#fbBox');
  if(!activeKeys().length){ box.innerHTML=noData('مركز التغذية الراجعة من داخل المدرسة'); return; }
  let h='<div class="card"><h2>مركز التغذية الراجعة من داخل المدرسة</h2><p class="muted">اختر نوع التغذية الراجعة، وعدّل حقول التوثيق (الأسماء والتواريخ والملاحظات) بالنقر عليها، ثم اطبعها أو احفظها.</p><div class="fbtypes">'+[['math','تغذية راجعة لمعلم الرياضيات'],['sci','تغذية راجعة لمعلم العلوم'],['admin','تغذية راجعة لإدارة المدرسة'],['parent','إشعارات أولياء أمور طلاب الدعم']].map(([k,t])=>'<button data-fb="'+k+'" class="'+(fbType===k?'on':'')+'">'+t+'</button>').join('')+'</div>'+
    '<div class="grid g4" style="margin-bottom:10px"><div><label class="f">مدير المدرسة</label><input type="text" id="fbPrincipal" value="'+esc(fv('principal'))+'"></div><div><label class="f">معلم الرياضيات</label><input type="text" id="fbTM" value="'+esc(fv('teacher_math'))+'"></div><div><label class="f">معلم العلوم</label><input type="text" id="fbTS" value="'+esc(fv('teacher_sci'))+'"></div><div><label class="f">وكيل الشؤون التعليمية</label><input type="text" id="fbDep" value="'+esc(fv('deputy'))+'"></div></div>'+
    '<button class="btn gold" id="printFb">طباعة / حفظ التغذية الراجعة</button></div><div id="fbDoc"></div>';
  box.innerHTML=h;
  const draw=()=>{ const d=$('#fbDoc'); d.innerHTML=fbType==='math'?teacherFeedback('math'):fbType==='sci'?teacherFeedback('sci'):fbType==='admin'?adminFeedback():parentFeedback(); bindEd(d); wrapTables(d); };
  $$('#fbBox .fbtypes button').forEach(b=>b.onclick=()=>{ fbType=b.dataset.fb; $$('#fbBox .fbtypes button').forEach(x=>x.classList.toggle('on',x===b)); draw(); });
  [['fbPrincipal','principal'],['fbTM','teacher_math'],['fbTS','teacher_sci'],['fbDep','deputy']].forEach(([id,k])=>{ $('#'+id).oninput=e=>{ FBS[k]=e.target.value.trim(); save(LS_FB,FBS); draw(); }; });
  $('#printFb').onclick=()=>printHTML($('#fbDoc').innerHTML);
  draw();
}

/* ---------- البدء ---------- */
renderRoad();
show('home');
window.STD.supportStudents=supportStudents;

})();
