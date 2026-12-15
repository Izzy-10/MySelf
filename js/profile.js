/* profile.js: My Profile editor, bio starters, education, public profile page, endorsements and contact form. */
/* Profiles */
var dirty=false,edu=[],soc=[],theme="blue",pubTheme="blue",curHandle="";
function el(t,txt,cls){var e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e}
function safeUrl(u){
  u=(u||'').trim();if(!u)return '';
  if(!/^[a-z][a-z0-9+.-]*:/i.test(u))u='https://'+u;
  try{var x=new URL(u);return ['https:','http:','mailto:','tel:'].indexOf(x.protocol)>-1?x.href:''}catch(e){return ''}
}
var PLAT=[['github.com','github','GitHub'],['instagram.com','instagram','Instagram'],['tiktok.com','tiktok','TikTok'],['twitter.com','x','X'],['x.com','x','X'],['youtube.com','youtube','YouTube'],['facebook.com','facebook','Facebook'],['linkedin.com','','LinkedIn']];
function avatarSrc(link){
  var h=safeUrl(link),u;if(!h||h.indexOf('http')!==0)return null;
  try{u=new URL(h)}catch(e){return null}
  var host=u.hostname.replace(/^www\./,''),seg=(u.pathname.split('/').filter(Boolean)[0]||'').replace(/^@/,'');
  for(var i=0;i<PLAT.length;i++){var p=PLAT[i];
    if(host===p[0]||host.slice(-p[0].length-1)==='.'+p[0]){
      if(!seg||!p[1])return null;
      return p[1]==='github'?'https://github.com/'+encodeURIComponent(seg)+'.png?size=200':'https://unavatar.io/'+p[1]+'/'+encodeURIComponent(seg);
    }
  }
  return null;
}
function drawAvatar(box,link,name){
  box.innerHTML='';
  var init=(name||'').trim().split(/\s+/).map(function(w){return w.charAt(0)}).slice(0,2).join('').toUpperCase()||'?';
  function badge(){box.innerHTML='';box.appendChild(el('span',init))}
  var src=avatarSrc(link);
  if(!src){badge();return}
  var im=new Image();im.alt='';im.referrerPolicy='no-referrer';
  im.addEventListener('error',badge);im.src=src;box.appendChild(im);
}
var STARTERS=["I'm [your name], a [what you do] in [your city]. When I'm not working, you'll find me [what you love].","[Your name] here. I help [who you help] with [what you do]. Ask me about [your topic].","Hi, I'm [your name], a student at [your school] building [your project]. Let's collaborate."];
document.querySelectorAll('.starters button').forEach(function(b){
  b.addEventListener('click',function(){
    var n=$('pf-name').value.trim(),t=STARTERS[+b.getAttribute('data-s')];
    $('pf-bio').value=n?t.replace(/\[your name\]/gi,n):t;dirty=true;$('pf-bio').focus();
  });
});
['pf-avatar','pf-handle','pf-name','pf-head','pf-hl','pf-hu','pf-bio','pf-avail'].forEach(function(id){
  $(id).addEventListener('input',function(){dirty=true;if(id==='pf-avatar'||id==='pf-name')drawAvatar($('pe-av'),$('pf-avatar').value,$('pf-name').value)});
});
function drawEdu(){
  var box=$('ed-list');box.innerHTML='';
  if(!edu.length)empty(box,'No education added yet.');
  edu.forEach(function(e,i){box.appendChild(item(e.school,[e.deg,e.yrs].filter(Boolean).join(' · '),[['Remove',function(){edu.splice(i,1);dirty=true;drawEdu()}]]))});
}
$('ed-add').addEventListener('click',function(){
  var sc=$('ed-school').value.trim();if(!sc||edu.length>=10)return;
  edu.push({school:sc,deg:$('ed-deg').value.trim(),yrs:$('ed-yrs').value.trim()});
  ['ed-school','ed-deg','ed-yrs'].forEach(function(i){$(i).value=''});dirty=true;drawEdu();
});
function pubLink(){var c=cloud();if(!c)return '';var b=location.origin+location.pathname.replace(/[^/]*$/,'');return curHandle?b+curHandle:b+'?u='+c.user.uid}
function showLink(){
  var box=$('pf-link');box.innerHTML='';var l=pubLink();if(!l)return;
  box.appendChild(document.createTextNode('Your public page: '));
  var a=el('a',l);a.href=l;a.target='_blank';a.rel='noopener';box.appendChild(a);
  var b=el('button','Copy link','linkbtn');b.type='button';b.style.marginLeft='.6rem';
  b.addEventListener('click',function(){if(navigator.clipboard)navigator.clipboard.writeText(l).then(function(){b.textContent='Copied'})});
  box.appendChild(b);
  var tip=document.createElement('div');tip.className='note';tip.textContent='To change fonts, colours, buttons and layout, open your public page and tap Customize.';box.appendChild(tip);
}
$('pf-save').addEventListener('click',function(){
  var c=cloud(),st=$('pf-status');
  if(!c){st.textContent='Log in to save your profile.';return}
  var hu=$('pf-hu').value.trim();
  if(hu&&!safeUrl(hu)){st.textContent='That Hire me link does not look right. Use https://, mailto: or tel:.';return}
  var o={name:$('pf-name').value.trim().slice(0,60),headline:$('pf-head').value.trim().slice(0,100),avatarUrl:$('pf-avatar').value.trim().slice(0,200),
    hireLabel:$('pf-hl').value.trim().slice(0,30),hireUrl:hu.slice(0,300),bio:$('pf-bio').value.trim().slice(0,600),education:edu.slice(0,10),theme:theme,socials:soc.slice(0,10),status:$('pf-avail').value.trim().slice(0,80),updated:Date.now()};
  var h=$('pf-handle').value.trim().toLowerCase();
  if(h&&!/^[a-z0-9_]{3,20}$/.test(h)){st.textContent='Page name: 3 to 20 letters, numbers or underscores.';return}
  o.handle=h;st.textContent='Saving...';
  (h!==curHandle?c.claimHandle(h,curHandle):Promise.resolve()).then(function(){return c.saveProfile(o)})
    .then(function(){curHandle=h;dirty=false;st.textContent='Saved. Your public page is up to date.';showLink()})
    .catch(function(err){st.textContent=err&&err.code==='handle-taken'?'That page name is taken. Try another.':'Could not save ('+(err&&err.code||'error')+'). Check your Firestore rules.'});
});
function setProfile(p,force){
  if(dirty&&!force)return;
  p=p||{};
  $('pf-avatar').value=p.avatarUrl||'';$('pf-name').value=p.name||'';$('pf-head').value=p.headline||'';
  $('pf-hl').value=p.hireLabel||'';$('pf-hu').value=p.hireUrl||'';$('pf-bio').value=p.bio||'';
  edu=Array.isArray(p.education)?p.education.slice(0,10):[];
  soc=Array.isArray(p.socials)?p.socials.slice(0,10):[];$('pf-avail').value=p.status||'';theme=THEMES[p.theme]?p.theme:'blue';curHandle=p.handle||'';$('pf-handle').value=curHandle;
  drawEdu();drawSoc();drawEditSw();drawAvatar($('pe-av'),p.avatarUrl,p.name);dirty=false;showLink();
}
function setOwner(kind,list){
  var box=$(kind==='endorsements'?'own-end':'own-msg'),c=cloud();box.innerHTML='';
  list.sort(function(a,b){return (b.created||0)-(a.created||0)});
  if(!list.length)empty(box,kind==='endorsements'?'No endorsements yet.':'No messages yet.');
  list.forEach(function(x){
    var acts=[];
    if(kind==='endorsements'&&!x.approved)acts.push(['Approve',function(){c&&c.approve(x.id)}]);
    acts.push(['Delete',function(){c&&c.removeSub(kind,x.id)}]);
    var main=kind==='endorsements'?x.name+(x.approved?'':' (waiting for approval)'):x.name+' · '+x.email;
    box.appendChild(item(main,x.text,acts));
  });
}
function renderPublic(p,list){
  pubTheme=p&&THEMES[p.theme]?p.theme:'blue';pdCur=pdClean(p&&p.design);pdApply(pdCur);drawPubSw();updateThemeBtn();
  $('pb-miss').hidden=!!p;$('pb-body').hidden=!p;
  if(!p){$('pb-name').textContent='Profile';$('pb-head').textContent='';return}
  $('pb-name').textContent=p.name||'My Self member';$('pb-head').textContent=p.headline||'';
  document.title=(p.name||'Profile')+' | My Self';
  drawAvatar($('pb-av'),p.avatarUrl,p.name);
  var h=safeUrl(p.hireUrl),a=$('pb-hire');a.hidden=!h;
  if(h){a.href=h;a.textContent=p.hireLabel||'Hire me';a.target='_blank';a.rel='noopener noreferrer'}
  $('pb-bio').textContent=p.bio||'';$('pb-bio-s').hidden=!p.bio;
  var eb=$('pb-edu');eb.innerHTML='';var es=Array.isArray(p.education)?p.education:[];$('pb-edu-s').hidden=!es.length;
  es.forEach(function(e){var d=el('div',null,'quote');d.appendChild(el('b',e.school));d.appendChild(el('small',[e.deg,e.yrs].filter(Boolean).join(' · '))).style.display='block';eb.appendChild(d)});
  var nb=$('pb-end');nb.innerHTML='';
  if(!list.length)empty(nb,'No endorsements yet. Be the first.');
  list.sort(function(a,b){return (b.created||0)-(a.created||0)}).forEach(function(x){var d=el('div',null,'quote');d.appendChild(el('p',x.text));d.appendChild(el('small','by '+x.name));nb.appendChild(d)});
  /* Owner-branded footer and social links */
  var so=(Array.isArray(p.socials)?p.socials:[]).slice(0,10),row=$('pb-soc'),cn=$('pf-conn'),nm=(p.name||'My Self member').trim(),w=nm.split(/\s+/);
  row.innerHTML='';cn.innerHTML='';var n=0;
  so.forEach(function(x){var a=socEl(x,false),b=socEl(x,true);if(a&&b){row.appendChild(a);cn.appendChild(b);n++}});
  $('pf-conn-col').hidden=!n;
  var br=$('pf-brand');br.innerHTML='';
  if(w.length>1){br.appendChild(document.createTextNode(w.slice(0,-1).join(' ')+' '));br.appendChild(el('span',w[w.length-1]))}else br.textContent=nm;
  $('pf-tag').textContent=p.headline||'';$('pf-tag').hidden=!p.headline;
  $('pf-avail-t').textContent=p.status||'';$('pf-avail-line').hidden=!p.status;
  $('a-bio').hidden=!p.bio;$('a-edu').hidden=!es.length;
  var bl=$('pb-links'),links=(Array.isArray(p.bioLinks)&&p.bioLinksPublic!==false?p.bioLinks:[]).slice(0,8).filter(function(l){return l&&l.label&&safeUrl(l.url)});
bioButtons(bl,links.map(function(l){return {label:String(l.label).slice(0,40),url:l.url,icon:BIO_ICONS.indexOf(l.icon)>-1?l.icon:''}}),bioStyleClean(p.bioStyle),null);
bl.hidden=!links.length;
if(links.length&&p.bioTitle){var bh=el('p',String(p.bioTitle).slice(0,40),'bio-head');bl.insertBefore(bh,bl.firstChild)}
var cv=p.cv&&p.cvPublic!==false?p.cv:null,cb=$('pb-cv');cb.innerHTML='';
  $('pb-cv-s').hidden=!cv;$('a-cv').hidden=!cv;
  if(cv&&window.MySelfCV)cb.appendChild(window.MySelfCV.renderWeb(cv));
  $('pf-copy').textContent='\u00a9 '+new Date().getFullYear()+' '+nm+'. All rights reserved.';
}
function pubSubmit(formId,statusId,webId,build,ok,call){
  $(formId).addEventListener('submit',function(e){
    e.preventDefault();var c=window.MySelfCloud,st=$(statusId);
    if($(webId).value){st.textContent=ok;this.reset();return}
    if(!c||!c.enabled||!PUB){st.textContent='Sending is not connected yet.';return}
    var f=this;st.textContent='Sending...';
    c[call](PUBUID,build()).then(function(){st.textContent=ok;f.reset()}).catch(function(){st.textContent='Could not send. Try again in a moment.'});
  });
}
pubSubmit('end-form','en-status','en-web',function(){return {name:$('en-name').value.trim(),text:$('en-text').value.trim(),approved:false,created:Date.now()}},'Thank you. Your endorsement will show once it is approved.','addEndorsement');
pubSubmit('msg-form','mg-status','mg-web',function(){return {name:$('mg-name').value.trim(),email:$('mg-email').value.trim(),text:$('mg-text').value.trim(),created:Date.now()}},'Message sent. Thank you.','sendMessage');
