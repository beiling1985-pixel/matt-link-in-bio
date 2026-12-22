(() => {
'use strict';
const byId = id => document.getElementById(id);
const region = byId('region'), go = byId('go');
function refresh(){
 const item=region.selectedOptions[0];
 go.hidden=!item?.dataset.url;
 if(go.hidden){go.removeAttribute('href');byId('info').textContent='';return}
 go.href=item.dataset.url;
 go.textContent='Open '+item.textContent+' lookup';
 byId('info').textContent=region.value==='OH'?'Enter 20440165 in National Producer # and complete Ohio’s security check. Select View Agent Profile next to the matching name.':
 'The lookup opens in a new tab. If asked, select '+item.textContent+' again. Some directories require a security check.';
}
const preset=new URLSearchParams(location.search).get('state');
if(preset && Array.from(region.options).some(o=>o.value===preset))region.value=preset;
region.addEventListener('change',refresh);
byId('chooser').hidden=false;
refresh();
const copy=byId('copy');
copy.hidden=false;
copy.addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(byId('npn').textContent);copy.textContent='Copied'}
 catch{const r=document.createRange();r.selectNodeContents(byId('npn'));const s=getSelection();s.removeAllRanges();s.addRange(r);copy.textContent='Use Copy'}
});
})();
