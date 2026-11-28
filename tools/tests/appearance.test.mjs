import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
const source=await fs.readFile(new URL('../../shared/js/appearance.js',import.meta.url),'utf8');
function runtime({stored=null,dark=false,theme='nova',blocked=false,reduced=false}={}) {
 const handlers={},windowHandlers={},mediaHandlers={},buttons=[{setAttribute(k,v){this[k]=v;}}];
 const root={dataset:{theme}},meta={};let writes=0;
 const system={matches:dark,addEventListener(k,fn){mediaHandlers[k]=fn;}};
 const document={documentElement:root,visibilityState:'visible',querySelectorAll:()=>buttons,querySelector:()=>meta,addEventListener(k,fn){handlers[k]=fn;}};
 const storage={getItem(){if(blocked)throw Error('blocked');return stored;},setItem(k,v){if(blocked)throw Error('blocked');stored=v;writes++;}};
 const context={document,localStorage:storage,matchMedia:()=>({matches:reduced}),window:{matchMedia:()=>system,addEventListener(k,fn){windowHandlers[k]=fn;}}};
 vm.runInNewContext(source,context);
 return {document,root,buttons,meta,system,handlers,windowHandlers,mediaHandlers,get writes(){return writes;},click(){handlers.click({target:{closest:()=>buttons[0]}});}};
}
test('appearance resolves saved, system, theme defaults and malformed storage before paint',()=>{
 assert.equal(runtime().root.dataset.colorMode,'light');
 assert.equal(runtime({dark:true}).root.dataset.colorMode,'dark');
 assert.equal(runtime({theme:'aero'}).root.dataset.colorMode,'dark');
 assert.equal(runtime({theme:'aero',stored:'light'}).root.dataset.colorMode,'light');
 assert.equal(runtime({stored:'bad'}).root.dataset.colorMode,'light');
 const r=runtime({stored:'dark'});assert.equal(r.root.dataset.colorMode,'dark');assert.equal(r.writes,0);
 assert.equal(r.meta.content,'#0b1628');assert.equal(r.buttons[0]['aria-checked'],'true');
});
test('toggle is resilient to blocked storage; system changes only affect implicit preference',()=>{
 const r=runtime({blocked:true});r.click();assert.equal(r.root.dataset.colorMode,'dark');
 r.system.matches=false;r.mediaHandlers.change();assert.equal(r.root.dataset.colorMode,'dark');
 r.click();assert.equal(r.root.dataset.colorMode,'light');
 const auto=runtime();auto.system.matches=true;auto.mediaHandlers.change();assert.equal(auto.root.dataset.colorMode,'dark');
});
test('crossfade is progressive enhancement and reduced motion never starts it',()=>{
 const r=runtime();let transitions=0;r.document.startViewTransition=fn=>{transitions++;fn();};
 r.click();assert.equal(transitions,1);assert.equal(r.root.dataset.colorMode,'dark');
 const reduced=runtime({reduced:true});reduced.document.startViewTransition=()=>{throw Error('must not animate');};
 reduced.click();assert.equal(reduced.root.dataset.colorMode,'dark');
});
test('cross-tab updates, resets and restored pages synchronize all switches',()=>{
 const r=runtime();r.windowHandlers.storage({key:'wa-color-mode',newValue:'dark'});
 assert.equal(r.root.dataset.colorMode,'dark');assert.equal(r.buttons[0]['aria-checked'],'true');
 r.windowHandlers.storage({key:'unrelated',newValue:'light'});assert.equal(r.root.dataset.colorMode,'dark');
 r.windowHandlers.storage({key:null,newValue:null});assert.equal(r.root.dataset.colorMode,'light');
 r.buttons[0]['aria-checked']='bad';r.windowHandlers.pageshow();assert.equal(r.buttons[0]['aria-checked'],'false');
});
test('every generated academy shell has early appearance assets and localized desktop/mobile switches',async()=>{
 let count=0;
 async function walk(dir){const result=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())result.push(...await walk(p));else if(p.endsWith('.html'))result.push(p);}return result;}
 for(const dir of ['01-nova-academy','02-atelier-academy','03-aero-academy','04-folio-landing']) {
  const root=new URL('../../'+dir+'/dist/',import.meta.url);
  for(const file of await walk(root.pathname)) {
   const html=await fs.readFile(file,'utf8');if(!html.includes('data-nav'))continue;
   assert.ok(html.indexOf('assets/js/')<html.indexOf('rel="stylesheet"'),file);
   assert.equal((html.match(/data-theme-toggle/g)||[]).length,2,file);
   assert.match(html,/class="learner-profile" data-menu/);
   const ar=/<html[^>]*lang="ar"/.test(html);assert.ok(html.includes(ar?'المظهر الداكن':'Dark theme'),file);
   const src=html.match(/<script src="([^"]*appearance\.js)"/)[1];
   assert.equal(await fs.readFile(path.resolve(path.dirname(file),src),'utf8'),source,file);
   count++;
  }
 }
 assert.equal(count,724,'All English and Arabic shell routes, including 404 pages');
});
