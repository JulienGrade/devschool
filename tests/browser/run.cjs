const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 const base=process.env.STOREFRONT_URL||'http://localhost:3000';const admin=process.env.ADMIN_URL||'http://localhost:3001';
 const errors=[];const page=await browser.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(base);await page.locator('.card').first().waitFor();await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('h1').innerText(),'Du code.\nDes idées.\nDu concret.');
  fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/storefront-desktop.png',fullPage:true});
  await page.getByLabel('Rechercher une formation').fill('PostgreSQL');await page.waitForTimeout(500);await page.locator('.card').first().waitFor();
  assert((await page.locator('.card').count())>=1);
  console.log('PASS catalogue search and desktop rendering');
  await page.goto(base+'/formations/symfony-api');await page.getByRole('button',{name:'C’est parti, je me lance'}).click();await page.goto(base+'/panier');await page.getByRole('heading',{name:'Prêt à construire ?'}).waitFor();
  await page.goto(base+'/inscription');await page.getByLabel('Votre prénom et nom').fill('Browser Test');await page.getByLabel('Adresse e-mail').fill(`browser-${Date.now()}@example.test`);await page.getByLabel('Mot de passe',{exact:true}).fill('BrowserTest2026!');await page.getByRole('button',{name:'Créer mon compte'}).click();await page.waitForURL('**/mes-formations');
  const cookies=await page.context().cookies();assert(cookies.some(c=>c.name.includes('devschool')&&c.httpOnly));
  await page.goto(base+'/panier');await page.getByRole('button',{name:'Confirmer mon panier'}).click();await page.waitForURL(/\/commandes\/[a-f0-9]{32}$/);
  await page.getByRole('button',{name:'Simuler un refus'}).click();await page.getByText('Simulation refusée. Vous pouvez réessayer.').waitFor();
  await page.getByRole('button',{name:'Simuler un paiement accepté'}).click();await page.getByText('Commande confirmée.',{exact:false}).waitFor();
  await page.getByRole('link',{name:'Entrer dans mon atelier'}).click();await page.getByRole('link',{name:'Continuer à construire'}).first().waitFor({timeout:30000});await page.getByRole('link',{name:'Continuer à construire'}).first().click();await page.getByRole('button',{name:'J’ai terminé cette étape'}).click();await page.getByRole('button',{name:'Terminée · Marquer à revoir'}).waitFor();
  await page.reload();await page.getByRole('button',{name:'Terminée · Marquer à revoir'}).waitFor();console.log('PASS registration, HttpOnly cookie, checkout, refused then accepted payment, lesson progress');
  await page.goto(base);await page.setViewportSize({width:390,height:844});await page.locator('.card').first().waitFor();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Horizontal overflow on mobile');await page.screenshot({path:'test-results/storefront-mobile.png',fullPage:true});console.log('PASS mobile viewport without horizontal overflow');
  const adminPage=await browser.newPage({viewport:{width:1440,height:1000}});await adminPage.goto(admin+'/connexion');await adminPage.getByLabel('Adresse e-mail').fill('admin@devschool.local');await adminPage.getByLabel('Mot de passe',{exact:true}).fill('AdminDevSchool2026!');await adminPage.getByRole('button',{name:'Ouvrir mon espace'}).click();await adminPage.waitForURL(admin+'/');await adminPage.getByRole('link',{name:'Façonner les parcours'}).waitFor();await adminPage.screenshot({path:'test-results/admin-desktop.png',fullPage:true});console.log('PASS admin authentication and dashboard');
  const res=await page.request.post(base+'/api/auth/logout',{headers:{Origin:'https://wrong-origin.example'},data:{}});assert.equal(res.status(),403);console.log('PASS cross-origin mutation rejected');
  assert.deepEqual(errors,[],'Browser runtime errors');console.log('BROWSER PASS');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
