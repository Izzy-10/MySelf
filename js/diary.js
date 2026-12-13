/* diary.js: My Diary. Date, title, mood, tags, your own font, size and colours, prompts, templates, search and export. */
var DY_KEY='myself.diary',DY_STYLE_KEY='myself.diaryStyle',DY_DRAFT='myself.draft';
var DY_MOODS=[['\ud83d\ude04','Great'],['\ud83d\ude42','Good'],['\ud83d\ude10','Okay'],['\ud83d\ude15','Low'],['\ud83d\ude22','Hard']];
var DY_PROMPTS=['Three things I am grateful for today','What went well today? What would I change?','One thing I learned today','A post idea I can make this week','Something I am proud of','What is taking up my head space right now?','Who made my day better, and how?','What do I want tomorrow to look like?','A song that matches my mood today','One small step I can take toward my goal'];
var DY_TEMPLATES=[
  ['Gratitude','Three things I am grateful for today:\n1. \n2. \n3. \n'],
  ['Daily plan','Today\'s top three:\n1. \n2. \n3. \n\nTime I will protect for me:\n'],
  ['Content ideas','Post ideas:\n- \n- \n- \n\nWho is it for?\n\nBest day to post it:\n'],
  ['Weekly review','This week I finished:\n\nWhat slowed me down:\n\nNext week I will:\n']
];
var DY_TAGS=['Gratitude','Ideas','Goals','Content','Work','Study','Family','Faith','Music','Travel'];
var DY_PAPERS=[['White','#FFFFFF'],['Cream','#FBF3E0'],['Sky','#E6F0FF'],['Mint','#E3F5EA'],['Blush','#FDE8EC'],['Lilac','#EEE8FB'],['Night','#16161A']];
var DY_INKS=[['Ink','#1B1B1F'],['Navy','#1F3A5F'],['Forest','#0F5132'],['Wine','#7A1F2B'],['Purple','#4B2E83'],['Light','#F2F2F2']];
var DY_FONTS=['caveat','lora','merriweather','inter','poppins','georgia','courier'];
var DY_PRESETS=[
  ['Handwritten',{f:'caveat',s:24,c:'#1F3A5F',p:'#FBF3E0'}],
  ['Classic journal',{f:'lora',s:18,c:'#1B1B1F',p:'#FFFFFF'}],
  ['Night mode',{f:'inter',s:17,c:'#F2F2F2',p:'#16161A'}],
  ['Fresh',{f:'poppins',s:17,c:'#0F5132',p:'#E3F5EA'}],
  ['Typewriter',{f:'courier',s:17,c:'#1B1B1F',p:'#FBF3E0'}]
];
var DY_DEFAULT={f:'lora',s:18,c:'#1B1B1F',p:'#FFFFFF'};
var dyStyle=dyStyleClean(null),dyMood='',dyTags=[],editDiary=null,dyTimer=0,dyReady=false;

function dyE(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function dyBtn(label,fn,cls){var b=dyE('button',cls||'cv-chip',label);b.type='button';b.addEventListener('click',fn);return b}
function dyWords(t){return (String(t||'').trim().match(/\S+/g)||[]).length}
function dyDay(ms){var d=new Date(ms);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}

function dyStyleClean(o){
  o=o&&typeof o==='object'?o:{};var hex=/^#[0-9a-f]{6}$/i,s=Math.round(Number(o.s));
  return {f:FONTS[o.f]?o.f:DY_DEFAULT.f,s:s>=12&&s<=32?s:DY_DEFAULT.s,c:typeof o.c==='string'&&hex.test(o.c)?o.c:DY_DEFAULT.c,p:typeof o.p==='string'&&hex.test(o.p)?o.p:DY_DEFAULT.p};
}
/* Makes any saved or imported entry safe. Older entries (just text) still work. */
function diaryClean(x){
  if(!x||typeof x!=='object'||typeof x.id!=='number'||typeof x.text!=='string')return null;
  var tags=Array.isArray(x.tags)?x.tags.filter(function(t){return typeof t==='string'}).map(function(t){return t.replace(/^#/,'').trim().slice(0,20)}).filter(Boolean).slice(0,8):[];
  var e={id:x.id,date:typeof x.date==='number'?x.date:x.id,title:typeof x.title==='string'?x.title.slice(0,80):'',text:x.text.slice(0,5000),
    mood:DY_MOODS.some(function(m){return m[0]===x.mood})?x.mood:'',tags:tags};
  if(x.style&&typeof x.style==='object')e.style=dyStyleClean(x.style);
  return e;
}

/* ---------- style settings ---------- */
function dySaveStyle(){
  try{localStorage.setItem(DY_STYLE_KEY,JSON.stringify(dyStyle))}catch(e){}
  var c=cloud();if(c&&c.saveDiaryStyle)c.saveDiaryStyle(dyStyle).catch(function(){});
}
function diarySetStyle(o){
  if(!o||(dyReady&&$('dy-style').contains(document.activeElement)))return;
  dyStyle=dyStyleClean(o);try{localStorage.setItem(DY_STYLE_KEY,JSON.stringify(dyStyle))}catch(e){}
  if(dyReady){dyStyleUi();dyApply()}
}
function diaryStyleReset(){dyStyle=dyStyleClean(null);try{localStorage.removeItem(DY_STYLE_KEY)}catch(e){}if(dyReady){dyStyleUi();dyApply()}}
function dyApply(){
  var t=$('d-text');t.style.fontFamily=fontCss(dyStyle.f);t.style.fontSize=dyStyle.s+'px';t.style.color=dyStyle.c;t.style.background=dyStyle.p;
  var note=$('d-contrast'),ratio=contrast(dyStyle.c,dyStyle.p);note.innerHTML='';
  if(ratio<4.5){
    note.appendChild(document.createTextNode('This text colour is hard to read on this paper. '));
    note.appendChild(dyBtn('Fix it',function(){dyStyle.c=contrast('#111111',dyStyle.p)>=contrast('#F5F5F5',dyStyle.p)?'#111111':'#F5F5F5';dySaveStyle();dyStyleUi();dyApply()},'linkbtn'));
  }
}
function dyStyleUi(){
  $('d-font').value=dyStyle.f;$('d-size').value=dyStyle.s;$('d-size-l').textContent='Text size: '+dyStyle.s+' px';
  $('d-ink-c').value=dyStyle.c;$('d-paper-c').value=dyStyle.p;
  Array.prototype.forEach.call($('d-inks').children,function(b,i){b.setAttribute('aria-pressed',DY_INKS[i][1].toLowerCase()===dyStyle.c.toLowerCase()?'true':'false')});
  Array.prototype.forEach.call($('d-papers').children,function(b,i){b.setAttribute('aria-pressed',DY_PAPERS[i][1].toLowerCase()===dyStyle.p.toLowerCase()?'true':'false')});
}
function dyChange(o){for(var k in o)dyStyle[k]=o[k];dySaveStyle();dyStyleUi();dyApply()}

/* ---------- the editor ---------- */
function dyInsert(text){
  var t=$('d-text'),v=t.value;
  if(!v.trim()){t.value=text}else{var s=t.selectionStart==null?v.length:t.selectionStart;t.value=v.slice(0,s)+(s&&!/\n$/.test(v.slice(0,s))?'\n\n':'')+text+v.slice(t.selectionEnd==null?s:t.selectionEnd)}
  t.focus();dyInput();
}
function dyCount(){var n=dyWords($('d-text').value);$('d-count').textContent=n+(n===1?' word':' words')}
function dyInput(){dyCount();dyDraftSave()}
function dyMoodUi(){Array.prototype.forEach.call($('d-mood').children,function(b,i){b.setAttribute('aria-pressed',DY_MOODS[i][0]===dyMood?'true':'false')})}
function dyTagsUi(){
  var box=$('d-tags');box.innerHTML='';
  dyTags.forEach(function(t,i){var c=dyE('span','cv-chip on',t+'  ');var x=dyBtn('\u00d7',function(){dyTags.splice(i,1);dyTagsUi();dyDraftSave()},'cv-x');x.setAttribute('aria-label','Remove '+t);c.appendChild(x);box.appendChild(c)});
  var sg=$('d-tag-sugg');sg.innerHTML='';
  DY_TAGS.filter(function(t){return dyTags.indexOf(t)<0}).slice(0,6).forEach(function(t){sg.appendChild(dyBtn(t,function(){dyAddTag(t)}))});
}
function dyAddTag(v){
  v=String(v).replace(/^#/,'').replace(/,/g,'').trim().slice(0,20);
  if(!v||dyTags.length>=8||dyTags.some(function(t){return t.toLowerCase()===v.toLowerCase()}))return;
  dyTags.push(v);$('d-tag-in').value='';dyTagsUi();dyDraftSave();
}
function dyDraftNow(){
  if(editDiary||!dyReady)return;
  var o={title:$('d-title').value,text:$('d-text').value,mood:dyMood,tags:dyTags};
  try{if(o.title||o.text)localStorage.setItem(DY_DRAFT,JSON.stringify(o));else localStorage.removeItem(DY_DRAFT)}catch(e){}
}
function dyDraftSave(){if(editDiary)return;clearTimeout(dyTimer);dyTimer=setTimeout(dyDraftNow,300)}
function dyDraftClear(){clearTimeout(dyTimer);try{localStorage.removeItem(DY_DRAFT)}catch(e){}}
function dyDraftRestore(){
  try{
    var raw=localStorage.getItem(DY_DRAFT);if(!raw)return;var o;
    try{o=JSON.parse(raw)}catch(e){o={text:raw}}   /* older drafts were plain text */
    if(typeof o==='string')o={text:o};
    $('d-title').value=typeof o.title==='string'?o.title.slice(0,80):'';$('d-text').value=typeof o.text==='string'?o.text.slice(0,5000):'';
    dyMood=DY_MOODS.some(function(m){return m[0]===o.mood})?o.mood:'';dyTags=Array.isArray(o.tags)?o.tags.filter(function(t){return typeof t==='string'}).slice(0,8):[];
  }catch(e){}
}
function resetDiary(){
  editDiary=null;$('diary-form').reset();$('d-date').value=dyDay(Date.now());dyMood='';dyTags=[];
  $('d-submit').textContent='Save entry';$('d-cancel').hidden=true;dyMoodUi();dyTagsUi();dyCount();
}
function dyEdit(en){
  editDiary=en.id;$('d-date').value=dyDay(en.date);$('d-title').value=en.title;$('d-text').value=en.text;dyMood=en.mood;dyTags=en.tags.slice();
  if(en.style){dyStyle=dyStyleClean(en.style);dyStyleUi();dyApply()}
  $('d-submit').textContent='Update entry';$('d-cancel').hidden=false;dyMoodUi();dyTagsUi();dyCount();
  $('diary-form').scrollIntoView({behavior:'smooth',block:'start'});$('d-text').focus();
}

/* ---------- the list ---------- */
function dyCard(en){
  var c=dyE('article','dy-card'),st=en.style;
  if(st){c.style.background=st.p;c.style.color=st.c;c.style.fontFamily=fontCss(st.f)}
  var head=dyE('div','dy-head'),d=new Date(en.date);
  head.appendChild(dyE('span','dy-date',d.toLocaleDateString('en-ZA',{weekday:'long',day:'numeric',month:'long',year:'numeric'})));
  if(en.mood)head.appendChild(dyE('span','dy-mood',en.mood));
  c.appendChild(head);
  if(en.title)c.appendChild(dyE('h3','dy-title',en.title));
  var p=dyE('p','dy-text',en.text);if(st)p.style.fontSize=st.s+'px';c.appendChild(p);
  if(en.tags.length){var tg=dyE('div','dy-tags');en.tags.forEach(function(t){tg.appendChild(dyE('span','dy-tag','#'+t))});c.appendChild(tg)}
  var bar=dyE('div','dy-bar');
  bar.appendChild(dyBtn('Edit',function(){dyEdit(en)},'linkbtn'));
  bar.appendChild(dyBtn('Print',function(){dyPrint(c)},'linkbtn'));
  bar.appendChild(dyBtn('Delete',function(){
    if(!confirm('Delete this entry?'))return;
    if(editDiary===en.id)resetDiary();
    cloudDelete('diary',en.id);
    stamp($('d-status'),store.set(DY_KEY,store.get(DY_KEY).filter(function(z){return z.id!==en.id})));drawDiary();
  },'linkbtn'));
  c.appendChild(bar);return c;
}
function dyStreak(all){
  var days={};all.forEach(function(e){days[dyDay(e.date)]=1});
  var d=new Date(),n=0;d.setHours(12);
  if(!days[dyDay(d.getTime())])d.setDate(d.getDate()-1);
  while(days[dyDay(d.getTime())]){n++;d.setDate(d.getDate()-1)}
  return n;
}
function drawDiary(){
  if(!dyReady)return;
  var all=store.get(DY_KEY).map(diaryClean).filter(Boolean).sort(function(a,b){return b.date-a.date||b.id-a.id});
  var now=new Date(),month=all.filter(function(e){var d=new Date(e.date);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear()});
  var st=$('dy-stats');st.innerHTML='';
  [[dyStreak(all),'day streak'],[all.length,all.length===1?'entry':'entries'],[month.reduce(function(n,e){return n+dyWords(e.text)},0),'words this month']].forEach(function(x){
    var b=dyE('div','dy-stat');b.appendChild(dyE('b',null,String(x[0])));b.appendChild(dyE('span',null,x[1]));st.appendChild(b)});

  var tf=$('dy-tag-f'),cur=tf.value,seen={};tf.innerHTML='';var o0=dyE('option',null,'All tags');o0.value='';tf.appendChild(o0);
  all.forEach(function(e){e.tags.forEach(function(t){if(!seen[t.toLowerCase()]){seen[t.toLowerCase()]=1;var o=dyE('option',null,'#'+t);o.value=t;tf.appendChild(o)}})});
  tf.value=seen[cur.toLowerCase()]?cur:'';

  var q=$('dy-search').value.trim().toLowerCase(),mf=$('dy-mood-f').value,tg=tf.value.toLowerCase();
  var list=all.filter(function(e){
    return (!q||(e.title+' '+e.text+' '+e.tags.join(' ')).toLowerCase().indexOf(q)>-1)&&(!mf||e.mood===mf)&&(!tg||e.tags.some(function(t){return t.toLowerCase()===tg}));
  });
  var box=$('diary-list');box.innerHTML='';
  if(!all.length)empty(box,'No entries yet. Start with today.');
  else if(!list.length)empty(box,'No entries match your search.');
  list.forEach(function(e){box.appendChild(dyCard(e))});
}
function dyPrint(card){
  card.setAttribute('data-print','1');var root=document.documentElement;root.classList.add('dy-printing');
  function done(){root.classList.remove('dy-printing');card.removeAttribute('data-print');window.removeEventListener('afterprint',done)}
  window.addEventListener('afterprint',done);setTimeout(done,120000);window.print();
}
function dyExport(){
  var all=store.get(DY_KEY).map(diaryClean).filter(Boolean).sort(function(a,b){return a.date-b.date}),st=$('d-status');
  if(!all.length){st.textContent='There is nothing to export yet.';return}
  var txt=all.map(function(e){
    return new Date(e.date).toLocaleDateString('en-ZA',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+(e.mood?'  '+e.mood:'')+(e.title?'\n'+e.title:'')+'\n\n'+e.text+(e.tags.length?'\n\n'+e.tags.map(function(t){return '#'+t}).join(' '):'');
  }).join('\n\n----------------------------------------\n\n');
  var a=document.createElement('a'),u=URL.createObjectURL(new Blob([txt+'\n'],{type:'text/plain'}));
  a.href=u;a.download='my-diary-'+dyDay(Date.now())+'.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},1000);
  st.textContent='Diary exported as a text file.';
}

/* ---------- start-up ---------- */
function diaryInit(){
  try{dyStyle=dyStyleClean(JSON.parse(localStorage.getItem(DY_STYLE_KEY)))}catch(e){dyStyle=dyStyleClean(null)}
  DY_MOODS.forEach(function(m){var b=dyBtn(m[0],function(){dyMood=dyMood===m[0]?'':m[0];dyMoodUi();dyDraftSave()},'dy-moodbtn');b.title=m[1];b.setAttribute('aria-label',m[1]);$('d-mood').appendChild(b)});
  DY_FONTS.forEach(function(k){var o=dyE('option',null,FONTS[k].n);o.value=k;$('d-font').appendChild(o)});
  DY_INKS.forEach(function(x){var b=dyE('button');b.type='button';b.style.background=x[1];b.title=x[0];b.setAttribute('aria-label',x[0]+' text');b.addEventListener('click',function(){dyChange({c:x[1]})});$('d-inks').appendChild(b)});
  DY_PAPERS.forEach(function(x){var b=dyE('button');b.type='button';b.style.background=x[1];b.title=x[0];b.setAttribute('aria-label',x[0]+' paper');b.addEventListener('click',function(){dyChange({p:x[1]})});$('d-papers').appendChild(b)});
  DY_PRESETS.forEach(function(p){$('dy-presets').appendChild(dyBtn(p[0],function(){dyChange(p[1])}))});
  $('d-font').addEventListener('change',function(){dyChange({f:this.value})});
  $('d-size').addEventListener('input',function(){dyChange({s:+this.value})});
  $('d-ink-c').addEventListener('input',function(){dyChange({c:this.value})});
  $('d-paper-c').addEventListener('input',function(){dyChange({p:this.value})});
  DY_PROMPTS.forEach(function(t){$('d-prompts').appendChild(dyBtn(t,function(){dyInsert(t+'\n')}))});
  DY_TEMPLATES.forEach(function(t){$('d-templates').appendChild(dyBtn(t[0],function(){dyInsert(t[1])}))});
  var mf=$('dy-mood-f'),o0=dyE('option',null,'All moods');o0.value='';mf.appendChild(o0);
  DY_MOODS.forEach(function(m){var o=dyE('option',null,m[0]+' '+m[1]);o.value=m[0];mf.appendChild(o)});
  $('d-text').addEventListener('input',dyInput);$('d-title').addEventListener('input',dyDraftSave);
  $('d-tag-in').addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===','){e.preventDefault();dyAddTag(this.value)}});
  $('d-tag-in').addEventListener('blur',function(){if(this.value.trim())dyAddTag(this.value)});
  ['dy-search','dy-mood-f','dy-tag-f'].forEach(function(id){$(id).addEventListener('input',drawDiary)});
  $('dy-export').addEventListener('click',dyExport);
  $('d-cancel').addEventListener('click',function(){resetDiary();dyDraftRestore();dyMoodUi();dyTagsUi();dyCount()});
  $('diary-form').addEventListener('submit',function(e){
    e.preventDefault();var text=$('d-text').value.trim();if(!text)return;
    var p=$('d-date').value.split('-'),when=p.length===3?new Date(+p[0],+p[1]-1,+p[2],12,0,0).getTime():Date.now();
    var l=store.get(DY_KEY),it={id:editDiary||Date.now(),date:when,title:$('d-title').value.trim().slice(0,80),text:text,mood:dyMood,tags:dyTags.slice(0,8),style:dyStyleClean(dyStyle)};
    if(editDiary)l=l.map(function(x){return x.id===editDiary?it:x});else l.push(it);
    var ok=store.set(DY_KEY,l);cloudSave('diary',it);
    if(ok)dyDraftClear();
    resetDiary();drawDiary();stamp($('d-status'),ok);
  });
  window.addEventListener('pagehide',function(){if(dyTimer){clearTimeout(dyTimer);dyTimer=0;dyDraftNow()}});
  dyReady=true;
  resetDiary();dyDraftRestore();dyStyleUi();dyApply();dyMoodUi();dyTagsUi();dyCount();drawDiary();
}
