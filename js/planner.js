/* planner.js: Calendar and scheduling, Telegram channel, diary, dashboard, backups, media library and link in bio. */
/* Calendar */
function postSub(p){
  var t=p.plat+' · '+fmt(p.when);
  if(p.status==='sent')t+=' · Sent';else if(p.status==='failed')t+=' · Failed: '+(p.error||'error');else if(p.plat==='Telegram')t+=' · Posts automatically';
    else if(p.plat==='LinkedIn')t+=liActive()?' · Posts automatically':' · Connect LinkedIn to post automatically';
    if(p.status==='scheduled'&&p.error)t+=' · '+p.error;
  return t;
}
var POST_URL={
  'Instagram':['https://www.instagram.com/',false],
  'TikTok':['https://www.tiktok.com/upload',false],
  'Facebook':['https://www.facebook.com/',false],
  'Pinterest':['https://www.pinterest.com/pin-builder/',false],
  'LinkedIn':['https://www.linkedin.com/feed/?shareActive=true&text=',true],
  'Threads':['https://www.threads.net/intent/post?text=',true],
  'YouTube Shorts':['https://studio.youtube.com/',false],
  'Snapchat':['https://www.snapchat.com/',false],
  'Telegram':['https://t.me/share/url?url=&text=',true]
};
function postNow(p){
  var t=POST_URL[p.plat],st=$('p-status');if(!t)return;
  if(navigator.clipboard)navigator.clipboard.writeText(p.title).catch(function(){});
  window.open(t[0]+(t[1]?encodeURIComponent(p.title):''),'_blank','noopener');
  st.textContent=t[1]?'Opened '+p.plat+' with your text ready. Check it and tap Post there.':'Your text is copied. Paste it into '+p.plat+', add your photo or video, then post.';
}
var editPost=null;
function resetPost(){editPost=null;$('post-form').reset();$('p-submit').textContent='Schedule post';$('p-cancel').hidden=true}
function drawPosts(){
  var list=store.get('myself.posts').sort(function(a,b){return a.when<b.when?-1:1}),box=$('post-list');box.innerHTML='';
  if(!list.length)empty(box,'No posts scheduled yet.');
  list.forEach(function(p){
    box.appendChild(item(p.title,postSub(p),[
      ['Post now',function(){postNow(p)}],
      ['Edit',function(){editPost=p.id;$('p-title').value=p.title;$('p-plat').value=p.plat;$('p-when').value=p.when;$('p-submit').textContent='Update post';$('p-cancel').hidden=false;$('p-title').focus()}],
      ['Delete',function(){if(editPost===p.id)resetPost();cloudDelete('posts',p.id);stamp($('p-status'),store.set('myself.posts',store.get('myself.posts').filter(function(x){return x.id!==p.id})));drawPosts()}]
    ]));
  });
}
$('p-cancel').addEventListener('click',resetPost);
$('post-form').addEventListener('submit',function(e){
  e.preventDefault();var l=store.get('myself.posts');
  var it={id:editPost||Date.now(),title:$('p-title').value.trim(),plat:$('p-plat').value,when:$('p-when').value,at:new Date($('p-when').value).getTime(),status:'scheduled'};
  if(editPost){l=l.map(function(x){return x.id===editPost?it:x})}else l.push(it);
  var ok=store.set('myself.posts',l);cloudSave('posts',it);resetPost();drawPosts();stamp($('p-status'),ok);
});

$('tg-save').addEventListener('click',function(){
  var v=$('tg-channel').value.trim(),st=$('tg-status'),c=cloud();
  if(!c){st.textContent='Log in first.';return}
  if(v&&!/^@[A-Za-z0-9_]{5,32}$/.test(v)){st.textContent='Use the form @yourchannel (5 to 32 letters, numbers or underscores).';return}
  c.saveTelegram(v).then(function(){st.textContent=v?'Saved. Telegram posts will go to '+v+'.':'Channel removed.'}).catch(function(){st.textContent='Could not save. Check your Firestore rules.'});
});

/* LinkedIn auto-posting: needs the Cloud Functions from the README */
var li=null;
function liActive(){return !!(li&&li.connected&&li.expiresAt>Date.now())}
function drawLinkedIn(){
  var st=$('li-state'),c=$('li-connect'),d=$('li-disconnect');
  if(!li||!li.connected){st.textContent='Not connected.';c.textContent='Connect LinkedIn';d.hidden=true;return}
  var left=li.expiresAt-Date.now(),when=new Date(li.expiresAt).toLocaleDateString('en-ZA',{day:'numeric',month:'long',year:'numeric'});
  st.textContent=left<=0?'Your LinkedIn login expired on '+when+'. Reconnect to keep posting.':'Connected'+(li.name?' as '+li.name:'')+'. Reconnect before '+when+(left<7*864e5?' (soon).':'.');
  c.textContent='Reconnect LinkedIn';d.hidden=false;
}
function liReturn(){
  var q=new URLSearchParams(location.search).get('li');if(!q)return;
  $('li-status').textContent={ok:'LinkedIn connected.',denied:'The LinkedIn login was cancelled.',error:'Something went wrong connecting LinkedIn. Try again.'}[q]||'';
  try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}
}
$('li-connect').addEventListener('click',function(){
  var c=cloud(),st=$('li-status');
  if(!c){st.textContent='Log in first.';return}
  if(!c.linkedinConnect){st.textContent='LinkedIn is not set up on this site yet.';return}
  st.textContent='Opening LinkedIn...';
  c.linkedinConnect().catch(function(){st.textContent='Could not start the LinkedIn login. The server part may not be set up yet.'});
});
$('li-disconnect').addEventListener('click',function(){
  var c=cloud(),st=$('li-status');if(!c||!c.linkedinDisconnect)return;
  c.linkedinDisconnect().then(function(){st.textContent='LinkedIn disconnected.'}).catch(function(){st.textContent='Could not disconnect. Try again.'});
});

/* Dashboard */
function dash(){
  var now=new Date().toISOString().slice(0,16);
  var all=store.get('myself.posts');
  var up=all.filter(function(p){return p.when>=now}).sort(function(a,b){return a.when<b.when?-1:1});
  $('d-count').textContent=all.length;
  $('d-next').textContent=up.length?up[0].title+' on '+up[0].plat+', '+fmt(up[0].when):'Nothing scheduled yet. Add one in Calendar and scheduling.';
  $('d-diary').textContent=store.get('myself.diary').length;
  $('storage-warn').hidden=storageOK;
}

/* Backup: export and import */
$('export').addEventListener('click',function(){
  var data={app:'My Self',version:1,exported:new Date().toISOString(),posts:store.get('myself.posts'),diary:store.get('myself.diary')};
  var a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  a.href=u;a.download='my-self-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(u)},1000);
  $('b-msg').textContent='Backup downloaded. Keep the file somewhere safe.';
});
$('import').addEventListener('change',function(){
  var f=this.files[0],inp=this;if(!f)return;
  var rd=new FileReader();
  rd.onload=function(){
    try{
      var d=JSON.parse(rd.result);
      if(!d||d.app!=='My Self')throw new Error('not a My Self backup');
      var posts=store.get('myself.posts'),diary=store.get('myself.diary'),np=0,nd=0;
      var pid={},did={};posts.forEach(function(x){pid[x.id]=1});diary.forEach(function(x){did[x.id]=1});
      (Array.isArray(d.posts)?d.posts:[]).forEach(function(x){
        if(x&&typeof x.id==='number'&&typeof x.title==='string'&&typeof x.plat==='string'&&typeof x.when==='string'&&!pid[x.id]){var it={id:x.id,title:x.title.slice(0,120),plat:x.plat.slice(0,30),when:x.when.slice(0,16)};posts.push(it);cloudSave('posts',it);pid[x.id]=1;np++}
      });
      (Array.isArray(d.diary)?d.diary:[]).forEach(function(x){
        var it=diaryClean(x);
        if(it&&!did[it.id]){diary.push(it);cloudSave('diary',it);did[it.id]=1;nd++}
      });
      var ok=store.set('myself.posts',posts)&&store.set('myself.diary',diary);
      $('b-msg').textContent=ok?'Restored '+np+' posts and '+nd+' diary entries. Existing items were kept.':'Could not save the restored items. Storage is blocked in this browser.';
      drawPosts();drawDiary();dash();
    }catch(err){$('b-msg').textContent='That file is not a My Self backup, so nothing changed.'}
    inp.value='';
  };
  rd.readAsText(f);
});

/* Media library: Save to library keeps files on this device (IndexedDB) */
var MEDIA_MAX=24,MEDIA_MB=25,mediaPending=[],mediaUrls=[],mediaTok=0;
function mediaTx(mode,fn){
  return new Promise(function(ok,fail){
    if(!window.indexedDB){fail(new Error('no storage'));return}
    var r=indexedDB.open('myself-media',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('files',{keyPath:'id'})};
    r.onerror=function(){fail(r.error)};
    r.onsuccess=function(){
      var db=r.result,tx=db.transaction('files',mode),res=fn(tx.objectStore('files'));
      tx.oncomplete=function(){db.close();ok(res&&res.result)};
      tx.onerror=tx.onabort=function(){db.close();fail(tx.error||new Error('Could not save'))};
    };
  });
}
function mediaAll(){return mediaTx('readonly',function(st){return st.getAll()}).then(function(x){return x||[]})}
function mediaPutAll(list){return mediaTx('readwrite',function(st){list.forEach(function(r){st.put(r)})})}
function mediaDel(id){return mediaTx('readwrite',function(st){st.delete(id)})}
function mediaClear(){return mediaTx('readwrite',function(st){st.clear()})}
function mediaTile(rec,pending,onRemove){
  var d=document.createElement('div'),u=URL.createObjectURL(rec.blob),m;mediaUrls.push(u);
  if(rec.type.indexOf('image/')===0){m=document.createElement('img');m.src=u;m.alt=rec.name}
  else if(rec.type.indexOf('video/')===0){m=document.createElement('video');m.src=u;m.muted=true;m.preload='metadata'}
  else d.textContent=rec.name;
  if(m)d.appendChild(m);
  if(pending){var t=document.createElement('span');t.className='mbadge';t.textContent='Not saved';d.appendChild(t)}
  var b=document.createElement('button');b.type='button';b.className='mdel';b.textContent='Remove';b.setAttribute('aria-label','Remove '+rec.name);
  b.addEventListener('click',onRemove);d.appendChild(b);return d;
}
function drawMedia(){
  var tok=++mediaTok,g=$('m-grid');
  mediaUrls.forEach(function(u){URL.revokeObjectURL(u)});mediaUrls=[];g.innerHTML='';
  function paint(saved){
    if(tok!==mediaTok)return;
    mediaPending.forEach(function(r,i){g.appendChild(mediaTile(r,true,function(){mediaPending.splice(i,1);drawMedia()}))});
    saved.sort(function(a,b){return b.added-a.added}).forEach(function(r){g.appendChild(mediaTile(r,false,function(){mediaDel(r.id).then(drawMedia).catch(function(){})}))});
    $('m-empty').hidden=!!(mediaPending.length||saved.length);
  }
  mediaAll().then(paint).catch(function(){
    paint([]);$('m-status').textContent='Saving files on this device is not available in this browser.';
  });
}
$('m-file').addEventListener('change',function(){
  var st=$('m-status'),files=Array.prototype.slice.call(this.files),skipped=0;this.value='';
  files.forEach(function(f){
    var ok=(f.type.indexOf('image/')===0||f.type.indexOf('video/')===0)&&f.size<=MEDIA_MB*1048576;
    if(!ok){skipped++;return}
    mediaPending.push({id:Date.now()+'-'+Math.random().toString(36).slice(2,8),name:f.name,type:f.type,blob:f,added:Date.now()});
  });
  st.textContent=skipped?skipped+' file'+(skipped===1?'':'s')+' skipped. Only photos and videos up to '+MEDIA_MB+' MB are allowed.':(mediaPending.length?'Tap Save to library to keep your files.':'');
  drawMedia();
});
$('m-save').addEventListener('click',function(){
  var st=$('m-status');
  if(!mediaPending.length){st.textContent='Choose photos or videos first, then tap Save to library.';return}
  mediaAll().then(function(saved){
    if(saved.length+mediaPending.length>MEDIA_MAX)throw {limit:true};
    return mediaPutAll(mediaPending);
  }).then(function(){
    var n=mediaPending.length;mediaPending=[];
    st.textContent='Saved '+n+' file'+(n===1?'':'s')+' to your library on this device.';drawMedia();
  }).catch(function(e){
    st.textContent=e&&e.limit?'Your library holds up to '+MEDIA_MAX+' files. Remove some first.':'Could not save. Your browser may be out of space.';
  });
});

/* Link in bio: up to 8 links, icons, button look and ideas. Save keeps it on this device and in your account, and can show it on your public page. */
var BIO_KEY='myself.bio',BIO_ICONS=['','\ud83d\udecd\ufe0f','\ud83c\udfb5','\ud83d\udcc5','\ud83d\udcac','\ud83d\udcc4','\ud83d\udcbb','\u25b6\ufe0f','\u2764\ufe0f','\u2709\ufe0f','\ud83d\udccd'];
var BIO_IDEAS=[['Shop my store','\ud83d\udecd\ufe0f'],['Latest playlist','\ud83c\udfb5'],['Book me','\ud83d\udcc5'],['WhatsApp me','\ud83d\udcac'],['My CV','\ud83d\udcc4'],['Portfolio','\ud83d\udcbb'],['Latest video','\u25b6\ufe0f'],['Support my work','\u2764\ufe0f'],['Join my list','\u2709\ufe0f']];
var BIO_SHAPES=[['pill','Pill'],['rounded','Rounded'],['square','Square']],BIO_FILLS=[['outline','Outline'],['solid','Solid'],['soft','Soft']],BIO_SIZES=[['compact','Compact'],['regular','Regular'],['large','Large']];
var bio=bioClean(null);

function bioStyleClean(o){
  o=o&&typeof o==='object'?o:{};
  function pick(list,v,d){return list.some(function(x){return x[0]===v})?v:d}
  return {shape:pick(BIO_SHAPES,o.shape,'pill'),fill:pick(BIO_FILLS,o.fill,'outline'),size:pick(BIO_SIZES,o.size,'regular')};
}
/* Makes any saved link list safe. Also upgrades the first version (name and three links). */
function bioClean(raw){
  var b={title:'',links:[],public:false,style:bioStyleClean(null)};
  if(!raw||typeof raw!=='object'){
    b.links=[{label:'Shop my store',url:'',icon:BIO_ICONS[1]},{label:'Latest playlist',url:'',icon:BIO_ICONS[2]},{label:'Book me',url:'',icon:BIO_ICONS[3]}];return b;
  }
  b.title=typeof raw.title==='string'?raw.title.slice(0,40):'';
  b.public=raw.public===true;b.style=bioStyleClean(raw.style);
  b.links=(Array.isArray(raw.links)?raw.links:[]).slice(0,8).map(function(l){
    return l&&typeof l==='object'?{label:typeof l.label==='string'?l.label.slice(0,40):'',url:typeof l.url==='string'?l.url.slice(0,300):'',icon:BIO_ICONS.indexOf(l.icon)>-1?l.icon:''}:null;
  }).filter(Boolean);
  return b;
}
/* A usable address: a real web address with a dot, or a mailto: or tel: link */
function bioOk(u){
  var h=safeUrl(u);if(!h)return '';if(/^(mailto|tel):/i.test(h))return h;
  try{return new URL(h).hostname.indexOf('.')>0?h:''}catch(e){return ''}
}
function bioLocal(){try{return JSON.parse(localStorage.getItem(BIO_KEY))||null}catch(e){return null}}

/* Draws the buttons. Used by the preview here and by the public page. */
function bioButtons(host,links,style,t){
  host.innerHTML='';host.className='bio-links bl-shape-'+style.shape+' bl-fill-'+style.fill+' bl-size-'+style.size;
  if(t){host.style.setProperty('--bl',t.btn);host.style.setProperty('--bl-ink',t.ink);host.style.setProperty('--bl-tt',t.bt)}
  links.forEach(function(l){
    var a=document.createElement('a');a.className='bl-btn';
    var h=bioOk(l.url);if(h){a.href=h;a.target='_blank';a.rel='noopener noreferrer'}else a.href='#link-in-bio';
    if(l.icon){var i=document.createElement('span');i.className='bl-icon';i.textContent=l.icon;a.appendChild(i)}
    var t2=document.createElement('span');t2.textContent=l.label;a.appendChild(t2);host.appendChild(a);
  });
}
function drawBioPreview(){
  var shown=bio.links.filter(function(l){return l.label.trim()});
  $('bp-title').textContent=bio.title;$('bp-title').hidden=!bio.title;
  bioButtons($('bp-links'),shown,bio.style,THEMES[theme]||THEMES.blue);
  bioTips();
}
function bioTips(){
  var ul=$('b-tips'),n=bio.links.filter(function(l){return l.label.trim()}).length,missing=bio.links.filter(function(l){return l.label.trim()&&!bioOk(l.url)}).length,tips=[];
  if(!n)tips.push('Add your first link. Put the most important one at the top.');
  if(missing)tips.push(missing+' link'+(missing===1?' has':'s have')+' no address yet, so '+(missing===1?'it opens':'they open')+' nothing.');
  if(n>6)tips.push('Six links or fewer works best. Too many makes people choose less.');
  if(n&&bio.links.some(function(l){return l.label.trim().length>28}))tips.push('Keep link names short. Short names fit on one line.');
  var urls=bio.links.map(function(l){return bioOk(l.url)}).filter(Boolean);
  if(urls.some(function(u,i){return urls.indexOf(u)!==i}))tips.push('Two links go to the same place.');
  if(!tips.length&&n)tips.push('Looks good. Start with action words like Shop, Book, Watch or Join.');
  ul.innerHTML='';tips.forEach(function(t){var li=document.createElement('li');li.textContent=t;ul.appendChild(li)});
}
function bioSeg(id,list,key){
  var g=$(id);g.innerHTML='';
  list.forEach(function(o){var b=document.createElement('button');b.type='button';b.textContent=o[1];b.setAttribute('data-v',o[0]);
    b.addEventListener('click',function(){bio.style[key]=o[0];bioSegUi();drawBioPreview()});g.appendChild(b)});
}
function bioSegUi(){
  [['b-shape','shape'],['b-fill','fill'],['b-size','size']].forEach(function(x){
    Array.prototype.forEach.call($(x[0]).children,function(b){b.setAttribute('aria-pressed',b.getAttribute('data-v')===bio.style[x[1]]?'true':'false')});
  });
}
function paintBioLinks(focusIdx){
  var host=$('b-links');host.innerHTML='';
  bio.links.forEach(function(l,i){
    var row=document.createElement('div');row.className='lb-item';
    var top=document.createElement('div');top.className='lb-top';
    var ic=document.createElement('select');ic.setAttribute('aria-label','Icon for link '+(i+1));
    BIO_ICONS.forEach(function(e){var o=document.createElement('option');o.value=e;o.textContent=e||'No icon';ic.appendChild(o)});ic.value=l.icon;
    ic.addEventListener('change',function(){l.icon=ic.value;drawBioPreview()});
    var lab=document.createElement('input');lab.maxLength=40;lab.value=l.label;lab.placeholder='Link name, e.g. Shop my store';lab.setAttribute('aria-label','Name of link '+(i+1));
    lab.addEventListener('input',function(){l.label=lab.value;drawBioPreview()});
    top.appendChild(ic);top.appendChild(lab);row.appendChild(top);
    var url=document.createElement('input');url.maxLength=300;url.value=l.url;url.placeholder='Address, e.g. https://...';url.setAttribute('aria-label','Address of link '+(i+1));
    var hint=document.createElement('small');hint.className='lb-hint';
    function check(){hint.textContent=!l.url.trim()?'':(bioOk(l.url)?'Address looks good.':'That does not look like a web address. Try https://example.com');hint.className='lb-hint'+(l.url.trim()&&!bioOk(l.url)?' bad':'')}
    url.addEventListener('input',function(){l.url=url.value;check();drawBioPreview()});check();
    row.appendChild(url);row.appendChild(hint);
    var bar=document.createElement('div');bar.className='cv-entry-bar';
    function mk(t,fn){var b=document.createElement('button');b.type='button';b.className='linkbtn';b.textContent=t;b.addEventListener('click',fn);bar.appendChild(b)}
    function move(j){if(j<0||j>=bio.links.length)return;var x=bio.links[i];bio.links[i]=bio.links[j];bio.links[j]=x;paintBioLinks();drawBioPreview()}
    mk('Move up',function(){move(i-1)});mk('Move down',function(){move(i+1)});
    mk('Test',function(){var h=bioOk(l.url);if(h)window.open(h,'_blank','noopener');else hint.textContent='Add a working address first.'});
    mk('Remove',function(){bio.links.splice(i,1);paintBioLinks();drawBioPreview()});
    row.appendChild(bar);host.appendChild(row);
  });
  if(bio.links.length<8){var add=document.createElement('button');add.type='button';add.className='btn ghost cv-add';add.textContent='+ Add a link';
    add.addEventListener('click',function(){bio.links.push({label:'',url:'',icon:''});paintBioLinks();drawBioPreview();var ins=host.querySelectorAll('.lb-top input');if(ins.length)ins[ins.length-1].focus()});host.appendChild(add)}
  if(focusIdx!=null){}
}
function fillBio(raw){
  bio=bioClean(raw);$('b-title').value=bio.title;$('b-public').checked=bio.public;
  paintBioLinks();bioSegUi();drawBioPreview();
}
function bioInit(){
  bioSeg('b-shape',BIO_SHAPES,'shape');bioSeg('b-fill',BIO_FILLS,'fill');bioSeg('b-size',BIO_SIZES,'size');
  BIO_IDEAS.forEach(function(x){var b=document.createElement('button');b.type='button';b.className='cv-chip';b.textContent=x[1]+' '+x[0];
    b.addEventListener('click',function(){if(bio.links.length>=8)return;bio.links.push({label:x[0],url:'',icon:x[1]});paintBioLinks();drawBioPreview()});$('b-ideas').appendChild(b)});
  $('b-title').addEventListener('input',function(){bio.title=$('b-title').value;drawBioPreview()});
  $('b-public').addEventListener('change',function(){bio.public=$('b-public').checked});
}
bioInit();
$('b-save').addEventListener('click',function(){
  var st=$('b-status'),bad=bio.links.findIndex(function(l){return l.url.trim()&&!bioOk(l.url)});
  if(bad>-1){st.textContent='The address for "'+(bio.links[bad].label||'link '+(bad+1))+'" does not look right. Use a web address like https://example.com, or mailto: or tel:.';return}
  var o=JSON.parse(JSON.stringify(bio)),ok=true;o.v=2;
  try{localStorage.setItem(BIO_KEY,JSON.stringify(o))}catch(e){ok=false}
  var c=cloud();
  if(!c){stamp(st,ok);return}
  var pub=o.public?o.links.filter(function(l){return l.label.trim()&&bioOk(l.url)}).map(function(l){return {label:l.label.trim(),url:bioOk(l.url).slice(0,300),icon:l.icon}}):[];
  c.saveBio(o).then(function(){return c.saveProfile({bioLinks:pub,bioLinksPublic:o.public,bioStyle:o.style,bioTitle:o.title})})
    .then(function(){st.textContent=o.public?'Saved. Your links show on your public page.':'Saved privately.'})
    .catch(function(){st.textContent='Saved on this device. It could not reach your account.'});
});
