'use strict';
(()=>{
 const choice=$$('[data-mode]'), parts=$$('.parts button');
 const entry=$('#house-amount'), age=$('#sample-age'), fmt=n=>n.toLocaleString('en-US');
 const settings={
  pay:{value:1600,index:1,label:'Monthly mortgage payment', question:'How many years of payments?',labels:['1 year','2 years','3 years']},
  loan:{value:200000,index:0,label:'Mortgage balance', question:'What share of the balance?',labels:['50%','75%','100%']}
 };
 let mode='pay', touched=false;
 try {
   const previous=JSON.parse(sessionStorage.getItem('loanGoal'));
   sessionStorage.removeItem('loanGoal');
   if(previous && location.hash==='#compare' && Date.now()-previous[1]<60000 && previous[0]>0 && previous[0]<=1000000){
    mode='loan'; settings.loan.value=previous[0];settings.loan.index=2;touched=true;
   }
 } catch{}
 function update(){
  const payment=mode==='pay', {value,index}=settings[mode], months=[12,24,36][index], share=[50,75,100][index];
  const goal=payment ? months*value : Math.round(value*share/100);
  const p={age:+age.value,health:'good',tobacco:'N',sex:'',years:20,payment:settings.pay.value,owed:settings.loan.value};
  const current=new Date() < new Date(PRICE.RATES.until+'T00:00:00Z');
  const prices=PRICE.quote(p);
  const example=payment ? prices.pay[index] : prices.loan.find(item=>item.share===share);
  const ok=current && goal>= (payment?5000:25000) && goal<= (payment?PRICE.lifeLimit(p.age,p.health):1000000) && example && (payment?example.full:true);
  parts.forEach((b,i)=>pressed(b,i===index));
  $('#house-goal').textContent=goal?money(goal):'—';
  $('#math').textContent=!goal?'Enter an amount to see your coverage goal.':payment?money(value)+' a month for '+months+' months.':share+'% of a '+money(value)+' balance.';
  $('#cost-label').textContent=ok?'Estimated monthly cost':'Monthly cost';
  $('#premium').textContent=ok?example.range.map(money).join('–'):'Ask Matt';
  $('#type').textContent=!goal?'Choose a payment or loan balance to begin.': !ok ?
   'This example falls outside the available price ranges. Matt can check options with you.' :
   (payment?'Whole life':'20-year term life')+' example for '+money(example.cover)+' at age '+age.value+'.';
  mortgageTopic=touched&&goal?'Mortgage protection · '+money(goal)+' goal':'Mortgage protection';
 }
 function render(){
  const active=settings[mode];
  choice.forEach(b=>pressed(b,b.dataset.mode===mode));
  $('#house-label').textContent=active.label;
  $('#period').textContent=active.question;
  parts.forEach((b,i)=>b.textContent=active.labels[i]);
  entry.value=active.value?fmt(active.value):'';
  update();
 }
 choice.forEach(b=>b.onclick=()=>{mode=b.dataset.mode;touched=true;render()});
 parts.forEach((b,i)=>b.onclick=()=>{settings[mode].index=i;touched=true;update()});
 entry.onfocus=()=>{entry.value=settings[mode].value||'';entry.select()};
 entry.oninput=()=>{
  entry.value=entry.value.replace(/\D/g,'').slice(0,mode==='pay'?5:8);
  settings[mode].value=Number(entry.value)||0;
  touched=true;update();
 };
 entry.onblur=()=>{entry.value=settings[mode].value?fmt(settings[mode].value):''};
 age.onchange=()=>{touched=true;update()};
 $$('[data-book=homeowner]').forEach(b=>b.addEventListener('click',()=>{
   if(b.closest('#compare')||b.closest('#matt')){touched=true;update()}
 },true));
 render();
})();
