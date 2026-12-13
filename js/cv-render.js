/* cv-render.js: CV data cleaning and drawing. Used by the CV Builder preview and the public profile page. */
var CV_TPLS=[
  {id:'classic',n:'Classic',d:'Traditional, one column'},
  {id:'modern',n:'Modern',d:'Colour sidebar'},
  {id:'minimal',n:'Minimal',d:'Light and airy'},
  {id:'bold',n:'Bold',d:'Strong colour header'}
];
var CV_ACCENTS=['#1F3A5F','#2563EB','#0F766E','#007749','#C8332A','#B8860B','#6D28D9','#BE185D','#C2410C','#334155','#111111'];
var CV_SPACING={compact:0.8,comfortable:1,roomy:1.3};
var CV_SECTIONS=[['summary','Summary'],['experience','Experience'],['education','Education'],['skills','Skills'],['languages','Languages'],['certs','Courses and certificates'],['references','References']];
var CV_LEVELS=['Native','Fluent','Good','Basic'];

function cvDesignDefault(){return {tpl:'classic',font:'inter',hfont:'inter',size:10.5,accent:'#1F3A5F',space:'comfortable',hide:{}}}
function cvDefault(){
  return {v:2,public:false,share:{email:false,phone:false,refs:false},name:'',title:'',email:'',phone:'',location:'',link:'',summary:'',
    experience:[],education:[],skills:[],languages:[],certs:[],references:[],refOnRequest:false,design:cvDesignDefault()};
}
function cvStr(v,n){return typeof v==='string'?v.slice(0,n):''}
function cvList(raw,max,fn){return Array.isArray(raw)?raw.slice(0,max).map(function(x){return x&&typeof x==='object'?fn(x):null}).filter(Boolean):[]}

/* Makes any saved or downloaded CV safe and complete. Also upgrades the first version, which stored plain text. */
function cvClean(raw){
  raw=raw&&typeof raw==='object'?raw:{};
  var c=cvDefault(),sh=raw.share&&typeof raw.share==='object'?raw.share:{},hex=/^#[0-9a-f]{6}$/i;
  c.public=raw.public===true;
  c.share={email:sh.email===true,phone:sh.phone===true,refs:sh.refs===true};
  ['name','title','email','phone','location'].forEach(function(k){c[k]=cvStr(raw[k],100)});
  c.link=cvStr(raw.link,200);c.summary=cvStr(raw.summary,1000);

  if(typeof raw.experience==='string'){
    if(raw.experience.trim())c.experience=[{role:'',company:'',place:'',from:'',to:'',current:false,bullets:cvStr(raw.experience,1200)}];
  }else c.experience=cvList(raw.experience,12,function(e){return {role:cvStr(e.role,80),company:cvStr(e.company,80),place:cvStr(e.place,60),from:cvStr(e.from,20),to:cvStr(e.to,20),current:e.current===true,bullets:cvStr(e.bullets,1200)}});

  if(typeof raw.education==='string'){
    if(raw.education.trim())c.education=[{school:cvStr(raw.education,100),qual:'',from:'',to:'',notes:''}];
  }else c.education=cvList(raw.education,10,function(e){return {school:cvStr(e.school,100),qual:cvStr(e.qual,100),from:cvStr(e.from,20),to:cvStr(e.to,20),notes:cvStr(e.notes,300)}});

  var sk=typeof raw.skills==='string'?raw.skills.split(/[\n,]/):raw.skills;
  c.skills=Array.isArray(sk)?sk.filter(function(s){return typeof s==='string'}).map(function(s){return s.trim().slice(0,40)}).filter(Boolean).slice(0,30):[];
  c.languages=cvList(raw.languages,12,function(e){return {n:cvStr(e.n,40),l:CV_LEVELS.indexOf(e.l)>-1?e.l:''}}).filter(function(e){return e.n});
  c.certs=cvList(raw.certs,10,function(e){return {name:cvStr(e.name,100),issuer:cvStr(e.issuer,80),year:cvStr(e.year,12)}});

  if(typeof raw.references==='string'){
    if(raw.references.trim())c.references=[{name:cvStr(raw.references,100),role:'',contact:''}];
  }else c.references=cvList(raw.references,6,function(e){return {name:cvStr(e.name,80),role:cvStr(e.role,100),contact:cvStr(e.contact,120)}});
  c.refOnRequest=raw.refOnRequest===true;

  var d=raw.design&&typeof raw.design==='object'?raw.design:{},dd=cvDesignDefault();
  dd.tpl=CV_TPLS.some(function(t){return t.id===d.tpl})?d.tpl:dd.tpl;
  dd.font=FONTS[d.font]?d.font:dd.font;dd.hfont=FONTS[d.hfont]?d.hfont:dd.hfont;
  var sz=Number(d.size);dd.size=sz>=9&&sz<=13?Math.round(sz*2)/2:dd.size;
  dd.accent=typeof d.accent==='string'&&hex.test(d.accent)?d.accent:dd.accent;
  dd.space=CV_SPACING[d.space]?d.space:dd.space;
  CV_SECTIONS.forEach(function(s){if(d.hide&&d.hide[s[0]]===true)dd.hide[s[0]]=true});
  c.design=dd;
  return c;
}
function cvIsBlank(c){return !c.name&&!c.title&&!c.summary&&!c.experience.length&&!c.education.length&&!c.skills.length}
function cvSample(design){
  var c=cvClean({
    name:'Thandi Nkosi',title:'Junior Web Developer',email:'thandi@example.com',phone:'082 000 0000',location:'Durban, South Africa',link:'github.com/thandi',
    summary:'Curious and reliable developer who builds clean, mobile-first websites. Built an online store that served 200 customers in its first month. Strong in HTML, CSS and JavaScript, and happy to learn fast in a team.',
    experience:[
      {role:'Web Developer Intern',company:'Sim Wear',place:'Durban',from:'Jan 2026',to:'',current:true,bullets:'Built the product pages and checkout for an online clothing store\nImproved page speed by 35% by resizing images\nWorked with two designers to launch 4 collections'},
      {role:'Sales Assistant',company:'Corner Cafe',place:'Durban',from:'2024',to:'2025',current:false,bullets:'Served 60 customers a day with a friendly, fast service\nTrained 3 new staff members'}],
    education:[{school:'WeThinkCode_',qual:'Software Development',from:'2025',to:'2027',notes:''},{school:'Jozini High School',qual:'National Senior Certificate',from:'2019',to:'2023',notes:''}],
    skills:['HTML','CSS','JavaScript','Git and GitHub','Responsive design','Teamwork'],
    languages:[{n:'English',l:'Fluent'},{n:'isiZulu',l:'Native'}],
    certs:[{name:'Responsive Web Design',issuer:'freeCodeCamp',year:'2025'}],
    references:[{name:'Sipho Dlamini',role:'Manager, Sim Wear',contact:'sipho@example.com'}],
    design:design
  });
  return c;
}
function cvInk(hex){return contrast(hex,'#ffffff')>=contrast(hex,'#111111')?'#ffffff':'#111111'}
function cvBullets(t){return String(t||'').split('\n').map(function(l){return l.replace(/^\s*[-\u2022*\u00b7]\s*/,'').trim()}).filter(Boolean)}

/* Draws a CV as a page (opts.web is false) or as a fluid block for the public profile (opts.web is true). */
function cvBuild(raw,opts){
  opts=opts||{};
  var cv=cvClean(raw),d=cv.design,hide=d.hide||{};
  function E(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
  var doc=E('div','cv-doc tpl-'+d.tpl+(opts.web?' cv-web':'')),st=doc.style;
  st.setProperty('--cv-font',fontCss(d.font));st.setProperty('--cv-hfont',fontCss(d.hfont));st.setProperty('--cv-pt',d.size);
  st.setProperty('--cv-accent',d.accent);st.setProperty('--cv-ink',cvInk(d.accent));st.setProperty('--cv-sp',CV_SPACING[d.space]);

  function dates(e){return [e.from,e.current?'Present':e.to].filter(Boolean).join(' \u2013 ')}
  function entry(main,sub,dt,extra){
    var it=E('div','cv-item'),row=E('div','cv-row'),l=E('div');
    if(main)l.appendChild(E('b',null,main));
    if(sub)l.appendChild(E('div','cv-sub',sub));
    row.appendChild(l);if(dt)row.appendChild(E('span','cv-dates',dt));
    it.appendChild(row);if(extra)it.appendChild(extra);return it;
  }
  function tags(list){var w=E('div','cv-tags');list.forEach(function(t){w.appendChild(E('span','cv-tag',t))});return w}
  function titleOf(key){return CV_SECTIONS.filter(function(s){return s[0]===key})[0][1]}

  var S={
    summary:function(){return cv.summary?E('p','cv-text',cv.summary):null},
    experience:function(){
      if(!cv.experience.length)return null;var w=E('div');
      cv.experience.forEach(function(e){
        var lines=cvBullets(e.bullets),ul=null;
        if(lines.length){ul=E('ul');lines.forEach(function(l){ul.appendChild(E('li',null,l))})}
        var main=e.role||e.company,sub=e.role?[e.company,e.place].filter(Boolean).join(' \u00b7 '):e.place;
        w.appendChild(entry(main,sub,dates(e),ul));
      });
      return w;
    },
    education:function(){
      if(!cv.education.length)return null;var w=E('div');
      cv.education.forEach(function(e){
        var n=e.notes?E('p','cv-text',e.notes):null;
        w.appendChild(entry(e.qual||e.school,e.qual?e.school:'',dates({from:e.from,to:e.to}),n));
      });
      return w;
    },
    skills:function(){return cv.skills.length?tags(cv.skills):null},
    languages:function(){return cv.languages.length?tags(cv.languages.map(function(l){return l.l?l.n+' ('+l.l+')':l.n})):null},
    certs:function(){
      if(!cv.certs.length)return null;var w=E('div');
      cv.certs.forEach(function(c){w.appendChild(entry(c.name,c.issuer,c.year))});return w;
    },
    references:function(){
      if(cv.refOnRequest)return E('p','cv-text','References available on request.');
      if(!cv.references.length)return null;var w=E('div');
      cv.references.forEach(function(r){w.appendChild(entry(r.name,r.role,'',r.contact?E('p','cv-text',r.contact):null))});return w;
    }
  };
  function sec(key){
    if(hide[key])return null;var body=S[key]();if(!body)return null;
    var s=E('div','cv-sec cv-sec-'+key);s.appendChild(E('h2',null,titleOf(key)));s.appendChild(body);return s;
  }

  var contact=[cv.location,cv.email,cv.phone,cv.link.replace(/^https?:\/\//i,'')].filter(Boolean);
  var head=E('div','cv-head');
  head.appendChild(E('h1',null,cv.name||(opts.placeholder?'Your name':'')));
  if(cv.title)head.appendChild(E('p','cv-title',cv.title));
  if(d.tpl!=='modern'&&contact.length){var c=E('div','cv-contact');contact.forEach(function(t){c.appendChild(E('span',null,t))});head.appendChild(c)}

  function fill(host,keys){keys.forEach(function(k){var s=sec(k);if(s)host.appendChild(s)})}
  if(d.tpl==='modern'){
    var cols=E('div','cv-cols'),aside=E('div','cv-aside'),main=E('div','cv-main');
    if(contact.length){var cs=E('div','cv-sec');cs.appendChild(E('h2',null,'Contact'));var ul=E('ul','cv-clist');contact.forEach(function(t){ul.appendChild(E('li',null,t))});cs.appendChild(ul);aside.appendChild(cs)}
    fill(aside,['skills','languages','certs']);
    main.appendChild(head);var body=E('div','cv-body');fill(body,['summary','experience','education','references']);main.appendChild(body);
    cols.appendChild(aside);cols.appendChild(main);doc.appendChild(cols);
  }else{
    doc.appendChild(head);var b=E('div','cv-body');
    fill(b,['summary','experience','education','skills','languages','certs','references']);doc.appendChild(b);
  }
  return doc;
}
