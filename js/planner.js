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

/* Diary (draft autosaves while you type) */
var editDiary=null,DRAFT='myself.draft';
function getDraft(){try{return localStorage.getItem(DRAFT)||''}catch(e){return ''}}
function setDraft(v){try{if(v)localStorage.setItem(DRAFT,v);else localStorage.removeItem(DRAFT)}catch(e){}}
function resetDiary(){editDiary=null;$('diary-form').reset();$('d-submit').textContent='Save entry';$('d-cancel').hidden=true}
function drawDiary(){
  var list=store.get('myself.diary').sort(function(a,b){return b.id-a.id}),box=$('diary-list');box.innerHTML='';
  if(!list.length)empty(box,'No entries yet. Start with today.');
  list.forEach(function(en){
    var d=document.createElement('div');d.className='item';var l=document.createElement('div');
    var sm=document.createElement('small');sm.textContent=new Date(en.id).toLocaleDateString('en-ZA',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    var pp=document.createElement('p');pp.textContent=en.text;l.appendChild(sm);l.appendChild(pp);d.appendChild(l);
    var g=document.createElement('div');
    [['Edit',function(){editDiary=en.id;$('d-text').value=en.text;$('d-submit').textContent='Update entry';$('d-cancel').hidden=false;$('d-text').focus()}],
     ['Delete',function(){if(editDiary===en.id)resetDiary();cloudDelete('diary',en.id);stamp($('d-status'),store.set('myself.diary',store.get('myself.diary').filter(function(z){return z.id!==en.id})));drawDiary()}]
    ].forEach(function(a){var x=document.createElement('button');x.type='button';x.textContent=a[0];x.addEventListener('click',a[1]);g.appendChild(x);g.appendChild(document.createTextNode(' '))});
    d.appendChild(g);box.appendChild(d);
  });
}
$('d-text').addEventListener('input',function(){if(!editDiary)setDraft(this.value)});
$('d-cancel').addEventListener('click',function(){resetDiary();$('d-text').value=getDraft()});
$('diary-form').addEventListener('submit',function(e){
  e.preventDefault();var l=store.get('myself.diary');
  var it={id:editDiary||Date.now(),text:$('d-text').value.trim()};
  if(editDiary){l=l.map(function(x){return x.id===editDiary?it:x})}else l.push(it);
  var ok=store.set('myself.diary',l);cloudSave('diary',it);
  if(ok&&!editDiary)setDraft('');
  resetDiary();drawDiary();stamp($('d-status'),ok);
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
        if(x&&typeof x.id==='number'&&typeof x.text==='string'&&!did[x.id]){var it={id:x.id,text:x.text.slice(0,2000)};diary.push(it);cloudSave('diary',it);did[x.id]=1;nd++}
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

/* Link in bio: Save keeps it on this device and in your account; it can also show on your public page */
var BIO_KEY='myself.bio',BIO_DEFAULT=['Shop the new drop','Latest playlist','Book a collab'];
function bioLocal(){try{return JSON.parse(localStorage.getItem(BIO_KEY))||null}catch(e){return null}}
function drawBioPreview(){
  $('bp-name').textContent=$('b-name').value||' ';
  [1,2,3].forEach(function(i){
    var a=$('bp-'+i),l=$('b-'+i).value.trim(),u=safeUrl($('b-u'+i).value);
    a.textContent=l;a.hidden=!l;
    if(u){a.href=u;a.target='_blank';a.rel='noopener noreferrer'}else{a.href='#link-in-bio';a.removeAttribute('target')}
  });
}
function fillBio(o){
  o=o||{};
  $('b-name').value=o.name!=null?o.name:'Your Brand';
  [1,2,3].forEach(function(i){
    var l=(o.links||[])[i-1]||{};
    $('b-'+i).value=l.label!=null?l.label:BIO_DEFAULT[i-1];$('b-u'+i).value=l.url||'';
  });
  $('b-public').checked=o.public===true;drawBioPreview();
}
['b-name','b-1','b-2','b-3','b-u1','b-u2','b-u3'].forEach(function(id){$(id).addEventListener('input',drawBioPreview)});
$('b-save').addEventListener('click',function(){
  var st=$('b-status'),links=[1,2,3].map(function(i){return {label:$('b-'+i).value.trim().slice(0,40),url:$('b-u'+i).value.trim().slice(0,300)}});
  for(var i=0;i<3;i++){if(links[i].url&&!safeUrl(links[i].url)){st.textContent='Link '+(i+1)+' address does not look right. Use https://, mailto: or tel:.';return}}
  var o={name:$('b-name').value.trim().slice(0,40),links:links,public:$('b-public').checked},ok=true;
  try{localStorage.setItem(BIO_KEY,JSON.stringify(o))}catch(e){ok=false}
  var c=cloud();
  if(!c){stamp(st,ok);return}
  var pub=o.public?links.filter(function(l){return l.label&&safeUrl(l.url)}).map(function(l){return {label:l.label,url:safeUrl(l.url).slice(0,300)}}):[];
  c.saveBio(o).then(function(){return c.saveProfile({bioLinks:pub,bioLinksPublic:o.public})})
    .then(function(){st.textContent=o.public?'Saved. Your links show on your public page.':'Saved privately.'})
    .catch(function(){st.textContent='Saved on this device. It could not reach your account.'});
});
