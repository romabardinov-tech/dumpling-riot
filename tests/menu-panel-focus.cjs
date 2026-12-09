'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const from=html.indexOf('function menuViewAllowed('),to=html.indexOf("document.querySelectorAll('[data-open-menu]').forEach",from);
assert(from>=0&&to>from);
const routes=['home','hero','map','mode','altar','journal','settings'];
let focused=null,journals=0;
const node=(id,props={})=>({id,isConnected:true,disabled:false,hidden:false,closest(){return this.hidden?this:null},focus(o){assert.equal(o.preventScroll,true);focused=this.id},...props});
const panels=routes.map(k=>node(k,{dataset:{menuPanel:k},hidden:k!=='home'}));
const openers=Object.fromEntries(routes.slice(1).map(k=>[k,node('open-'+k,{closest(){return panels[0].hidden?panels[0]:null}})]));
const back=node('back'),bar=node('bar',{hidden:true}),title=node('title'),body=node('body',{scrollTop:99});
const menu={dataset:{view:'home'},querySelector(s){return openers[s.match(/"([^"]+)"/)?.[1]]}};
const tabs=['hero','map','mode'].map(k=>node('tab-'+k,{dataset:{menuTab:k},setAttribute(n,v){this[n]=v}}));
const campaign=node('campaign',{closest(){return panels[0].hidden?panels[0]:null}});
const doc={getElementById(k){return {menu,menuBackBar:bar,menuBody:body,menuCurrentTitle:title,menuBack:back}[k]},querySelectorAll(s){return s==='[data-menu-tab]'?tabs:panels}};
const c=vm.createContext({document:doc,lang:'en',L:(a,b)=>a,renderJournal(){journals++}});
vm.runInContext(html.slice(from,to)+'this.navigate=setMenuTab;',c);
function check(route){assert.equal(menu.dataset.view,route);assert.equal(bar.hidden,route==='home');assert.equal(body.scrollTop,0);for(const p of panels)assert.equal(p.hidden,p.id!==route);for(const t of tabs)assert.equal(t['aria-pressed'],String(t.dataset.menuTab===route))}
for(const route of routes.slice(1)){
 assert.equal(c.navigate(route,openers[route]),true);check(route);assert.equal(focused,'back');
 assert.equal(c.navigate('home'),true);check('home');assert.equal(focused,'open-'+route);
}
assert.equal(journals,1);
c.navigate('mode',campaign);check('mode');c.navigate('home');assert.equal(focused,'campaign');
c.navigate('mode',campaign);campaign.disabled=true;c.navigate('home');assert.equal(focused,'open-mode');campaign.disabled=false;
c.navigate('hero',openers.hero);openers.hero.isConnected=false;c.navigate('map');check('map');c.navigate('home');assert.equal(focused,'open-map');
assert.equal(c.navigate('bogus'),false);check('home');
console.log('Menu navigation: all 6 panels, campaign origin, disabled/disconnected opener fallback and invalid route.');
