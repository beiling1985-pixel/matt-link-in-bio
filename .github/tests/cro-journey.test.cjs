const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const root=path.join(__dirname,'../..'), read=p=>fs.readFileSync(path.join(root,p),'utf8');
const origin='https://beilingagency.com';
function carry(url, hrefs) {
 const location=new URL(url), links=hrefs.map(h=>new URL(h,location));
 vm.runInNewContext(read('price/ref.js'),{URL,URLSearchParams,location,document:{querySelectorAll:()=>links}});
 return links.map(a=>a.href);
}
const local=fs.readdirSync(path.join(root,'local'),{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>`local/${d.name}/index.html`);
const guides=fs.readdirSync(path.join(root,'learn')).filter(n=>n.endsWith('.html')&&!read('learn/'+n).includes('http-equiv="refresh"')).map(n=>'learn/'+n);
test('partner attribution survives local → guide → local → price without carrying private query fields',()=>{
 const first=carry(origin+'/local/medina-oh/?ref=county-partner&health=private&owed=237000&address=private',['../../learn/term-life-vs-mortgage-protection.html#comparison'])[0];
 assert.equal(first,origin+'/learn/term-life-vs-mortgage-protection.html?ref=county-partner#comparison');
 const second=carry(first,['../local/stark-county-oh/'])[0];
 const final=carry(second,['../../price/#pay'])[0];
 assert.equal(final,origin+'/price/?ref=county-partner#pay');
});
test('only same-origin journey paths receive tags; destination query and fragment survive',()=>{
 const hrefs=['/price/','/price','/price/index.html','/learn/guide.html?view=short#faq','/local/medina-oh/','/privacy/','/learners/','/local-news/','https://example.com/learn/','tel:+14704703871','mailto:hello@example.com'];
 const result=carry(origin+'/learn/?ref=county',hrefs);
 for(let i=0;i<5;i++)assert.equal(new URL(result[i]).searchParams.get('ref'),'county');
 for(let i=5;i<hrefs.length;i++)assert.equal(result[i],new URL(hrefs[i],origin).href);
 assert.equal(new URL(result[3]).searchParams.get('view'),'short');
 assert.equal(new URL(result[3]).hash,'#faq');
});
test('invalid contact-shaped attribution never propagates',()=>{
 for(const value of ['a%40b.com','330-555-0100','%3C%3E'])assert.equal(carry(origin+'/?ref='+value,['/learn/guide.html'])[0],origin+'/learn/guide.html');
});
test('every local page and nonredirect guide loads the attribution script once',()=>{
 for(const p of [...local,...guides])assert.equal((read(p).match(/<script\b[^>]*src="[^\"]*price\/ref\.js"/g)||[]).length,1,p);
});
test('price FAQ visible text and structured answers agree, including the three new questions',()=>{
 const html=read('price/index.html');
 const plain=s=>s.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
 const visible=new Map([...html.matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/gs)].map(m=>[plain(m[1]),plain(m[2])]));
 const nodes=[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap(m=>{const d=JSON.parse(m[1]);return d['@graph']||[d];});
 const faq=nodes.find(n=>n['@type']==='FAQPage');
 for(const q of faq.mainEntity)assert.equal(visible.get(q.name),q.acceptedAnswer.text,q.name);
 assert.equal(visible.size,faq.mainEntity.length);
 for(const q of ['Will checking a price trigger spam calls?','House payments or the whole mortgage: what is the difference?','Who is Beiling Agency?'])assert.ok(visible.has(q));
 assert.match(visible.get('House payments or the whole mortgage: what is the difference?'),/benefit amount, not the length of coverage/);
 assert.match(html,/<a href="license.html">verify Matt’s license for your state<\/a>/);
 assert.doesNotMatch(JSON.stringify(faq),/AggregateRating|Review|testimonial|★/);
});
test('tap-target styles are loaded on price and all guides, never the homepage',()=>{
 for(const p of ['price/index.html',...guides])assert.equal((read(p).match(/price\/journey\.css/g)||[]).length,1,p);
 assert.doesNotMatch(read('index.html'),/journey\.css/);
 assert.match(read('price/journey.css'),/min-height:44px/);
 assert.match(read('quote-submit.js'),/\bENABLED = false\b/);
});
