/* planner.js: Calendar and scheduling, Telegram channel, diary, dashboard, backups, media library and link in bio. */
/* Calendar */
function postSub(p){
  var t=p.plat+' · '+fmt(p.when);
  if(p.status==='sent')t+=' · Sent';else if(p.status==='failed')t+=' · Failed: '+(p.error||'error');else if(p.plat==='Telegram')t+=' · Posts automatically';
  return t;
}
var editPost=null;
function resetPost(){editPost=null;$('post-form').reset();$('p-submit').textContent='Schedule post';$('p-cancel').hidden=true}
function drawPosts(){
  var list=store.get('myself.posts').sort(function(a,b){return a.when<b.when?-1:1}),box=$('post-list');box.innerHTML='';
  if(!list.length)empty(box,'No posts scheduled yet.');
  list.forEach(function(p){
    box.appendChild(item(p.title,postSub(p),[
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

/* Media */
$('m-file').addEventListener('change',function(){
  var g=$('m-grid');
  Array.prototype.forEach.call(this.files,function(f){
    var d=document.createElement('div'),u=URL.createObjectURL(f),m;
    if(f.type.indexOf('image/')===0){m=document.createElement('img');m.src=u;m.alt=f.name}
    else if(f.type.indexOf('video/')===0){m=document.createElement('video');m.src=u;m.muted=true;m.preload='metadata'}
    else{d.textContent=f.name}
    if(m)d.appendChild(m);g.appendChild(d);
  });
  $('m-empty').style.display=g.children.length?'none':'block';this.value='';
});

/* Link in bio */
[['b-name','bp-name'],['b-1','bp-1'],['b-2','bp-2'],['b-3','bp-3']].forEach(function(x){
  $(x[0]).addEventListener('input',function(){$(x[1]).textContent=this.value||' '});
});
