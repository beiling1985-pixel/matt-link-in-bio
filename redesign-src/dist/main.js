'use strict';
const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const money = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const pressed = (button,state)=>button.setAttribute('aria-pressed',String(state));
const nav=$('#primary'), menu=$('.menu'), trigger=$('.nav-trigger'), dropdown=$('#options');
function setNav(open) {
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  nav.classList.toggle('open',open);
  if(!open)setOptions(false);
}
function setOptions(open){
  trigger.setAttribute('aria-expanded',String(open));
  dropdown.hidden=!open;
}
menu.onclick=()=>setNav(!nav.classList.contains('open'));
trigger.onclick=()=>setOptions(dropdown.hidden);
document.addEventListener('click',event=>{
  if(!event.target.closest('.dropdown'))setOptions(false);
  if(!event.target.closest('header')||event.target.closest('a, [data-book]'))setNav(false);
});
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||$('#booking').open)return;
  if(!dropdown.hidden){setOptions(false);trigger.focus()}
  else if(nav.classList.contains('open')){setNav(false);menu.focus()}
});
$('header').addEventListener('focusout',event=>{
  if(event.relatedTarget&&!$('header').contains(event.relatedTarget))setNav(false);
});
window.matchMedia('(min-width:961px)').onchange=()=>setNav(false);

let serviceTopic='Life insurance conversation';
let planSummary=()=>'Life insurance conversation', mortgageTopic='Mortgage protection';
const film=$('#film'),video=$('#film video');
if(film){
function stopFilm(){video.pause();if(film.open)film.close()}
$$('[data-film]').forEach(node=>node.onclick=()=>{
  film.showModal();
  if(video.ended)video.currentTime=0;
  video.play().catch(e=>{
    if(e.name==='NotSupportedError')$('.film-error').hidden=false;
  });
});
$('#film source').onerror=()=>$('.film-error').hidden=false;
film.querySelector('.close-film').onclick=stopFilm;
film.querySelector('.film-link').onclick=stopFilm;
film.onclose=()=>video.pause();
film.addEventListener('click',e=>{
  if(e.target===film)stopFilm();
});
window.addEventListener('pagehide',stopFilm);
}
if($('.autoplay')){
// Cross-fade the photography only. The headline and call to action stay still.
const photos=$$('.still'), frames=$$('.frame'), play=$('.autoplay');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
let active=0, paused=reduced.matches, clock;
function showPhoto(index){
  active=index;
  photos.forEach((item,i)=>item.classList.toggle('current',index===i));
  frames.forEach((button,i)=>pressed(button,i===index));
}
function autoplay(){
  clearInterval(clock);
  if(!paused&&!document.hidden&&!film.open)clock=setInterval(()=>showPhoto((active+1)%photos.length),14000);
  play.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');
  play.classList.toggle('paused',paused);
  $('.stills').classList.toggle('paused',paused);
}
play.onclick=()=>{paused=!paused;autoplay()};
frames.forEach((button,i)=>button.onclick=()=>{showPhoto(i);paused=true;autoplay()});
document.addEventListener('visibilitychange',autoplay);
video.addEventListener('play',autoplay);
film.addEventListener('close',autoplay);
reduced.onchange=e=>{paused=e.matches;autoplay()};
autoplay();

const plans={
  mortgage:{name:'Mortgage protection',title:'Keeping the house',copy:'If you passed away, how much of the mortgage would you want your family to be able to pay off?',label:'Mortgage balance to cover',min:10000,max:1000000,step:5000,value:250000,saved:0,image:'home',alt:'A porch light shining on the steps of a family home.'},
  income:{name:'Income protection',title:'Covering everyday bills',copy:'Think about what your family would need each month for groceries, utilities, childcare and other living costs if your paycheck stopped.',label:'Monthly amount to replace',min:500,max:15000,step:100,value:3500,saved:0,image:'family',alt:'A father carrying his smiling daughter on his shoulders.'},
  final:{name:'Final expenses',title:'Planning for final expenses',copy:'Choose what you’d like to set aside for funeral expenses, burial or cremation, and other bills your family may face.',label:'Expenses to cover',min:1000,max:50000,step:500,value:15000,saved:0,image:'legacy',alt:'A grandmother sharing a laugh with her granddaughter.'}
};
let goal='mortgage',remaining=0;
const range=$('#amount'),years=$('#years'),existing=$('#existing');
function paintRange(input){
 input.style.setProperty('--fill',(input.value-input.min)/(input.max-input.min)*100+'%');
}
function update(){
  const plan=plans[goal];
  plan.value=Number(range.value);
  plan.saved=Number(existing.value.replace(/\D/g,''))||0;
  const months=goal==='income'?Number(years.value)*12:1;
  remaining=Math.max(0,plan.value*months-plan.saved);
  $('#goal-val').textContent=money(plan.value);
  range.setAttribute('aria-valuetext',money(plan.value));
  $('#year-val').textContent=years.value+(years.value==='1'?' year':' years');
  $('#result').textContent=money(remaining);
  $('#result').previousElementSibling.textContent=remaining===0?'Goal already covered':'Amount left to cover';
  $('[data-book=plan]').textContent=remaining===0?'Review my plan with Matt':'Discuss this amount with Matt';
  const showDeep=remaining>0;
  const [route,label]={
    mortgage:['mortgage-protection','Compare mortgage options'],
    income:['income-protection','Compare income protection'],
    final:['final-expenses','Compare final expenses']
  }[goal];
  $('#deep-link').href='/'+route+'/#compare';
  $('#deep-link').textContent=label;
  $('#deep-link').hidden=!showDeep;
  $('[data-book=plan]').classList.toggle('secondary',showDeep);
  paintRange(range);paintRange(years);
}
function selectPlan(key){
  goal=key;
  const plan=plans[goal];
  $$('.chooser button').forEach(el=>pressed(el,el.dataset.plan===key));
  $('#plan-title').textContent=plan.title;
  $('#plan-copy').textContent=plan.copy;
  $('#goal-label').textContent=plan.label;
  $('#plan-image').src='assets/'+plan.image+'.webp';
  $('#plan-image').alt=plan.alt;
  $('#plan-image').style.objectPosition=goal==='income'?'84% 30%':goal==='final'?'87% 34%':'76% 52%';
  range.min=plan.min;range.max=plan.max;range.step=plan.step;range.value=plan.value;
  existing.value=plan.saved.toLocaleString('en-US');
  $('#income-years').hidden=goal!=='income';
  $('#min-amt').textContent=money(plan.min);$('#max-amt').textContent=money(plan.max);
  update();
}
$$('[data-plan]').forEach(el=>el.addEventListener('click',()=>selectPlan(el.dataset.plan)));
existing.onfocus=()=>{existing.value=String(plans[goal].saved);existing.select()};
existing.oninput=()=>{existing.value=existing.value.replace(/\D/g,'').slice(0,9);update()};
existing.onblur=()=>{existing.value=plans[goal].saved.toLocaleString('en-US')};
range.oninput=years.oninput=update;
const initial=new URLSearchParams(location.search).get('goal');
selectPlan(['income','final'].includes(initial)?initial:'mortgage');
planSummary=()=>plans[goal].name+(remaining?' · '+money(remaining)+' goal':' review');
$('#deep-link').addEventListener('click',e=>{
  // Carry the goal only across this navigation, never in the URL.
  try {
    if(goal==='mortgage')sessionStorage.setItem('loanGoal',JSON.stringify([remaining,Date.now()]));
    else sessionStorage.setItem('plan-'+goal,JSON.stringify({remaining,value:plans[goal].value,saved:plans[goal].saved,years:+years.value,at:Date.now()}));
  }catch{}
});
}

// The mock scheduler is browser-only and collects no contact details.
const dialog=$('#booking'),choose=$('#choose-time'),check=$('#check-time'),done=$('#done'),next=$('#next-time');
let selectedDate, selectedTime, topic;
const fmt=(day,opts)=>day.toLocaleDateString('en-US',{...opts,timeZone:'UTC'});
function dayChoices(){
  const now=new Date();
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{year:'numeric',month:'numeric',day:'numeric',timeZone:'America/New_York'}).formatToParts(now).map(p=>[p.type,p.value]));
  const base=new Date(Date.UTC(+parts.year,+parts.month-1,+parts.day));
  const days=[];
  while(days.length<4){
    base.setUTCDate(base.getUTCDate()+1);
    if(base.getUTCDay()!==0)days.push(new Date(base));
  }
  return days;
}
function slotsFor(day){
  selectedDate=day;selectedTime='';next.disabled=true;
  const times=day.getUTCDay()===6?['9:30 AM','10:15 AM','12:30 PM']:day.getUTCDate()%2===0?['12:15 PM','2:30 PM','4:00 PM','5:15 PM','6:00 PM','7:30 PM']:['12:30 PM','1:15 PM','3:00 PM','4:45 PM','6:30 PM','7:15 PM'];
  $('#slots').replaceChildren();
  times.forEach(time=>{
    const slot=document.createElement('button');
    slot.textContent=time;pressed(slot,false);
    slot.onclick=()=>{
      selectedTime=time;next.disabled=false;
      $$('#slots button').forEach(el=>pressed(el,el===slot));
    };
    $('#slots').append(slot);
  });
}
function bookingPage(section,title){
  [choose,check,done].forEach(el=>el.hidden=el!==section);
  $('#booking-title').textContent=title;
  dialog.scrollTop=0;
  if(dialog.open){$('#booking-title').tabIndex=-1;$('#booking-title').focus({preventScroll:true})}
}
function openBooking(kind){
  topic= kind==='service'?serviceTopic:kind==='review'?'Existing policy review':kind==='plan'?planSummary():kind==='homeowner'?mortgageTopic:'Life insurance conversation';
  $('#subject').textContent=topic;
  const days=dayChoices();
  $('#dates').replaceChildren();
  days.forEach((day,i)=>{
    const option=document.createElement('button'),weekday=document.createElement('span');
    weekday.textContent=fmt(day,{weekday:'short'});
    option.append(weekday,fmt(day,{day:'numeric',month:'short'}));
    option.setAttribute('aria-label',fmt(day,{dateStyle:'full'}));
    pressed(option,i===0);
    option.onclick=()=>{
      if(day===selectedDate)return;
      $$('#dates button').forEach(el=>pressed(el,el===option));slotsFor(day);
    };
    $('#dates').append(option);
  });
  slotsFor(days[0]);bookingPage(choose,'Choose a time');
  dialog.showModal();
}
$$('[data-book]').forEach(btn=>btn.onclick=()=>openBooking(btn.dataset.book));
next.onclick=()=>{
  if(!selectedTime)return;
  const when=fmt(selectedDate,{weekday:'long',month:'long',day:'numeric'})+' at '+selectedTime+' ET';
  $('#when').textContent=when;$('#done-when').textContent=when;
  $('#about-call').textContent=topic+' · 15 minutes by phone';
  bookingPage(check,'Review your call');
};
$('#finish').onclick=()=>bookingPage(done,'Preview complete');
$('#change').onclick=()=>bookingPage(choose,'Choose a time');
$('.close').onclick=$('#dismiss').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
});
$('#copy-year').textContent=new Date().getFullYear();
