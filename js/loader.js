/* loader.js: loads each screen from views/*.html, then the app scripts in order. */
(function(){
  var VIEWS=['home','dashboard','calendar','media','link-in-bio','influencers','diary','cv','guide','privacy','terms','gate','profile','public'];
  var SCRIPTS=['core','planner','diary','auth','profile','theme','pagedesign','social','hooks','cv-render','cv-builder'];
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
    }).then(function(t){return {n:n,t:t}},function(e){return {n:n,e:e}});
  }
  function showError(e){
    main.innerHTML='';
    var p=document.createElement('div');p.className='page';
    var h=document.createElement('h2');h.className='title';h.textContent='Could not load My Self';
    var m=document.createElement('p');m.className='lead';
    m.textContent=e&&e.missing
      ?'These screen files were not found: '+e.missing.join(', ')+'. Add them to the views folder, then refresh the page.'
      :(e&&e.message||'Something went wrong')+'. Check your connection and refresh the page.';
    p.appendChild(h);p.appendChild(m);main.appendChild(p);
  }

  Promise.all(VIEWS.map(fetchView))
    .then(function(res){
      var bad=res.filter(function(x){return x.e});
      if(bad.length){var err=new Error('Missing screens');err.missing=bad.map(function(x){return x.e.message});throw err}
      main.innerHTML=res.map(function(x){return x.t}).join('\n');
    })
    .then(function(){return SCRIPTS.reduce(function(p,n){return p.then(function(){return load('js/'+n+'.js')})},Promise.resolve())})
    .then(function(){load('js/firebase.js',true).catch(function(){})})
    .catch(showError);
})();
