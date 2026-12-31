/** Un point d'entrée de test commun, compatible Chromium, WebKit et Firefox. */
const playwright = require('playwright');
const nom = process.env.JIGO_BROWSER || 'chromium';
if (!['chromium','webkit','firefox'].includes(nom)) throw new Error('Navigateur de test inconnu : '+nom);
const lancer = () => playwright[nom].launch({
  headless:true,
  ...(nom==='chromium'?{executablePath:process.env.JIGO_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']}:{}),
});
const contexte = (browser,width) => browser.newContext({
  viewport:{width,height:844},hasTouch:width<600,...(nom==='firefox'?{}:{isMobile:width<600}),
});
module.exports={lancer,contexte,nom};
