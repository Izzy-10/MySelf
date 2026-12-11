/* auth.js: Login, sign up, Google sign-in and password reset dialog. */
/* Login / Sign up */
var dlg=$('auth'),mode='login';
function setMode(m){
  mode=m;var login=m==='login';
  $('auth-title').textContent=login?'Log in':'Sign up';
  $('auth-submit').textContent=login?'Log in':'Create account';
  $('auth-switch').textContent=login?'Create an account':'I already have an account';
  $('a-pass').autocomplete=login?'current-password':'new-password';$('auth-msg').textContent='';$('auth-forgot').hidden=!login;
}
function openAuth(m){setMode(m||'login');if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','')}
function authClick(){
  var c=cloud();
  if(c){if(confirm('Log out? Your calendar and diary stay safe in your account and come back when you log in.'))c.logout();return}
  openAuth('login');
}
$('open-auth').addEventListener('click',authClick);
$('gate-login').addEventListener('click',function(){openAuth('login')});
$('cta-signup').addEventListener('click',function(){var c=cloud();if(c)location.hash='profile';else openAuth('signup')});
$('menu-auth').addEventListener('click',function(e){e.preventDefault();closeMenu();authClick()});
$('auth-switch').addEventListener('click',function(){setMode(mode==='login'?'signup':'login')});
$('auth-close').addEventListener('click',function(){dlg.close()});
$('auth-form').addEventListener('submit',function(e){
  e.preventDefault();var c=window.MySelfCloud,msg=$('auth-msg'),btn=$('auth-submit');
  if(!c||!c.enabled){msg.textContent='Cloud accounts are not connected yet. Nothing was sent.';return}
  btn.disabled=true;msg.textContent='Please wait...';
  c[mode==='login'?'login':'signup']($('a-email').value.trim(),$('a-pass').value)
    .then(function(){msg.textContent='';$('auth-form').reset();dlg.close()})
    .catch(function(err){msg.textContent=authMsg(err&&err.code)})
    .then(function(){btn.disabled=false});
});
$('auth-google').addEventListener('click',function(){
  var c=window.MySelfCloud,msg=$('auth-msg'),btn=this;
  if(!c||!c.enabled){msg.textContent='Cloud accounts are not connected yet. Nothing was sent.';return}
  btn.disabled=true;msg.textContent='Opening Google...';
  c.google().then(function(){msg.textContent='';dlg.close()})
    .catch(function(err){msg.textContent=authMsg(err&&err.code)})
    .then(function(){btn.disabled=false});
});
$('auth-forgot').addEventListener('click',function(){
  var c=window.MySelfCloud,em=$('a-email').value.trim(),msg=$('auth-msg');
  if(!c||!c.enabled){msg.textContent='Cloud accounts are not connected yet.';return}
  if(!em){msg.textContent='Type your email above first, then tap Forgot password.';return}
  c.reset(em).then(function(){msg.textContent='If that email has an account, a reset link is on its way.'}).catch(function(err){msg.textContent=authMsg(err&&err.code)});
});
