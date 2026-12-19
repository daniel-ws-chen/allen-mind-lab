// One origin-local record per article avoids lost updates between different tabs.
const prefix = 'amlArticleSavedV1:';
const changed = 'aml-article-saved-change';

export function createCollection(manifest) {
  const articles = new Map();
  for (const a of manifest.articles) {
    if (!/^[a-z0-9-]+$/.test(a.slug) || a.articlePath !== '/articles/'+a.slug+'.html' ||
        !a.title || articles.has(a.slug)) throw Error('Invalid article');
    articles.set(a.slug,a);
  }
  if (!articles.size || articles.size !== manifest.counts.total) throw Error('Incomplete catalog');

  function savedAt(slug) {
    if (!articles.has(slug)) throw Error('Unknown article');
    const raw = localStorage.getItem(prefix+slug);
    if (raw === null) return null;
    if (!/^\d+$/.test(raw) || !Number.isFinite(new Date(Number(raw)).getTime())) {
      throw Error('Invalid saved date');
    }
    return Number(raw);
  }

  function setSaved(slug,on) {
    if (typeof on !== 'boolean') throw TypeError('Expected boolean');
    if ((savedAt(slug) !== null) === on) return;
    if (on) localStorage.setItem(prefix+slug,String(Date.now()));
    else localStorage.removeItem(prefix+slug);
    window.dispatchEvent(new Event(changed));
  }

  function list() {
    const items = [];
    for (const {slug,title,articlePath} of articles.values()) {
      const at = savedAt(slug);
      if (at !== null) items.push({slug,title,articlePath,savedAt:at});
    }
    return items.sort((a,b)=>b.savedAt-a.savedAt);
  }

  function subscribe(update) {
    const sync = e => { if (!e.key || e.key.startsWith(prefix)) update(); };
    const events = [changed,'storage','pageshow'];
    events.forEach(name=>window.addEventListener(name,sync));
    return () => events.forEach(name=>window.removeEventListener(name,sync));
  }
  return {savedAt,setSaved,list,subscribe};
}

const failure = '無法存取珍藏。請檢查瀏覽器的儲存設定或可用空間。';
function node(tag,text,cls) {
  const el = document.createElement(tag);
  if (cls) el.className=cls;
  el.textContent=text;
  return el;
}

export function mountArticle(manifest) {
  const store=createCollection(manifest);
  const path=location.pathname.replace(/\.html$/,'');
  const article=manifest.articles.find(a=>a.articlePath===path+'.html');
  const anchor=document.querySelector('[data-aml-share]');
  if (!article || !anchor || document.querySelector('.aml-keepsake')) return;
  const bar=node('div','','aml-keepsake');
  const button=node('button','珍藏文章');
  button.type='button';
  button.setAttribute('aria-label','珍藏文章');
  const link=node('a','查看我的珍藏 →');
  link.href='/my-aml.html#saved-articles';
  const status=node('span','');
  status.setAttribute('role','status');
  bar.append(button,link,status);
  // Normalize safe legacy share sections in memory, without editing article HTML.
  // Only touch a section with exactly the two known share/copy buttons.
  const legacyBox=anchor.closest('section.aml-article-share,section.aml-share,section.aml106-share');
  // Add the standard class only after verifying the share controls.
  // Unsupported legacy layouts keep their original appearance and behavior.
  const hasStandardActions=!!legacyBox?.querySelector('.aml-share-actions');
  const legacyButtons=legacyBox ? [...legacyBox.querySelectorAll('button')] : [];
  const hasConvertibleButtons=legacyButtons.length===2 &&
    legacyButtons[0]===legacyBox?.querySelector('[data-aml-share]') &&
    legacyButtons[1]===legacyBox?.querySelector('[data-aml-copy-link]') &&
    legacyButtons.every(b=>b.parentElement===legacyBox);
  if (legacyBox && (hasStandardActions || hasConvertibleButtons)) {
    legacyBox.classList.add('aml-share');
  }
  if (legacyBox && !legacyBox.querySelector('.aml-share-actions')) {
    const buttons=[...legacyBox.querySelectorAll('button')];
    const share=legacyBox.querySelector('[data-aml-share]');
    const copyButton=legacyBox.querySelector('[data-aml-copy-link]');
    if (buttons.length===2 && buttons[0]===share && buttons[1]===copyButton &&
        buttons.every(b=>b.parentElement===legacyBox)) {
      const actions=node('div','','aml-share-actions');
      share.before(actions);
      actions.append(share,copyButton);
      share.classList.add('aml-share-btn');
      copyButton.classList.add('aml-share-btn','secondary');
      const statusNode=legacyBox.querySelector('[data-aml-share-status]');
      if (statusNode) statusNode.classList.add('aml-share-status');
    }
  }
  const box=anchor.closest('.aml-share');
  const main=box?.closest('main');
  const actions=box?.querySelector('.aml-share-actions');
  const copy=box?.querySelector('.aml-share-copy');
  const footer=document.querySelector('section.aml-article-footer-nav');
  // Enhance only the standard structure; preserve legacy controls and their handlers.
  if (main && actions && actions.parentElement===box && actions.children.length===2 &&
      actions.contains(anchor) && actions.querySelector('[data-aml-copy-link]') &&
      [...actions.children].every(el=>el.matches('button')) &&
      (!copy || copy.parentElement===box)) {
    const intro=copy || node('div','','aml-share-copy');
    const kicker=node('small','AML · READING KEEPSAKE','aml-tail-kicker');
    const heading=node('strong','讓知識繼續旅行');
    const originalTitle=intro.querySelector('strong');
    if (originalTitle && originalTitle.textContent.trim()==='覺得這篇文章值得分享？') originalTitle.replaceWith(heading);
    else if (!originalTitle) intro.prepend(heading);
    if (!copy) intro.append(node('p','珍藏觸動您的文字，也將值得分享的觀點傳遞給他人。'));
    intro.prepend(kicker);
    if (!copy) box.prepend(intro);
    const controls=node('div','','aml-tail-controls');
    actions.before(controls);
    controls.append(bar,actions);
    box.classList.add('aml-reading-tail');
    box.setAttribute('aria-label','文章珍藏與分享');
    if (footer) {
      footer.classList.add('aml-reading-tail-nav');
      if (main.lastElementChild===box && main.nextElementSibling===footer) main.classList.add('aml-reading-tail-end');
      const grid=footer.querySelector('.aml-article-footer-nav__grid');
      const hub=grid?.querySelector('.aml-article-footer-nav__hub');
      if (hub && hub.parentElement===grid) grid.append(hub);
    }
    // Match the content column, not the full viewport or a fixed article width.
    const reference=box.closest('article') || main.querySelector('article') || main;
    const widthOf=el=>{
      const style=getComputedStyle(el);
      return Math.floor(el.clientWidth-parseFloat(style.paddingLeft||0)-parseFloat(style.paddingRight||0));
    };
    const resize=()=>{
      const width=Math.min(widthOf(reference),widthOf(box.parentElement));
      if (width>0) {
        const value=width+'px';
        if (box.style.getPropertyValue('--aml-tail-width')!==value) {
          box.style.setProperty('--aml-tail-width',value);
          footer?.style.setProperty('--aml-tail-width',value);
        }
      }
    };
    resize();
    if (typeof ResizeObserver==='function') {
      const observer=new ResizeObserver(resize);
      observer.observe(reference);
      if (reference!==box.parentElement) observer.observe(box.parentElement);
    } else window.addEventListener('resize',resize);
  } else {
    (anchor.closest('.aml-article-share,.aml-share,.aml106-share') || anchor.parentElement).before(bar);
  }
  function refresh() {
    try {
      const on=store.savedAt(article.slug)!==null;
      button.setAttribute('aria-pressed',String(on));
      button.textContent=on?'★ 已珍藏文章':'☆ 珍藏文章';
      status.textContent='';
    } catch {status.textContent=failure;}
  }
  button.onclick=()=>{
    const on=button.getAttribute('aria-pressed')!=='true';
    try {
      store.setSaved(article.slug,on);
      refresh();
      status.textContent=on?'已加入我的珍藏。':'已取消珍藏。';
    } catch {status.textContent=failure;}
  };
  store.subscribe(refresh);
  refresh();
}

async function mountShelf(panel) {
  const status=panel.querySelector('[role=status]');
  const list=panel.querySelector('[data-keepsakes]');
  let store;
  try {
    const res=await fetch('/data/articles-manifest.json',{cache:'no-cache'});
    if (!res.ok) throw Error('Unavailable');
    store=createCollection(await res.json());
  } catch {
    status.textContent='暫時無法載入文章目錄，請稍後重新整理。';
    return;
  }
  function refresh() {
    let items;
    try {items=store.list();} catch {status.textContent=failure;return;}
    status.textContent='';
    const active=document.activeElement;
    const old=active.closest('[data-keepsake-id]');
    const index=[...list.children].indexOf(old);
    const rows=items.map(item=>{
      const row=node('div','','myaml-personal__item');
      row.dataset.keepsakeId=item.slug;
      const link=node('a',item.title);
      link.href=item.articlePath;
      link.append(node('small','珍藏於 '+new Date(item.savedAt).toLocaleDateString('zh-TW')));
      const remove=node('button','取消珍藏');
      remove.type='button';
      remove.setAttribute('aria-label','取消珍藏「'+item.title+'」');
      remove.onclick=()=>{
        try {
          store.setSaved(item.slug,false);
          status.textContent='已取消珍藏「'+item.title+'」。';
        } catch {status.textContent=failure;}
      };
      row.append(link,remove);
      return row;
    });
    list.replaceChildren(...rows);
    if (!rows.length) list.append(node('p','在文章末尾按「☆ 珍藏文章」，就能把想重讀的文章留在這裡。','myaml-personal__empty'));
    if (index>=0) {
      const row=rows.find(r=>r.dataset.keepsakeId===old.dataset.keepsakeId) || rows[Math.min(index,rows.length-1)];
      (row?.querySelector(active.tagName) || panel.querySelector('h3')).focus();
    }
  }
  store.subscribe(refresh);
  refresh();
}
const panel=document.querySelector('[data-keepsake-panel]');
if (panel) mountShelf(panel);
