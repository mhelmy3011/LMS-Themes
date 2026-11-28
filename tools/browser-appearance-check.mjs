#!/usr/bin/env node
/** Shared appearance regression; npm run serve first. Optional browser QA deps. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {browserKit,ROOT} from './browser-kit.mjs';
import {courses} from '../shared/lib/data.mjs';
const BASE=process.env.WA_TEST_URL||'http://127.0.0.1:4173/';
const {browser,AxeBuilder}=await browserKit();
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
const page=await context.newPage();
const errors=[];page.on('pageerror',e=>errors.push(e.message));
let count=0;const contrastFailures=[];
try {
 for(const dir of ['01-nova-academy','02-atelier-academy','03-aero-academy','04-folio-landing']) {
  const base=BASE+dir+'/dist/';
  for(const language of ['en','ar']) {
   const prefix=language==='ar'?'ar/':'';
   await page.setViewportSize({width:1440,height:1000});
   await page.goto(base+prefix+'saved/index.html?lang='+language);
   await page.evaluate(()=>{localStorage.setItem('wa-color-mode','light');});
   await page.reload();
   await page.locator('.learner-profile > button').click();
   const toggle=page.locator('.learner-profile [data-theme-toggle]');
   assert.equal(await toggle.getAttribute('aria-checked'),'false');
   await toggle.focus();await page.keyboard.press('Space');
   assert.equal(await toggle.getAttribute('aria-checked'),'true');
   assert.equal(await page.locator('html').getAttribute('data-color-mode'),'dark');
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('.learner-profile > button').getAttribute('aria-expanded'),'false');
   assert.ok(await page.locator('.learner-profile > button').evaluate(n=>n===document.activeElement));
   const routes=['saved/','courses/',`courses/${courses[0].slug}/`,`learn/${courses[0].slug}/`,'library/','contact/'];
   for(const route of ['','about/','blog/','tracks/','mentors/','live/','pricing/','styleguide/','teach/','apply/']) {
    try { await fs.access(path.join(ROOT,dir,'dist',route,'index.html'));routes.push(route); } catch {}
   }
   for(const route of routes) {
    const response=await page.goto(base+prefix+route+'index.html?lang='+language);
    assert.equal(response.status(),200,page.url());
    assert.equal(await page.locator('html').getAttribute('data-color-mode'),'dark');
    assert.equal(await page.locator('html').getAttribute('lang'),language);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow: '+page.url());
    const audit=await new AxeBuilder({page}).withRules(['color-contrast']).analyze();
    if(audit.violations.length) contrastFailures.push({url:page.url(),nodes:audit.violations.flatMap(v=>v.nodes.map(n=>({target:n.target,summary:n.failureSummary})))});
    count++;
   }
   await page.setViewportSize({width:390,height:844});
   await page.goto(base+prefix+'saved/index.html?lang='+language);
   await page.locator('[data-drawer-toggle]').click();
   const mobile=page.locator('.drawer [data-theme-toggle]');
   assert.ok(await mobile.isVisible());assert.equal(await mobile.getAttribute('aria-checked'),'true');
   await mobile.click();assert.equal(await mobile.getAttribute('aria-checked'),'false');
   await page.reload();assert.equal(await page.locator('html').getAttribute('data-color-mode'),'light');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
 }
 // Search must not detach/reappend the catalogue on each keystroke.
 await page.goto(BASE+'01-nova-academy/dist/courses/index.html?lang=en');
 await page.evaluate(()=>{window.__cardMoves=0;window.__observer=new MutationObserver(list=>list.forEach(m=>{window.__cardMoves+=[...m.addedNodes,...m.removedNodes].filter(n=>n.nodeType===1&&n.matches('[data-item]')).length;}));window.__observer.observe(document.querySelector('[data-item]').parentElement,{childList:true});});
 await page.locator('[data-filter-search]').fill('design');
 assert.equal(await page.evaluate(()=>window.__cardMoves),0);
 await page.locator('[data-filter-search]').fill('no matching course 123');
 assert.equal(await page.locator('[data-item]:visible').count(),0);
 await page.locator('[data-filter-search]').fill('');
 assert.ok(await page.locator('[data-item]:visible').count()>0);
 await page.evaluate(()=>window.__observer.disconnect());
 // Changes propagate to another open page without reloading.
 await page.setViewportSize({width:1440,height:1000});
 const url=BASE+'01-nova-academy/dist/saved/index.html?lang=en';
 await page.goto(url);const other=await context.newPage();await other.goto(url);
 await page.locator('.learner-profile > button').click();await page.locator('.learner-profile [data-theme-toggle]').click();
 await other.waitForFunction(()=>document.documentElement.dataset.colorMode==='dark');await other.close();
 // No storage permission: preference still works in memory.
 const blocked=await browser.newContext({reducedMotion:'reduce'});
 await blocked.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError');}});});
 const restricted=await blocked.newPage();await restricted.goto(url);
 await restricted.locator('.learner-profile > button').click();await restricted.locator('.learner-profile [data-theme-toggle]').click();
 assert.equal(await restricted.locator('html').getAttribute('data-color-mode'),'dark');
 if(contrastFailures.length) console.error(JSON.stringify(contrastFailures));
 assert.deepEqual(contrastFailures,[],'Contrast failures');
 assert.deepEqual(errors,[]);
 await fs.mkdir(path.join(ROOT,'.cache/appearance'),{recursive:true});
 await page.goto(BASE+'01-nova-academy/dist/ar/learn/'+courses[0].slug+'/index.html');
 await page.screenshot({path:path.join(ROOT,'.cache/appearance/classroom-dark-ar.png'),fullPage:true});
 console.log(`Appearance checks passed: ${count} bilingual route samples, four themes, keyboard, mobile, persistence, cross-tab and blocked storage.`);
} finally {await browser.close();}
