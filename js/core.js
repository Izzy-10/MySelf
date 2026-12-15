/* core.js: Shared helpers, saving on this device, cloud helpers, menu and page routing. Load first. */
var $=function(i){return document.getElementById(i)};
var views=['cv','profile','dashboard','calendar','media','link-in-bio','influencers','diary'];
var storageOK=true;
try{localStorage.setItem('myself.test','1');localStorage.removeItem('myself.test')}catch(e){storageOK=false}
var store={
  get:function(k){
    var raw=null;
    try{raw=localStorage.getItem(k)}catch(e){return []}
    if(!raw)return [];
    try{var v=JSON.parse(raw);return Array.isArray(v)?v:[]}
    catch(e){try{localStorage.setItem(k+'.corrupt',raw)}catch(_){}return []}
  },
  set:function(k,v){
    try{localStorage.setItem(k,JSON.stringify(v));
      if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
      return true}
    catch(e){var w=$('storage-warn');if(w)w.hidden=false;return false}
  }
};
function stamp(el,ok){
  el.textContent=ok?'Saved on this device at '+new Date().toLocaleTimeString('en-ZA',{hour:'2-digit',minute:'2-digit'})+'.':'Could not save. Storage is blocked in this browser. Export a backup before you leave.';
}
function cloud(){var c=window.MySelfCloud;return c&&c.user?c:null}
function cloudSave(kind,it){var c=cloud();if(c)c.save(kind,it).catch(function(){$('sync-status').textContent='A change could not reach your account. It is saved on this device.'})}
function cloudDelete(kind,id){var c=cloud();if(c)c.remove(kind,id).catch(function(){$('sync-status').textContent='A delete could not reach your account. Try again when you are online.'})}
function authMsg(code){
  var m={'auth/invalid-credential':'Wrong email or password.','auth/wrong-password':'Wrong email or password.','auth/user-not-found':'Wrong email or password.',
    'auth/email-already-in-use':'That email already has an account. Try logging in.','auth/weak-password':'Use a password with at least 8 characters.',
    'auth/invalid-email':'That email address does not look right.','auth/network-request-failed':'No connection. Check your data or Wi-Fi and try again.',
    'auth/too-many-requests':'Too many tries. Wait a minute and try again.','auth/operation-not-allowed':'That sign-in method is not turned on in Firebase yet.',
    'auth/popup-blocked':'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
    'auth/popup-closed-by-user':'The Google window was closed before signing in.',
    'auth/cancelled-popup-request':'Google sign-in was cancelled. Tap the button to try again.',
    'auth/account-exists-with-different-credential':'That email already has an account with a password. Log in with your email and password.',
    'auth/unauthorized-domain':'This website address is not authorised in Firebase yet.'};
  return m[code]||'Something went wrong ('+(code||'unknown')+'). Try again.';
}
var menu=$('menu'),mbtn=$('menu-btn');
function closeMenu(){menu.classList.remove('open');mbtn.setAttribute('aria-expanded','false')}
mbtn.addEventListener('click',function(){var o=menu.classList.toggle('open');mbtn.setAttribute('aria-expanded',o)});
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu()});
document.addEventListener('click',function(e){if(!menu.contains(e.target)&&e.target!==mbtn)closeMenu()});

var PUB=new URLSearchParams(location.search).get('u'),PUBUID=PUB,authReady=false,loggedIn=false;
setTimeout(function(){if(!authReady){authReady=true;route()}},6000);
function route(){
  if(PUB){document.body.classList.add('pubmode');document.querySelectorAll('.view').forEach(function(el){el.classList.toggle('active',el.id==='v-public')});return}
  var h=location.hash.slice(1),v=views.indexOf(h)>-1?h:'home';
  if(h==='privacy'||h==='terms'||h==='guide'||h.indexOf('guide-')===0){var infoView=h==='privacy'?'v-privacy':(h==='terms'?'v-terms':'v-guide');document.querySelectorAll('.view').forEach(function(el){el.classList.toggle('active',el.id===infoView)});closeMenu();if(h.indexOf('guide-')===0){var section=$(h);if(section)section.scrollIntoView()}else window.scrollTo(0,0);return}
  if(v!=='home'&&!loggedIn){
    document.querySelectorAll('.view').forEach(function(el){el.classList.toggle('active',el.id==='v-gate')});
    $('gate-msg').textContent=authReady?'This page is private. Log in to continue.':'Checking your login...';
    $('gate-login').hidden=!authReady;closeMenu();window.scrollTo(0,0);return;
  }
  document.querySelectorAll('.view').forEach(function(el){el.classList.toggle('active',el.id==='v-'+v)});
  if(v==='cv'||v==='diary')loadAllFonts();
  if(v==='link-in-bio')drawBioPreview();
  menu.querySelectorAll('a').forEach(function(a){a.removeAttribute('aria-current');if(a.getAttribute('href')==='#'+h)a.setAttribute('aria-current','page')});
  closeMenu();
  if(v==='home'&&h&&h!=='top'&&h!=='login'){var t=$(h);if(t)t.scrollIntoView()}else{window.scrollTo(0,0)}
  if(v==='dashboard')dash();
}
addEventListener('hashchange',route);

function fmt(iso){try{return new Date(iso).toLocaleString('en-ZA',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}catch(e){return iso}}
function item(main,sub,actions){
  var d=document.createElement('div');d.className='item';
  var l=document.createElement('div'),b=document.createElement('b');b.textContent=main;l.appendChild(b);
  var sm=document.createElement('small');sm.textContent=sub;l.appendChild(sm);d.appendChild(l);
  var g=document.createElement('div');
  actions.forEach(function(a){var x=document.createElement('button');x.type='button';x.textContent=a[0];x.addEventListener('click',a[1]);g.appendChild(x);g.appendChild(document.createTextNode(' '))});
  d.appendChild(g);return d;
}
function empty(box,t){var e=document.createElement('p');e.className='empty';e.textContent=t;box.appendChild(e)}

/* Fonts the CV Builder and Diary let people choose. Google fonts load only when those screens open. */
var FONTS={
  inter:{n:'Inter',css:'"Inter","Segoe UI",Arial,sans-serif',g:'Inter:wght@400;500;600;700'},
  lato:{n:'Lato',css:'"Lato","Segoe UI",Arial,sans-serif',g:'Lato:wght@400;700'},
  opensans:{n:'Open Sans',css:'"Open Sans","Segoe UI",Arial,sans-serif',g:'Open+Sans:wght@400;600;700'},
  poppins:{n:'Poppins',css:'"Poppins","Segoe UI",Arial,sans-serif',g:'Poppins:wght@400;500;600'},
  montserrat:{n:'Montserrat',css:'"Montserrat","Segoe UI",Arial,sans-serif',g:'Montserrat:wght@400;500;600;700'},
  raleway:{n:'Raleway',css:'"Raleway","Segoe UI",Arial,sans-serif',g:'Raleway:wght@400;500;600;700'},
  merriweather:{n:'Merriweather',css:'"Merriweather",Georgia,serif',g:'Merriweather:wght@400;700'},
  lora:{n:'Lora',css:'"Lora",Georgia,serif',g:'Lora:wght@400;600;700'},
  playfair:{n:'Playfair Display',css:'"Playfair Display",Georgia,serif',g:'Playfair+Display:wght@500;700'},
  caveat:{n:'Caveat (handwriting)',css:'"Caveat","Comic Sans MS",cursive',g:'Caveat:wght@400;600'},
  georgia:{n:'Georgia',css:'Georgia,"Times New Roman",serif'},
  arial:{n:'Arial',css:'Arial,Helvetica,sans-serif'},
  courier:{n:'Courier (typewriter)',css:'"Courier New",Courier,monospace'}
};
var fontsLoaded={};
function fontCss(id){return (FONTS[id]||FONTS.inter).css}
function loadFonts(ids){
  var need=ids.filter(function(id,i){return FONTS[id]&&FONTS[id].g&&!fontsLoaded[id]&&ids.indexOf(id)===i});
  if(!need.length)return;
  need.forEach(function(id){fontsLoaded[id]=1});
  var l=document.createElement('link');l.rel='stylesheet';
  l.href='https://fonts.googleapis.com/css2?'+need.map(function(id){return 'family='+FONTS[id].g}).join('&')+'&display=swap';
  document.head.appendChild(l);
}
function loadAllFonts(){loadFonts(Object.keys(FONTS))}

/* Colour contrast (WCAG), used to warn when text is hard to read */
function lum(hex){
  var n=parseInt(hex.slice(1),16),c=[n>>16&255,n>>8&255,n&255].map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});
  return .2126*c[0]+.7152*c[1]+.0722*c[2];
}
function contrast(a,b){var x=lum(a),y=lum(b),hi=Math.max(x,y),lo=Math.min(x,y);return (hi+.05)/(lo+.05)}
