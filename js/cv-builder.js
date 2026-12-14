/* cv-builder.js: CV Builder screen. Edit, design, suggestions, live page preview, print, save and share. */
(function(){
  var $=function(i){return document.getElementById(i)};
  var KEY='myself.cv',PAGE_W=794,PAGE_H=1123;
  var cv=load(),timer=0,uid=0;

  function E(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
  function btn(label,fn,cls){var b=E('button',cls||'linkbtn',label);b.type='button';b.addEventListener('click',fn);return b}
  function load(){try{return cvClean(JSON.parse(localStorage.getItem(KEY)))}catch(e){return cvClean(null)}}
  function say(t){$('cv-status').textContent=t}
  function words(t){return (String(t||'').trim().match(/\S+/g)||[]).length}

  /* ---------- saving ---------- */
  function persist(){
    clearTimeout(timer);
    timer=setTimeout(function(){try{localStorage.setItem(KEY,JSON.stringify(cv));say('Draft saved on this device. Tap Save CV to keep it in your account.')}catch(e){}},400);
  }
  function changed(){draw();persist()}
  function publicCopy(c){
    if(!c.public)return null;
    var p=JSON.parse(JSON.stringify(c));
    if(!c.share.email)p.email='';
    if(!c.share.phone)p.phone='';
    if(!c.share.refs){p.references=[];p.refOnRequest=false}
    return p;
  }

  /* ---------- preview, page count and suggestions ---------- */
  var paper=$('cv-paper');
  function pagesNow(){return Math.max(1,Math.ceil(paper.offsetHeight/PAGE_H))}
  function fit(){
    var scroll=$('cv-scroll'),w=scroll.clientWidth;if(!w)return;
    var s=Math.min(1,w/PAGE_W);
    paper.style.transform='scale('+s+')';
    scroll.style.height=Math.ceil(paper.offsetHeight*s)+'px';
    Array.prototype.forEach.call(paper.querySelectorAll('.cv-pageline'),function(n){n.remove()});
    var pages=pagesNow();
    for(var i=1;i<pages;i++){var l=E('div','cv-pageline','Page '+(i+1)+' starts here');l.style.top=(i*PAGE_H)+'px';paper.appendChild(l)}
  }
  function draw(){
    var blank=cvIsBlank(cv);
    paper.innerHTML='';
    paper.appendChild(cvBuild(blank?cvSample(cv.design):cv,{placeholder:true}));
    fit();health(blank);
  }
  function checks(pages){
    var s=words(cv.summary),exp=cv.experience,k=cv.skills.length;
    return [
      [!!(cv.name&&cv.title),'Add your full name and a clear job title, such as "Junior Web Developer".'],
      [!!(cv.email||cv.phone),'Add an email address or phone number so employers can reach you.'],
      [s>=30&&s<=90,s===0?'Write a short summary of 40 to 80 words about who you are and what you offer.':(s<30?'Your summary is '+s+' words. Aim for 40 to 80.':'Your summary is '+s+' words. Trim it to under 90.')],
      [exp.length>0,'Add a job, internship, volunteering or a project. Real work shows what you can do.'],
      [exp.every(function(e){return cvBullets(e.bullets).length>=2}),'Give each role 2 to 5 bullet points that start with an action word like Led, Built or Improved.'],
      [!exp.length||exp.some(function(e){return /\d/.test(e.bullets)}),'Add a number to at least one bullet, for example "served 60 customers a day".'],
      [cv.education.length>0,'Add your education, even if you are still studying.'],
      [k>=5&&k<=14,k<5?'Add at least 5 skills that match the jobs you want.':'Keep your skills to the most useful dozen or so.'],
      [pages<=2,'Your CV is '+pages+' pages. Employers prefer 1 or 2.']
    ];
  }
  function health(sample){
    var pages=pagesNow(),list=checks(pages),ok=list.filter(function(c){return c[0]}).length,pct=Math.round(100*ok/list.length),box=$('cv-health');
    box.innerHTML='';
    if(sample)box.appendChild(E('p','cv-sample-note','This is a sample page so you can see the design. Start typing and your own CV appears here.'));
    var top=E('div','cv-health-top');
    top.appendChild(E('b',null,'CV strength: '+pct+'%'));
    top.appendChild(E('span','cv-pages',pages+(pages===1?' page':' pages')));
    box.appendChild(top);
    var m=E('div','cv-meter'),bar=E('div','cv-meter-bar');bar.style.width=pct+'%';m.appendChild(bar);box.appendChild(m);
    var bad=list.filter(function(c){return !c[0]});
    if(!bad.length){box.appendChild(E('p','note','Great work. Every check passes. Save it, then print or save as a PDF.'));return}
    var ul=E('ul','cv-tips');bad.slice(0,3).forEach(function(c){ul.appendChild(E('li',null,c[1]))});box.appendChild(ul);
    if(bad.length>3){var d=E('details','cv-more'),s=E('summary',null,(bad.length-3)+' more suggestion'+(bad.length-3===1?'':'s')),u2=E('ul','cv-tips');
      bad.slice(3).forEach(function(c){u2.appendChild(E('li',null,c[1]))});d.appendChild(s);d.appendChild(u2);box.appendChild(d)}
  }

  /* ---------- form helpers ---------- */
  function field(label,val,on,o){
    o=o||{};var w=E('div','cv-f'),id='cvf'+(++uid),l=E('label',null,label),i=E(o.area?'textarea':'input');
    l.htmlFor=id;i.id=id;i.value=val||'';
    if(o.area)i.rows=o.rows||3;if(o.max)i.maxLength=o.max;if(o.ph)i.placeholder=o.ph;if(o.type)i.type=o.type;
    i.addEventListener('input',function(){on(i.value,i)});
    w.appendChild(l);w.appendChild(i);w.input=i;return w;
  }
  function check(label,val,on){
    var l=E('label','cv-check'),i=E('input');i.type='checkbox';i.checked=!!val;
    i.addEventListener('change',function(){on(i.checked)});l.appendChild(i);l.appendChild(document.createTextNode(' '+label));return l;
  }
  function acc(host,title,open){
    var d=E('details','cv-acc'),s=E('summary',null,title),b=E('div','cv-acc-body');
    d.appendChild(s);d.appendChild(b);if(open)d.open=true;host.appendChild(d);return b;
  }
  function chipRow(list,onClick,cls){
    var w=E('div','cv-chips');list.forEach(function(t){w.appendChild(btn(t,function(){onClick(t)},cls||'cv-chip'))});return w;
  }
  function group(host,key,newItem,fields,titleOf,addLabel,max){
    function paint(openIdx){
      host.innerHTML='';
      cv[key].forEach(function(it,i){
        var d=E('details','cv-entry'),s=E('summary',null,titleOf(it)||'New entry'),b=E('div','cv-entry-body');
        d.appendChild(s);d.appendChild(b);if(i===openIdx)d.open=true;
        fields(b,it,function(){s.textContent=titleOf(it)||'New entry';changed()});
        var bar=E('div','cv-entry-bar');
        function move(j){if(j<0||j>=cv[key].length)return;var t=cv[key][i];cv[key][i]=cv[key][j];cv[key][j]=t;paint(j);changed()}
        bar.appendChild(btn('Move up',function(){move(i-1)}));bar.appendChild(btn('Move down',function(){move(i+1)}));
        bar.appendChild(btn('Remove',function(){cv[key].splice(i,1);paint(-1);changed()}));
        b.appendChild(bar);host.appendChild(d);
      });
      if(cv[key].length<max)host.appendChild(btn('+ '+addLabel,function(){cv[key].push(newItem());paint(cv[key].length-1);changed()},'btn ghost cv-add'));
    }
    paint(-1);
  }

  /* ---------- edit panel ---------- */
  var VERBS=['Led','Built','Designed','Managed','Improved','Launched','Organised','Delivered','Created','Increased','Reduced','Trained','Supported','Planned'];
  var SKILL_SETS={
    'Technology':['HTML','CSS','JavaScript','Python','Java','Git and GitHub','Problem solving','Responsive design','APIs','Teamwork'],
    'Creative':['Photography','Video editing','Social media content','Canva','Branding','Storytelling','Copywriting','Illustration','Photoshop','Music production'],
    'Business':['Communication','Time management','Customer service','Sales','Budgeting','Project planning','Excel','Negotiation','Leadership','Report writing'],
    'Service and retail':['Customer care','Cash handling','Stock control','Teamwork','Reliability','Food safety','Merchandising','Multitasking','Conflict resolution','First aid'],
    'Teaching and youth':['Lesson planning','Classroom management','Mentoring','Public speaking','Patience','Assessment','Curriculum design','Tutoring','Youth work','Coaching']
  };
  var LANGS=['English','isiZulu','isiXhosa','Afrikaans','Sesotho','Setswana','Sepedi','Xitsonga','siSwati','Tshivenda','isiNdebele','Portuguese','French'];

  function buildEdit(){
    var host=$('cv-edit');host.innerHTML='';
    host.appendChild(E('p','note','Fill in what you can. Your page updates as you type, and the suggestions guide you.'));

    var a=acc(host,'Your details',true);
    a.appendChild(field('Full name',cv.name,function(v){cv.name=v;changed()},{max:100,ph:'Thandi Nkosi'}));
    a.appendChild(field('Job title',cv.title,function(v){cv.title=v;changed()},{max:100,ph:'Junior Web Developer'}));
    a.appendChild(field('Email',cv.email,function(v){cv.email=v;changed()},{max:100,type:'email',ph:'name@example.com'}));
    a.appendChild(field('Phone',cv.phone,function(v){cv.phone=v;changed()},{max:100,ph:'082 000 0000'}));
    a.appendChild(field('Town or city',cv.location,function(v){cv.location=v;changed()},{max:100,ph:'Durban, South Africa'}));
    a.appendChild(field('Website or LinkedIn',cv.link,function(v){cv.link=v;changed()},{max:200,ph:'linkedin.com/in/yourname'}));
    a.appendChild(E('p','note','Tip: use a professional email address, ideally your name.'));

    var s=acc(host,'Summary',false),sf=field('A short summary about you',cv.summary,function(v){cv.summary=v;count();changed()},{area:true,rows:5,max:1000});
    var cnt=E('p','note');function count(){var n=words(cv.summary);cnt.textContent=n+' words. '+(n===0?'Aim for 40 to 80.':n<30?'A little short. Aim for 40 to 80.':n<=90?'A good length.':'A bit long. Trim it.')}
    s.appendChild(sf);s.appendChild(cnt);count();
    s.appendChild(E('p','note','Not sure where to start? Pick a starter, then replace the [brackets].'));
    var t=cv.title||'professional';
    var starters=[
      'Reliable '+t+' with experience in [your field]. Known for [your strength] and a love of [what you enjoy]. Looking for [the role or goal].',
      'Motivated '+t+' who [one achievement with a number]. Skilled in [skill], [skill] and [skill]. Ready to bring [value] to [type of team].',
      'Student at [school] building [project]. Strong in [skills]. Looking for an opportunity to learn and contribute at [type of company].'];
    s.appendChild(chipRow(['Starter 1','Starter 2','Starter 3'],function(n){var v=starters[+n.slice(-1)-1];sf.input.value=v;cv.summary=v;count();changed()}));

    var ex=acc(host,'Experience',false);
    ex.appendChild(E('p','note','Jobs, internships, volunteering and projects all count. Newest first.'));
    var exHost=E('div');ex.appendChild(exHost);
    group(exHost,'experience',function(){return {role:'',company:'',place:'',from:'',to:'',current:false,bullets:''}},function(b,e,n){
      b.appendChild(field('Job title or role',e.role,function(v){e.role=v;n()},{max:80,ph:'Sales Assistant'}));
      b.appendChild(field('Company or organisation',e.company,function(v){e.company=v;n()},{max:80}));
      b.appendChild(field('Place',e.place,function(v){e.place=v;n()},{max:60,ph:'Durban'}));
      b.appendChild(field('From',e.from,function(v){e.from=v;n()},{max:20,ph:'Jan 2024'}));
      b.appendChild(field('To',e.to,function(v){e.to=v;n()},{max:20,ph:'Dec 2025'}));
      b.appendChild(check('I still work here',e.current,function(v){e.current=v;n()}));
      var bf=field('What you did (one line per point)',e.bullets,function(v){e.bullets=v;n()},{area:true,rows:5,max:1200,ph:'Served 60 customers a day\nTrained 3 new staff'});
      b.appendChild(bf);
      b.appendChild(E('p','note','Start with an action word and add a number if you can. Tap one to add it:'));
      b.appendChild(chipRow(VERBS,function(v){var i=bf.input;i.value=i.value+(i.value&&!/\n$/.test(i.value)?'\n':'')+v+' ';e.bullets=i.value;i.focus();n()}));
    },function(e){return [e.role||e.company,e.company&&e.role?e.company:''].filter(Boolean).join(' at ')},'Add experience',12);

    var ed=acc(host,'Education',false),edHost=E('div');ed.appendChild(edHost);
    group(edHost,'education',function(){return {school:'',qual:'',from:'',to:'',notes:''}},function(b,e,n){
      b.appendChild(field('School, college or university',e.school,function(v){e.school=v;n()},{max:100}));
      b.appendChild(field('Qualification or subject',e.qual,function(v){e.qual=v;n()},{max:100,ph:'Software Development'}));
      b.appendChild(field('From',e.from,function(v){e.from=v;n()},{max:20}));
      b.appendChild(field('To (or expected)',e.to,function(v){e.to=v;n()},{max:20}));
      b.appendChild(field('Extra details (optional)',e.notes,function(v){e.notes=v;n()},{area:true,rows:2,max:300,ph:'Distinctions, subjects, achievements'}));
    },function(e){return e.qual||e.school},'Add education',10);

    var sk=acc(host,'Skills',false),skHost=E('div');sk.appendChild(skHost);
    function paintSkills(){
      skHost.innerHTML='';
      var chips=E('div','cv-chips');
      cv.skills.forEach(function(x,i){var c=E('span','cv-chip on',x+'  ');c.appendChild(btn('\u00d7',function(){cv.skills.splice(i,1);paintSkills();changed()},'cv-x'));c.lastChild.setAttribute('aria-label','Remove '+x);chips.appendChild(c)});
      skHost.appendChild(chips);
      var row=E('div','cv-addrow'),inp=E('input');inp.placeholder='Type a skill and press Enter';inp.maxLength=40;inp.setAttribute('aria-label','Add a skill');
      function add(v){v=v.trim();if(!v||cv.skills.length>=30||cv.skills.some(function(s){return s.toLowerCase()===v.toLowerCase()}))return;cv.skills.push(v);paintSkills();changed()}
      inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();add(inp.value)}});
      row.appendChild(inp);row.appendChild(btn('Add',function(){add(inp.value)},'btn ghost'));skHost.appendChild(row);
      var sel=E('select');sel.setAttribute('aria-label','Suggest skills for');
      Object.keys(SKILL_SETS).forEach(function(k){var o=E('option',null,'Suggest skills: '+k);o.value=k;sel.appendChild(o)});
      skHost.appendChild(sel);
      var sg=E('div');skHost.appendChild(sg);
      function sugg(){sg.innerHTML='';var rest=SKILL_SETS[sel.value].filter(function(x){return !cv.skills.some(function(s){return s.toLowerCase()===x.toLowerCase()})});
        sg.appendChild(rest.length?chipRow(rest,add):E('p','note','You have added them all.'))}
      sel.addEventListener('change',sugg);sugg();
      skHost.appendChild(E('p','note','Aim for 6 to 12 skills that match the jobs you want.'));
    }
    paintSkills();

    var lg=acc(host,'Languages',false),lgHost=E('div');lg.appendChild(lgHost);
    function paintLangs(){
      lgHost.innerHTML='';
      var chips=E('div','cv-chips');
      cv.languages.forEach(function(x,i){var c=E('span','cv-chip on',x.n+(x.l?' ('+x.l+')':'')+'  ');c.appendChild(btn('\u00d7',function(){cv.languages.splice(i,1);paintLangs();changed()},'cv-x'));chips.appendChild(c)});
      lgHost.appendChild(chips);
      var row=E('div','cv-addrow'),sel=E('select'),lv=E('select');
      sel.setAttribute('aria-label','Language');lv.setAttribute('aria-label','Level');
      LANGS.forEach(function(n){var o=E('option',null,n);o.value=n;sel.appendChild(o)});
      CV_LEVELS.forEach(function(n){var o=E('option',null,n);o.value=n;lv.appendChild(o)});lv.value='Fluent';
      row.appendChild(sel);row.appendChild(lv);
      row.appendChild(btn('Add',function(){if(cv.languages.length>=12||cv.languages.some(function(x){return x.n===sel.value}))return;cv.languages.push({n:sel.value,l:lv.value});paintLangs();changed()},'btn ghost'));
      lgHost.appendChild(row);
      lgHost.appendChild(E('p','note','Be honest about your level. Many South African employers value several languages.'));
    }
    paintLangs();

    var ce=acc(host,'Courses and certificates',false),ceHost=E('div');ce.appendChild(ceHost);
    group(ceHost,'certs',function(){return {name:'',issuer:'',year:''}},function(b,e,n){
      b.appendChild(field('Course or certificate',e.name,function(v){e.name=v;n()},{max:100}));
      b.appendChild(field('Provider',e.issuer,function(v){e.issuer=v;n()},{max:80,ph:'freeCodeCamp'}));
      b.appendChild(field('Year',e.year,function(v){e.year=v;n()},{max:12}));
    },function(e){return e.name},'Add a course or certificate',10);

    var rf=acc(host,'References',false);
    rf.appendChild(check('Show "References available on request" instead',cv.refOnRequest,function(v){cv.refOnRequest=v;changed()}));
    var rfHost=E('div');rf.appendChild(rfHost);
    group(rfHost,'references',function(){return {name:'',role:'',contact:''}},function(b,e,n){
      b.appendChild(field('Name',e.name,function(v){e.name=v;n()},{max:80}));
      b.appendChild(field('Role and organisation',e.role,function(v){e.role=v;n()},{max:100,ph:'Manager, Sim Wear'}));
      b.appendChild(field('Email or phone',e.contact,function(v){e.contact=v;n()},{max:120}));
    },function(e){return e.name},'Add a reference',6);
    rf.appendChild(E('p','note','Always ask people before you list them.'));

    var sh=acc(host,'Share on my public page',false);
    sh.appendChild(check('Show this CV on my public profile page',cv.public,function(v){cv.public=v;changed()}));
    sh.appendChild(E('p','note','Your email, phone number and references stay hidden unless you tick them below. Anyone with your link can read what you share.'));
    sh.appendChild(check('Show my email',cv.share.email,function(v){cv.share.email=v;changed()}));
    sh.appendChild(check('Show my phone number',cv.share.phone,function(v){cv.share.phone=v;changed()}));
    sh.appendChild(check('Show my references',cv.share.refs,function(v){cv.share.refs=v;changed()}));
    sh.appendChild(E('p','note','Tap Save CV to publish your choices.'));
  }

  /* ---------- design panel ---------- */
  var PRESETS=[
    ['Professional',{tpl:'classic',font:'lato',hfont:'merriweather',accent:'#1F3A5F',size:10.5,space:'comfortable'}],
    ['Modern',{tpl:'modern',font:'opensans',hfont:'montserrat',accent:'#007749',size:10,space:'comfortable'}],
    ['Creative',{tpl:'bold',font:'poppins',hfont:'poppins',accent:'#6D28D9',size:10,space:'comfortable'}],
    ['Clean',{tpl:'minimal',font:'inter',hfont:'inter',accent:'#0F766E',size:10.5,space:'roomy'}],
    ['Executive',{tpl:'classic',font:'georgia',hfont:'playfair',accent:'#111111',size:11,space:'roomy'}]
  ];
  function setDesign(o){for(var k in o)cv.design[k]=o[k];buildDesign();changed()}
  function fontSelect(label,val,on){
    var w=E('div','cv-f'),id='cvf'+(++uid),l=E('label',null,label),s=E('select');l.htmlFor=id;s.id=id;
    Object.keys(FONTS).forEach(function(k){if(k==='caveat')return;var o=E('option',null,FONTS[k].n);o.value=k;s.appendChild(o)});
    s.value=val;s.addEventListener('change',function(){on(s.value)});w.appendChild(l);w.appendChild(s);return w;
  }
  function buildDesign(){
    var host=$('cv-design'),d=cv.design;host.innerHTML='';
    host.appendChild(E('p','note','Make it yours. Try a ready-made look first, then change anything you like.'));
    host.appendChild(E('h3','cv-h','Suggested looks'));
    host.appendChild(chipRow(PRESETS.map(function(p){return p[0]}),function(n){setDesign(PRESETS.filter(function(p){return p[0]===n})[0][1])}));

    host.appendChild(E('h3','cv-h','Template'));
    var tg=E('div','cv-tpls');
    CV_TPLS.forEach(function(t){var b=E('button','cv-tpl');b.type='button';b.setAttribute('aria-pressed',d.tpl===t.id?'true':'false');
      b.appendChild(E('b',null,t.n));b.appendChild(E('span',null,t.d));b.addEventListener('click',function(){setDesign({tpl:t.id})});tg.appendChild(b)});
    host.appendChild(tg);

    host.appendChild(E('h3','cv-h','Fonts and size'));
    host.appendChild(fontSelect('Body font',d.font,function(v){d.font=v;changed()}));
    host.appendChild(fontSelect('Heading font',d.hfont,function(v){d.hfont=v;changed()}));
    var sw=E('div','cv-f'),sl=E('label',null,'Text size: '+d.size+' pt'),sr=E('input');sl.htmlFor='cv-size';sr.id='cv-size';sr.type='range';sr.min=9;sr.max=13;sr.step=.5;sr.value=d.size;
    sr.addEventListener('input',function(){d.size=+sr.value;sl.textContent='Text size: '+d.size+' pt';changed()});sw.appendChild(sl);sw.appendChild(sr);host.appendChild(sw);

    host.appendChild(E('h3','cv-h','Colour'));
    var sws=E('div','sw');sws.setAttribute('role','group');sws.setAttribute('aria-label','Accent colour');
    CV_ACCENTS.forEach(function(c){var b=E('button');b.type='button';b.style.background=c;b.title=c;b.setAttribute('aria-label','Colour '+c);b.setAttribute('aria-pressed',d.accent.toLowerCase()===c.toLowerCase()?'true':'false');b.addEventListener('click',function(){setDesign({accent:c})});sws.appendChild(b)});
    host.appendChild(sws);
    var cr=E('div','cv-f'),cl=E('label',null,'Or pick any colour'),ci=E('input');cl.htmlFor='cv-color';ci.id='cv-color';ci.type='color';ci.value=d.accent;
    ci.addEventListener('input',function(){d.accent=ci.value;note();changed()});cr.appendChild(cl);cr.appendChild(ci);host.appendChild(cr);
    var an=E('p','note');function note(){an.textContent=d.tpl==='classic'||d.tpl==='minimal'?(contrast(d.accent,'#ffffff')<3?'This colour is light on white, so headings may be hard to read.':''):''}
    note();host.appendChild(an);

    host.appendChild(E('h3','cv-h','Spacing'));
    var sp=E('div','cv-seg');[['compact','Compact'],['comfortable','Comfortable'],['roomy','Roomy']].forEach(function(x){var b=E('button',null,x[1]);b.type='button';b.setAttribute('aria-pressed',d.space===x[0]?'true':'false');b.addEventListener('click',function(){setDesign({space:x[0]})});sp.appendChild(b)});
    host.appendChild(sp);

    host.appendChild(E('h3','cv-h','Sections to show'));
    CV_SECTIONS.forEach(function(s){host.appendChild(check(s[1],!d.hide[s[0]],function(v){if(v)delete d.hide[s[0]];else d.hide[s[0]]=true;changed()}))});
    host.appendChild(btn('Reset the design',function(){cv.design=cvDesignDefault();buildDesign();changed()}));
  }

  /* ---------- actions ---------- */
  $('cv-save').addEventListener('click',function(){
    try{localStorage.setItem(KEY,JSON.stringify(cv))}catch(e){}
    var c=window.MySelfCloud;
    if(c&&c.user&&c.saveProfile){
      var pub=publicCopy(cv);
      Promise.resolve(c.saveCV?c.saveCV(cv):null).then(function(){return c.saveProfile({cv:pub,cvPublic:!!pub})})
        .then(function(){say(pub?'CV saved and shared on your public page.':'CV saved privately in your account.')})
        .catch(function(){say('CV saved on this device. It could not reach your account.')});
      return;
    }
    say('CV saved on this device.');
  });
  $('cv-print').addEventListener('click',function(){
    var root=document.documentElement;root.classList.add('cv-printing');
    function done(){root.classList.remove('cv-printing');window.removeEventListener('afterprint',done)}
    window.addEventListener('afterprint',done);setTimeout(done,120000);
    window.print();
  });
  $('cv-reset').addEventListener('click',function(){
    if(!confirm('Start over? This clears everything you typed on this CV. Your design choices stay.'))return;
    var d=cv.design;cv=cvDefault();cv.design=d;buildEdit();draw();persist();say('CV cleared.');
  });

  /* tabs: Edit, Design and (on small screens) Preview */
  var app=document.querySelector('.cv-app'),tabs=Array.prototype.slice.call(app.querySelectorAll('.cv-tabs button'));
  function wide(){return window.matchMedia('(min-width:1000px)').matches}
  function setTab(t){
    if(t==='preview'&&wide())t='edit';
    app.setAttribute('data-tab',t);
    tabs.forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-tab')===t?'true':'false')});
    requestAnimationFrame(fit);
  }
  tabs.forEach(function(b){b.addEventListener('click',function(){setTab(b.getAttribute('data-tab'))})});
  window.addEventListener('resize',function(){if(wide()&&app.getAttribute('data-tab')==='preview')setTab('edit');else fit()});
  if(window.ResizeObserver)new ResizeObserver(fit).observe($('cv-scroll'));
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
  window.addEventListener('hashchange',function(){if(location.hash==='#cv')requestAnimationFrame(fit)});

  /* ---------- shared with the rest of the app ---------- */
  function everything(){buildEdit();buildDesign();draw()}
  window.MySelfCV={
    reload:function(){cv=load();everything()},
    set:function(raw){
      if(!raw||app.contains(document.activeElement))return;
      cv=cvClean(raw);try{localStorage.setItem(KEY,JSON.stringify(cv))}catch(e){}everything();
    },
    renderWeb:function(raw){var c=cvClean(raw);loadFonts([c.design.font,c.design.hfont]);return cvBuild(c,{web:true})}
  };
  everything();
})();
