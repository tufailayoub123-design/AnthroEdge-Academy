import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url);
const {chromium}=require('playwright');
const origin='http://127.0.0.1:5173';
fs.mkdirSync('test-artifacts',{recursive:true});
const browser=await chromium.launch({headless:true});
const results=[];
let activePage;
async function poll(fn,message){for(let i=0;i<100;i++){if(await fn())return;await new Promise(resolve=>setTimeout(resolve,200));}throw Error(message);}
async function signIn(page){await page.goto(origin+'/signin-with-chatgpt?return_to=%2Fadmin');await page.getByRole('heading',{name:'Academy owner desk',exact:true}).waitFor({timeout:60000});}
async function api(page,op,data={}){return page.evaluate(async({op,data})=>{const response=await fetch('/api?op='+op,{method:'POST',headers:{'Content-Type':'application/json','X-Academy':'1'},body:JSON.stringify(data)});const result=await response.json();if(!response.ok)throw Error(result.error);return result;},{op,data});}
async function openEditor(page){await page.getByRole('button',{name:'Manage Pages',exact:true}).click();await page.locator('article.card').filter({has:page.getByRole('heading',{name:'Browser verification page',exact:true})}).getByRole('button',{name:'Edit page',exact:true}).click();}
try {
  const owner=await browser.newContext({viewport:{width:1440,height:1000}}),page=await owner.newPage();activePage=page;
  page.on('pageerror',error=>fs.appendFileSync('test-artifacts/browser-errors.log',String(error)+'\n'));
  await signIn(page);
  await page.getByRole('button',{name:'Create page',exact:true}).click();
  await page.getByLabel('Page or item title',{exact:true}).fill('Browser verification page');
  await page.getByLabel('Permanent page URL',{exact:true}).fill('/browser-verification');
  await page.getByLabel('Section text',{exact:true}).fill('Published first version');
  await page.getByRole('button',{name:'Save Draft',exact:true}).click();
  await poll(async()=>(await api(page,'cms-list')).documents.some(doc=>doc.slug==='/browser-verification' && doc.draft.value.blocks[0].text==='Published first version'),'Draft did not persist');
  await page.getByRole('button',{name:'Publish',exact:true}).click();
  await poll(async()=>(await api(page,'cms-page',{path:'/browser-verification'})).document?.value.blocks[0].text==='Published first version','Publish failed');
  const guest=await browser.newContext({viewport:{width:1280,height:900}}),guestPage=await guest.newPage();
  await guestPage.goto(origin+'/browser-verification');await guestPage.getByRole('heading',{name:'Published first version',exact:true}).waitFor();
  assert.equal(await guestPage.getByRole('link',{name:'Edit Website',exact:true}).count(),0);
  await page.getByLabel('Section text',{exact:true}).fill('Private second draft');
  await poll(async()=>(await api(page,'cms-list')).documents.some(doc=>doc.slug==='/browser-verification' && doc.draft.value.blocks[0].text==='Private second draft'),'Autosave did not persist');
  await page.reload();await page.getByRole('heading',{name:'Academy owner desk',exact:true}).waitFor();await openEditor(page);
  assert.equal(await page.getByLabel('Section text',{exact:true}).inputValue(),'Private second draft');
  await guestPage.reload();await guestPage.getByRole('heading',{name:'Published first version',exact:true}).waitFor();
  await page.getByLabel('Add a section',{exact:true}).selectOption('text');
  await page.getByLabel('Section text',{exact:true}).fill('Second section');
  await page.getByRole('button',{name:'Move section 2 up',exact:true}).click();
  await page.getByRole('button',{name:'Save Draft',exact:true}).click();
  await poll(async()=>(await api(page,'cms-list')).documents.some(doc=>doc.slug==='/browser-verification' && doc.draft.value.blocks[0].type==='text'),'Section reorder did not persist');
  await page.getByRole('button',{name:'Preview',exact:true}).click();await page.getByRole('button',{name:'Mobile',exact:true}).click();
  await page.frameLocator('iframe[title="Mobile website preview"]').getByRole('heading',{name:'Private second draft',exact:true}).waitFor();
  await page.screenshot({path:'test-artifacts/cms-mobile-preview.png',fullPage:true});
  results.push('Create, edit, autosave, reload, publish, private draft isolation, section reorder and mobile preview');
  await guest.close();await owner.close();activePage=null;
  for(const [name,width,height,touch] of [['desktop',1440,1000,false],['tablet',820,1180,true],['phone',390,844,true]]) {
    const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch}),view=await context.newPage();activePage=view;
    await signIn(view);await openEditor(view);
    assert.equal(await view.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,name+' viewport has horizontal overflow');
    if(touch){await view.getByRole('button',{name:'Move section 1 down',exact:true}).tap();await view.getByRole('button',{name:'Save Draft',exact:true}).tap();await poll(async()=>!await view.getByRole('button',{name:'Save Draft',exact:true}).isDisabled(),'Touch save did not finish');}
    await view.screenshot({path:'test-artifacts/cms-'+name+'.png',fullPage:true});
    results.push(name+': editor without page overflow'+(touch?', touch reorder/save works':''));await context.close();activePage=null;
  }
  console.log('PASS '+results.join('\nPASS '));
  fs.writeFileSync('test-artifacts/cms-ui-results.json',JSON.stringify({passed:true,results,scope:'Chromium desktop and touch viewport emulation, not physical iPad/iPhone Safari certification'},null,2));
} catch(error) {
  if(activePage && !activePage.isClosed()){await activePage.screenshot({path:'test-artifacts/failure.png',fullPage:true}).catch(()=>{});fs.writeFileSync('test-artifacts/failure-page.txt',await activePage.locator('body').innerText().catch(()=>''));}
  fs.writeFileSync('test-artifacts/cms-ui-results.json',JSON.stringify({passed:false,error:String(error),results},null,2));throw error;
} finally {await browser.close();}
