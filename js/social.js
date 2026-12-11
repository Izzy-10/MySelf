/* social.js: Social links and the Share button on a public profile. */
/* Social links */
var SOC=[['instagram','Instagram'],['tiktok','TikTok'],['facebook','Facebook'],['x','X'],['linkedin','LinkedIn'],['youtube','YouTube'],['github','GitHub'],['whatsapp','WhatsApp'],['snapchat','Snapchat'],['pinterest','Pinterest'],['threads','Threads'],['telegram','Telegram'],['website','Website']],SOCN={};
SOC.forEach(function(x){SOCN[x[0]]=x[1];var o=document.createElement('option');o.value=x[0];o.textContent=x[1];$('so-plat').appendChild(o)});
function socIcon(k){
  if(k==='website'||!SOCN[k]){
    var d=el('span',null,'sico');
    d.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>';
    return d;
  }
  var i=new Image();i.className='sico';i.alt='';i.src='https://cdn.jsdelivr.net/npm/simple-icons@11.14.0/icons/'+k+'.svg';
  i.addEventListener('error',function(){i.style.visibility='hidden'});return i;
}
function socEl(x,withName){
  var h=safeUrl(x&&x.url);if(!h)return null;
  var name=SOCN[x.p]||'Website',a=el('a',null,withName?'so':'');
  a.href=h;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',name);a.appendChild(socIcon(x.p));
  if(withName)a.appendChild(el('span',name));return a;
}
function drawSoc(){
  var box=$('so-list');box.innerHTML='';
  if(!soc.length)empty(box,'No social links yet.');
  soc.forEach(function(x,i){box.appendChild(item(SOCN[x.p]||'Website',x.url,[['Remove',function(){soc.splice(i,1);dirty=true;drawSoc()}]]))});
}
$('so-add').addEventListener('click',function(){
  var u=$('so-url').value.trim(),st=$('pf-status');
  if(!safeUrl(u)){st.textContent='Paste a link that starts with https:// for the platform you chose.';return}
  if(soc.length>=10){st.textContent='You can add up to 10 social links.';return}
  soc.push({p:$('so-plat').value,url:safeUrl(u).slice(0,300)});$('so-url').value='';st.textContent='';dirty=true;drawSoc();
});
$('pf-share').addEventListener('click',function(){
  var d={title:document.title,url:location.href};
  if(navigator.share)navigator.share(d).catch(function(){});
  else if(navigator.clipboard)navigator.clipboard.writeText(location.href).then(function(){$('pf-share').textContent='Link copied'});
});
