import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url);
const {chromium}=require('playwright');
const origin='http://127.0.0.1:5173';
fs.mkdirSync('test-artifacts',{recursive:true});
const browser=await chromium.launch({headless:true});
const results=[];let active;
async function saved(page){await page.getByRole('status').filter({hasText:/^Saved$/}).waitFor({timeout:30000});}
async function hub(page){await page.goto(origin+'/pyqs',{waitUntil:'domcontentloaded'});await page.getByRole('navigation',{name:'PYQ examinations'}).waitFor({timeout:60000});}
try{
  const ctx=await browser.newContext({viewport:{width:1440,height:1000}}),page=await ctx.newPage();active=page;
  page.on('pageerror',error=>fs.appendFileSync('test-artifacts/pyq-browser-errors.log',String(error)+'\n'));
  // An external PDF is deliberately not a prerequisite for checking our controls.
  await ctx.route('https://nta.ac.in/**',route=>route.abort());
  await hub(page);
  const labels=await page.getByRole('navigation',{name:'PYQ examinations'}).locator('a strong').allTextContents();
  assert.deepEqual(labels.slice(0,3),['UGC NET PYQs','WBSET PYQs','JKSET PYQs']);
  await page.getByRole('link',{name:'View December 2026',exact:true}).click();
  await page.getByRole('heading',{name:'December 2026 papers',exact:true}).waitFor();
  assert.equal(await page.getByRole('heading',{name:'Official paper + interactive answer sheet',exact:true}).count(),0);
  await page.getByRole('navigation',{name:'PYQ examinations'}).getByRole('link',{name:/WBSET PYQs/}).click();
  await page.getByRole('heading',{name:'WBSET PYQs',exact:true}).waitFor();
  assert(!new URL(page.url()).searchParams.has('session'));
  await page.getByRole('navigation',{name:'PYQ examinations'}).getByRole('link',{name:/UGC NET PYQs/}).click();
  await page.screenshot({path:'test-artifacts/pyqs-desktop.png',fullPage:true});
  await page.getByRole('link',{name:'Start June practice sheet',exact:true}).click();
  await page.getByRole('heading',{name:'Official paper + interactive answer sheet',exact:true}).waitFor();
  await page.getByRole('button',{name:'Option 2',exact:true}).click();await saved(page);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Option 2',exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Option 2',exact:true}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'Anthropology',exact:true}).click();
  await page.getByRole('heading',{name:'Question 51',exact:true}).waitFor();
  await page.getByRole('button',{name:'Option 3',exact:true}).click();
  await page.getByRole('button',{name:'Mark for review',exact:true}).click();await saved(page);
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Finish practice sheet',exact:true}).click();await saved(page);
  await page.getByRole('heading',{name:'Practice sheet saved for review',exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Option 3',exact:true}).isDisabled(),true);
  const stored=await page.evaluate(async()=>{const r=await fetch('/api?op=init',{method:'POST',headers:{'Content-Type':'application/json','X-Academy':'1'},body:'{}'});return (await r.json()).saved['pyq-worksheet:ugc-net:june-2026:anthropology'];});
  assert.equal(stored.answers[1],2);assert.equal(stored.answers[51],3);assert.equal(stored.flagged[51],true);assert(stored.submittedAt);
  const downloadEvent=page.waitForEvent('download');await page.getByRole('button',{name:'Export my answers',exact:true}).click();const download=await downloadEvent;
  await download.saveAs('test-artifacts/worksheet-export.json');const exported=JSON.parse(fs.readFileSync('test-artifacts/worksheet-export.json','utf8'));assert.match(exported.grading,/Ungraded/);assert.equal(exported.answers[51],3);
  await page.screenshot({path:'test-artifacts/june-worksheet-desktop.png',fullPage:true});
  results.push('Desktop: UGC NET first; separate sessions; state exam links; answer selection; autosave and reload; review marks; ungraded finish; JSON export');
  await ctx.close();active=null;
  for(const [name,width,height] of [['tablet',820,1180],['phone',390,844]]){
    const touch=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await touch.newPage();active=p;
    await touch.route('https://nta.ac.in/**',route=>route.abort());await hub(p);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,name+' PYQ page overflow');
    await p.screenshot({path:'test-artifacts/pyqs-'+name+'.png',fullPage:true});
    await p.getByRole('link',{name:'Start June practice sheet',exact:true}).tap();
    await p.getByRole('button',{name:'Option 4',exact:true}).tap();await saved(p);
    assert.equal(await p.getByRole('button',{name:'Option 4',exact:true}).getAttribute('aria-pressed'),'true');
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,name+' worksheet overflow');
    await p.screenshot({path:'test-artifacts/june-worksheet-'+name+'.png',fullPage:true});
    results.push(name+': no horizontal page overflow; touch selection and save');await touch.close();active=null;
  }
  fs.writeFileSync('test-artifacts/pyq-browser-results.json',JSON.stringify({passed:true,results,scope:'Chromium with desktop and emulated touch viewports. External NTA PDF access is not tested; no physical iPad/iPhone claim.'},null,2));
  console.log(results.map(x=>'PASS '+x).join('\n'));
}catch(error){if(active && !active.isClosed())await active.screenshot({path:'test-artifacts/pyq-failure.png',fullPage:true}).catch(()=>{});fs.writeFileSync('test-artifacts/pyq-browser-results.json',JSON.stringify({passed:false,error:String(error),results},null,2));throw error;}finally{await browser.close();}
