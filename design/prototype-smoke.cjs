const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const t=fs.readFileSync(require('node:path').join(__dirname,'study-prototype.html'),'utf8');
class Element {
 constructor(){this.listeners={};this.children=[];this.hidden=false;this.disabled=false;this.value='';this.classes=new Set();this.classList={add:(k)=>this.classes.add(k),toggle:(k,on)=>on?this.classes.add(k):this.classes.delete(k)};this.textContent='';}
 addEventListener(name,fn){this.listeners[name]=fn}
 fire(name){if(this.listeners[name])this.listeners[name]({preventDefault(){}})}
 append(...el){this.children.push(...el)}
 replaceChildren(){this.children=[]}
 focus(){}
 setAttribute(name,value){this[name]=value}
}
const ids={};for(const m of t.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)) { const e=new Element();e.hidden=/\bhidden\b/.test(m[0]);e.disabled=/\bdisabled\b/.test(m[0]);ids[m[1]]=e; }
vm.runInNewContext(t.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>ids[id],createElement:()=>new Element()},window:{scrollTo(){}}});
assert.equal(ids.home.hidden,false);assert.equal(ids.quiz.hidden,true);
ids.start.fire('click'); assert.equal(ids.quiz.hidden,false);assert.equal(ids.home.hidden,true);assert.equal(ids.options.children.length,4);assert.equal(ids.submit.disabled,true);assert.equal(ids.counter.textContent,'Fråga 1 · 0 besvarade');
ids.form.fire('submit');assert.equal(ids.feedback.hidden,true);
let choose=i=>{ids.options.children[i].children[0].fire('change');assert.equal(ids.submit.disabled,false);ids.form.fire('submit')};
choose(0);assert.equal(ids.result.textContent,'Rätt svar.');assert.equal(ids.feedback.hidden,false);assert.equal(ids.counter.textContent,'Fråga 1 · 1 besvarade');
ids.form.fire('submit'); // repeat event must not score again
ids.next.fire('click');assert.equal(ids.counter.textContent,'Fråga 2 · 1 besvarade');assert.equal(ids.feedback.hidden,true);choose(0);
assert.equal(ids.result.textContent,'Inte riktigt.');assert.ok(ids.options.children[1].classes.has('is-correct'));assert.ok(ids.options.children[0].classes.has('is-wrong'));
ids.next.fire('click');assert.equal(ids.counter.textContent,'Fråga 3 · 2 besvarade');choose(2);ids.next.fire('click');assert.equal(ids.counter.textContent,'Fråga 4 · 3 besvarade');assert.equal(ids.quiz.hidden,false);choose(0);ids.next.fire('click');assert.equal(ids.counter.textContent,'Fråga 5 · 4 besvarade');ids.back.fire('click');assert.equal(ids.done.hidden,false);assert.equal(ids.score.textContent,'3 / 4');
ids.again.fire('click');ids.start.fire('click');assert.equal(ids.counter.textContent,'Fråga 1 · 0 besvarade');ids.back.fire('click');assert.equal(ids.done.hidden,false);assert.equal(ids.score.textContent,'0 / 0');ids.again.fire('click');assert.equal(ids.home.hidden,false);
console.log('PASS: start, four options, unselected submit, correct/incorrect, double-submit guard, next beyond demo length, voluntary summary, return/restart (mock DOM; no browser).');

ids.control.fire('click');assert.equal(ids.counter.textContent,'Kontrollexempel · 0 besvarade');choose(0);assert.equal(ids.next.textContent,'Avsluta kontrollexemplet');ids.next.fire('click');assert.equal(ids.done.hidden,false);assert.equal(ids.score.textContent,'1 / 1');assert.match(ids.summaryText.textContent,/inte bevisad kunskap/);ids.again.fire('click');ids.start.fire('click');assert.equal(ids.counter.textContent,'Fråga 1 · 0 besvarade');choose(0);assert.equal(ids.next.textContent,'Nästa fråga');console.log('PASS: optional control example, finite availability, no mastery claim, return to unlimited practice.');
