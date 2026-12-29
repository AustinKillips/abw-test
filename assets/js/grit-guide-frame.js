(function(){
 const frame=document.getElementById('grit-guide');
 if(!frame)return;
 const welcome=new URL(frame.dataset.welcome, document.baseURI).pathname;
 const guide=new URL('../assets/grit-guide/index.html', document.baseURI).pathname;
 function syncFromParent(){
  const hash=location.hash==='#main'?'':location.hash;
  const path=hash?guide:welcome;
  const view=frame.contentWindow;
  if(!hash)frame.style.height='calc(100svh - '+frame.offsetTop+'px)';
  if(!frame.hasAttribute('src')){
   frame.src=path+hash;
   return;
  }
  if(view.location.pathname!==path || view.location.hash!==hash){
   view.location.replace(path+hash);
  }
 }
 window.addEventListener('hashchange',syncFromParent);
 let initializedDocument;
 function initialize(){
  const view=frame.contentWindow;
  const doc=frame.contentDocument;
  const paper=doc && doc.querySelector('.paper');
  if(!paper || initializedDocument===doc)return;
  if(paper.classList.contains('welcome'))return;
  initializedDocument=doc;
  function resize(){
   const height=Math.ceil(paper.getBoundingClientRect().height+48);
   if(frame.style.height!==height+'px')frame.style.height=height+'px';
  }
  new ResizeObserver(resize).observe(paper);
  doc.fonts.ready.then(resize);
  view.addEventListener('hashchange',function(){
   if(view.location.hash==='#content')return;
   history.replaceState(null,'',location.pathname+location.search+view.location.hash);
   resize();
  });
  resize();
 }
 frame.addEventListener('load',initialize);
 syncFromParent();
})();
