/* theme.js: Page colors from the South African flag. */
/* Page colors: the six colors of the South African flag */
var THEMES={
  red:{n:'Red',a:'#A8271F',b:'#E8584D',btn:'#C8332A',bt:'#fff',ink:'#B3261E'},
  green:{n:'Green',a:'#00573A',b:'#17A06B',btn:'#007749',bt:'#fff',ink:'#00573A'},
  yellow:{n:'Gold',a:'#D99A00',b:'#FFD35C',btn:'#FFB81C',bt:'#1A1307',ink:'#8A6410'},
  blue:{n:'Blue',a:'#000C5E',b:'#2E43D1',btn:'#001489',bt:'#fff',ink:'#001489'},
  black:{n:'Black',a:'#000000',b:'#3A3A3A',btn:'#111111',bt:'#fff',ink:'#111111'},
  white:{n:'White',a:'#E6E6E6',b:'#FFFFFF',btn:'#111111',bt:'#fff',ink:'#111111'}
};
function swatches(box,cur,onPick){
  box.innerHTML='';
  Object.keys(THEMES).forEach(function(k){
    var t=THEMES[k],b=document.createElement('button');b.type='button';b.title=t.n;
    b.setAttribute('aria-label',t.n+' page color');b.setAttribute('aria-pressed',k===cur?'true':'false');
    b.style.background='linear-gradient('+t.a+','+t.b+')';b.addEventListener('click',function(){onPick(k)});box.appendChild(b);
  });
}
function drawEditSw(){swatches($('sw-edit'),theme,function(k){theme=k;dirty=true;drawEditSw()})}
function applyTheme(k){
  var t=THEMES[k]||THEMES.blue,b=document.body.style,c=$('pcard').style;
  b.setProperty('--t1',t.a);b.setProperty('--t2',t.b);
  c.setProperty('--tb',t.btn);c.setProperty('--tt',t.bt);c.setProperty('--gold-ink',t.ink);
}
function drawPubSw(){
  swatches($('sw-pub'),pubTheme,function(k){
    pubTheme=k;applyTheme(k);drawPubSw();
    var c=cloud();if(c&&c.setTheme)c.setTheme(k).catch(function(){$('theme-btn').lastChild.textContent='Could not save'});
  });
}
function updateThemeBtn(){
  var c=cloud(),btn=$('theme-btn');
  btn.hidden=!(PUB&&c&&c.user.uid===PUBUID);if(btn.hidden)$('theme-pop').hidden=true;
}
$('theme-btn').addEventListener('click',function(){var o=$('theme-pop').hidden;$('theme-pop').hidden=!o;this.setAttribute('aria-expanded',o?'true':'false')});
drawEditSw();
