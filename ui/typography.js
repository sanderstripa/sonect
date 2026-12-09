// Only explicitly linked Sonect pages run this; never inject into web content.
// Sonect pages use the system UI font (as Chromium does); nothing to load.
window.sonectTypographyReady = Promise.resolve().then(() => {
  document.documentElement.classList.add('typography-ready');
  return true;
});

// Native title bubbles do not follow page styling. Own pages
// use one semantic tooltip and ARIA; never leave a competing native title.
const sonectNormalizeTitles=root=>{
  const nodes=[...(root.matches?.('[title]')?[root]:[]),...root.querySelectorAll('[title]')];
  for(const node of nodes){const title=node.getAttribute('title');if(title){node.dataset.tooltip=title;if(!node.textContent.trim()&&(!node.getAttribute('aria-label')||node.getAttribute('aria-label')===node.dataset.tooltipLabel)){node.setAttribute('aria-label',title);node.dataset.tooltipLabel=title;}}node.removeAttribute('title');}
};
sonectNormalizeTitles(document);
new MutationObserver(records=>{for(const r of records){if(r.type==='attributes')sonectNormalizeTitles(r.target);else for(const node of r.addedNodes)if(node.nodeType===1)sonectNormalizeTitles(node);}}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['title']});
(() => {
  const tip=document.createElement('div');tip.className='sonect-type-tooltip';
  tip.id='sonect-type-tooltip';tip.setAttribute('role','tooltip');tip.hidden=true;
  document.body.append(tip);
  let owner=null,timer=0,previousDescription=null,expanded=false;
  const hide=()=>{
    clearTimeout(timer);tip.hidden=true;
    if(expanded){expanded=false;if(!document.querySelector('.suggestions.visible'))window.browserShell?.setSuggestionsHeight(0);}
    if(owner){if(previousDescription===null)owner.removeAttribute('aria-describedby');else owner.setAttribute('aria-describedby',previousDescription);}
    owner=null;
  };
  const show=(node)=>{
    if(!node||node===owner||node.closest('.reader-article')||window.sonectTabHoverCard?.handles(node))return;
    hide();owner=node;previousDescription=node.getAttribute('aria-describedby');
    timer=setTimeout(()=>{
      const label=node.dataset.tooltip||node.title;if(!node.isConnected||!label)return hide();
      tip.textContent=label;tip.hidden=false;
      const r=node.getBoundingClientRect(),size=tip.getBoundingClientRect();
      tip.style.left=Math.max(8,Math.min(r.left,innerWidth-size.width-8))+'px';
      const below=r.bottom+8;
      const toolbar=!!node.closest('.browser-toolbar');
      tip.style.top=(toolbar?below:(below+size.height+8<=innerHeight?below:Math.max(8,r.top-size.height-8)))+'px';
      if(toolbar){expanded=true;window.browserShell?.setSuggestionsHeight(Math.ceil(below+size.height+8));}
      node.setAttribute('aria-describedby',[previousDescription,tip.id].filter(Boolean).join(' '));
    },420);
  };
  document.addEventListener('pointerover',event=>show(event.target.closest('[title],[data-tooltip]')));
  document.addEventListener('pointerout',event=>{if(owner&&!owner.contains(event.relatedTarget))hide();});
  document.addEventListener('focusin',event=>show(event.target.closest('[title],[data-tooltip]')));
  document.addEventListener('focusout',hide);
  document.addEventListener('pointerdown',hide);
  document.addEventListener('keydown',hide);
  document.addEventListener('scroll',hide,true);
  window.addEventListener('resize',()=>{if(!expanded)hide();});
  window.addEventListener('blur',hide);
})();

(()=>{
 const script=document.createElement('script');script.src=new URL('select-control.js',document.currentScript.src).href;script.async=false;
 window.sonectSelectReady=new Promise((resolve,reject)=>{script.onload=()=>Promise.resolve(window.sonectSelectControlsReady).then(resolve,reject);script.onerror=()=>reject(Error('Sonect controls could not be loaded'));});
 window.sonectSelectReady.catch(error=>console.error('Sonect controls:',error));document.head.append(script);
})();
