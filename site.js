/* Lux Study Agency, v2 : menu mobile et apparitions au défilement. Partagé par toutes les pages. */
(function(){
  var d=document,body=d.body,btn=d.getElementById('menu'),nav=d.getElementById('nav');

  /* Menu mobile */
  function setMenu(open){
    if(!body)return;
    body.classList.toggle('menu-open',open);
    if(btn){
      btn.setAttribute('aria-expanded',open?'true':'false');
      btn.setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu');
    }
  }
  if(btn){
    btn.addEventListener('click',function(){setMenu(!body.classList.contains('menu-open'))});
  }
  if(nav){
    nav.addEventListener('click',function(e){
      if(e.target&&e.target.closest&&e.target.closest('a'))setMenu(false);
    });
  }
  d.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&body&&body.classList.contains('menu-open')){
      setMenu(false);
      if(btn)btn.focus();
    }
  });

  /* Apparitions : une seule fois */
  var els=d.querySelectorAll('[data-reveal]');
  if(!els.length)return;
  if(!('IntersectionObserver' in window)){
    for(var i=0;i<els.length;i++)els[i].classList.add('in');
    return;
  }
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}
    });
  },{threshold:.08,rootMargin:'0px 0px -8% 0px'});
  for(var j=0;j<els.length;j++)io.observe(els[j]);
})();
