(function(){
  const fields = [
    'name','title','email','phone','location','summary',
    'experience','education','skills','references'
  ];

  const get = id => document.getElementById(id);
  const STORE = 'myself.cv';

  function read(){
    try{return JSON.parse(localStorage.getItem(STORE)) || {}}
    catch(e){return {}}
  }

  function refresh(){
    const cv = read();
    fields.forEach(name=>{
      const input=get('cv-'+name);
      if(input && cv[name] !== undefined) input.value=cv[name];
    });
    get('cv-public').checked=!!cv.public;
    updatePreview();
  }

  function updatePreview(){
    get('cv-preview-name').textContent=get('cv-name').value.trim() || 'Your Name';
    get('cv-preview-title').textContent=get('cv-title').value.trim();
    get('cv-preview-contact').textContent=[
      get('cv-location').value.trim(),
      get('cv-email').value.trim(),
      get('cv-phone').value.trim()
    ].filter(Boolean).join('  •  ');
    fields.forEach(name=>{
      if(name==='name'||name==='title'||name==='email'||name==='phone'||name==='location')return;
      get('cv-preview-'+name).textContent=get('cv-'+name).value.trim();
    });
  }

  document.addEventListener('input',e=>{
    if(e.target.closest('#cv-form')) updatePreview();
  });

  get('cv-form').addEventListener('submit',async function(e){
    e.prevent(){
      const cv={public:get('cv-public').checked};
      fields.forEach(name=>cv[name]=get('cv-'+name).value.trim());
      localStorage.setItem(STORE,JSON.stringify(cv));

      const cloud=window.MySelfCloud;
      if(cloud && cloud.user && cloud.getProfile && cloud.saveProfile){
        try{
          const existing=await cloud.getProfile(cloud.user.uid)||{};
          await cloud.saveProfile({...existing,cv,cvPublic:cv.public});
          get('cv-status').textContent='CV saved privately to your account.';
          if(cv.public)get('cv-status').textContent='CV saved and will appear on your public page.';
        }catch(error){
          get('cv-status').textContent='CV saved on this device, but cloud saving failed.';
        }
      }else{
        get('cv-status').textContent='CV saved on this device.';
      }
    }
  });

  get('cv-print').addEventListener('click',()=>window.print());

  refresh();
})();
```