/* planner.js: Calendar and scheduling, Telegram channel, diary, dashboard, backups, media library and link in bio. */
/* Calendar */
/* What LinkedIn can post automatically: 1 to 4 JPG, PNG or GIF photos, or one MP4 video. Returns a problem, or '' when fine. */
function liMediaIssue(list){
  list=postMediaClean(list);if(!list.length)return '';
  var vids=list.filter(function(m){return m.type.indexOf('video/')===0}),imgs=list.length-vids.length;
  if(vids.length&&imgs)return 'LinkedIn cannot mix photos and a video in one post.';
  if(vids.length>1)return 'LinkedIn allows one video per post.';
  if(vids.length&&vids[0].type!=='video/mp4')return 'LinkedIn videos must be MP4.';
  if(!vids.length&&list.some(function(m){return ['image/jpeg','image/png','image/gif'].indexOf(m.type)<0}))return 'LinkedIn accepts JPG, PNG and GIF photos only.';
  return '';
}
function liMediaNote(list){
  list=postMediaClean(list);if(!list.length)return '';
  var v=list.some(function(m){return m.type.indexOf('video/')===0});
  return v?' with a video':' with '+list.length+(list.length===1?' photo':' photos');
}
function postSub(p){
  var t=p.plat+' · '+fmt(p.when);
  if(p.status==='sent')t+=' · Sent';else if(p.status==='failed')t+=' · Failed: '+(p.error||'error');else if(p.plat==='Telegram')t+=' · Posts automatically';
    else if(p.plat==='LinkedIn')t+=liMediaIssue(p.media)?' · '+liMediaIssue(p.media)+' Use Post now or edit the files.':(liActive()?' · Posts automatically'+liMediaNote(p.media):' · Connect LinkedIn to post automatically');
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
/* ----- files attached to a post ----- */
var POST_MEDIA_MAX=4,postMedia=[];
function postMediaClean(list){
  return (Array.isArray(list)?list:[]).filter(function(m){return m&&typeof m.id==='string'&&typeof m.name==='string'&&/^(image|video)\//.test(m.type||'')&&typeof m.path==='string'&&m.path.indexOf('users/')===0})
    .slice(0,POST_MEDIA_MAX).map(function(m){return {id:m.id,name:m.name.slice(0,120),type:m.type,path:m.path}});
}
function mediaById(id){for(var i=0;i<mediaCloud.length;i++)if(mediaCloud[i].id===id)return mediaCloud[i];return null}
function thumb(rec,small){
  var u=rec&&rec.url,t=document.createElement('span');t.className='pthumb'+(small?' sm':'');
  if(!u){t.textContent='?';t.title='This file is no longer in your library';return t}
  var m;if(rec.type.indexOf('image/')===0){m=document.createElement('img');m.alt=rec.name}else{m=document.createElement('video');m.muted=true;m.preload='metadata';m.setAttribute('playsinline','')}
  m.src=u;t.appendChild(m);return t;
}
function drawPostMedia(){
  var box=$('p-media');box.innerHTML='';
  postMedia.forEach(function(m,i){
    var w=document.createElement('span');w.className='pmed';w.appendChild(thumb(mediaById(m.id)||{type:m.type,name:m.name}));
    var x=document.createElement('button');x.type='button';x.textContent='\u00d7';x.setAttribute('aria-label','Remove '+m.name);x.addEventListener('click',function(){postMedia.splice(i,1);drawPostMedia()});w.appendChild(x);
    box.appendChild(w);
  });
  $('p-attach').hidden=postMedia.length>=POST_MEDIA_MAX;
  postMediaWarn();
}
function postMediaWarn(){
  var w=$('p-media-warn'),msg=$('p-plat').value==='LinkedIn'?liMediaIssue(postMedia):'';
  w.textContent=msg?msg+' Change the files, or use Post now.':'';w.hidden=!msg;
}
$('p-plat').addEventListener('change',postMediaWarn);
function postThumbs(p){
  var list=postMediaClean(p.media);if(!list.length)return null;
  var w=document.createElement('div');w.className='pthumbs';
  list.forEach(function(m){w.appendChild(thumb(mediaById(m.id)||{type:m.type,name:m.name},true))});return w;
}
var mpSel=[];
function openMediaPick(){
  var dlg=$('media-pick'),note=$('mp-note'),grid=$('mp-grid');grid.innerHTML='';
  if(!cloudMediaOn()||!mediaCloud.length){
    note.textContent=cloudMediaOn()?'Your library is empty. Save photos or videos in the Media library first.':'Attaching files needs your account media library. Log in and turn on cloud storage first.';
    $('mp-done').hidden=true;
  }else{
    $('mp-done').hidden=false;mpSel=postMedia.map(function(m){return m.id});
    function count(){note.textContent=mpSel.length+' of '+POST_MEDIA_MAX+' selected. Tap a file to choose it.'}
    mediaCloud.slice().sort(function(a,b){return b.added-a.added}).forEach(function(r){
      var b=document.createElement('button');b.type='button';b.className='mp-item';b.setAttribute('aria-pressed',mpSel.indexOf(r.id)>-1?'true':'false');b.setAttribute('aria-label',r.name);
      b.appendChild(thumb(r));var n=document.createElement('small');n.textContent=r.name;b.appendChild(n);
      b.addEventListener('click',function(){
        var i=mpSel.indexOf(r.id);
        if(i>-1)mpSel.splice(i,1);else if(mpSel.length<POST_MEDIA_MAX)mpSel.push(r.id);
        b.setAttribute('aria-pressed',mpSel.indexOf(r.id)>-1?'true':'false');count();
      });
      grid.appendChild(b);
    });
    count();
  }
  if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');
}
$('p-attach').addEventListener('click',openMediaPick);
$('mp-cancel').addEventListener('click',function(){$('media-pick').close()});
$('mp-done').addEventListener('click',function(){
  postMedia=mpSel.map(function(id){var r=mediaById(id);return r?{id:r.id,name:r.name,type:r.type,path:r.path}:null}).filter(Boolean);
  $('media-pick').close();drawPostMedia();
});

/* ----- Post now: share the text and files straight to an app on phones ----- */
function postStatus(text,actions){
  var st=$('p-status');st.textContent=text;
  (actions||[]).forEach(function(a){
    st.appendChild(document.createTextNode(' '));
    var el=document.createElement(a.href?'a':'button');
    if(a.href){el.href=a.href;if(a.download)el.download=a.download;else{el.target='_blank';el.rel='noopener noreferrer'}}else{el.type='button';el.addEventListener('click',a.fn)}
    el.className='linkbtn';el.style.marginTop='0';el.textContent=a.label;st.appendChild(el);
  });
}
function fetchPostFiles(list){
  return Promise.all(list.map(function(m){
    var rec=mediaById(m.id);if(!rec)return Promise.reject(new Error('missing'));
    return fetch(rec.url).then(function(r){if(!r.ok)throw new Error('http');return r.blob()}).then(function(b){return new File([b],m.name,{type:m.type})});
  }));
}
function postWithFiles(p,t,list){
  postStatus('Getting your files ready...');
  fetchPostFiles(list).then(function(files){
    function share(){return navigator.share({files:files,text:p.title,title:p.title})}
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:files})){
      share().then(function(){postStatus('Shared. Finish and post in the app you chose. Your text is also copied.')})
        .catch(function(e){
          if(e&&e.name==='AbortError')postStatus('Sharing was cancelled.');
          else postStatus('Tap to choose an app for your files.',[{label:'Share now',fn:function(){share().then(function(){postStatus('Shared. Finish and post in the app you chose.')}).catch(function(){postStatus('Could not share the files.')})}}]);
        });
      return;
    }
    /* Computers: download the files, then open the platform */
    var acts=files.map(function(f){return {label:'Download '+f.name,href:URL.createObjectURL(f),download:f.name}});
    acts.push({label:'Open '+p.plat,href:t[0]+(t[1]?encodeURIComponent(p.title):'')});
    postStatus('Your text is copied. Download your files, open '+p.plat+', then add them to your post.',acts);
  }).catch(function(e){
    var missing=e&&e.message==='missing';
    postStatus(missing?'One of the files is no longer in your library. Edit the post and attach it again.':'Your files could not be fetched. Sharing files straight from the library needs one setup step (see the README). Open your files here:',
      missing?[]:list.map(function(m){var r=mediaById(m.id);return r?{label:m.name,href:r.url}:null}).filter(Boolean));
  });
}
function postNow(p){
  var t=POST_URL[p.plat],st=$('p-status');if(!t)return;
  if(navigator.clipboard)navigator.clipboard.writeText(p.title).catch(function(){});
  var files=postMediaClean(p.media);
  if(files.length){postWithFiles(p,t,files);return}
  window.open(t[0]+(t[1]?encodeURIComponent(p.title):''),'_blank','noopener');
  st.textContent=t[1]?'Opened '+p.plat+' with your text ready. Check it and tap Post there.':'Your text is copied. Paste it into '+p.plat+', add your photo or video, then post.';
}
var editPost=null;
function resetPost(){editPost=null;postMedia=[];drawPostMedia();$('post-form').reset();$('p-submit').textContent='Schedule post';$('p-cancel').hidden=true}
function drawPosts(){
  var list=store.get('myself.posts').sort(function(a,b){return a.when<b.when?-1:1}),box=$('post-list');box.innerHTML='';
  if(!list.length)empty(box,'No posts scheduled yet.');
  list.forEach(function(p){
    var row=item(p.title,postSub(p),[
      ['Post now',function(){postNow(p)}],
      ['Edit',function(){editPost=p.id;$('p-title').value=p.title;$('p-plat').value=p.plat;$('p-when').value=p.when;$('p-submit').textContent='Update post';$('p-cancel').hidden=false;$('p-title').focus();postMedia=postMediaClean(p.media);drawPostMedia()}],
      ['Delete',function(){if(editPost===p.id)resetPost();cloudDelete('posts',p.id);stamp($('p-status'),store.set('myself.posts',store.get('myself.posts').filter(function(x){return x.id!==p.id})));drawPosts()}]
    ]);
    var th=postThumbs(p);if(th)row.firstChild.appendChild(th);
    box.appendChild(row);
  });
}
$('p-cancel').addEventListener('click',resetPost);
$('post-form').addEventListener('submit',function(e){
  e.preventDefault();var l=store.get('myself.posts');
  var it={id:editPost||Date.now(),title:$('p-title').value.trim(),plat:$('p-plat').value,when:$('p-when').value,at:new Date($('p-when').value).getTime(),status:'scheduled',media:postMedia.slice()};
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

/* Media library. Logged in: files go to Cloud Storage in your account. Otherwise (or if you choose) they stay on this device. */
var MEDIA_MAX_LOCAL=24,MEDIA_MAX_CLOUD=60,MEDIA_MB_IMG=25,MEDIA_MB_VID=50,MEDIA_MB_LOCAL=25;
var mediaPending=[],mediaUrls=[],mediaTok=0,mediaCloud=[],mediaBusy=false;
function cloudMediaOn(){var c=cloud();return !!(c&&c.mediaUpload&&c.mediaSave)}
function mediaCloudClean(list){
  return (Array.isArray(list)?list:[]).filter(function(r){
    return r&&typeof r.id==='string'&&typeof r.name==='string'&&typeof r.path==='string'&&typeof r.url==='string'&&/^https:\/\//.test(r.url)&&/^(image|video)\//.test(r.type||'');
  }).map(function(r){return {id:r.id,name:r.name.slice(0,120),type:r.type,size:Number(r.size)||0,path:r.path,url:r.url,added:Number(r.added)||0}});
}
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
function mbytes(n){return n>=1048576?(n/1048576).toFixed(n>=10485760?0:1)+' MB':Math.max(1,Math.round(n/1024))+' KB'}

/* kind: 'pending' (not saved yet), 'cloud' or 'device' */
function mediaTile(rec,kind,onRemove){
  var d=document.createElement('div'),u=rec.url,m;
  if(!u){u=URL.createObjectURL(rec.blob);mediaUrls.push(u)}
  if(rec.type.indexOf('image/')===0){m=document.createElement('img');m.src=u;m.alt=rec.name;m.loading='lazy'}
  else{m=document.createElement('video');m.src=u;m.muted=true;m.preload='metadata';m.setAttribute('playsinline','')}
  d.appendChild(m);
  var t=document.createElement('span');t.className='mbadge'+(kind==='pending'?'':' ok');t.textContent=kind==='pending'?'Not saved':(kind==='cloud'?'In your account':'This device only');d.appendChild(t);
  if(rec.type.indexOf('video/')===0){var v=document.createElement('span');v.className='mplay';v.textContent='\u25b6';d.appendChild(v)}
  var bar=document.createElement('div');bar.className='mbar';
  if(kind==='cloud'){var o=document.createElement('a');o.href=rec.url;o.target='_blank';o.rel='noopener noreferrer';o.textContent='Open';o.className='mdel';bar.appendChild(o)}
  var b=document.createElement('button');b.type='button';b.className='mdel';b.textContent='Remove';b.setAttribute('aria-label','Remove '+rec.name);b.addEventListener('click',onRemove);bar.appendChild(b);
  d.appendChild(bar);
  var n=document.createElement('small');n.className='mname';n.textContent=rec.name;d.appendChild(n);return d;
}
function drawMedia(){
  var tok=++mediaTok,g=$('m-grid'),on=cloudMediaOn();
  mediaUrls.forEach(function(u){URL.revokeObjectURL(u)});mediaUrls=[];g.innerHTML='';
  function paint(local){
    if(tok!==mediaTok)return;
    mediaPending.forEach(function(r,i){g.appendChild(mediaTile(r,'pending',function(){mediaPending.splice(i,1);drawMedia()}))});
    var cl=on?mediaCloud.slice().sort(function(a,b){return b.added-a.added}):[];
    cl.forEach(function(r){g.appendChild(mediaTile(r,'cloud',function(){
      var c=cloud();if(!c)return;$('m-status').textContent='Removing...';
      c.mediaRemove(r).then(function(){$('m-status').textContent='Removed.'}).catch(function(){$('m-status').textContent='Could not remove it. Try again.'});
    }))});
    local.sort(function(a,b){return b.added-a.added}).forEach(function(r){g.appendChild(mediaTile(r,'device',function(){mediaDel(r.id).then(drawMedia).catch(function(){})}))});
    $('m-empty').hidden=!!(mediaPending.length||cl.length||local.length);
    var total=cl.reduce(function(n,r){return n+r.size},0);
    $('m-usage').textContent=on?(cl.length?cl.length+(cl.length===1?' file':' files')+' in your account, '+mbytes(total)+' used.':''):'';
    $('m-move').hidden=!(on&&local.length);
    $('m-move-text').textContent=local.length+(local.length===1?' file is':' files are')+' only on this device.';
    $('m-note').textContent=on
      ?'Saved files are private to your account. Up to '+MEDIA_MAX_CLOUD+' files, '+MEDIA_MB_IMG+' MB per photo and '+MEDIA_MB_VID+' MB per video.'
      :'You are saving on this device only. Log in to keep your files in your account. Up to '+MEDIA_MAX_LOCAL+' files, '+MEDIA_MB_LOCAL+' MB each.';
  }
  mediaAll().then(paint).catch(function(){paint([])});
}
function mediaOkFile(f,cloudOn){
  var img=f.type.indexOf('image/')===0,vid=f.type.indexOf('video/')===0;
  if(!img&&!vid)return false;
  return f.size<=(cloudOn?(vid?MEDIA_MB_VID:MEDIA_MB_IMG):MEDIA_MB_LOCAL)*1048576;
}
$('m-file').addEventListener('change',function(){
  var st=$('m-status'),on=cloudMediaOn(),files=Array.prototype.slice.call(this.files),skipped=0;this.value='';
  files.forEach(function(f){
    if(!mediaOkFile(f,on)){skipped++;return}
    mediaPending.push({id:Date.now()+'-'+Math.random().toString(36).slice(2,8),name:f.name,type:f.type,size:f.size,blob:f,added:Date.now()});
  });
  st.textContent=skipped?skipped+' file'+(skipped===1?'':'s')+' skipped. Only photos and videos are allowed, up to '+(on?MEDIA_MB_IMG+' MB (photos) or '+MEDIA_MB_VID+' MB (videos).':MEDIA_MB_LOCAL+' MB.'):(mediaPending.length?'Tap Save to library to keep your files.':'');
  $('m-fallback').hidden=true;drawMedia();
});
function mediaProgress(text,pct){
  var box=$('m-progress');box.hidden=text==null;if(text==null)return;
  $('m-progress-text').textContent=text;$('m-bar-fill').style.width=(pct||0)+'%';
}
function mediaCloudError(e){
  var code=e&&e.code||'';
  if(code==='storage/unauthorized'||code==='storage/unauthenticated')return 'Cloud storage is not allowed yet. The storage rules need to be published (see the README).';
  if(code==='storage/canceled')return 'The upload was cancelled.';
  if(code==='storage/quota-exceeded')return 'The cloud storage allowance is full.';
  if(code==='storage/retry-limit-exceeded'||code==='storage/network-request-failed')return 'The connection dropped. Check your data or Wi-Fi and try again.';
  return 'Cloud storage is not switched on yet, or could not be reached. You can save on this device instead.';
}
/* Uploads one record. Resolves when the file and its details are saved in the account. */
function mediaUploadOne(rec,label){
  var c=cloud();
  return c.mediaUpload(rec.blob,rec.id,function(p){mediaProgress(label+' '+p+'%',p)}).then(function(r){
    return c.mediaSave({id:rec.id,name:rec.name,type:rec.type,size:rec.size,path:r.path,url:r.url,added:rec.added});
  });
}
function mediaUploadAll(list,label,done){
  var i=0,st=$('m-status');mediaBusy=true;$('m-save').disabled=true;
  function next(){
    if(i>=list.length){mediaProgress(null);mediaBusy=false;$('m-save').disabled=false;done(null);return}
    var rec=list[i];
    mediaUploadOne(rec,label+' '+(i+1)+' of '+list.length+': '+rec.name).then(function(){rec.saved=true;i++;next()}).catch(function(e){
      mediaProgress(null);mediaBusy=false;$('m-save').disabled=false;done(e);
    });
  }
  next();
}
$('m-save').addEventListener('click',function(){
  var st=$('m-status'),on=cloudMediaOn();
  if(mediaBusy)return;
  if(!mediaPending.length){st.textContent='Choose photos or videos first, then tap Save to library.';return}
  if(on){
    if(mediaCloud.length+mediaPending.length>MEDIA_MAX_CLOUD){st.textContent='Your library holds up to '+MEDIA_MAX_CLOUD+' files. Remove some first.';return}
    var batch=mediaPending.slice();$('m-fallback').hidden=true;st.textContent='';
    mediaUploadAll(batch,'Uploading',function(err){
      var okIds={};batch.forEach(function(r){if(r.saved)okIds[r.id]=1});
      mediaPending=mediaPending.filter(function(r){return !okIds[r.id]});
      if(err){st.textContent=mediaCloudError(err);$('m-fallback').hidden=false}
      else st.textContent='Saved '+batch.length+' file'+(batch.length===1?'':'s')+' to your account.';
      drawMedia();
    });
    return;
  }
  mediaSaveLocal();
});
function mediaSaveLocal(){
  var st=$('m-status');
  mediaAll().then(function(saved){
    if(saved.length+mediaPending.length>MEDIA_MAX_LOCAL)throw {limit:true};
    var tooBig=mediaPending.filter(function(r){return r.size>MEDIA_MB_LOCAL*1048576});
    if(tooBig.length)throw {big:true};
    return mediaPutAll(mediaPending);
  }).then(function(){
    var n=mediaPending.length;mediaPending=[];$('m-fallback').hidden=true;
    st.textContent='Saved '+n+' file'+(n===1?'':'s')+' on this device.';drawMedia();
  }).catch(function(e){
    st.textContent=e&&e.limit?'This device holds up to '+MEDIA_MAX_LOCAL+' files. Remove some first.':(e&&e.big?'Files over '+MEDIA_MB_LOCAL+' MB can only be saved in your account.':'Could not save. Your browser may be out of space.');
  });
}
$('m-local').addEventListener('click',mediaSaveLocal);
$('m-move-btn').addEventListener('click',function(){
  if(mediaBusy||!cloudMediaOn())return;
  var st=$('m-status');
  mediaAll().then(function(local){
    if(mediaCloud.length+local.length>MEDIA_MAX_CLOUD){st.textContent='Your account library holds up to '+MEDIA_MAX_CLOUD+' files.';return}
    var list=local.filter(function(r){return mediaOkFile({type:r.type,size:r.size||r.blob.size},true)});
    list.forEach(function(r){r.size=r.size||r.blob.size});
    mediaUploadAll(list,'Moving',function(err){
      var moved=list.filter(function(r){return r.saved});
      Promise.all(moved.map(function(r){return mediaDel(r.id)})).then(function(){
        st.textContent=err?mediaCloudError(err):'Moved '+moved.length+' file'+(moved.length===1?'':'s')+' to your account.';drawMedia();
      });
    });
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
