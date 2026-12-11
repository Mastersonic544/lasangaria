import {expect,test,type APIRequestContext} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {day} from '../lib/booking';
const origin='http://127.0.0.1:3000',h={origin};
const tomorrow=day().plus({days:1}).toISODate()!;
const payload=(name:string,start='17:30',end='20:30')=>({idempotencyKey:randomUUID(),eventType:'wedding',date:tomorrow,start,end,nextDay:false,city:'Sfax',guests:35,name,phone:'20000000',privacyNoticeVersion:'v1',acknowledged:true});
const code=()=>{if(!process.env.DEMO_ADMIN_CODE)throw Error('Missing local-only test code.');return process.env.DEMO_ADMIN_CODE;};
async function login(request:APIRequestContext){expect((await request.post('/api/admin/login',{headers:h,data:{code:code()}})).status()).toBe(200);}
test('public request survives retry; admin state and audit persist',async({request})=>{
 for(const path of ['session','bookings','overview','audit','bookings/'+randomUUID()])expect((await request.get('/api/admin/'+path)).status()).toBe(401);
 const redirect=await request.get('/admin',{maxRedirects:0});expect(redirect.headers()['location']).toBe('/admin/login');
 const current=payload('Test pipeline');expect((await request.post('/api/bookings',{headers:{origin:'https://invalid.example'},data:current})).status()).toBe(403);
 expect((await request.post('/api/bookings',{headers:h,data:{...current,date:'2020-01-01'}})).status()).toBe(422);
 expect((await request.post('/api/bookings',{headers:h,data:{...current,phone:'fake'}})).status()).toBe(422);
 const a=await request.post('/api/bookings',{headers:h,data:current});expect(a.status()).toBe(201);const one=(await a.json()).data;expect(Object.keys(one).sort()).toEqual(['reference','state']);
 const b=await request.post('/api/bookings',{headers:h,data:current});expect(b.status()).toBe(200);expect((await b.json()).data).toEqual(one);
 expect((await request.post('/api/bookings',{headers:h,data:{...current,name:'Autre exemple'}})).status()).toBe(409);
 expect((await request.get('http://127.0.0.1:9000/operations/bookings.json?ns=demo-lasangria-default-rtdb')).status()).toBe(401);
 await login(request);
 const d=await request.get('/api/admin/bookings/'+current.idempotencyKey);expect(d.status()).toBe(200);const initial=(await d.json()).data;expect(initial.booking.status).toBe('pending');expect(initial.history).toHaveLength(1);expect(initial.booking.requestHash).toBeUndefined();
 const route='/api/admin/bookings/'+current.idempotencyKey;
 const change={status:'confirmed',expectedVersion:1,operationId:randomUUID()};
 const change1=await request.patch(route,{headers:h,data:change});expect(change1.status()).toBe(200);expect((await change1.json()).data.version).toBe(2);
 expect((await request.patch(route,{headers:h,data:change})).status()).toBe(200);
 expect((await request.patch(route,{headers:h,data:{...change,operationId:randomUUID()}})).status()).toBe(409);
 for(const [start,end,name] of [['19:30','20:00','Test chevauchement'],['20:30','21:00','Test limite contiguë']]){
 const val={...payload(name,start,end),source:'phone'};expect((await request.post('/api/admin/bookings',{headers:h,data:val})).status()).toBe(201);
 const route2='/api/admin/bookings/'+val.idempotencyKey, attempt={status:'confirmed',expectedVersion:1,operationId:randomUUID()};
 const isConflict=start==='19:30'; expect((await request.patch(route2,{headers:h,data:attempt})).status()).toBe(isConflict?409:200);
 if(isConflict){expect((await request.patch(route2,{headers:h,data:{...attempt,overrideReason:'Deux équipes de démonstration'}})).status()).toBe(200);const row=(await (await request.get(route2)).json()).data;expect(row.history.some((a:{action:string})=>a.action==='overlap_override')).toBe(true);}
 }
 expect((await request.patch(route,{headers:h,data:{expectedVersion:2,operationId:randomUUID(),status:'completed'}})).status()).toBe(200);
 expect((await request.post('/api/admin/logout',{headers:h,data:{}})).status()).toBe(200);
 expect((await request.get(route)).status()).toBe(401);
});
test('public mobile booking from a different timezone and screenshots',async({page})=>{
 const dir=process.env.SCREENSHOT_DIR??'/tmp/lasangria-screens';
 for(const w of [1440,1024,768,390,360]){await page.setViewportSize({width:w,height:w>700?960:844});await page.goto('/');await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>document.fonts.ready);await page.locator('.hero-visual > img').evaluate(el=>(el as HTMLImageElement).decode());
 await expect(page.getByRole('heading',{level:1})).toContainText('partout');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(await page.locator('video').count()).toBe(0);await expect(page.locator('.hero-visual > img')).toHaveJSProperty('complete',true);expect(await page.locator('.hero-visual > img').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);await page.locator('#galerie').scrollIntoViewIfNeeded();await expect(page.locator('.rail button').first()).toBeVisible();await page.evaluate(async()=>{const imgs=Array.from(document.images);for(const im of imgs)im.loading='eager';await Promise.all(imgs.map(im=>im.decode().catch(()=>{})));window.scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:dir+'/public-'+w+'.png',fullPage:true,animations:'disabled'});}
 await page.locator('.rail button').first().click();await expect(page.getByRole('dialog',{name:'Galerie agrandie'})).toBeVisible();await page.keyboard.press('ArrowRight');await expect(page.getByRole('dialog',{name:'Galerie agrandie'})).toContainText('2 / 9');await page.keyboard.press('Escape');await expect(page.getByRole('dialog',{name:'Galerie agrandie'})).not.toBeVisible();
 await page.getByRole('link',{name:'Réserver mon événement'}).first().click();await expect(page.getByRole('dialog')).toBeVisible();
 await page.getByLabel('Date',{exact:true}).fill(tomorrow);await page.getByLabel('Heure de début').fill('23:00');await page.getByLabel('Heure de fin').fill('01:00');await page.getByLabel('La fin est le lendemain').check();await page.getByLabel('Ville / gouvernorat').fill('Sfax');await page.getByRole('button',{name:'Continuer'}).click();
 await page.getByLabel('Nom complet').fill('Essai mobile');await page.getByLabel('Téléphone').fill('21000000');await page.getByRole('button',{name:'Continuer'}).click();await page.getByRole('checkbox').check();
 await page.route('**/api/bookings',r=>r.abort(),{times:1});await page.getByRole('button',{name:'Confirmer ma demande'}).click();await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Connexion interrompue');await expect(page.getByText('Essai mobile',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Confirmer ma demande'}).click();await expect(page.getByRole('status')).toContainText('Merci, Essai');await page.screenshot({path:dir+'/demande-mobile.png'});
 await page.setViewportSize({width:1440,height:960});await page.goto('/admin/login');await page.getByLabel('Code d’accès').fill(code());await page.getByRole('button',{name:'Se connecter'}).click();await expect(page.getByRole('heading',{level:1})).toHaveText('Vue d’ensemble');await expect(page.getByRole('heading',{name:'Agenda du jour'})).toBeVisible();
 await page.screenshot({path:dir+'/admin-overview.png',fullPage:true});
 await page.goto('/admin/reservations');await expect(page.getByText('Essai mobile',{exact:true})).toBeVisible();await page.screenshot({path:dir+'/admin-list.png',fullPage:true});
 await page.goto('/admin/planning');await page.getByLabel('Jour',{exact:true}).fill(tomorrow);await expect(page.locator('.bar').filter({hasText:'Essai mobile'})).toBeVisible();await page.screenshot({path:dir+'/admin-planning.png',fullPage:true});
 await page.goto('/admin/calendrier');await expect(page.locator('.calendar button').first()).toBeVisible();await expect(page.locator('.calendar').getByText('Essai mobile',{exact:false}).first()).toBeVisible();await page.screenshot({path:dir+'/admin-calendar.png',fullPage:true});
});
