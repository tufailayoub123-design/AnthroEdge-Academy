import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url);
const {chromium}=require('playwright');
const origin='http://127.0.0.1:5173';
fs.mkdirSync('test-artifacts',{recursive:true});
const browser=await chromium.launch({headless:true});
const checks=[],errors=[];let page;
async function api(p,op,body={}){return p.evaluate(async({op,body})=>{const r=await fetch('/api?op='+op,{method:'POST',headers:{'Content-Type':'application/json','X-Academy':'1'},body:JSON.stringify(body)});return {status:r.status,body:await r.json()};},{op,body});}
async function ready(p){await p.getByText(/No sample statistics are generated/).waitFor({timeout:60000});}
async function signin(p){await p.goto(origin+'/signin-with-chatgpt?return_to=%2Fowner');await ready(p);}
try{
  const guest=await browser.newContext(),g=await guest.newPage();page=g;
  await g.goto(origin+'/owner');await g.getByRole('heading',{name:'Owner Dashboard',exact:true}).waitFor();
  assert.equal(await g.getByRole('link',{name:'Owner Dashboard',exact:true}).count(),0);
  assert.equal((await api(g,'owner-dashboard')).status,403);
  assert.equal(await g.getByRole('heading',{name:'Total registered students',exact:true}).count(),0);
  checks.push('Anonymous route and API block owner statistics; no owner navigation is exposed.');
  await guest.close();
  const owner=await browser.newContext({viewport:{width:1440,height:1050},acceptDownloads:true});page=await owner.newPage();
  page.on('pageerror',e=>errors.push(String(e)));await signin(page);
  const data=await api(page,'owner-dashboard');assert.equal(data.status,200);assert.equal(data.body.summary.students,0);assert.equal(data.body.summary.courses,null);
  assert.equal(await page.locator('.owner-nav nav a').count(),25);
  assert.equal(await page.getByLabel('Course filter').isDisabled(),true);
  await page.getByLabel('Student status',{exact:true}).selectOption('enabled');await page.getByRole('button',{name:'Apply filters',exact:true}).click();await ready(page);
  await page.getByRole('button',{name:'Remember filters',exact:true}).click();await page.getByText('Applied filters saved to your owner account.').waitFor();
  await page.reload();await ready(page);assert.equal(await page.getByLabel('Student status',{exact:true}).inputValue(),'enabled');
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Export CSV',exact:true}).click();const file=await pending;assert.equal(file.suggestedFilename(),'monthly-test-legacy-transactions.csv');
  await page.locator('.owner-nav').getByRole('link',{name:'Manage Courses',exact:false}).click();await page.getByText(/Requires your approval of Phase 2/).waitFor();assert.equal(await page.getByRole('button',{name:/lock course/i}).count(),0);
  await page.locator('.owner-nav').getByRole('link',{name:'Manage Notes',exact:true}).click();await page.getByRole('link',{name:/Open existing tool/}).click();await page.getByRole('heading',{name:'Materials',exact:true}).waitFor();
  await page.goto(origin+'/owner?section=activity');await ready(page);await page.getByRole('heading',{name:'Administrative activity',exact:true}).waitFor();
  await page.goto(origin+'/pyqs');await page.getByRole('navigation',{name:'PYQ examinations'}).waitFor();assert.match(await page.locator('.pyq-category').first().innerText(),/UGC NET/);
  checks.push('Owner database overview, 25 sections, filters, server-persisted preferences, CSV, dependency labels, existing notes and PYQ routes.');
  await owner.close();
  for(const [name,width,height,touch] of [['desktop',1440,1050,false],['tablet',820,1180,true],['phone',390,844,true]]){
    const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));await signin(page);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,name+' has horizontal page overflow');
    const heading=await page.locator('.owner-heading').evaluate(el=>({background:getComputedStyle(el).backgroundColor,color:getComputedStyle(el).color,ink:getComputedStyle(el).getPropertyValue('--ink').trim()}));
    assert.equal(heading.background,'rgba(0, 0, 0, 0)',name+' heading must not inherit the dark site navigation background');
    assert(heading.ink,'Theme text colour must be defined');
    if(touch){await page.getByRole('button',{name:'Reset',exact:true}).tap();await ready(page);}
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:'test-artifacts/owner-'+name+'.png',fullPage:true});
    checks.push(name+': responsive dashboard, corrected heading styles, no document overflow'+(touch?', touch Reset control verified.':'.'));
    await context.close();
  }
  assert.deepEqual(errors,[],'Browser page errors');
  fs.writeFileSync('test-artifacts/owner-browser-results.json',JSON.stringify({passed:true,checks,scope:'Actual application with isolated local D1 and existing development authentication. Chromium desktop/touch emulation, not physical-device or production-host certification.'},null,2));
  console.log(checks.map(x=>'PASS '+x).join('\n'));
}catch(e){if(page && !page.isClosed())await page.screenshot({path:'test-artifacts/owner-failure.png',fullPage:true}).catch(()=>{});fs.writeFileSync('test-artifacts/owner-browser-results.json',JSON.stringify({passed:false,error:String(e),checks,errors},null,2));throw e;}finally{await browser.close();}
