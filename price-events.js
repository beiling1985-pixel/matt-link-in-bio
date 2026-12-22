// Optional, first-party counts only. The price frame never exports its inputs.
(() => {
  const frame = document.querySelector('#examples');
  const allowed = ['facebook','instagram','facebook-reel','instagram-reel','text','email','linkedin','youtube','newsletter','google','bing','chatgpt.com','partner'];
  const raw = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
  const source = allowed.includes(raw) ? raw : 'direct';
  const code=document.body.dataset.creative;
  const direct = document.querySelector('.ba-pricetop');
  if (direct && source !== 'direct') direct.search = '?utm_source='+source+(code?'&utm_content='+code:'');
  let checked = false;
  function record() {
    try {
      if (navigator.globalPrivacyControl || navigator.webdriver || !crypto.randomUUID ||
          localStorage.getItem('beiling:site-analytics:v1')!=='allow') return;
      const k='ba:sample:'+new Date().toISOString().slice(0,10);
      let id=sessionStorage.getItem(k);
      if (id==='counted')return;
      if (!id) {id=crypto.randomUUID();sessionStorage.setItem(k,id);}
      fetch('https://icl-agent-api.onrender.com/v1/public/price-check',{
        method:'POST', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true,
        redirect:'error', cache:'no-store', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({source,id,...(code?{code}:{})})
      }).then(r=>{if(r.status===204)sessionStorage.setItem(k,'counted')}).catch(()=>{});
    }catch{ /* A private browser must still be able to use the tool. */ }
  }
  addEventListener('message',e=>{
    const widget = document.querySelector('.ba-example iframe');
    const inline = frame && e.source===frame.contentWindow;
    if (e.origin!=='null'||(!inline&&!(widget&&e.source===widget.contentWindow)))return;
    if(inline&&e.data?.kind==='ba-size'&&Number.isInteger(e.data.height))
      frame.style.height=Math.max(150,Math.min(800,e.data.height))+'px';
    if(e.data?.kind==='ba-example-shown') {checked=true; record();}
  });
  // Allow a choice made while the sample is still on screen.
  document.addEventListener('click',e=>{
    if(checked&&e.target.closest('[data-pref="allow"]'))setTimeout(record,0);
  });
})();
