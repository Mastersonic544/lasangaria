import {expect,test,request as requestFactory,type APIRequestContext} from '@playwright/test';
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
 const overlap={...payload('Test chevauchement','19:30','20:00'),source:'phone'};
 const conflict=await request.post('/api/admin/bookings',{headers:h,data:overlap});expect(conflict.status()).toBe(409);
 const adjacent={...payload('Test limite contiguë','20:30','21:00'),source:'phone'};
 expect((await request.post('/api/admin/bookings',{headers:h,data:adjacent})).status()).toBe(201);
 const adjacentRoute='/api/admin/bookings/'+adjacent.idempotencyKey;
 expect((await request.patch(adjacentRoute,{headers:h,data:{status:'confirmed',expectedVersion:1,operationId:randomUUID()}})).status()).toBe(200);
 const {idempotencyKey:_id,privacyNoticeVersion:_version,acknowledged:_ack,...reschedule}=payload('Horaire modifié','19:30','20:00');void [_id,_version,_ack];
 expect((await request.patch(adjacentRoute,{headers:h,data:{expectedVersion:2,operationId:randomUUID(),details:reschedule,overrideReason:'Ne contourne pas le chevauchement'}})).status()).toBe(409);
 expect((await request.patch(route,{headers:h,data:{expectedVersion:2,operationId:randomUUID(),status:'completed'}})).status()).toBe(200);
 expect((await request.post('/api/admin/logout',{headers:h,data:{}})).status()).toBe(200);
 expect((await request.get(route)).status()).toBe(401);
});
test('simultaneous customers cannot hold the same slot, and declining releases it',async({request})=>{
 const a=payload('Premier client','12:00','14:00'),b=payload('Deuxième client','13:00','15:00');
 const outcomes=await Promise.all([a,b].map(data=>request.post('/api/bookings',{headers:h,data})));
 expect(outcomes.map(r=>r.status()).sort()).toEqual([201,409]);
 const winner=outcomes[0].status()===201?a:b,loser=winner===a?b:a;
 const rejected=outcomes.find(r=>r.status()===409)!;expect((await rejected.json()).error.code).toBe('overlap');
 await login(request);
 expect((await request.patch('/api/admin/bookings/'+winner.idempotencyKey,{headers:h,data:{expectedVersion:1,operationId:randomUUID(),status:'declined'}})).status()).toBe(200);
 expect((await request.post('/api/bookings',{headers:h,data:loser})).status()).toBe(201);
});
test('public mobile booking from a different timezone and screenshots',async({page})=>{
 const dir=process.env.SCREENSHOT_DIR??'/tmp/lasangria-screens';
 for(const w of [1440,1024,768,430,390,375,320]){await page.setViewportSize({width:w,height:w>700?960:844});await page.goto('/');await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>document.fonts.ready);await page.locator('.hero-scene img').evaluate(el=>(el as HTMLImageElement).decode());
 await expect(page.getByRole('heading',{level:1})).toHaveText('Cocktail doré');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(await page.locator('video').count()).toBe(0);await expect(page.locator('.hero-scene img')).toHaveJSProperty('complete',true);expect(await page.locator('.hero-scene img').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);await page.locator('#galerie').scrollIntoViewIfNeeded();await expect(page.locator('.masonry button').first()).toBeVisible();await page.evaluate(async()=>{const imgs=Array.from(document.images);for(const im of imgs)im.loading='eager';await Promise.all(imgs.map(im=>im.decode().catch(()=>{})));window.scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:dir+'/public-'+w+'.png',fullPage:true,animations:'disabled'});}
 await page.locator('.masonry button').first().click();await expect(page.getByRole('dialog',{name:'Galerie agrandie'})).toBeVisible();await page.keyboard.press('ArrowRight');await expect(page.getByRole('dialog',{name:'Galerie agrandie'})).toContainText('2 / 12');await page.keyboard.press('Escape');await expect(page.getByRole('dialog',{name:'Galerie agrandie'})).not.toBeVisible();
 await page.getByRole('link',{name:'Get in touch'}).first().click();await expect(page.getByRole('dialog')).toBeVisible();
 if(day().month!==day(tomorrow).month)await page.getByRole('button',{name:'Mois suivant'}).click();await page.getByRole('button',{name:day(tomorrow).setLocale('fr').toFormat('cccc d LLLL yyyy'),exact:true}).click();await page.getByLabel('Heure de début').fill('23:00');await page.getByLabel('Heure de fin').fill('01:00');await page.getByLabel('La fin est le lendemain').check();await page.getByRole('button',{name:'Continuer'}).click();await page.getByLabel('Ville / gouvernorat').fill('Sfax');await page.getByRole('button',{name:'Continuer'}).click();
 await page.getByLabel('Nom complet').fill('Essai mobile');await page.getByLabel('Téléphone').fill('21000000');await page.getByRole('button',{name:'Continuer'}).click();await page.getByRole('checkbox').check();
 await page.route('**/api/bookings',r=>r.abort(),{times:1});await page.getByRole('button',{name:'Confirmer ma demande'}).click();await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Connexion interrompue');await expect(page.getByText('Essai mobile',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Confirmer ma demande'}).click();await expect(page.getByRole('status')).toContainText('Merci, Essai');await page.screenshot({path:dir+'/demande-mobile.png'});
 await page.setViewportSize({width:1440,height:960});await page.goto('/admin/login');await page.getByLabel('Code d’accès').fill(code());await page.getByRole('button',{name:'Se connecter'}).click();await expect(page.getByRole('heading',{level:1})).toHaveText('Vue d’ensemble');await expect(page.getByRole('heading',{name:'Agenda du jour'})).toBeVisible();
 await page.screenshot({path:dir+'/admin-overview.png',fullPage:true});
 await page.goto('/admin/reservations');await expect(page.getByText('Essai mobile',{exact:true})).toBeVisible();await page.screenshot({path:dir+'/admin-list.png',fullPage:true});
 await page.goto('/admin/planning');await page.getByLabel('Jour',{exact:true}).fill(tomorrow);await expect(page.locator('.bar').filter({hasText:'Essai mobile'})).toBeVisible();await page.screenshot({path:dir+'/admin-planning.png',fullPage:true});
 await page.goto('/admin/calendrier');await expect(page.locator('.calendar button').first()).toBeVisible();await expect(page.locator('.calendar').getByText('Essai mobile',{exact:false}).first()).toBeVisible();await page.screenshot({path:dir+'/admin-calendar.png',fullPage:true});
});


test('pending requests can be confirmed and refused from the dashboard',async({page,request})=>{
 const accept=payload('Rendez-vous à confirmer','08:00','09:00');
 const reject=payload('Rendez-vous à refuser','07:00','08:00');
 for(const data of [accept,reject])expect((await request.post('/api/bookings',{headers:h,data})).status()).toBe(201);
 await login(request);
 const session=await request.storageState();
 await page.context().addCookies(session.cookies);
 await page.goto('/admin');
 const pending=page.locator('section').filter({has:page.getByRole('heading',{name:'Demandes en attente',exact:true})});
 page.on('dialog',dialog=>dialog.accept());
 for(const [data,label,status] of [[accept,'Confirmer','confirmed'],[reject,'Refuser','declined']] as const){
  const row=pending.locator('.booking-card').filter({hasText:data.name});
  await expect(row.getByRole('link',{name:'Appeler'})).toHaveAttribute('href','tel:+21620000000');
  await row.getByRole('button',{name:label,exact:true}).click();
  await expect(row).toHaveCount(0);
  const detail=await request.get('/api/admin/bookings/'+data.idempotencyKey);
  expect((await detail.json()).data.booking.status).toBe(status);
 }
 expect((await request.post('/api/bookings',{headers:h,data:payload('Créneau libéré','07:00','08:00')})).status()).toBe(201);
 expect((await request.post('/api/bookings',{headers:h,data:payload('Créneau bloqué','08:00','09:00')})).status()).toBe(409);
});

test('photo carousel and films are usable on a narrow screen',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/');
 await page.locator('#galerie').scrollIntoViewIfNeeded();
 const gallery=page.getByRole('region',{name:'Galerie de cocktails'});
 await expect(gallery.getByRole('button',{name:'Image précédente'})).toBeDisabled();
 await gallery.getByRole('button',{name:'Image suivante'}).click();
 await expect(gallery.getByRole('button',{name:'Image précédente'})).toBeEnabled();
 await gallery.locator('.rail > button').first().click();
 await expect(page.getByRole('dialog',{name:'Galerie agrandie'})).toBeVisible();
 await page.keyboard.press('Escape');
 const films=page.locator('#films');
 await films.scrollIntoViewIfNeeded();
 await expect(films.locator('video')).toHaveCount(0);
 await films.getByRole('button',{name:/Le bar en couleurs/}).click();
 await films.getByRole('button',{name:'Lire Le bar en couleurs'}).click();
 await expect(films.locator('video')).toHaveAttribute('src','/media/films/service-couleurs.mp4');
 await expect.poll(()=>films.locator('video').evaluate((el:HTMLVideoElement)=>el.readyState)).toBeGreaterThanOrEqual(2);
});

test('admin can rotate the access code and other sessions expire',async({page,request})=>{
 const other=await requestFactory.newContext({baseURL:origin});
 const loggedOut=await requestFactory.newContext({baseURL:origin});
 const newCode='Test only: '+randomUUID();
 try{
  await login(other);
  expect((await loggedOut.post('/api/admin/access-code',{headers:h,data:{currentCode:code(),newCode,confirmation:newCode}})).status()).toBe(401);
  await page.goto('/admin/login');
  await page.getByLabel('Code d’accès').fill(code());
  await page.getByRole('button',{name:'Se connecter'}).click();
  await page.getByRole('link',{name:'Paramètres'}).click();
  await expect(page.getByRole('heading',{name:'Changer le code d’accès'})).toBeVisible();
  expect((await page.request.post('/api/admin/access-code',{headers:h,data:{currentCode:'Code incorrect',newCode,confirmation:newCode}})).status()).toBe(422);
  await page.getByLabel('Code actuel').fill(code());
  await page.getByLabel('Nouveau code',{exact:true}).fill(newCode);
  await page.getByLabel('Confirmer le nouveau code').fill(newCode);
  await page.getByRole('button',{name:'Changer le code'}).click();
  await expect(page.getByRole('status')).toContainText('Code modifié');
  expect((await page.request.get('/api/admin/session')).status()).toBe(200);
  expect((await other.get('/api/admin/session')).status()).toBe(401);
  expect((await request.post('/api/admin/login',{headers:h,data:{code:code()}})).status()).toBe(401);
  expect((await request.post('/api/admin/login',{headers:h,data:{code:newCode}})).status()).toBe(200);
 }finally{await other.dispose();await loggedOut.dispose();}
});
