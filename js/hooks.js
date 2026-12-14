/* hooks.js: Delete account, the bridge to firebase.js and start-up. Load last. */
$('del-acct').addEventListener('click',function(){
  var c=cloud(),st=$('del-status');if(!c)return;
  if(prompt('This deletes your profile, calendar, diary, messages and login for good. Type DELETE to confirm.')!=='DELETE')return;
  st.textContent='Deleting...';
  c.deleteAccount().then(function(){st.textContent='Your account and data were deleted.'})
    .catch(function(err){st.textContent=err&&err.code==='auth/requires-recent-login'?'Your data is deleted. For security, log out, log in again, then tap Delete once more to remove the login itself.':'Could not finish ('+(err&&err.code||'error')+'). Try again.'});
});

/* Hooks the cloud module calls */
window.MySelfApp={
  local:function(kind){return store.get('myself.'+kind)},
  setList:function(kind,list){
    var k='myself.'+kind,prev=store.get(k);
    if(prev.length>list.length)store.set(k+'.prev',prev);
    store.set(k,list);if(kind==='posts')drawPosts();else drawDiary();dash();
  },
  syncStatus:function(t){$('sync-status').textContent=t},
  authUI:function(u){
    authReady=true;loggedIn=!!u;document.body.classList.toggle('authed',!!u);updateThemeBtn();
    $('open-auth').textContent=u?'Log out':'Log in';
    $('menu-auth').textContent=u?'Log out':'Login / Sign up';
    $('sync-status').textContent=u?'Signed in as '+u.email+'. Connecting...':'Not signed in. Your data stays on this device.';
    if(u&&dlg.open)dlg.close();
    $('pf-gate').hidden=!!u;$('pf-wrap').hidden=!u;
    if(!u)setProfile(null,true);
    if(u&&!PUB&&views.indexOf(location.hash.slice(1))===-1)location.hash='profile';
    route();
  },
  clearLocal:function(){
    ['posts','diary','draft','diaryStyle','cv','bio'].forEach(function(n){try{localStorage.removeItem('myself.'+n);localStorage.removeItem('myself.'+n+'.prev')}catch(e){}});
    resetPost();resetDiary();diaryStyleReset();drawPosts();drawDiary();dash();
    if(window.MySelfCV)window.MySelfCV.reload();
    li=null;drawLinkedIn();fillBio(null);mediaPending=[];mediaClear().catch(function(){}).then(drawMedia);
  }
};

Object.assign(window.MySelfApp,{setDiaryStyle:function(o){diarySetStyle(o)},setLinkedIn:function(d){li=d;drawLinkedIn();drawPosts()},setBio:function(o){if(!o||$('v-link-in-bio').contains(document.activeElement))return;try{localStorage.setItem(BIO_KEY,JSON.stringify(o))}catch(e){}fillBio(o)},setCV:function(cv){if(window.MySelfCV)window.MySelfCV.set(cv)},setPubUid:function(u){PUBUID=u;updateThemeBtn()},setTelegram:function(v){$('tg-channel').value=v||''},setProfile:setProfile,setOwner:setOwner,renderPublic:renderPublic});
diaryInit();
fillBio(bioLocal());drawMedia();drawLinkedIn();liReturn();
drawPosts();drawDiary();route();
