/* loader.js: loads each screen from views/*.html, then the app scripts in order. */
(function(){
  var VIEWS=['home','dashboard','calendar','media','link-in-bio','influencers','diary','cv','guide','privacy','gate','profile','public'];
  var SCRIPTS=['core','planner','auth','profile','theme','social','hooks','cv-builder'];
  var main=document.getElementById('top');

  function load(src,isModule){
    return new Promise(function(ok,fail){
      var s=document.createElement('script');
      if(isModule)s.type='module';
      s.src=src;s.onload=ok;
      s.onerror=function(){fail(new Error('Could not load '+src))};
      document.body.appendChild(s);
    });
  }
  function fetchView(n){
    return fetch('views/'+n+'.html').then(function(r){
      if(!r.ok)throw new Error('views/'+n+'.html ('+r.status+')');
      return r.text();
    });
  }
  function showError(e){
    main.innerHTML='';
    var p=document.createElement('div');p.className='page';
    var h=document.createElement('h2');h.className='title';h.textContent='Could not load My Self';
    var m=document.createElement('p');m.className='lead';m.textContent=(e&&e.message||'Something went wrong')+'. Check your connection and refresh the page.';
    p.appendChild(h);p.appendChild(m);main.appendChild(p);
  }

  Promise.all(VIEWS.map(fetchView))
    .then(function(parts){main.innerHTML=parts.join('\n')})
    .then(function(){return SCRIPTS.reduce(function(p,n){return p.then(function(){return load('js/'+n+'.js')})},Promise.resolve())})
    .then(function(){load('js/firebase.js',true).catch(function(){})})
    .catch(showError);
})();
