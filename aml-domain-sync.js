/* AML Manifest Domain Sync · Phase 2
   Source of truth: /data/articles-manifest.json
   Static HTML stays visible as a fallback if JavaScript or network loading fails.
*/
(() => {
  "use strict";

  const sections = Array.from(document.querySelectorAll(".aml-domain-catalog[data-domain]"));
  const badges = Array.from(document.querySelectorAll("[data-aml-count]"));
  if (!sections.length && !badges.length) return;

  const allowed = new Set(["total"]);
  const source = "/data/articles-manifest.json";

  const make = (tag,className,text) => {
    const node=document.createElement(tag);
    if(className) node.className=className;
    node.textContent=text;
    return node;
  };

  const dateLabel = date => (date || "").replace(/-/g,".");

  const renderCard = (article,domain) => {
    const a=make("a","aml-domain-catalog__card","");
    a.href='/articles/'+article.slug+'.html?from='+domain;
    const meta = article.cardMeta || [dateLabel(article.date), article.tag].filter(Boolean).join(" · ");
    a.append(
      make("div","aml-domain-catalog__meta",meta),
      make("h3","",article.title || "Untitled"),
      make("p","",article.summary || ""),
      make("span","aml-domain-catalog__read","閱讀文章 →")
    );
    return a;
  };

  const applyBadge = (badge, counts) => {
    const domain=badge.dataset.amlCount;
    if(!allowed.has(domain) || counts[domain] == null) return;
    const count=counts[domain];
    const template=badge.dataset.amlCountTemplate || "{count}";
    badge.textContent=template.replaceAll("{count}",String(count));
    if (badge.hasAttribute("aria-label")) {
      badge.setAttribute("aria-label", badge.getAttribute("aria-label").replace(/\d+/, String(count)));
    }
  };

  fetch(source,{cache:"no-store",credentials:"same-origin"})
    .then(response => {
      if(!response.ok) throw new Error("Manifest HTTP "+response.status);
      return response.json();
    })
    .then(manifest => {
      const articles=Array.isArray(manifest.articles) ? manifest.articles : [];
      if(!articles.length) throw new Error("Manifest contains no articles");

      const halls = manifest.halls || Object.fromEntries(Object.keys(manifest.counts).filter(k => k !== "total").map(k => [k,k]));
      const counts={total:articles.length};
      for (const domain of Object.keys(halls)) {
        allowed.add(domain);
        counts[domain]=0;
      }
      for(const article of articles){
        const domains=Array.isArray(article.domains) ? article.domains : [];
        for(const domain of domains){
          if(Object.prototype.hasOwnProperty.call(counts,domain)) counts[domain] += 1;
        }
      }

      // Update explicit count labels anywhere on the page.
      badges.forEach(badge => applyBadge(badge,counts));

      // Rebuild each topic-hall catalog from the same manifest.
      sections.forEach(section => {
        const domain=section.dataset.domain;
        if(!allowed.has(domain) || domain === "total") return;
        const matching=articles
          .filter(article => Array.isArray(article.domains) && article.domains.includes(domain))
          .sort((a,b)=>(b.date||"").localeCompare(a.date||"") || (Number(a.order)||0)-(Number(b.order)||0));

        const grid=section.querySelector(".aml-domain-catalog__grid");
        const countBox=section.querySelector(".aml-domain-catalog__count");
        if(grid){
          const fragment=document.createDocumentFragment();
          matching.forEach(article => fragment.appendChild(renderCard(article,domain)));
          grid.replaceChildren(fragment);
if(document.querySelector('#mg-find')&&matching.length){
let data=Object.fromEntries(matching.map(x=>['/articles/'+x.slug+'.html',[x.domains,x.keywords,x.date]])),f=document.querySelector('#mg-find'),g=document.querySelector('.aml-domain-catalog__grid'),q=f.querySelector('input'),c=f.querySelector('#cross'),sort=f.querySelector('#sort'),cards=[...g.querySelectorAll('a')].map(el=>{let [d,k,date]=data[new URL(el.href).pathname];return {el,d,date,s:[el.querySelector('h3').textContent,el.querySelector('p').textContent,k].join(' ').toLowerCase()}})
for(let [v,t] of Object.entries(halls)){if(v===domain)continue;let n=cards.filter(x=>x.d.includes(v)).length;if(n)c.add(new Option(t+' ('+n+')',v))}
function run(){let n=0;for(let x of [...cards].sort((x,y)=>(sort.selectedIndex?1:-1)*x.date.localeCompare(y.date))){x.el.hidden=!!(c.value&&!x.d.includes(c.value))||!q.value.toLowerCase().trim().split(/\s+/).every(t=>x.s.includes(t));if(!x.el.hidden)n++;g.append(x.el)}f.querySelector('output').textContent=n?'顯示 '+n+' / '+cards.length+' 篇':'查無文章，請換個關鍵字或清除條件。'}
f.oninput=run;f.onreset=()=>setTimeout(run,0);f.onsubmit=e=>{e.preventDefault();run()};f.hidden=false;section.querySelector(".search-hint").hidden=false;let jump=document.querySelector(".aml-hall-switch a[href*=library]");if(jump){jump.href="#mg-find";jump.onclick=()=>setTimeout(()=>q.focus({preventScroll:true}),80)}run();
}
        }
        if(countBox){
          const strong=countBox.querySelector("strong");
          if(strong) strong.textContent=String(matching.length);
          countBox.setAttribute("aria-label",`本領域收錄 ${matching.length} 篇文章`);
        }
      });
    })
    .catch(error => {
      // Keep the verified static fallback visible rather than showing an empty state.
      console.warn("AML manifest sync: using static fallback.",error);
    });
})();
