const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname,'../..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const folders = ['','mortgage-protection','income-protection','final-expenses','policy-review','how-it-works','tools','meet-matt','faqs','learn','price','estimator','privacy','sms-terms','text-us','mortgage-quote','final-expense-quote',...['states','articles'].flatMap(p=>[p,...fs.readdirSync(path.join(root,p),{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>p+'/'+d.name)])];
const host = 'beilingagency.com', endpoint = 'https://icl-agent-api.onrender.com/v1/public/site-count';

function visit({pathname='/', choice=null, navigator={}, disabled=false, visible=true,
  hostname=host, canonical=pathname, unavailable=false, status=()=>204, query='?name=private', hash='#detail',referrer=''}={}) {
  const sent=[],scripts=[],nodes=[],writes=[],events={},windowEvents={};
  const element = () => ({setAttribute(){},focus(){},querySelector(){return this;},
    addEventListener(name,cb){this[name]=cb;}});
  const doc = {
    head:{appendChild(s){scripts.push(s.src);}},body:{dataset:{recording:pathname==='/price/'?'off':'on'}},
    createElement:element,visibilityState:visible?'visible':'hidden',referrer,
    querySelector(s){
      if(s==='footer')return {before(...n){nodes.push(...n);}};
      if(s==='link[rel="canonical"]')return {href:'https://'+host+canonical};
      if(s==='.ba-contact')return {};
    },
    addEventListener(name,cb,opts){(events[name]??=[]).push({cb,once:opts?.once});},
    removeEventListener(name,cb){events[name]=events[name].filter(e=>e.cb!==cb);}
  };
  const emit=(name,e={})=>{
    for(const item of events[name]??[]){item.cb(e);if(item.once)doc.removeEventListener(name,item.cb);}
  };
  const context={navigator,document:doc,CLARITY_ID:'demo',URLSearchParams,URL,
    location:{pathname,hostname,search:query,hash,reload(){}},
    addEventListener(k,cb){windowEvents[k]=cb;},
    localStorage:{
      getItem(){if(disabled)throw Error('blocked');return choice;},
      setItem(k,v){writes.push(k);choice=v;}
    },
    fetch(url,opts){if(unavailable)throw Error('offline');sent.push({url,...opts});return Promise.resolve({status:status(opts.body)});}
  };
  context.window=context;
  vm.runInNewContext(read('agency-privacy.js'),context);
  return {sent,scripts,writes,nodes,emit,doc,labels:()=>sent.map(s=>s.body.replace(/:direct$/,'')),
    change(pref){nodes[0].click({target:{closest:()=>({dataset:{pref}})}});},
    otherTab(value){choice=value;windowEvents.storage({key:'beiling:site-analytics:v1'});},
    click(href,panel=false,isTrusted=true,id=''){
      const url=new URL(href,'https://'+host+'/');
      const link={id,protocol:url.protocol,hostname:url.hostname,pathname:url.pathname,
        dataset:{},hasAttribute(){return false;},closest:s=>s==='.ba-contact'&&panel};
      emit('click',{isTrusted,target:{closest:()=>link}});
    }};
}

test('every insurance page permits only the specific counter and loads its current script',()=>{
  const files=folders.flatMap(d=>fs.readdirSync(path.join(root,d))
    .filter(f=>f.endsWith('.html')).map(f=>path.join(d,f)));
  let pages=0;
  for(const file of files){
    const html=read(file);
    if(!html.includes('class="fx"')){assert.ok(!html.includes('agency-privacy.js'),file);continue;}
    pages++;
    assert.match(html,/connect-src [^;]+https:\/\/icl-agent-api\.onrender\.com\/v1\/public\/site-count;/,file);
    const draftPage = ['price','text-us','mortgage-quote','final-expense-quote'].includes(path.dirname(file));
    assert.equal(html.split('agency-privacy.js?v=' + (draftPage ? 5 : 4)).length,2,file);
    assert.ok(html.includes('rel="canonical"'),file);
  }
  assert.ok(pages>=50);
  assert.doesNotMatch(read('privacy.html'),/Analytics are off until/);
});

test('only named channels are sent, never a third-party address or visitor code',()=>{
  for(const [query,referrer,expected] of [
    ['?utm_source=Instagram-Reel&utm_content=ir1234567890','https://l.facebook.com/','instagram-reel'],
    ['?utm_source=a&utm_source=facebook','https://www.google.com/search?q=private','google'],
    ['','https://chatgpt.com/c/private','chatgpt.com'],['','https://gemini.google.com/app/private','gemini'],
    ['','https://mail.google.com/secret','email'],['','https://l.instagram.com/hidden','instagram'],
    ['?utm_source=tiktok','','tiktok'],['?utm_source=TikTok-Bio','https://www.tiktok.com/','tiktok-bio'],['','https://www.tiktok.com/@x','tiktok'],
    ['','https://beilingagency.com/learn/','internal'],['','https://notgoogle.com/','other'],
    ['?utm_source=private','https://facebook.com.invalid/','other'],['','','direct']
  ]){
    const s=visit({query,referrer});s.click('tel:+1234');
    assert.deepEqual(s.sent.map(x=>x.body),['home:view:'+expected,'home:call:'+expected]);
    assert.equal(s.writes.length+s.scripts.length,0);
  }
});

test('visitor takes no consent action, counters send only fixed labels, never inputs, IDs or links',()=>{
  const s=visit();
  assert.equal(s.nodes[0].hidden,true);
  s.click('/price/#pay'); s.click('sms:+123?body=private');s.click('sms:+123?body=private',true);
  s.click('mailto:test@example.org?body=private',true);s.click('tel:+123');
  s.click('https://calendar.google.com/calendar/token');s.click('https://calendar.google.com/calendar/token',true);
  s.click('/learn/');s.click('/learn/',false,false);
  assert.deepEqual(s.labels(),['home:view','home:price','home:contact','home:text','home:email','home:call','home:booking','home:calendar','home:link']);
  assert.equal(s.scripts.length+s.writes.length,0);
  for(const req of s.sent){
    assert.equal(req.url,endpoint);
    assert.equal(req.keepalive,true);
    assert.equal(req.credentials,'omit');
    assert.equal(req.referrerPolicy,'no-referrer');
    assert.equal(req.redirect,'error');
    assert.equal(req.headers['Content-Type'],'text/plain;charset=UTF-8');
  }
  const p=visit({pathname:'/price/',choice:'allow',query:'',hash:''});
  p.emit('price-used');p.emit('price-used');
  assert.deepEqual(p.labels(),['price:view','price:estimate']);
  assert.equal(p.scripts.length,0);
  assert.deepEqual(visit({pathname:'/learn/life-insurance-high-blood-pressure-diabetes.html'}).labels(),['guides:view']);
});

test('direct draft taps count text or email only, never a chooser opening, destination or message',()=>{
  for (const route of ['price','mortgage-quote','final-expense-quote','text-us']) {
    const pathname='/'+route+'/', page=route==='price'?'price':'insurance';
    const html=read(route+'/index.html'), s=visit({pathname}), declined=visit({pathname,choice:'deny'});
    const ids=route==='price'?['smsSend','sendText','sendEmail']:['sendText','sendEmail'];
    for (const id of ids) {
      const link=html.match(new RegExp('<a [^>]*id="'+id+'"[^>]*href="([^"]+)"'))[1];
      const href=link.split('?')[0]+'?body=private';
      s.click(href,false,true,id);
      s.click(href,false,false,id);
      declined.click(href,false,true,id);
    }
    assert.deepEqual(s.labels(),[page+':view', ...ids.map(id=>page+(id==='sendEmail'?':email':':text'))]);
    assert.equal(declined.sent.length,0);
  }
});

test('declines, privacy signals, private storage, automated tests and error pages stay out',()=>{
  for(const opts of [{choice:'deny'},{choice:'invalid'},{disabled:true},{navigator:{doNotTrack:'1'}},
      {navigator:{globalPrivacyControl:true}},{navigator:{webdriver:true}},{hostname:'localhost'},{canonical:'/404.html'}]){
    const s=visit(opts);s.click('tel:+123');
    assert.equal(s.sent.length+s.scripts.length,0);
  }
  const s=visit({choice:'basic',visible:false});
  assert.equal(s.sent.length,0);
  s.doc.visibilityState='visible';s.emit('visibilitychange');s.emit('visibilitychange');
  s.change('deny');s.click('/price/');s.change('basic');s.click('tel:+123');s.otherTab('deny');s.click('/price/');
  assert.deepEqual(s.labels(),['home:view','home:call']);
  const allow=visit({query:'',hash:''});
  assert.equal(allow.scripts.length,0);
  allow.change('allow');assert.equal(allow.scripts.length,1);
  assert.deepEqual(allow.labels(),['home:view']);
  assert.doesNotThrow(()=>visit({unavailable:true}).click('/price/'));
});

test('contact links and editable drafts address the team and the license stays personal',()=>{
  for (const folder of folders) {
    for(const file of fs.readdirSync(path.join(root,folder)).filter(f=>f.endsWith('.html'))){
      const html=read(path.join(folder,file));
      if(!html.includes('agency-privacy.js')) continue;
      // One approved exception: the button under a price that sends the homeowner's own summary.
      const teamCopy=file==='index.html'&&folder==='price'?html.replace(/(<a [^>]*id="smsSend"[^>]*>)Text Matt this summary<\/a>/,'$1</a>'):html;
      assert.doesNotMatch(teamCopy,/(?:text|ask|contact|email|call|hi) Matt\b|Hi%20Matt|Text or call our team\.<\/strong> Tell him/i,file);
      assert.match(html,/Email our team/,file);
      assert.match(html,/Matthew Beiling, licensed insurance agent, national producer number 20440165/,file);
      for(const [,body] of html.matchAll(/href="sms:\+14704703871\?body=([^"]+)"/g)){
        assert.match(decodeURIComponent(body),/^Hi Beiling Agency, /,file);
      }
    }
  }
  for (const file of ['site.js','find.js','price/page.js','contact.js','family-kit.js']) {
    assert.doesNotMatch(read(file),/(?:text|ask|contact|email|call|hi) Matt\b/i,file);
  }
});

test('price and copy buttons use broad labels only and never reveal form entries',()=>{
  const s=visit({pathname:'/price/'});
  s.doc.getElementById=()=>({dataset:{view:'ask'}});
  const tap=id=>s.emit('click',{isTrusted:true,target:{closest:()=>({id,tagName:'BUTTON',closest:()=>null})}});
  tap('bar-check');
  s.doc.getElementById=()=>({dataset:{view:'show'}});
  tap('again');tap('copy');
  assert.deepEqual(s.labels(),['price:view','price:price','price:link','price:copy']);
});

test('a TikTok count is kept as "other" if the counting service does not know the label yet',async()=>{
  const wait=()=>new Promise(r=>setTimeout(r,5));
  const old=visit({query:'?utm_source=tiktok-bio',status:b=>b.includes('tiktok')?400:204});await wait();
  assert.deepEqual(old.sent.map(x=>x.body),['home:view:tiktok-bio','home:view:other']);
  for(const opts of [{query:'?utm_source=tiktok'},{query:'?utm_source=google',status:()=>400},{query:'?utm_source=tiktok',status:()=>429}]){
    const s=visit(opts);await wait();assert.equal(s.sent.length,1);
  }
  assert.match(read('price-events.js'),/'tiktok','tiktok-bio'/);
});

test('the call, text and price bar never draws on the home page or the consent pages',()=>{
  const js=read('site.js'),rule=name=>new RegExp(js.match(new RegExp(name+' = /(.*?)/\\.test'))[1]);
  const home=rule('home'),legal=rule('legal');
  for(const p of ['/','/index.html'])assert.match(p,home);
  for(const p of ['/text-us/','/privacy/','/privacy.html','/sms-terms/','/terms.html'])assert.match(p,legal);
  for(const p of ['/estimator/','/mortgage-quote/','/final-expense-quote/','/states/ohio/','/learn/term-life-vs-mortgage-protection.html'])assert.ok(!home.test(p)&&!legal.test(p),p);
});

test('sticky Text on quote pages starts a question, never a false receipt or a private draft',()=>{
  const js=read('site.js').split('// Pictures that answer a tap.')[0];
  for (const [route,topic] of [['mortgage-quote','mortgage protection'],['final-expense-quote','final expense insurance']]) {
    const html=read(route+'/index.html');
    const sms=[...html.matchAll(/<a [^>]*href="(sms:[^"]+)"[^>]*>/g)];
    let actions;
    const document={
      body:{dataset:{},append(){}}, currentScript:{src:'https://'+host+'/site.js'},
      createElement(){return {dataset:{},setAttribute(){},replaceChildren(...links){actions=links;}};},
      querySelectorAll(){return [];},
      querySelector(selector){
        if (selector==='#quoteForm') return html.includes('id="quoteForm"')?{}:null;
        if (selector!=='a[href^="sms:"]' && selector!=='a[data-cta="text"][href^="sms:"]') return null;
        const match=sms.find(([tag])=>!selector.includes('data-cta') || tag.includes('data-cta="text"'));
        return match && {getAttribute:()=>match[1]};
      }
    };
    vm.runInNewContext(js,{document,window:{},location:{pathname:'/'+route+'/'}, URL});
    const text=actions.find(a=>a.dataset.ba==='text');
    assert.equal(decodeURIComponent(text.href),'sms:+14704703871?body=Hi Beiling Agency, I have a question about '+topic+'.');
  }
});
