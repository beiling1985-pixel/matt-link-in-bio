'use strict';
(()=>{
 const calc=$('[data-quote]');
 if(calc){
  const goal=calc.dataset.quote, income=goal==='income', age=$('#sample-age'), field=$('#need'), carried=$('#carried');
  const choices=$$('[data-amount]'), bills=$$('[data-bill]'), digits=()=>Number(field.value.replace(/\D/g,''))||0;
  let amount=+choices[1].dataset.amount, need=digits(), saved=0;
  try {
   const key='plan-'+goal, prev=JSON.parse(sessionStorage.getItem(key));
   sessionStorage.removeItem(key);
   if(prev && location.hash==='#compare' && Date.now()-prev.at<60000 &&
      Number.isInteger(prev.remaining)&&prev.remaining>0&&prev.remaining<=3600000&&prev.value>0&&prev.saved>=0){
    need=prev.value; amount=prev.remaining; saved=prev.saved;
    field.value=need.toLocaleString('en-US');
    if(!choices.some(b=>+b.dataset.amount===amount)){
     carried.hidden=false; carried.textContent='My goal · '+money(amount);
     carried.dataset.amount=amount;choices.push(carried);
    }
    const note=$('.carried-note');
    note.hidden=false;
    note.textContent='Your plan'+(income?' for '+prev.years+(prev.years===1?' year':' years'):'')+' includes '+money(saved)+' already set aside. '+(saved?'That amount counts toward your total.':'');
   }
  }catch{}
  function recalc(){
    const total=amount+saved, difference=total-need;
    const months=need?Math.floor(total/need):0;
    const p={age:+age.value,sex:'',health:'good',tobacco:'N'};
    const valid=new Date()<new Date(PRICE.RATES.until+'T00:00:00Z')&&amount>=(income?25000:5000)&&amount<=(income?1000000:PRICE.lifeLimit(p.age,p.health));
    const range=valid?(income?PRICE.termRange(p,amount,20):PRICE.lifeRange(p,amount)):null;
    const cover=money(amount)+(saved?' plus '+money(saved)+' set aside':'');
    choices.forEach(b=>pressed(b,+b.dataset.amount===amount));
    bills.forEach(b=>pressed(b,+b.dataset.bill===need));
    $('#outcome').textContent=income?'Months of support':difference<0?'Still needed':'Left after costs';
    $('#out-val').textContent=!need?'—':income?(months<1?'< 1':months.toLocaleString('en-US'))+(months<=1?' month':' months'):money(Math.abs(difference));
    $('#math').textContent=!need?'Enter an amount to compare benefits.':income?cover+' at '+money(need)+' per month.':cover+' against '+money(need)+' in costs.';
    $('#premium').textContent=valid?range.map(money).join('–'):'Ask Matt';
    $('#type').textContent=(valid?(income?'20-year term life':'Whole life')+' example for '+money(amount)+' at age '+p.age+'.':'A price for this amount isn’t available here. Matt can check options with you.');
    serviceTopic=(income?'Family income':'Final expenses')+' · '+money(amount)+' benefit';
  }
  field.onfocus=()=>{field.value=need||'';field.select()};
  field.oninput=()=>{field.value=field.value.replace(/\D/g,'').slice(0,7);need=digits();recalc()};
  field.onblur=()=>{field.value=need?need.toLocaleString('en-US'):''};
  age.onchange=recalc;
  choices.forEach(b=>b.onclick=()=>{amount=+b.dataset.amount;recalc()});
  bills.forEach(b=>b.onclick=()=>{need=+b.dataset.bill;field.value=need.toLocaleString('en-US');recalc()});
  recalc();
 }
 if($('#review-sheet')){
   const boxes=$$('[data-ask]'),panes=$$('.pane');
   function refresh(){
     const missing=boxes.filter(b=>!b.checked);
     $('#count').textContent=(boxes.length-missing.length)+' of '+boxes.length+' checked';
     $('#ask').replaceChildren(...missing.map(b=>{
       const li=document.createElement('li');li.textContent=b.dataset.ask;return li;
     }));
     $('#list-title').textContent=missing.length?'Questions for my review':'All five checked';
     $('#complete').hidden=missing.length!==0;
     $('#ask').hidden=!missing.length;
     panes.forEach((pane,i)=>pane.classList.toggle('lit',boxes[i].checked));
     serviceTopic='Policy review'+(missing.length?' · '+missing.length+(missing.length===1?' question':' questions'):'');
   }
   boxes.forEach(b=>b.onchange=refresh);
   $('#reset').onclick=()=>{boxes.forEach(b=>b.checked=false);refresh()};
   refresh();
 }
 $$('[data-print]').forEach(b=>b.onclick=()=>{
    const sheet=document.getElementById(b.dataset.print);
    document.body.classList.add('printing');
    sheet.classList.add('target');
    window.print();
 });
 window.addEventListener('afterprint',()=>{
    document.body.classList.remove('printing');
    $$('.target').forEach(el=>el.classList.remove('target'));
 });
 if($('#prepare')){
   const calls=[
    ['Mortgage protection','mortgage-protection','Compare mortgage options',['Your monthly mortgage payment','Your loan balance and years left','Any life insurance already set aside for the house']],
    ['Family income','income-protection','Estimate income replacement',['What your family spends each month','Income that would continue and extra care costs','How long your family would need support']],
    ['Final expenses','final-expenses','Compare funeral costs',['Burial or cremation preferences','A local estimate or prepaid arrangements','What you’d feel comfortable paying each month']],
    ['Existing policy review','policy-review','Check my policy',['Your latest policy summary or statement','Current payment and benefit amount','Any recent changes at home or work']]
   ];
   const tabs=$$('.prep-tabs button');
   function chooseCall(i){
     const [topic,slug,title,items]=calls[i],a=$('#call-list a');
     serviceTopic=topic;
     $('#call-list h3').textContent=topic;
     $('#call-list ul').replaceChildren(...items.map(item=>{
       const li=document.createElement('li');li.textContent=item;return li;
     }));
     a.href='/'+slug+'/#compare';a.textContent=title;
     tabs.forEach((b,j)=>pressed(b,j===i));
   }
   tabs.forEach((b,i)=>b.onclick=()=>chooseCall(i));
   chooseCall(0);
 }
 if($('#lookup')){
   const tabs=$$('.topics button'),field=$('#lookup'),groups=$$('.topic');
   let topic=0;
   const clean=t=>t.toLowerCase().replace(/[’']/g,'').trim();
   function filter(){
     let count=0;
     const terms=clean(field.value).split(/\s+/).map(t=>t.replace(/ies$/,'y').replace(/s$/,''));
     tabs.forEach((b,i)=>pressed(b,i===topic));
     groups.forEach((group,i)=>{
       let visible=0;
       group.querySelectorAll('details').forEach(d=>{
         const hay=clean(group.querySelector('h2').textContent+' '+d.querySelector('summary').textContent+' '+d.querySelector('p').textContent);
         d.hidden=(topic>0&&i+1!==topic)||!terms.every(w=>hay.includes(w));
         if(!d.hidden){count++;visible++}else d.open=false;
       });
       group.hidden=visible===0;
     });
     $('#none').hidden=count!==0;
     $('.match-count').textContent=count+(count===1?' question':' questions');
   }
   field.oninput=filter;
   tabs.forEach((b,i)=>b.onclick=()=>{topic=i;filter()});
   $('#clear-filter').onclick=()=>{field.value='';topic=0;filter();field.focus()};
   filter();
 }
})();
