/* pagedesign.js: Customize your public page (on the page itself). Fonts, size, colours, photo and button shape, layout and sections.
   The middle of the page always stays white. */
var PD_SECTIONS=[['bio','About me','pb-bio-s'],['edu','Education','pb-edu-s'],['cv','CV','pb-cv-s'],['end','Endorsements','pb-end-s'],['msg','Contact me','pb-msg-s']];
var PD_SIZES={s:'.86rem',m:'.94rem',l:'1.08rem'};
var PD_AVATARS={circle:'50%',rounded:'22%',square:'8%'};
var PD_BTN={pill:'999px',rounded:'12px',square:'4px'};
var PD_DEFAULT={font:'',hfont:'',size:'m',avatar:'circle',btn:'pill',fill:'solid',align:'center',accent:'',order:['bio','edu','cv','end','msg'],hide:{}};
var PD_LOOKS=[
  ['Classic',{theme:'blue',font:'',hfont:'',size:'m',avatar:'circle',btn:'pill',fill:'solid',align:'center'}],
  ['Professional',{theme:'black',font:'lato',hfont:'merriweather',size:'m',avatar:'rounded',btn:'rounded',fill:'solid',align:'left'}],
  ['Creative',{theme:'red',font:'poppins',hfont:'poppins',size:'m',avatar:'circle',btn:'pill',fill:'solid',align:'center'}],
  ['Soft',{theme:'green',font:'lora',hfont:'playfair',size:'l',avatar:'circle',btn:'rounded',fill:'outline',align:'center'}],
  ['Sharp',{theme:'white',font:'inter',hfont:'montserrat',size:'s',avatar:'square',btn:'square',fill:'outline',align:'left'}]
];
var pdCur=pdClean(null),pdBuilt=false,pdTimer=0;

/* Makes any saved design safe, so a bad value can never break a page */
function pdClean(raw){
  raw=raw&&typeof raw==='object'?raw:{};var d=JSON.parse(JSON.stringify(PD_DEFAULT));
  d.font=FONTS[raw.font]?raw.font:'';d.hfont=FONTS[raw.hfont]?raw.hfont:'';
  d.size=PD_SIZES[raw.size]?raw.size:'m';d.avatar=PD_AVATARS[raw.avatar]?raw.avatar:'circle';d.btn=PD_BTN[raw.btn]?raw.btn:'pill';
  d.fill=raw.fill==='outline'?'outline':'solid';d.align=raw.align==='left'?'left':'center';
  d.accent=typeof raw.accent==='string'&&/^#[0-9a-f]{6}$/i.test(raw.accent)?raw.accent:'';
  var keys=PD_SECTIONS.map(function(s){return s[0]}),seen={},order=[];
  (Array.isArray(raw.order)?raw.order:[]).forEach(function(k){if(keys.indexOf(k)>-1&&!seen[k]){seen[k]=1;order.push(k)}});
  keys.forEach(function(k){if(!seen[k])order.push(k)});d.order=order;
  if(raw.hide&&typeof raw.hide==='object')keys.forEach(function(k){if(raw.hide[k]===true)d.hide[k]=true});
  return d;
}
function pdMix(a,b,t){
  var x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),h='';
  [16,8,0].forEach(function(s){var v=Math.round((x>>s&255)*(1-t)+(y>>s&255)*t);h+=('0'+v.toString(16)).slice(-2)});
  return '#'+h;
}
/* Colours for a custom accent: gradient, button, text on the button, and a darker ink that is readable on white */
function pdAccentTheme(){
  if(!pdCur||!pdCur.accent)return null;var a=pdCur.accent,ink=a;
  for(var i=0;i<8&&contrast(ink,'#ffffff')<4.5;i++)ink=pdMix(ink,'#000000',.2);
  return {a:pdMix(a,'#000000',.45),b:pdMix(a,'#ffffff',.2),btn:a,bt:contrast(a,'#ffffff')>=contrast(a,'#111111')?'#ffffff':'#111111',ink:ink};
}

/* Draws the design onto the public page */
function pdApply(d){
  pdCur=d;var c=$('pcard'),s=c.style;
  function set(k,v){if(v)s.setProperty(k,v);else s.removeProperty(k)}
  set('--pd-font',d.font?fontCss(d.font):'');set('--pd-hfont',d.hfont?fontCss(d.hfont):'');
  loadFonts([d.font,d.hfont].filter(Boolean));
  s.setProperty('--pd-size',PD_SIZES[d.size]);s.setProperty('--pd-av',PD_AVATARS[d.avatar]);s.setProperty('--pd-btn',PD_BTN[d.btn]);
  c.classList.toggle('pd-left',d.align==='left');c.classList.toggle('pd-outline',d.fill==='outline');
  applyTheme(pubTheme);
  d.order.forEach(function(k,i){
    var sec=PD_SECTIONS.filter(function(x){return x[0]===k})[0],e=$(sec[2]);
    e.style.order=i;e.classList.toggle('pd-off',!!d.hide[k]);
  });
}

/* ---------- the Customize panel (owner only) ---------- */
function pdSaveSoon(){
  clearTimeout(pdTimer);var st=$('pd-status');if(st)st.textContent='Saving...';
  pdTimer=setTimeout(function(){
    var c=cloud();if(!c){if(st)st.textContent='Log in to save your changes.';return}
    c.saveProfile({theme:pubTheme,design:pdCur}).then(function(){if(st)st.textContent='Saved. Everyone sees your new look.'}).catch(function(){if(st)st.textContent='Could not save. Try again.'});
  },700);
}
function pdChange(){pdApply(pdCur);pdSync();pdSaveSoon()}
function pdSeg(host,label,key,opts){
  var w=pdE('div','pd-f');w.appendChild(pdE('label',null,label));
  var g=pdE('div','cv-seg');g.setAttribute('role','group');g.setAttribute('aria-label',label);
  opts.forEach(function(o){var b=pdE('button',null,o[1]);b.type='button';b.setAttribute('data-k',key);b.setAttribute('data-v',o[0]);
    b.addEventListener('click',function(){pdCur[key]=o[0];pdChange()});g.appendChild(b)});
  w.appendChild(g);host.appendChild(w);
}
function pdE(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function pdSelect(host,label,key){
  var w=pdE('div','pd-f'),id='pd-'+key,l=pdE('label',null,label),s=pdE('select');l.htmlFor=id;s.id=id;
  var o0=pdE('option',null,'My Self default');o0.value='';s.appendChild(o0);
  Object.keys(FONTS).forEach(function(k){var o=pdE('option',null,FONTS[k].n);o.value=k;s.appendChild(o)});
  s.addEventListener('change',function(){pdCur[key]=s.value;pdChange()});w.appendChild(l);w.appendChild(s);host.appendChild(w);
}
function pdBuild(){
  var host=$('theme-pop');host.innerHTML='';pdBuilt=true;
  var top=pdE('div','pd-top');top.appendChild(pdE('b',null,'Customize your page'));
  var done=pdE('button','linkbtn','Done');done.type='button';done.style.marginTop='0';done.addEventListener('click',function(){host.hidden=true;$('theme-btn').setAttribute('aria-expanded','false')});top.appendChild(done);host.appendChild(top);
  host.appendChild(pdE('p','note','Changes show on your page straight away and save for you. The white middle stays white.'));

  host.appendChild(pdE('h4','pd-h','Suggested looks'));
  var chips=pdE('div','cv-chips');
  PD_LOOKS.forEach(function(l){var b=pdE('button','cv-chip',l[0]);b.type='button';b.addEventListener('click',function(){
    pubTheme=l[1].theme;var keep={order:pdCur.order,hide:pdCur.hide};pdCur=pdClean(Object.assign({},l[1],keep));pdChange()});chips.appendChild(b)});
  host.appendChild(chips);

  host.appendChild(pdE('h4','pd-h','Colour'));
  var sw=pdE('div','sw');sw.id='pd-sw';sw.setAttribute('role','group');sw.setAttribute('aria-label','Page colour');
  Object.keys(THEMES).forEach(function(k){var t=THEMES[k],b=pdE('button');b.type='button';b.title=t.n;b.setAttribute('data-theme',k);b.setAttribute('aria-label',t.n+' page colour');
    b.style.background='linear-gradient('+t.a+','+t.b+')';b.addEventListener('click',function(){pubTheme=k;pdCur.accent='';pdChange()});sw.appendChild(b)});
  host.appendChild(sw);
  var cw=pdE('div','pd-f'),cl=pdE('label',null,'Or any colour'),ci=pdE('input');cl.htmlFor='pd-accent';ci.id='pd-accent';ci.type='color';
  ci.addEventListener('input',function(){pdCur.accent=ci.value;pdChange()});cw.appendChild(cl);cw.appendChild(ci);host.appendChild(cw);

  host.appendChild(pdE('h4','pd-h','Text'));
  pdSelect(host,'Headings font','hfont');pdSelect(host,'Body font','font');
  pdSeg(host,'Text size','size',[['s','Small'],['m','Medium'],['l','Large']]);

  host.appendChild(pdE('h4','pd-h','Shapes'));
  pdSeg(host,'Photo','avatar',[['circle','Circle'],['rounded','Rounded'],['square','Square']]);
  pdSeg(host,'Buttons','btn',[['pill','Pill'],['rounded','Rounded'],['square','Square']]);
  pdSeg(host,'Button style','fill',[['solid','Solid'],['outline','Outline']]);
  pdSeg(host,'Align','align',[['center','Centre'],['left','Left']]);

  host.appendChild(pdE('h4','pd-h','Sections'));
  host.appendChild(pdE('p','note','Show, hide and reorder what visitors see.'));
  var list=pdE('div');list.id='pd-sections';host.appendChild(list);

  var reset=pdE('button','linkbtn','Reset to the default look');reset.type='button';
  reset.addEventListener('click',function(){pubTheme='blue';pdCur=pdClean(null);pdChange()});host.appendChild(reset);
  var st=pdE('p','note');st.id='pd-status';st.setAttribute('role','status');host.appendChild(st);
  pdSync();
}
function pdSync(){
  if(!pdBuilt)return;var d=pdCur,host=$('theme-pop');
  Array.prototype.forEach.call(host.querySelectorAll('.cv-seg button'),function(b){b.setAttribute('aria-pressed',d[b.getAttribute('data-k')]===b.getAttribute('data-v')?'true':'false')});
  Array.prototype.forEach.call($('pd-sw').children,function(b){b.setAttribute('aria-pressed',!d.accent&&b.getAttribute('data-theme')===pubTheme?'true':'false')});
  $('pd-font').value=d.font;$('pd-hfont').value=d.hfont;
  var t=THEMES[pubTheme]||THEMES.blue;$('pd-accent').value=d.accent||t.btn;
  var list=$('pd-sections');list.innerHTML='';
  d.order.forEach(function(k,i){
    var sec=PD_SECTIONS.filter(function(x){return x[0]===k})[0],row=pdE('div','pd-row'),lab=pdE('label','cv-check'),cb=pdE('input');
    cb.type='checkbox';cb.checked=!d.hide[k];cb.addEventListener('change',function(){if(cb.checked)delete d.hide[k];else d.hide[k]=true;pdChange()});
    lab.appendChild(cb);lab.appendChild(document.createTextNode(' '+sec[1]));row.appendChild(lab);
    function mv(j){return function(){if(j<0||j>=d.order.length)return;var o=d.order;var x=o[i];o[i]=o[j];o[j]=x;pdChange()}}
    var up=pdE('button','linkbtn','Up'),dn=pdE('button','linkbtn','Down');up.type=dn.type='button';up.style.marginTop=dn.style.marginTop='0';
    up.setAttribute('aria-label','Move '+sec[1]+' up');dn.setAttribute('aria-label','Move '+sec[1]+' down');
    up.addEventListener('click',mv(i-1));dn.addEventListener('click',mv(i+1));row.appendChild(up);row.appendChild(dn);list.appendChild(row);
  });
}
