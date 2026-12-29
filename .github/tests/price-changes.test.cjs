// Exercise the real estimator and manual handoff together, with no service calls.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const scripts = ['price/quote.js', 'price/handoff.js', 'text-us/text-us.js', 'quote-request.js', 'price/page.js']
  .map(file => readFileSync(join(__dirname, '../..', file), 'utf8'));
const noop = () => {};

function element(id) {
  const events = {};
  return {
    id, dataset: {}, textContent: '', hidden: id === 'quoteDone', value: '', checked: false,
    href: id === 'sendEmail' ? 'mailto:test@example.invalid' : 'sms:+15555550100',
    style: { setProperty: noop }, scrollTo: noop, focus: noop, closest: noop, replaceChildren: noop, append: noop,
    removeAttribute(k) { delete this[k]; }, setAttribute(k,v) { this[k] = v; },
    classList: { add:noop, toggle:noop }, getBoundingClientRect: () => ({ top:25, bottom:600 }),
    addEventListener(type, action) { (events[type] ??= []).push(action); },
    fire(type, target) { return Promise.all((events[type] || []).map(f => f({ preventDefault:noop, target }))); }
  };
}

async function mortgage() {
  const nodes = {};
  const get = id => ['optIn','optInDone'].includes(id) ? null : nodes[id] ??= element(id);
  get('quoteForm').dataset.quote = 'price';
  const document = { createElement:element, getElementById:get, dispatchEvent:noop,
    querySelectorAll: q => q === '[name=pick]' ? [element(),element(),element()] : [] };
  const context = {
    document, window:{}, setTimeout:f=>f(), clearTimeout:noop, Event, URL, URLSearchParams,
    matchMedia:()=>({matches:true}), navigator:{}, location:{hash:'',search:''}, innerHeight:880,
    addEventListener:noop, history:{pushState:noop}, PARTNER_REF:{read:noop},
    House:()=>({show:noop}), IntersectionObserver:class { observe() {} }
  };
  for (const source of scripts) runInNewContext(source,context);
  const choose = v => get('field').fire('click',{closest:q=>q==='.choice'?{dataset:{v},parentElement:element()}:null});
  const number = n => { get('num').value = String(n); return get('ask').fire('submit'); };
  const edit = id => get('chips').fire('click',{closest:()=>({dataset:{id}})});
  await choose('loan'); await number(200000); await choose('20'); await number(45);
  await choose('M'); await choose('N'); await choose('good');
  get('qrState').value = 'OH'; get('qrName').value = 'Example'; get('qrPhone').value = '3305550100';
  get('qrService').checked = true;
  await get('quoteForm').fire('submit');
  assert.equal(get('quoteDone').hidden,false);
  assert.match(get('quoteMessage').textContent,/three quarters/);
  return {get,choose,number,edit};
}

test('changing the coverage invalidates both outgoing links and keeps contact choices', async () => {
  const {get} = await mortgage();
  await get('options').fire('change',{value:'2'});
  assert.equal(get('quoteDone').hidden,true);
  assert.equal(get('quoteForm').hidden,false);
  assert.equal(get('quoteMessage').textContent,'');
  for (const id of ['sendText','sendEmail']) assert.equal(get(id).href,undefined);
  assert.equal(get('qrService').checked,true);
  assert.equal(get('qrMarketing').checked,false);
  assert.equal(get('qrState').value,'OH');
  await get('quoteForm').fire('submit');
  for (const id of ['sendText','sendEmail']) {
    const body = decodeURIComponent(get(id).href.split('body=')[1]);
    assert.match(body,/my whole mortgage/);
    assert.doesNotMatch(body,/three quarters/);
  }
});

for (const field of ['age','health']) test('editing '+field+' asks for missing payment and supports cancel', async () => {
  const {get,choose,number,edit} = await mortgage();
  for (const cancel of [true,false]) {
    await edit(field);
    if (field === 'age') await number(70); else await choose('major');
    assert.equal(get('tool').dataset.view,'ask');
    assert.match(get('q').textContent,/monthly house payment/);
    if (cancel) {
      await get('back').fire('click');
      assert.equal(get('gets').textContent,'$150,000');
      assert.match(get('kind').textContent,/term life/);
      assert.equal(get('quoteDone').hidden,false);
    } else {
      await number(1000);
      assert.equal(get('gets').textContent,'$24,000');
      assert.match(get('kind').textContent,/whole life/);
      assert.ok(get('why').textContent.length);
      assert.equal(get('quoteDone').hidden,true);
      await get('quoteForm').fire('submit');
      assert.match(get('quoteMessage').textContent,/two years of house payments/);
    }
  }
});
