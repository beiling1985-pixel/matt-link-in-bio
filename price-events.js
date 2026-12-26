// Optional, first-party counts only. It learns that the price tool was used, never what was entered.
(() => {
  const allowed = ['facebook','instagram','facebook-reel','instagram-reel','text','email','linkedin','youtube','newsletter','tiktok','tiktok-bio','google','bing','chatgpt.com','partner'];
  const raw = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
  const source = allowed.includes(raw) ? raw : 'direct';
  const code=document.body.dataset.creative;
  let checked = false;
  function record() {
    try {
      if (navigator.globalPrivacyControl || navigator.webdriver || navigator.doNotTrack==='1' ||
          window.doNotTrack==='1' || navigator.msDoNotTrack==='1' || !crypto.randomUUID ||
          localStorage.getItem('beiling:site-analytics:v1')!=='allow') return;
      const k='ba:sample:'+new Date().toISOString().slice(0,10);
      let id=sessionStorage.getItem(k);
      if (id==='counted')return;
      if (!id) {id=crypto.randomUUID();sessionStorage.setItem(k,id);}
      const send=source=>fetch('https://icl-agent-api.onrender.com/v1/public/price-check',{
        method:'POST', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true,
        redirect:'error', cache:'no-store', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({source,id,...(code?{code}:{})})
      }).then(r=>{
        if(r.status===204)sessionStorage.setItem(k,'counted');
        // Until the counting service knows a newer label, count it the way it was counted before.
        else if(r.status===400&&source.startsWith('tiktok'))return send('direct');
      }).catch(()=>{});
      send(source);
    }catch{ /* A private browser must still be able to use the tool. */ }
  }
  document.addEventListener('price-used',()=>{checked=true; record();},{once:true});
  // Allow a choice made while the prices are still on screen.
  document.addEventListener('click',e=>{
    if(checked&&e.target.closest('[data-pref="allow"]'))setTimeout(record,0);
  });
})();
