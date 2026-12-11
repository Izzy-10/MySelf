/* Share button in the site footer. */
document.getElementById('share').addEventListener('click',async()=>{
  const data={title:'My Self',text:'Plan, post and grow from one dashboard.',url:location.href};
  try{
    if(navigator.share){await navigator.share(data);}
    else{await navigator.clipboard.writeText(location.href);alert('Link copied');}
  }catch(e){}
});
