// Share the article list across reading controls for this page only.
const loadAmlArticleManifest = (() => {
  let pending;
  return () => {
    if (!pending) {
      pending = fetch('/data/articles-manifest.json', { cache: 'no-cache' })
        .then(response => {
          if (!response.ok) throw new Error('Article manifest unavailable');
          return response.json();
        })
        .catch(error => {
          pending = undefined;
          throw error;
        });
    }
    return pending;
  };
})();

/* AML Article Share resilient delegation — global, accessible, progressive enhancement. */
(function () {
  'use strict';
  function show(message, button) {
    var box = button.closest('.aml-share');
    var status = box && box.querySelector('[data-aml-share-status]');
    if (status) { status.setAttribute('role', 'status'); status.textContent = message; }
  }
  function shareUrl() {
    var canonical = document.querySelector('link[rel="canonical"]');
    return canonical ? canonical.href : location.href;
  }
  function manual(url, button) {
    var box = button.closest('.aml-share');
    if (!box) return;
    var field = box.querySelector('[data-aml-manual-link]');
    if (!field) {
      field = document.createElement('input');
      field.type = 'text';
      field.readOnly = true;
      field.setAttribute('data-aml-manual-link', '');
      field.setAttribute('aria-label', '可手動複製的文章網址');
      field.style.cssText = 'display:block;width:min(100%,640px);margin-top:12px;padding:10px;border:1px solid #9cabb7;border-radius:8px;font-size:1rem';
      (box.querySelector('[data-aml-share-status]') || box).insertAdjacentElement('afterend', field);
    }
    field.value = url;
    field.focus();
    field.select();
    show('無法自動複製，請複製已選取的文章網址。', button);
  }
  async function copy(url, button) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        show('文章連結已複製 ✓', button);
        return;
      }
    } catch (_) {}
    var area = document.createElement('textarea');
    area.value = url;
    area.readOnly = true;
    area.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(area);
    area.focus(); area.select();
    var copied = false;
    try { copied = document.execCommand('copy'); } catch (_) {}
    area.remove();
    if (copied) show('文章連結已複製 ✓', button);
    else manual(url, button);
  }
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;
    var button = target.closest('[data-aml-share], [data-aml-copy-link]');
    if (!button || !button.closest('.aml-share')) return;
    event.preventDefault();
    event.stopImmediatePropagation(); // Prevent legacy per-page/share handlers from double firing.
    var url = shareUrl();
    if (button.hasAttribute('data-aml-copy-link')) { void copy(url, button); return; }
    if (typeof navigator.share === 'function') {
      try {
        var title = document.querySelector('h1');
        var desc = document.querySelector('meta[name="description"]');
        Promise.resolve(navigator.share({
          title: title ? title.textContent.trim() : document.title,
          text: desc ? desc.content : '',
          url: url
        })).catch(function (err) {
          if (!err || err.name !== 'AbortError') { manual(url, button); }
        });
      } catch (_) { manual(url, button); }
    } else { void copy(url, button); }
  }, true);
})();

/* AML 3.3 global navigation: dual-bay + advanced self-study dropdown */
(function () {
  function ensureNavStyles() {
    if (document.getElementById('aml-global-subnav-style')) return;
    const style = document.createElement('style');
    style.id = 'aml-global-subnav-style';
    style.textContent = `
      .aml-nav-group .aml-nav-panel{max-width:calc(100vw - 28px)}
      .aml-nav-group .aml-nav-panel::after{content:"";position:absolute;left:0;right:0;top:-10px;height:10px}
      .aml-nav-group .aml-nav-panel a{position:relative;display:block;padding-left:2.15rem}
      .aml-nav-group .aml-nav-panel a::before{content:"";position:absolute;left:1rem;top:50%;width:.46rem;height:.46rem;border-radius:50%;transform:translateY(-50%);background:#d7a84f;box-shadow:0 0 10px rgba(215,168,79,.30)}
      .aml-nav-group[data-aml-lab-nav] .aml-nav-panel{min-width:240px}
      .aml-nav-group[data-aml-lab-nav] .aml-nav-panel .aml-lab-subnav--explore::before{background:#68dcff;box-shadow:0 0 13px rgba(104,220,255,.48)}
      .aml-nav-group[data-aml-lab-nav] .aml-nav-panel .aml-lab-subnav--support::before{background:#8bf2c6;box-shadow:0 0 13px rgba(139,242,198,.42)}
      .aml-nav-group[data-aml-study-nav] .aml-nav-panel,.aml-nav-group[data-aml-selfstudy-nav] .aml-nav-panel{min-width:230px}
      .aml-nav-group[data-aml-study-nav] .aml-nav-panel .aml-study-subnav--home::before,.aml-nav-group[data-aml-selfstudy-nav] .aml-nav-panel .aml-study-subnav--home::before{background:#d7a84f;box-shadow:0 0 13px rgba(215,168,79,.38)}
      .aml-nav-group[data-aml-study-nav] .aml-nav-panel .aml-study-subnav--management::before,.aml-nav-group[data-aml-selfstudy-nav] .aml-nav-panel .aml-study-subnav--management::before{background:#7da9ff;box-shadow:0 0 13px rgba(125,169,255,.42)}
      .aml-nav-group[data-aml-study-nav] .aml-nav-panel .aml-study-subnav--pbs::before,.aml-nav-group[data-aml-selfstudy-nav] .aml-nav-panel .aml-study-subnav--pbs::before{background:#8bf2c6;box-shadow:0 0 13px rgba(139,242,198,.42)}\n      .aml-nav-group[data-aml-study-nav] .aml-nav-panel .aml-study-subnav--disability::before,.aml-nav-group[data-aml-selfstudy-nav] .aml-nav-panel .aml-study-subnav--disability::before{background:#d7a84f;box-shadow:0 0 13px rgba(215,168,79,.36)}
      .aml-nav-group .aml-nav-panel a:hover,.aml-nav-group .aml-nav-panel a:focus-visible{background:linear-gradient(90deg,rgba(215,168,79,.08),rgba(111,103,255,.04));outline:none}
      .aml-nav-group[data-aml-collection-nav] .aml-nav-panel{min-width:270px}
      .aml-nav-group[data-aml-collection-nav] .aml-nav-panel a.aml-collection-entry--overview{font-weight:800;color:#173d63;padding-top:.9rem;padding-bottom:.85rem}
      .aml-nav-group[data-aml-collection-nav] .aml-nav-panel a.aml-collection-entry--overview::before{background:#315d8b;box-shadow:0 0 10px rgba(49,93,139,.28)}
      .aml-nav-group[data-aml-collection-nav] .aml-nav-panel a.aml-collection-entry--core-start,
      .aml-nav-group[data-aml-collection-nav] .aml-nav-panel a.aml-collection-entry--notes,
      .aml-nav-group[data-aml-collection-nav] .aml-nav-panel a.aml-collection-entry--library{border-top:1px solid rgba(15,23,42,.10);margin-top:.22rem;padding-top:.82rem}
      .aml-nav-group[data-aml-collection-nav] .aml-nav-panel a.aml-collection-entry--notes::before{background:#9a6d9f;box-shadow:0 0 10px rgba(154,109,159,.28)}
      .aml-nav-group[data-aml-collection-nav] .aml-nav-panel a.aml-collection-entry--library{font-weight:750;color:#173d63}
      .aml-nav-group[data-aml-collection-nav] .aml-nav-panel a.aml-collection-entry--library::before{content:"⌕";width:auto;height:auto;border-radius:0;background:none;box-shadow:none;font-size:.95rem;font-weight:900;line-height:1;color:#315d8b}

      /* AML inner-page hero normalization — keep homepage and article detail pages unchanged. */
      body.aml-inner-compact-hero .hero,
      body.aml-inner-compact-hero .topic-hero,
      body.aml-inner-compact-hero .resource-hero,
      body.aml-inner-compact-hero .aml-compact-hero{
        padding-top:clamp(58px,5.5vw,76px)!important;
        padding-bottom:clamp(38px,3.8vw,52px)!important;
      }
      body.aml-inner-compact-hero .hero h1,
      body.aml-inner-compact-hero .topic-hero h1,
      body.aml-inner-compact-hero .resource-hero h1,
      body.aml-inner-compact-hero .aml-compact-hero h1{
        font-size:clamp(2.25rem,4.2vw,3.75rem)!important;
        line-height:1.14!important;
        margin-top:12px!important;
        margin-bottom:14px!important;
      }
      body.aml-inner-compact-hero .hero p,
      body.aml-inner-compact-hero .topic-hero p,
      body.aml-inner-compact-hero .resource-hero p,
      body.aml-inner-compact-hero .aml-compact-hero p{
        line-height:1.72!important;
      }
      body.aml-inner-compact-hero .notes-hero:after{
        top:38px!important;
        width:250px!important;
        height:165px!important;
        opacity:.72;
      }
      @media(max-width:720px){
        .aml-menu-toggle{min-width:44px;min-height:44px}
        .aml-mobile-menu a{min-height:44px;display:flex;align-items:center}
        .aml-mobile-menu .aml-lab-subnav,.aml-mobile-menu .aml-study-subnav{position:relative;padding-left:1.55rem}
        .aml-mobile-menu .aml-lab-subnav::before,.aml-mobile-menu .aml-study-subnav::before{content:"";position:absolute;left:.55rem;top:50%;width:.42rem;height:.42rem;border-radius:50%;transform:translateY(-50%);background:#d7a84f}
        .aml-mobile-menu .aml-lab-subnav--explore::before{background:#68dcff}.aml-mobile-menu .aml-lab-subnav--support::before{background:#8bf2c6}
        .aml-mobile-menu .aml-study-subnav--management::before{background:#7da9ff}.aml-mobile-menu .aml-study-subnav--pbs::before{background:#8bf2c6}
      }
    `;
    document.head.appendChild(style);
  }

  function markCompactInnerHero() {
    const path = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    const compactPaths = new Set([
      '/articles','/articles.html',
      '/library','/library.html',
      '/notes','/notes.html','/captains-log','/captains-log.html',
      '/ot','/ot.html',
      '/pbs','/pbs.html',
      '/management','/management.html',
      '/education','/education.html',
      '/ai','/ai.html',
      '/mind','/mind.html',
      '/reading-paths','/reading-paths.html',
      '/research','/research.html',
      '/resources','/resources.html',
      '/publications','/publications.html',
      '/recognition','/recognition.html'
    ]);
    if (compactPaths.has(path)) document.body.classList.add('aml-inner-compact-hero');
  }

  function makeDetails(label, attrName, links) {
    const details = document.createElement('details');
    details.className = 'aml-nav-group';
    details.setAttribute('name', 'aml-primary-nav');
    details.dataset[attrName] = 'true';
    const summary = document.createElement('summary');
    summary.textContent = label;
    const panel = document.createElement('div');
    panel.className = 'aml-nav-panel';
    links.forEach(item => {
      const a = document.createElement('a');
      a.href = item.href;
      a.className = item.className || '';
      a.textContent = item.label;
      panel.appendChild(a);
    });
    details.append(summary, panel);
    return details;
  }

  function normalizeCollectionNav() {
    const switcher = document.querySelector('.aml-hall-switch-inner');
    if (switcher && !switcher.querySelector('a[href="/captains-log.html"]') &&
        !/^\/captains-log(?:\.html)?$/.test(location.pathname)) {
      const link = document.createElement('a');
      link.href = '/captains-log.html';
      link.textContent = 'AML 航行日誌';
      switcher.append(link);
      switcher.classList.add('aml-hall-switch-expanded');
    }
    document.querySelectorAll('.aml-global-footer').forEach(footer => {
      const library = footer.querySelector('a[href="/library.html"]');
      if (!library || footer.querySelector('a[href="/captains-log.html"]')) return;
      const log = document.createElement('a');
      log.href = '/captains-log.html';
      log.textContent = 'AML 航行日誌';
      library.after(log);
    });
    const order = [
      {href:'/articles.html', label:'總館藏', className:'aml-collection-entry aml-collection-entry--overview'},
      {href:'/ot.html', label:'職能治療與人類職能', className:'aml-collection-entry aml-collection-entry--core aml-collection-entry--core-start'},
      {href:'/mind.html', label:'身心與福祉', className:'aml-collection-entry aml-collection-entry--core'},
      {href:'/pbs.html', label:'PBS 正向行為支持', className:'aml-collection-entry aml-collection-entry--core'},
      {href:'/education.html', label:'教育與學習', className:'aml-collection-entry aml-collection-entry--core'},
      {href:'/management.html', label:'管理與領導', className:'aml-collection-entry aml-collection-entry--core'},
      {href:'/ai.html', label:'AI × 實務', className:'aml-collection-entry aml-collection-entry--core'},
      {href:'/notes.html', label:'AML 小品集', className:'aml-collection-entry aml-collection-entry--notes'},
      {href:'/captains-log.html', label:'AML 航行日誌', className:'aml-collection-entry aml-collection-entry--log'},
      {href:'/library.html', label:'完整館藏搜尋', className:'aml-collection-entry aml-collection-entry--library'}
    ];

    document.querySelectorAll('.aml-desktop-links .aml-nav-group').forEach((details) => {
      const summary = details.querySelector(':scope > summary');
      if (!summary || summary.textContent.trim() !== '主題館藏') return;
      details.dataset.amlCollectionNav = 'true';
      const panel = details.querySelector(':scope > .aml-nav-panel');
      if (!panel) return;
      panel.textContent = '';
      order.forEach(item => {
        const a = document.createElement('a');
        a.href = item.href;
        a.className = item.className;
        a.textContent = item.label;
        panel.appendChild(a);
      });
    });

    document.querySelectorAll('.aml-mobile-menu').forEach((menu) => {
      const label = Array.from(menu.querySelectorAll('.aml-mobile-label'))
        .find(el => el.textContent.trim() === '主題館藏');
      if (!label) return;
      let node = label.nextElementSibling;
      while (node && !node.classList.contains('aml-mobile-label')) {
        const next = node.nextElementSibling;
        node.remove();
        node = next;
      }
      order.forEach((item, index) => {
        const a = document.createElement('a');
        a.href = item.href;
        a.className = item.className;
        a.textContent = item.label;
        if (index === 1 || item.className.endsWith('--notes') || item.className.endsWith('--library')) a.style.borderTop = '1px solid rgba(15,23,42,.10)';
        menu.insertBefore(a, node || null);
      });
    });
  }

  const labItems = [
{href:'/tools.html',label:'互動實驗室總覽',className:'aml-lab-subnav'},
{href:'/tools.html#explore',label:'互動探索艙',className:'aml-lab-subnav aml-lab-subnav--explore'},
{href:'/tools.html#challenge',label:'情境挑戰艙',className:'aml-lab-subnav'},
{href:'/tools.html#support',label:'智能支援艙',className:'aml-lab-subnav aml-lab-subnav--support'},
{href:'/tools.html#research',label:'統計實驗艙',className:'aml-lab-subnav'}
];
  function labLink(item){const a=document.createElement('a');a.href=item.href;a.className=item.className;a.textContent=item.label;return a}
  function isLabLink(a){return a.tagName==='A' && /^\/(?:tools(?:\.html)?|tools-v2-preview\.html)(?:#.*)?$/.test(a.getAttribute('href')||'')}
  function buildDesktopNav() {
    document.querySelectorAll('.aml-desktop-links').forEach((links) => {
      const existing=Array.from(links.querySelectorAll('.aml-nav-group')).find(d=>d.hasAttribute('data-aml-lab-nav')||['互動實驗室','Interactive Lab'].includes(d.querySelector('summary')?.textContent.trim()));
      if(existing){existing.setAttribute('data-aml-lab-nav','true');const panel=existing.querySelector('.aml-nav-panel');if(panel)panel.replaceChildren(...labItems.map(labLink))}
      else {const direct=Array.from(links.querySelectorAll('a')).find(a=>isLabLink(a)&&['互動實驗室','Interactive Lab'].includes(a.textContent.trim()));if(direct)direct.replaceWith(makeDetails('互動實驗室','amlLabNav',labItems))}
      // Advanced Self-Study Room — normalize legacy marker first, then inject only if absent.
      const existingStudyNav = links.querySelector(
        '.aml-nav-group[data-aml-study-nav], .aml-nav-group[data-aml-selfstudy-nav]'
      );
      if (existingStudyNav && existingStudyNav.hasAttribute('data-aml-selfstudy-nav')) {
        existingStudyNav.setAttribute('data-aml-study-nav', 'true');
        existingStudyNav.removeAttribute('data-aml-selfstudy-nav');
      }
      const studyItems = [
        {href:'/self-study.html', className:'aml-study-subnav aml-study-subnav--home', label:'進階自學室總覽'},
        {href:'/management-self-study.html', className:'aml-study-subnav aml-study-subnav--management', label:'管理學自學'},
        {href:'/pbs-self-study.html', className:'aml-study-subnav aml-study-subnav--pbs', label:'PBS 自學'},
        {href:'/disability-self-study.html', className:'aml-study-subnav aml-study-subnav--disability', label:'認識身心障礙自學'}
      ];
      if (existingStudyNav) {
        // Remove only obsolete top-level study links; preserve dropdown and all other destinations.
        Array.from(links.children).filter(a => a.matches('a[href]') && /^\/self-study(?:\.html)?\/?$/.test(a.getAttribute('href') || '')).forEach(a => a.remove());
        const panel = existingStudyNav.querySelector(':scope > .aml-nav-panel');
        if (panel) {
          panel.textContent = '';
          studyItems.forEach(item => {
            const a=document.createElement('a');
            a.href=item.href; a.className=item.className; a.textContent=item.label;
            panel.appendChild(a);
          });
        }
      }
      if (!existingStudyNav) {
        const studyNav = makeDetails('進階自學室', 'amlStudyNav', studyItems);
        const directStudy = Array.from(links.children).filter(a => a.matches('a')).find((a) =>
          a.getAttribute('href') === '/self-study.html' || a.textContent.trim() === '進階自學室'
        );
        if (directStudy) {
          directStudy.replaceWith(studyNav);
        } else {
          // Keep global order: 閱讀路徑 → 進階自學室 → 互動實驗室 → 資源與聯繫
          const labNav = links.querySelector('.aml-nav-group[data-aml-lab-nav]');
          const resourcesAnchor = Array.from(links.children).find((el) => {
            const t = (el.textContent || '').trim();
            return t.includes('資源與聯繫');
          });
          if (labNav) links.insertBefore(studyNav, labNav);
          else if (resourcesAnchor) links.insertBefore(studyNav, resourcesAnchor);
          else links.appendChild(studyNav);
        }
      }
      // Also handle multiple legacy links after a dropdown has been created.
      if (links.querySelector('.aml-nav-group[data-aml-study-nav], .aml-nav-group[data-aml-selfstudy-nav]')) {
        Array.from(links.children).filter(a => a.matches('a[href]') && /^\/self-study(?:\.html)?\/?$/.test(a.getAttribute('href') || '')).forEach(a => a.remove());
      }
    });
  }

  function buildMobileNav() {
    document.querySelectorAll('.aml-mobile-menu').forEach((menu) => {
      const labels=Array.from(menu.querySelectorAll('.aml-mobile-label'));
      const labLabel=labels.find(el=>['Interactive Lab','互動實驗室'].includes(el.textContent.trim()));
      if(labLabel){labLabel.textContent='互動實驗室';let n=labLabel.nextElementSibling;while(n&&!n.classList.contains('aml-mobile-label')){const next=n.nextElementSibling;if(isLabLink(n))n.remove();n=next}labLabel.after(...labItems.map(labLink))}
      // Self-study section: normalize to one label + three links.
      let studyLabel = Array.from(menu.querySelectorAll('.aml-mobile-label')).find(el => el.textContent.trim()==='進階自學室');
      if (!studyLabel) {
        studyLabel=document.createElement('span'); studyLabel.className='aml-mobile-label'; studyLabel.textContent='進階自學室';
        if (labLabel) labLabel.before(studyLabel); else menu.appendChild(studyLabel);
      }
      let n=studyLabel.nextElementSibling;
      while(n && !n.classList.contains('aml-mobile-label')){
        const next=n.nextElementSibling;
        if (n.matches('a[href="/self-study.html"],a[href="/management-self-study.html"],a[href="/pbs-self-study.html"],a[href="/disability-self-study.html"]')) n.remove();
        n=next;
      }
      const sh=document.createElement('a'); sh.href='/self-study.html'; sh.className='aml-study-subnav aml-study-subnav--home'; sh.textContent='進階自學室總覽';
      const sm=document.createElement('a'); sm.href='/management-self-study.html'; sm.className='aml-study-subnav aml-study-subnav--management'; sm.textContent='管理學自學';
      const sp=document.createElement('a'); sp.href='/pbs-self-study.html'; sp.className='aml-study-subnav aml-study-subnav--pbs'; sp.textContent='PBS 自學';
      const sd=document.createElement('a'); sd.href='/disability-self-study.html'; sd.className='aml-study-subnav aml-study-subnav--disability'; sd.textContent='認識身心障礙自學';
      studyLabel.after(sh,sm,sp,sd);
    });
  }

  function buildGlobalNav() {
    /* Native HTML mutual-exclusion group: only one primary desktop dropdown can stay open.
       Supported by current Chromium and works even if later event handlers fail. */
    document.querySelectorAll('.aml-desktop-links > details.aml-nav-group').forEach((details) => {
      details.setAttribute('name', 'aml-primary-nav');
    });
    ensureNavStyles();
    markCompactInnerHero();
    normalizeCollectionNav();
    buildDesktopNav();
    buildMobileNav();
    document.dispatchEvent(new CustomEvent('aml:nav-updated'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildGlobalNav, {once:true});
  else buildGlobalNav();
})();

(() => {
  /* ===== Accessible Explore & Mobile Navigation ===== */
  const toggle = document.querySelector(".aml-menu-toggle");
  const menu = document.querySelector(".aml-mobile-menu");
  const getExploreMenus = () => Array.from(document.querySelectorAll(".aml-nav-group"));

  const closeExplore = (except = null) => {
    getExploreMenus().forEach(details => {
      if (details !== except) details.open = false;
    });
  };

  const closeMenu = () => {
    closeExplore();
    if (!toggle || !menu) return;
    menu.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.textContent = "☰";
  };

  const fitNavPanel = (details) => {
    const panel = details.querySelector(".aml-nav-panel");
    if (!panel || !details.open) return;
    panel.style.left = "";
    panel.style.right = "";
    panel.style.transform = "";
    requestAnimationFrame(() => {
      const margin = 14;
      let rect = panel.getBoundingClientRect();
      if (rect.left < margin) {
        panel.style.left = "0";
        panel.style.right = "auto";
      }
      requestAnimationFrame(() => {
        rect = panel.getBoundingClientRect();
        if (rect.right > window.innerWidth - margin) {
          panel.style.right = "0";
          panel.style.left = "auto";
        }
        requestAnimationFrame(() => {
          rect = panel.getBoundingClientRect();
          if (rect.left < margin) {
            const dx = margin - rect.left;
            panel.style.transform = `translateX(${dx}px)`;
          } else if (rect.right > window.innerWidth - margin) {
            const dx = (window.innerWidth - margin) - rect.right;
            panel.style.transform = `translateX(${dx}px)`;
          }
        });
      });
    });
  };

  const bindExploreMenus = () => {
    getExploreMenus().forEach(details => {
      if (details.dataset.amlNavBound === "true") return;
      details.dataset.amlNavBound = "true";
      let closeTimer = null;
      const cancelClose = () => { if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; } };
      const scheduleClose = () => {
        cancelClose();
        closeTimer = setTimeout(() => { details.open = false; closeTimer = null; }, 220);
      };

      const summary = details.querySelector(":scope > summary");

      details.addEventListener("toggle", () => {
        if (details.open) { closeExplore(details); fitNavPanel(details); }
        else cancelClose();
      });
      details.querySelectorAll(".aml-nav-panel a").forEach(a => a.addEventListener("click", () => { details.open = false; }));

      /* Open only one desktop dropdown at a time.
         Moving directly from one menu trigger to another closes the previous menu immediately,
         avoiding overlapping panels that can trap the pointer between two <details> elements. */
      const activateThisMenu = () => {
        closeExplore(details);
        cancelClose();
      };
      summary?.addEventListener("pointerenter", activateThisMenu);
      summary?.addEventListener("focusin", activateThisMenu);
      summary?.addEventListener("click", () => closeExplore(details));

      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        details.addEventListener("pointerenter", cancelClose);
        details.addEventListener("pointerleave", scheduleClose);
        details.querySelector(".aml-nav-panel")?.addEventListener("pointerenter", cancelClose);
      }
      details.addEventListener("focusout", e => { if (!details.contains(e.relatedTarget)) scheduleClose(); });
    });
  };

  bindExploreMenus();

  /* Hard guard: at desktop size, pointer/focus activity inside one nav group
     immediately closes every other open <details>. This runs in capture phase
     so it also works when moving directly between overlapping dropdown panels. */
  const closeOtherNavGroups = (target) => {
    const active = target && target.closest ? target.closest(".aml-nav-group") : null;
    if (!active) return;
    getExploreMenus().forEach((details) => {
      if (details !== active && details.open) details.open = false;
    });
  };
  document.addEventListener("pointerover", (e) => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    closeOtherNavGroups(e.target);
  }, true);
  document.addEventListener("focusin", (e) => closeOtherNavGroups(e.target), true);

  document.addEventListener("aml:nav-updated", bindExploreMenus);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindExploreMenus, { once: true });
  }
  window.addEventListener("resize", () => getExploreMenus().forEach(d => { if (d.open) fitNavPanel(d); }));

  if (toggle && menu) {
    toggle.addEventListener("click", () => {
      if (menu.classList.contains("is-open")) {
        closeMenu();
      } else {
        closeExplore();
        menu.classList.add("is-open");
        toggle.setAttribute("aria-expanded", "true");
        toggle.textContent = "×";
      }
    });

    menu.querySelectorAll("a").forEach(a =>
      a.addEventListener("click", closeMenu)
    );
  }

  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const activeExplore = getExploreMenus().find(details => details.open);
    if (activeExplore) {
      activeExplore.open = false;
      activeExplore.querySelector("summary")?.focus();
      return;
    }
    if (menu?.classList.contains("is-open")) {
      closeMenu();
      toggle?.focus();
    }
  });

  document.addEventListener("click", e => {
    const target = e.target;
    if (!target.closest(".aml-nav-group")) closeExplore();
    if (menu?.classList.contains("is-open") &&
        !menu.contains(target) && !toggle?.contains(target)) {
      closeMenu();
    }
  });

  /* ===== Current Page State ===== */
  const normalizePath = path => {
    const normalized = path.replace(/\/index(?:\.html)?\/?$/, "/")
      .replace(/\.html\/?$/, "").replace(/\/+$/, "");
    return normalized || "/";
  };
  const currentPath = normalizePath(location.pathname);
  document.querySelectorAll(".aml-global-nav a, .aml-global-footer a")
    .forEach(a => {
      try {
        const url = new URL(a.href, location.href);
        if (url.origin === location.origin &&
            normalizePath(url.pathname) === currentPath) {
          a.setAttribute("aria-current", "page");
          a.closest(".aml-nav-group")?.querySelector("summary")
            ?.setAttribute("aria-current", "page");
        }
      } catch (_) {}
    });

  /* ===== AML Article Share v1.1 ===== */

  const shareButton =
    document.querySelector("[data-aml-share]");

  const lineShareButton =
    document.querySelector("[data-aml-line-share]");

  const copyButton =
    document.querySelector("[data-aml-copy-link]");

  const shareStatus =
    document.querySelector("[data-aml-share-status]");

  if (shareButton || lineShareButton || copyButton) {

    const getShareData = () => ({
      title:
        document
          .querySelector("h1")
          ?.textContent
          .trim()
        || document.title,

      text:
        document
          .querySelector(
            'meta[name="description"]'
          )
          ?.getAttribute("content")
        || "",

      url:
        document
          .querySelector(
            'link[rel="canonical"]'
          )
          ?.href
        || window.location.href
    });


    const showStatus = (message) => {
      if (!shareStatus) return;

      shareStatus.textContent = message;

      window.setTimeout(() => {
        shareStatus.textContent = "";
      }, 3000);
    };


    const copyArticleUrl = async () => {
      const url = getShareData().url;

      try {
        await navigator.clipboard.writeText(url);

        showStatus("文章連結已複製 ✓");

      } catch (_) {

        const textarea =
          document.createElement("textarea");

        textarea.value = url;
        textarea.setAttribute("readonly", "");

        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        textarea.style.opacity = "0";

        document.body.appendChild(textarea);

        textarea.select();
        textarea.setSelectionRange(
          0,
          textarea.value.length
        );

        const copied =
          document.execCommand("copy");

        textarea.remove();

        showStatus(
          copied
            ? "文章連結已複製 ✓"
            : "無法自動複製，請手動複製網址。"
        );
      }
    };


    /* ===== Native Share ===== */

    if (shareButton) {
      shareButton.addEventListener(
        "click",
        async () => {

          const shareData =
            getShareData();

          if (navigator.share) {
            try {
              await navigator.share(
                shareData
              );

            } catch (error) {

              /*
               * AbortError =
               * 使用者自行關閉分享視窗，
               * 不需要顯示錯誤。
               */

              if (
                error.name !== "AbortError"
              ) {
                await copyArticleUrl();
              }
            }

          } else {
            await copyArticleUrl();
          }
        }
      );
    }


    /* ===== LINE Share ===== */

    if (lineShareButton) {
      const shareData = getShareData();

      lineShareButton.href =
        "https://social-plugins.line.me/lineit/share?url=" +
        encodeURIComponent(shareData.url);
    }


    /* ===== Copy Link ===== */

    if (copyButton) {
      copyButton.addEventListener(
        "click",
        copyArticleUrl
      );
    }
  }


  /* ===== AML Practice Tool Bridge v1.1 / Reader Journey ===== */
  const amlPracticeToolBridge = {
    "/articles/pbs-being-seen": {
      label: "PBS · PRACTICE TOOL",
      title: "把功能假設帶回現場：PBS 行為分析與對策研擬智能助理 2.0",
      desc: "如果你正在整理情緒行為案例，可用 PBS 行為分析與對策研擬智能助理 2.0 協助彙整 ABC 資訊、形成初步功能假設與 PBS 策略草案，再由團隊依實際情境查證與修正。",
      href: "/tools.html",
      cta: "查看 PBS 實務工具 →"
    },
    "/articles/pbs-plan-contextual-fit": {
      label: "PBS · PRACTICE TOOL",
      title: "從計畫文字走向情境判斷：PBS 行為分析與對策研擬智能助理 2.0",
      desc: "把文章中的功能、情境與支持條件帶回案例討論，協助團隊先整理資訊，再檢查策略是否真的適配當下環境。",
      href: "/tools.html",
      cta: "查看 PBS 實務工具 →"
    },
    "/articles/pbs-support-transition-real-life": {
      label: "PBS · TRANSITION TOOL",
      title: "把轉銜條件整理成可討論的評估",
      desc: "使用「情緒行為支持服務轉銜評估與建議表」，從服務對象、照顧者與環境資源三個面向整理承接條件與後續支持需求。",
      href: "/tools/pbs-transition-assessment.html",
      cta: "開啟轉銜評估工具 →"
    },
    "/articles/ot-management-transition-support-life": {
      label: "PBS · TRANSITION TOOL",
      title: "把「有效的條件」帶進下一段生活",
      desc: "文章談轉銜的核心是找出真正需要被帶走的支持條件；評估表可協助團隊把能力、照顧者準備與環境資源整理成具體建議。",
      href: "/tools/pbs-transition-assessment.html",
      cta: "開啟轉銜評估工具 →"
    },
    "/articles/management-coach-leader-workflow": {
      label: "MANAGEMENT · LEARNING TOOL",
      title: "直接使用方案規劃與管理智能助理 3.0",
      desc: "把十章方案內容交回一個共同架構，協助組長整理、檢查跨章連貫性與形成修訂版；AI 協助彙整，人仍負責查證與管理判斷。",
      href: "/tools/management-coach/",
      cta: "開啟方案規劃與管理智能助理 3.0 →"
    },
    "/articles/ot-management-organizational-planning": {
      label: "MANAGEMENT · LEARNING TOOL",
      title: "把願景、使命與服務方向繼續往下做",
      desc: "如果你正在規劃一項服務，可用方案規劃與管理智能助理 3.0 把需求、價值主張、策略、人力、流程與成果逐步整理成完整方案。",
      href: "/tools/management-coach/",
      cta: "開啟方案規劃與管理智能助理 3.0 →"
    },
    "/articles/ot-management-strategy-swot": {
      label: "MANAGEMENT · LEARNING TOOL",
      title: "把策略分析接回完整方案",
      desc: "SWOT 不是終點。可用方案規劃與管理智能助理 3.0 把策略選擇繼續連到人力、流程、品質、財務、合作與成果呈現。",
      href: "/tools/management-coach/",
      cta: "開啟方案規劃與管理智能助理 3.0 →"
    },
    "/articles/ot-management-service-development-choice": {
      label: "MANAGEMENT · LEARNING TOOL",
      title: "把服務選擇轉成可檢驗的方案",
      desc: "當你已經釐清「真正缺的是什麼」，可以進一步用方案規劃與管理智能助理 3.0 整理服務設計、資源條件、流程與成果假設。",
      href: "/tools/management-coach/",
      cta: "開啟方案規劃與管理智能助理 3.0 →"
    },

    /* Reader Journey 1.1：優先橋接真正有自然下一步的文章 */
    "/articles/management-no-single-right-answer": {
      label: "MANAGEMENT · INTERACTIVE LAB",
      title: "讀完之後，試著做一次管理判斷",
      desc: "管理沒有唯一正解，但可以練習看見情境、利害關係與決策代價。進入管理決策實驗室，用案例試一次你的判斷。",
      href: "/tools/management-decision-lab/",
      cta: "進入管理決策實驗室 →"
    },
    "/articles/ot-management-decision-accountability": {
      label: "MANAGEMENT · INTERACTIVE LAB",
      title: "把當責概念帶進管理情境",
      desc: "從文章走向情境判斷：看看不同管理選擇如何影響公平、責任、團隊信任與後續行動。",
      href: "/tools/management/",
      cta: "前往管理學館 →"
    },
    "/articles/ot-management-leadership-team-change": {
      label: "MANAGEMENT · INTERACTIVE LAB",
      title: "帶團隊，不只靠一種答案",
      desc: "把領導與團隊改變放進具體情境裡練習，看看你會如何在目標、人與現實條件之間做選擇。",
      href: "/tools/management/",
      cta: "前往管理學館 →"
    },
    "/articles/pbs-emotion-escalation-deescalation": {
      label: "PBS · INTERACTIVE LAB",
      title: "從情緒升高，練習看見行為功能",
      desc: "當情緒已經升高，第一步往往不是說服。進入 PBS 行為理解館，從情境線索與功能假設開始練習。",
      href: "/tools/pbs/",
      cta: "進入 PBS 行為理解館 →"
    },
    "/articles/pbs-crisis-safety-repair": {
      label: "PBS · INTERACTIVE LAB",
      title: "危機之後，回到理解與支持",
      desc: "安全處理只是其中一段。透過互動案例練習從事件、前因與後果重新理解行為，為下一次支持留下線索。",
      href: "/tools/pbs/",
      cta: "進入 PBS 行為理解館 →"
    },
    "/articles/adult-adhd-sensory-processing": {
      label: "SELF-AWARENESS · INTERACTIVE TOOL",
      title: "把感覺處理概念帶回自己的日常",
      desc: "如果你想從閱讀往自我探索再走一步，可以用「我的感覺使用說明書」整理自己的刺激偏好、負荷與調節線索。",
      href: "/tools/sensory/",
      cta: "開始我的感覺探索 →"
    },
    "/articles/caregiver-stress-coping-skills": {
      label: "SELF-AWARENESS · INTERACTIVE LAB",
      title: "看看自己的壓力與能量節奏",
      desc: "壓力不只是一個分數，也和一天中的能量起伏、恢復方式與負荷累積有關。可用自我覺察工具整理自己的節奏。",
      href: "/tools/energy-rhythm/",
      cta: "探索壓力與能量節奏 →"
    },
    "/articles/ai-review-quality-collaboration": {
      label: "AI · INTERACTIVE LAB",
      title: "AI 可以幫忙，但判斷仍要留下來",
      desc: "進入 AI 共作館，用具體情境練習哪些工作適合交給 AI、哪些需要人保留查證、責任與最後判斷。",
      href: "/tools/ai/",
      cta: "進入 AI 共作館 →"
    },
    "/articles/ai-era-teaching-learning": {
      label: "AI · INTERACTIVE LAB",
      title: "從『會用 AI』走向『會判斷怎麼用』",
      desc: "把文章裡的人機分工帶進互動情境，練習辨識 AI 適合參與的位置，以及人需要保留的學習與判斷。",
      href: "/tools/ai/",
      cta: "進入 AI 共作館 →"
    }
  };

  const renderPracticeBridge = (toolBridge) => {
    if (!toolBridge || document.querySelector(".aml-practice-bridge")) return;
    const footer = document.querySelector(".aml-global-footer");
    if (!footer) return;

    const section = document.createElement("section");
    section.className = "aml-practice-bridge";
    section.setAttribute("aria-labelledby", "aml-practice-bridge-title");
    section.innerHTML = `
      <div class="aml-practice-bridge__inner">
        <div class="aml-practice-bridge__copy">
          <div class="aml-practice-bridge__kicker">${toolBridge.label}</div>
          <h2 id="aml-practice-bridge-title">${toolBridge.title}</h2>
          <p>${toolBridge.desc}</p>
        </div>
        <a class="aml-practice-bridge__btn" href="${toolBridge.href}">${toolBridge.cta}</a>
      </div>
    `;
    footer.parentNode.insertBefore(section, footer);
  };

  const toolBridge = amlPracticeToolBridge[currentPath];
  if (toolBridge) {
    renderPracticeBridge(toolBridge);
  } else if (currentPath.startsWith("/articles/")) {
    /* 第 50 篇之後：若上稿流程在 manifest 寫入 practiceBridge，前端可自動接上。 */
    loadAmlArticleManifest()
      .then(manifest => {
        const slug = currentPath.split("/").filter(Boolean).pop();
        const article = manifest?.articles?.find(item => item.slug === slug);
        if (article?.practiceBridge) renderPracticeBridge(article.practiceBridge);
      })
      .catch(() => {});
  }

  /* ===== AML Related Reading Network v2 ===== */
  (() => {
    if (!currentPath.startsWith("/articles/")) return;

    // AML site-wide policy: remove recommendation-only reading blocks.
    // Keep references, article body, share/copy controls and footer navigation intact.
    const removeRecommendationBlocks = () => {
      document.querySelectorAll('section.aml-related-reading, [data-aml-auto-related], main section.further-reading').forEach((section) => section.remove());
      document.querySelectorAll('main h2, main h3').forEach((heading) => {
        if (heading.id !== 'section-related' && heading.textContent.trim() !== '延伸閱讀') return;
        const next = heading.nextElementSibling;
        if (next && (next.tagName === 'UL' || next.tagName === 'OL')) next.remove();
        heading.remove();
      });
      document.querySelectorAll('.aml-article-toc a[href="#section-related"]').forEach((link) => link.remove());
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', removeRecommendationBlocks, { once: true });
    } else {
      removeRecommendationBlocks();
    }
    return; // Disable automatic related-reading injection; leave other site behavior unchanged.

    const normalizeArticlePath = (path) =>
      normalizePath(String(path || "").replace(/^https?:\/\/[^/]+/i, ""));

    const domainLabels = {
      ot: "OT & Human Occupation",
      mind: "Mind & Well-being",
      pbs: "PBS",
      education: "Education",
      management: "Management & Leadership",
      ai: "AI × Practice",
      notes: "AML Notes", 'captains-log': "AML 航行日誌"
    };

    const labelFor = (article) =>
      article?.tag ||
      domainLabels[article?.primaryDomain] ||
      "Allen Mind Lab";
    // Short, verifiable reasons derived only from manifest metadata.
    const relatedReason = (current, candidate, editorial) => {
      if (editorial) return "編輯精選延伸";
      const ids = (article) => new Set((article.series || [])
        .map((item) => typeof item === "string" ? item : item?.id)
        .filter(Boolean));
      const series = ids(candidate);
      if ([...ids(current)].some((id) => series.has(id))) return "同系列延伸";
      const paths = new Set(candidate.readingPaths || []);
      if ((current.readingPaths || []).some((id) => paths.has(id))) return "同閱讀路徑";
      const domains = new Set(candidate.domains || []);
      if ((current.domains || []).some((id) => domains.has(id))) return "同領域延伸";
      return "延伸探索";
    };

    const collectManualRelated = () => {
      const headings = Array.from(document.querySelectorAll("main h2, main h3"));
      const heading = headings.find((el) =>
        el.id === "section-related" ||
        el.textContent.trim() === "延伸閱讀"
      );
      if (!heading) return { items: [], nodes: [] };

      const list = heading.nextElementSibling;
      if (!list || !["UL", "OL"].includes(list.tagName)) {
        return { items: [], nodes: [] };
      }

      const items = Array.from(list.querySelectorAll("a[href]"))
        .map((a) => ({
          path: normalizeArticlePath(a.getAttribute("href")),
          title: a.textContent.trim()
        }))
        .filter((x) => x.path.startsWith("/articles/"));

      return { items, nodes: [heading, list] };
    };

    const scoreCandidate = (current, candidate) => {
      if (!candidate || candidate.slug === current.slug || candidate.isNote) return -Infinity;

      let score = 0;
      const currentDomains = new Set(current.domains || []);
      const candidateDomains = new Set(candidate.domains || []);
      const sharedDomains = [...currentDomains].filter((d) => candidateDomains.has(d));

      if (candidate.primaryDomain && candidate.primaryDomain === current.primaryDomain) score += 12;
      score += sharedDomains.length * 4;

      // Manifest series entries may be string IDs or objects with an id.
      // Compare their IDs, not distinct object references.
      const seriesIds = (article) => new Set((article.series || [])
        .map((entry) => typeof entry === "string" ? entry : entry?.id)
        .filter(Boolean));
      const currentSeries = seriesIds(current);
      const candidateSeries = seriesIds(candidate);
      score += [...currentSeries].filter((id) => candidateSeries.has(id)).length * 8;

      const currentPaths = new Set(current.readingPaths || []);
      const candidatePaths = new Set(candidate.readingPaths || []);
      score += [...currentPaths].filter((p) => candidatePaths.has(p)).length * 7;

      const currentKeywords = new Set((current.keywords || []).map((k) => String(k).toLocaleLowerCase()));
      const candidateKeywords = new Set((candidate.keywords || []).map((k) => String(k).toLocaleLowerCase()));
      score += Math.min(
        6,
        [...currentKeywords].filter((k) => candidateKeywords.has(k)).length
      ) * 1.5;

      if (current.tag && candidate.tag && current.tag === candidate.tag) score += 2;

      const a = Date.parse(current.date || "");
      const b = Date.parse(candidate.date || "");
      if (Number.isFinite(a) && Number.isFinite(b)) {
        const days = Math.abs(a - b) / 86400000;
        score += Math.max(0, 2 - Math.min(days, 180) / 90);
      }

      return score;
    };

    const renderRelated = async () => {
      if (document.querySelector(".aml-related-reading")) return;

      let manifest;
      try {
        manifest = await loadAmlArticleManifest();
      } catch (_) {
        return;
      }

      const articles = Array.isArray(manifest?.articles) ? manifest.articles : [];
      const current = articles.find((a) =>
        normalizeArticlePath(a.articlePath || a.canonical) === currentPath
      );
      if (!current || current.isNote) return;

      const byPath = new Map(
        articles.map((a) => [
          normalizeArticlePath(a.articlePath || a.canonical),
          a
        ])
      );

      const manual = collectManualRelated();
      const manualPaths = new Set(manual.items.map((item) => item.path));
      // Prev/next cards already provide chronological navigation. Avoid
      // suggesting them again automatically; retain deliberate editor picks.
      const footerPaths = new Set(Array.from(document.querySelectorAll(
        ".aml-article-footer-nav__card--prev[href], .aml-article-footer-nav__card--next[href]"
      )).map((a) => normalizeArticlePath(a.getAttribute("href"))));
      const picked = [];
      const seen = new Set([currentPath]);

      manual.items.forEach((item) => {
        const article = byPath.get(item.path);
        if (!article || article.isNote || seen.has(item.path)) return;
        seen.add(item.path);
        picked.push(article);
      });

      if (picked.length < 3) {
        articles
          .map((candidate) => ({ candidate, score: scoreCandidate(current, candidate) }))
          .filter(({ candidate, score }) => {
            const path = normalizeArticlePath(candidate.articlePath || candidate.canonical);
            return Number.isFinite(score) && !seen.has(path) && !footerPaths.has(path);
          })
          .sort((a, b) =>
            b.score - a.score ||
            String(b.candidate.date || "").localeCompare(String(a.candidate.date || ""))
          )
          .forEach(({ candidate }) => {
            if (picked.length >= 3) return;
            const path = normalizeArticlePath(candidate.articlePath || candidate.canonical);
            seen.add(path);
            picked.push(candidate);
          });
      }

      if (!picked.length) return;

      const footer = document.querySelector(".aml-global-footer");
      if (!footer) return;

      const section = document.createElement("section");
      section.className = "aml-related-reading";
      section.setAttribute("aria-labelledby", "aml-related-reading-title");

      const cards = picked.slice(0, 3).map((article) => {
        const href = article.articlePath || ("/articles/" + article.slug + ".html");
        return `
          <a class="aml-related-reading__card" href="${href}">
            <span class="aml-related-reading__label">${labelFor(article)}</span>
            <span class="aml-related-reading__reason">${relatedReason(current, article, manualPaths.has(normalizeArticlePath(href)))}</span>
            <strong>${article.title}</strong>
            <p>${article.summary || ""}</p>
            <span class="aml-related-reading__go">延伸閱讀 →</span>
          </a>
        `;
      }).join("");

      section.innerHTML = `
        <div class="aml-related-reading__inner">
          <div class="aml-related-reading__head">
            <div>
              <div class="aml-related-reading__kicker">KEEP EXPLORING</div>
              <h2 id="aml-related-reading-title">延伸閱讀</h2>
            </div>
            <p>依文章主題、系列與關鍵字推薦</p>
          </div>
          <div class="aml-related-reading__grid">${cards}</div>
          <a class="aml-related-reading__all" href="/articles.html">瀏覽全部文章 →</a>
        </div>
      `;

      footer.parentNode.insertBefore(section, footer);

      /* Manual text links are preserved as priority recommendations,
         then removed from the article body to avoid duplicate presentation. */
      manual.nodes.forEach((node) => node.remove());
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", renderRelated, { once: true });
    } else {
      renderRelated();
    }
  })();
})(); // Close accessible navigation and article-share module

/* =========================================================
   AML PBS Self-study: article completion return card
   Shows only when an article is opened from the PBS course:
   ?course=pbs&lesson=<lesson-id>
   ========================================================= */
(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('course') !== 'pbs') return;
  // PBS core-course articles already ship their own completion block.
  // Keep this global fallback only for articles without that dedicated UI.
  if (document.querySelector('[data-pbs-reading-complete]')) return;

  const lesson = params.get('lesson');
  const lessons = {
    abc: { no: '第 1 堂', title: '先把事情看清楚' },
    function: { no: '第 2 堂', title: '行為可能正在完成什麼' },
    strategy: { no: '第 3 堂', title: '看似有效，不一定真的有幫助' },
    replacement: { no: '第 4 堂', title: '不要只阻止，也要教會新的方法' },
    emotion: { no: '第 5 堂', title: '在情緒升高以前看見訊號' },
    family: { no: '第 6 堂', title: '先接住，再回到支持' }
  };
  const meta = lessons[lesson];
  if (!meta) return;

  const KEY = 'amlPbsSelfStudyV1';
  const emptyState = () => ({
    articles: {},
    games: {},
    quiz: { passed: false, score: 0, date: null, certificateId: null, name: null }
  });

  function markArticleRead() {
    let state;
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      state = raw && typeof raw === 'object' ? raw : emptyState();
    } catch (e) {
      state = emptyState();
    }
    state.articles = state.articles && typeof state.articles === 'object' ? state.articles : {};
    state.games = state.games && typeof state.games === 'object' ? state.games : {};
    state.quiz = state.quiz && typeof state.quiz === 'object' ? state.quiz : emptyState().quiz;
    state.articles[lesson] = true;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function injectStyles() {
    if (document.getElementById('aml-pbs-course-return-style')) return;
    const style = document.createElement('style');
    style.id = 'aml-pbs-course-return-style';
    style.textContent = `
      .aml-pbs-course-return{max-width:900px;margin:10px auto 34px;padding:0 28px;box-sizing:border-box}
      .aml-pbs-course-return__card{border:1px solid #d9d0bf;border-radius:22px;background:linear-gradient(135deg,#fffdf9,#f6f2e9);padding:25px 26px;box-shadow:0 10px 30px rgba(12,35,63,.07)}
      .aml-pbs-course-return__eyebrow{font-size:.76rem;font-weight:900;letter-spacing:.12em;color:#8b681f;margin-bottom:8px}
      .aml-pbs-course-return h2{font-family:inherit;font-size:1.35rem;line-height:1.4;color:#102a4d;margin:0 0 8px}
      .aml-pbs-course-return p{color:#5c6673;line-height:1.75;margin:0 0 17px}
      .aml-pbs-course-return__actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
      .aml-pbs-course-return__btn{appearance:none;border:1px solid #285f55;background:#285f55;color:#fff;border-radius:999px;padding:12px 18px;font:inherit;font-weight:850;cursor:pointer;min-height:44px}
      .aml-pbs-course-return__btn:hover{background:#214f47}
      .aml-pbs-course-return__note{font-size:.82rem;color:#7b8490}
      @media(max-width:640px){.aml-pbs-course-return{padding:0 18px}.aml-pbs-course-return__card{padding:21px 19px}.aml-pbs-course-return__btn{width:100%}}
    `;
    document.head.appendChild(style);
  }

  function renderCard() {
    if (document.querySelector('.aml-pbs-course-return')) return;
    injectStyles();

    const section = document.createElement('section');
    section.className = 'aml-pbs-course-return';
    section.setAttribute('aria-label', 'PBS 自學路徑閱讀完成');
    section.innerHTML = `
      <div class="aml-pbs-course-return__card">
        <div class="aml-pbs-course-return__eyebrow">PBS SELF-STUDY · ${meta.no}</div>
        <h2>本課文章閱讀完成</h2>
        <p>回到自學路徑，系統會標記這篇文章為已閱讀，接著可以進行本課的小遊戲。</p>
        <div class="aml-pbs-course-return__actions">
          <button class="aml-pbs-course-return__btn" type="button" data-aml-pbs-complete-read>✓ 完成閱讀，回到${meta.no}</button>
          <span class="aml-pbs-course-return__note">學習進度只保存在這台裝置的瀏覽器。</span>
        </div>
      </div>`;

    const footerNav = document.querySelector('.aml-article-footer-nav');
    const main = document.querySelector('main');
    if (footerNav && footerNav.parentNode) {
      footerNav.parentNode.insertBefore(section, footerNav);
    } else if (main && main.parentNode) {
      main.parentNode.insertBefore(section, main.nextSibling);
    } else {
      document.body.appendChild(section);
    }

    const btn = section.querySelector('[data-aml-pbs-complete-read]');
    btn.addEventListener('click', () => {
      markArticleRead();
      try { sessionStorage.removeItem('amlPbsSelfStudyPendingArticle'); } catch (e) {}
      window.location.href = `/pbs-self-study.html#lesson-${lesson}`;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderCard, { once: true });
  } else {
    renderCard();
  }
})();

/* AML 互動實驗室：全站中文導覽名稱 */
(function () {
  const rename = (selector, from, to) => {
    document.querySelectorAll(selector).forEach((el) => {
      if (el.textContent.trim() === from) el.textContent = to;
    });
  };
  rename('a[href="/tools.html"]', 'Interactive Lab', '互動實驗室');
  rename('.aml-mobile-label', 'Interactive Lab', '互動實驗室');
  document.querySelectorAll('.aml-footer-group h4').forEach((el) => {
    if (el.textContent.trim() === 'Interactive Lab') el.textContent = '互動實驗室';
  });
})();

/* AML Interactive Lab footer: keep the two bay entrances together site-wide. */
(function () {
  function syncInteractiveLabFooter() {
    const items=[
{href:'/tools.html',label:'互動實驗室總覽',className:'aml-lab-subnav'},
{href:'/tools.html#explore',label:'互動探索艙',className:'aml-lab-subnav aml-lab-subnav--explore'},
{href:'/tools.html#challenge',label:'情境挑戰艙',className:'aml-lab-subnav'},
{href:'/tools.html#support',label:'智能支援艙',className:'aml-lab-subnav aml-lab-subnav--support'},
{href:'/tools.html#research',label:'統計實驗艙',className:'aml-lab-subnav'}
];
    const isLab=a=>/^\/(?:tools(?:\.html)?|tools-v2-preview\.html)(?:#.*)?$/.test(a.getAttribute('href')||'');
    document.querySelectorAll('.aml-footer-group').forEach(group=>{
      const h=group.querySelector('h3,h4');if(!h)return;
      const label=h.textContent.trim();
      if(['學習與互動','互動實驗室','Interactive Lab'].includes(label)){
        const old=Array.from(group.querySelectorAll('a')).filter(isLab);
        if(!old.length&&label==='學習與互動')return;
        const links=items.map(item=>{const a=document.createElement('a');a.href=item.href;a.className=item.className;a.textContent=item.label;return a});
        if(old.length){old[0].before(...links);old.forEach(a=>a.remove())}else group.append(...links);
      }
      if(label==='資源與聯繫'&&!group.querySelector('a[href="/wish.html"]')){const a=document.createElement('a');a.href='/wish.html';a.textContent='AML Wish';const contact=group.querySelector('a[href="/contact.html"]');if(contact)contact.before(a);else group.append(a)}
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncInteractiveLabFooter, { once: true });
  } else {
    syncInteractiveLabFooter();
  }
})();


/* AML advanced self-study room: site-wide navigation/footer naming. */
(function () {
  function syncAdvancedSelfStudy() {
    document.querySelectorAll('a[href="/self-study.html"]').forEach((link) => {
      const t = link.textContent.trim();
      if (t === '自學館' || t === '進入自學館' || t === '自學館總覽') {
        link.textContent = t.startsWith('進入') ? '進入進階自學室' : '進階自學室';
      }
    });
    document.querySelectorAll('.aml-mobile-label').forEach((label) => {
      if (label.textContent.trim() === '自學館') label.textContent = '進階自學室';
    });
    document.querySelectorAll('.aml-footer-group h4').forEach((h) => {
      if (h.textContent.trim() === '自學館') h.textContent = '進階自學室';
    });

    document.querySelectorAll('.aml-footer-links').forEach((footerLinks) => {
      let group = Array.from(footerLinks.querySelectorAll('.aml-footer-group')).find((g) => {
        const h = g.querySelector('h4');
        return h && h.textContent.trim() === '進階自學室';
      });
      if (!group) {
        group = document.createElement('div');
        group.className = 'aml-footer-group';
        const h = document.createElement('h4');
        h.textContent = '進階自學室';
        group.appendChild(h);
        const labGroup = Array.from(footerLinks.querySelectorAll('.aml-footer-group')).find((g) => {
          const h = g.querySelector('h4');
          return h && h.textContent.trim() === '互動實驗室';
        });
        if (labGroup) footerLinks.insertBefore(group, labGroup);
        else footerLinks.appendChild(group);
      }
      group.querySelectorAll('a').forEach((a) => a.remove());
      const hub = document.createElement('a'); hub.href='/self-study.html'; hub.textContent='進階自學室';
      const m = document.createElement('a'); m.href='/management-self-study.html'; m.textContent='管理學自學';
      const p = document.createElement('a'); p.href='/pbs-self-study.html'; p.textContent='PBS 自學';
      const d = document.createElement('a'); d.href='/disability-self-study.html'; d.textContent='認識身心障礙自學';
      group.append(hub,m,p,d);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncAdvancedSelfStudy, {once:true});
  else syncAdvancedSelfStudy();
})();

/* ===== AML Related Reading Engine v1 · 2026-10-01 =====
   Auto-injects three relevant articles into legacy article pages.
   Ranking: same series > same learning path > same primary domain > shared domains > keyword overlap.
   Existing manual related-reading sections are preserved.
*/
(function () {
  // Legacy v1 disabled: Related Reading Network v2 already handles article recommendations.
  return;
  const pathMatch = location.pathname.match(/^\/articles\/([^/]+?)(?:\.html)?\/?$/i);
  if (!pathMatch) return;

  function idsOf(items) {
    return new Set((items || []).map((x) => typeof x === 'string' ? x : x && x.id).filter(Boolean));
  }
  function normKeyword(x) {
    return String(x || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }
  function domainLabel(id) {
    return ({
      ot: 'OT & Human Occupation',
      mind: 'Mind & Well-being',
      pbs: 'PBS',
      education: 'Education',
      management: 'Management & Leadership',
      ai: 'AI × Practice', notes: 'AML Notes', 'captains-log': 'AML 航行日誌'
    })[id] || 'AML';
  }
  function hasExistingRelated(main) {
    if (main.querySelector('#section-related, .aml-related-reading, [data-aml-auto-related]')) return true;
    return Array.from(main.querySelectorAll('h2,h3')).some((h) => /^(延伸閱讀|相關文章)/.test(h.textContent.trim()));
  }
  function scoreRelated(source, target) {
    let score = 0;
    const sourceSeries = idsOf(source.series);
    const targetSeries = idsOf(target.series);
    const sourcePaths = idsOf(source.readingPaths);
    const targetPaths = idsOf(target.readingPaths);
    const sourceDomains = new Set(source.domains || [source.primaryDomain].filter(Boolean));
    const targetDomains = new Set(target.domains || [target.primaryDomain].filter(Boolean));
    const sourceKeywords = new Set((source.keywords || []).map(normKeyword).filter((x) => x.length >= 2));
    const targetKeywords = new Set((target.keywords || []).map(normKeyword).filter((x) => x.length >= 2));

    const seriesHits = [...sourceSeries].filter((x) => targetSeries.has(x)).length;
    const pathHits = [...sourcePaths].filter((x) => targetPaths.has(x)).length;
    const domainHits = [...sourceDomains].filter((x) => targetDomains.has(x)).length;
    const keywordHits = [...sourceKeywords].filter((x) => targetKeywords.has(x)).length;

    score += seriesHits * 24;
    score += pathHits * 18;
    if (source.primaryDomain && target.primaryDomain === source.primaryDomain) score += 12;
    score += domainHits * 4;
    score += Math.min(keywordHits, 6);
    if (target.isNote) score -= 2;
    return score;
  }
  function render(main, source, candidates) {
    if (hasExistingRelated(main) || !candidates.length) return;
    const section = document.createElement('section');
    section.className = 'aml-related-reading';
    section.dataset.amlAutoRelated = 'true';
    section.setAttribute('aria-labelledby', 'section-related');

    const head = document.createElement('div');
    head.className = 'aml-related-reading__head';
    const h2 = document.createElement('h2');
    h2.id = 'section-related';
    h2.textContent = '延伸閱讀';
    const p = document.createElement('p');
    p.textContent = '依文章主題、系列與關鍵字推薦';
    head.append(h2, p);

    const grid = document.createElement('div');
    grid.className = 'aml-related-reading__grid';
    candidates.forEach((a) => {
      const card = document.createElement('a');
      card.className = 'aml-related-reading__card';
      card.href = `/articles/${a.slug}.html`;

      const small = document.createElement('small');
      small.textContent = domainLabel(a.primaryDomain);
      const strong = document.createElement('strong');
      strong.textContent = a.title;
      const summary = document.createElement('span');
      summary.textContent = a.summary || '';
      const cta = document.createElement('b');
      cta.textContent = '延伸閱讀 →';
      card.append(small, strong);
      if (a.summary) card.append(summary);
      card.append(cta);
      grid.appendChild(card);
    });
    section.append(head, grid);

    const share = main.querySelector('.aml-share');
    if (share) main.insertBefore(section, share);
    else main.appendChild(section);
  }

  async function init() {
    const main = document.querySelector('main');
    if (!main || hasExistingRelated(main)) return;
    const slug = pathMatch[1];
    try {
      const manifest = await loadAmlArticleManifest();
      const articles = Array.isArray(manifest.articles) ? manifest.articles : [];
      const source = articles.find((a) => a.slug === slug);
      if (!source) return;
      const candidates = articles
        .filter((a) => a && a.slug && a.slug !== slug)
        .map((a) => ({ ...a, __score: scoreRelated(source, a) }))
        .filter((a) => a.__score > 0)
        .sort((a, b) => b.__score - a.__score || String(b.date || '').localeCompare(String(a.date || '')) || String(a.title || '').localeCompare(String(b.title || ''), 'zh-Hant'))
        .slice(0, 3);
      render(main, source, candidates);
    } catch (e) {
      // Related reading is progressive enhancement; article reading must never depend on it.
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
/* ===== /AML Related Reading Engine v1 ===== */


/* ===== AML Unified Article Footer v1 · manifest-driven, progressive enhancement =====
   Hall navigation uses catalog order; global chronology remains in the manifest.
   older in hall | active hall | newer in hall.
   Course-order navigation is independent, and shown separately when metadata
   contains ordered series stages. Never touch article body or share/copy controls.
   If the manifest cannot load, retain the original HTML without intervention.
*/
(() => {
  'use strict';
  const hallNames = {
    ot: '職能治療館', mind: '身心健康館', pbs: 'PBS 正向行為支持館',
    education: '教育與學習館', management: '管理與領導館',
    ai: 'AI × 實務館', notes: 'AML 小品集', 'captains-log': 'AML 航行日誌'
  };
  const hrefFor = (article) =>
    article.articlePath || ('/articles/' + article.slug + '.html');
  const el = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content != null) node.textContent = String(content);
    return node;
  };
  const link = (href, label, className) => {
    const node = el('a', className, label);
    node.setAttribute('href', href);
    return node;
  };
  const card = (article, label, direction, hall) => {
    const node = article
      ? link(hrefFor(article) + '?from=' + hall, '', 'aml-article-footer-nav__card aml-article-footer-nav__card--' + direction)
      : el('div', 'aml-article-footer-nav__card aml-article-footer-nav__card--' + direction);
    node.append(el('small', '', label));
    node.append(el('strong', '', article
      ? ((direction === 'prev' ? '← ' : '') + article.title + (direction === 'next' ? ' →' : ''))
      : (direction === 'prev' ? '已是本館最早一篇' : '已是本館最新一篇')));
    if (article && /^\d{4}-\d{2}-\d{2}$/.test(article.date)) {
      const published = el('time', '', article.date.replaceAll('-', '.'));
      published.dateTime = article.date;
      node.append(published);
    }
    return node;
  };
  const orderedStage = (series, id) => {
    for (const item of (Array.isArray(series) ? series : [])) {
      if (item && typeof item === 'object' && item.id === id) {
        const stage = item.order ?? item.stage;
        if (Number.isInteger(stage) && stage > 0) return stage;
      }
    }
    return null;
  };
  const seriesLinks = (current, articles, prev, next) => {
    const route = [];
    for (const entry of (current.series || [])) {
      if (!entry || typeof entry !== 'object' || !entry.id) continue;
      const pos = entry.order ?? entry.stage;
      if (!Number.isInteger(pos) || pos < 1) continue;
      const stages = articles
        .map(article => ({article, stage: orderedStage(article.series, entry.id)}))
        .filter(item => item.stage !== null)
        .sort((a, b) => a.stage - b.stage);
      if (stages.length < 2) continue;
      const index = stages.findIndex(item => item.article.slug === current.slug);
      if (index < 0) continue;
      const earlier = stages[index - 1]?.article;
      const later = stages[index + 1]?.article;
      if (earlier && earlier.slug !== prev?.slug)
        route.push({href: hrefFor(earlier), label: '系列上一單元 ← ' + earlier.title});
      if (later && later.slug !== next?.slug)
        route.push({href: hrefFor(later), label: '系列下一單元 → ' + later.title});
      break; // One curated sequence; do not repeat links from overlapping series.
    }
    return route;
  };
  async function init() {
    const path = location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
    if (!/^\/articles\/[a-z0-9-]+$/.test(path)) return;
    const footer = document.querySelector('section.aml-article-footer-nav');
    if (!footer || footer.dataset.amlUnifiedFooter === 'yes') return;
    let manifest;
    try {
      manifest = await loadAmlArticleManifest();
    } catch (_) { return; }
    const articles = Array.isArray(manifest?.articles) ? manifest.articles : [];
    const index = articles.findIndex(article =>
      String(hrefFor(article)).replace(/\.html$/, '') === path);
    if (!articles.length || Number(manifest?.counts?.total) !== articles.length || index < 0) return; // Safe fallback on incomplete data.
    const current = articles[index];
    for (const [key,title] of Object.entries(manifest.halls || {})) {
      if (/^[a-z0-9-]+$/.test(key) && !Object.hasOwn(hallNames,key)) hallNames[key] = title;
    }
    const validHall = key => Object.prototype.hasOwnProperty.call(hallNames, key);
    if (!articles.every(a => a && /^[a-z0-9-]+$/.test(a.slug) &&
        a.articlePath === '/articles/' + a.slug + '.html' && a.title && typeof a.date === 'string' &&
        Array.isArray(a.domains) && a.domains.includes(a.primaryDomain) && a.domains.every(validHall)) ||
        new Set(articles.map(a => a.slug)).size !== articles.length) return;
    const halls = [...new Set([current.primaryDomain, ...current.domains])];
    const requested = new URLSearchParams(location.search).get('from');
    const initial = halls.includes(requested) ? requested : current.primaryDomain;
    const heading = el('div', 'aml-article-footer-nav__head');
    heading.append(el('div', 'aml-article-footer-nav__eyebrow', 'Continue Reading · AML'));
    const position = el('div', 'aml-article-footer-nav__route');
    position.setAttribute('aria-live','polite');
    heading.append(position);
    const grid = el('div', 'aml-article-footer-nav__grid');
    const switcher = el('div','aml-hall-switch');
    switcher.setAttribute('role','group');
    switcher.setAttribute('aria-label','切換閱讀館別');
    const utility = el('div', 'aml-article-footer-nav__utility');
    utility.append(link('/articles.html', 'Articles 總館'));
    utility.append(link('#top', '↑ 回到頁首'));
    // AML 3.7: concise reading-route entry points from existing manifest tags.
    const readingRouteMap = {
      management: ['/management-learning.html', '管理實務學習'],
      pbs: ['/pbs-learning.html', 'PBS 實務學習'],
      helper: ['/helper-learning.html', '助人者永續實踐'],
      adhd: ['/adhd-self-understanding-learning.html', 'ADHD × 自我理解'],
      'ot-beyond-clinic': ['/ot-beyond-clinic-learning.html', '跨越治療室'],
      'disability-support-knowledge-series': ['/disability-learning.html', '認識身心障礙'],
      'ai-practice': ['/ai-practice-learning.html', 'AI × 專業實踐'],
      'statistics-evidence': ['/statistics-evidence-learning.html', '統計與證據思維']
    };
    const readingRouteIds = Array.from(new Set(Array.isArray(current.readingPaths) ? current.readingPaths : []))
      .filter(id => Object.prototype.hasOwnProperty.call(readingRouteMap, id));
    if (readingRouteIds.length) {
      const routeGroup = el('div', 'aml-article-footer-nav__course');
      routeGroup.append(el('span', '', '閱讀航線'));
      readingRouteIds.forEach(id => {
        const [href, name] = readingRouteMap[id];
        routeGroup.append(link(href, name + ' →'));
      });
      utility.append(routeGroup);
    }
    // AML 3.7: explicitly curated article-to-tool links, not domain-wide recommendations.
    const articleToolMap = {
      'behavior-as-message-pbs': ['/tools/pbs/', 'PBS 行為理解館'],
      'pbs-support-transition-real-life': ['/tools/pbs-transition-assessment.html', '跨系統轉銜規劃智能助理'],
      'service-planning-less-is-more': ['/tools/management-coach/', '方案規劃與管理智能助理'],
      'ot-management-world-cafe-ai-collaboration': ['/tools/management-coach/', '方案規劃與管理智能助理'],
      'helper-self-awareness': ['/tools/self-awareness/', '自我覺察館']
    };
    if (Object.prototype.hasOwnProperty.call(articleToolMap, current.slug)) {
      const [href, label] = articleToolMap[current.slug];
      const normalizeToolPath = value => {
        try {
          const u = new URL(value, location.href);
          return u.origin === location.origin ? u.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/$/, '') : '';
        } catch (_) { return ''; }
      };
      const alreadyLinked = Array.from(document.querySelectorAll('a[href]')).some(a =>
        !a.closest('.aml-global-nav, .aml-global-footer, .aml-garden-footer, section.aml-article-footer-nav') &&
        normalizeToolPath(a.getAttribute('href')) === normalizeToolPath(href)
      );
      if (!alreadyLinked) {
        const practice = el('div', 'aml-article-footer-nav__course');
        practice.append(el('span', '', '相關實作工具'), link(href, label + ' →'));
        utility.append(practice);
      }
    }
    const routes = seriesLinks(current, articles, null, null);
    if (routes.length) {
      const course = el('div', 'aml-article-footer-nav__course');
      course.append(el('span', '', '系列閱讀'));
      routes.forEach(item => course.append(link(item.href, item.label)));
      utility.append(course);
    }
    document.body.id ||= 'top';
    // Change only the navigation section. Never touch the main article,
    // citations, course completion controls, share, copy, or global footer.
    function display(hall) {
      const list = articles.filter(a => a.domains.includes(hall))
        .sort((a,b) => b.date.localeCompare(a.date) || (Number(a.order)||0)-(Number(b.order)||0));
      const i = list.indexOf(current);
      position.textContent = hallNames[hall] + ' · 第 ' + (list.length-i) + ' / ' + list.length + ' 篇';
      const hub = el('div','aml-article-footer-nav__hub');
      hub.append(el('small','','正在閱讀'),el('strong','',hallNames[hall]));
      const links = el('div','aml-article-footer-nav__hub-links');
      links.append(link('/'+hall+'.html','回本館'),link('/library.html','完整館藏'));
      hub.append(links);
      const prevCard=card(list[i+1],'本館上一篇','prev',hall),nextCard=card(list[i-1],'本館下一篇','next',hall);
      if (footer.classList.contains('aml-reading-tail-nav')) grid.replaceChildren(prevCard,nextCard,hub);
      else grid.replaceChildren(prevCard,hub,nextCard);
      for (const button of switcher.querySelectorAll('button'))
        button.setAttribute('aria-pressed', String(button.value === hall));
    }
    if (halls.length > 1) {
      switcher.append(el('span','','切換館別'));
      for (const hall of halls) {
        const button = el('button','',hallNames[hall]);
        button.type = 'button';
        button.value = hall;
        button.addEventListener('click', () => {
          display(hall);
          const url = new URL(location.href);
          url.searchParams.set('from', hall);
          try { history.replaceState(history.state, '', url); } catch (_) { /* Links still work. */ }
        });
        switcher.append(button);
      }
    }
    // Retain hand-picked lesson and practice links, distinct from the hall cards.
    const extras = footer.querySelectorAll('.aml-article-footer-nav__utility a[href]');
    for (const anchor of extras) {
      const href = anchor.getAttribute('href');
      if (!href.startsWith('/') || href.startsWith('//') || href.includes('?from=') ||
          [...utility.querySelectorAll('a'), ...grid.querySelectorAll('a')].some(a=>a.getAttribute('href')===href)) continue;
      utility.append(link(href,anchor.textContent.trim()));
    }
    display(initial);
    footer.replaceChildren(heading, ...(halls.length > 1 ? [switcher] : []), grid, utility);
    footer.dataset.amlUnifiedFooter = 'yes';
    footer.setAttribute('aria-label', '文章閱讀導覽');
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
/* ===== /AML Unified Article Footer v1 ===== */

/* AML 3.7 — normalize global footer directory after legacy enrichments.
   Keep every distinct legacy destination, and never touch article-specific navigation. */
(function(){
  const groups=[
    ['關於 AML',[['/about.html','認識 AML'],['/research.html','研究'],['/publications.html','出版與成果'],['/recognition.html','專業肯定']]],
    ['知識館藏',[['/articles.html','主題館藏'],['/library.html','完整館藏'],['/reading-paths.html','閱讀路徑'],['/search.html','搜尋 AML']]],
    ['進階自學室',[['/self-study.html','進階自學室總覽'],['/management-self-study.html','管理學自學'],['/pbs-self-study.html','PBS 自學'],['/disability-self-study.html','認識身心障礙自學']]],
    ['互動實驗室',[['/tools.html','互動實驗室總覽'],['/tools.html#explore','互動探索艙'],['/tools.html#challenge','情境挑戰艙'],['/tools.html#support','智能支援艙'],['/tools.html#research','統計實驗艙']]],
    ['資源與聯繫',[['/resources.html','精選資源'],['/exchange.html','星海交流館'],['/star-ocean-news.html','星海新聞台'],['/contribute.html','投稿與協作'],['/wish.html','AML 許願池'],['/publishing-partnerships.html','出版社專區'],['/speaking.html','講座與專業交流'],['/contact.html','聯繫 AML']]],
    ['個人學習',[['/my-aml.html','我的 AML']]]
  ];
  function normalize(){
    document.querySelectorAll('footer.aml-garden-footer .aml-footer-links').forEach(root=>{
      const key=a=>{try{const u=new URL(a.getAttribute('href'),location.href);return u.origin===location.origin?u.pathname.replace(/\.html$/,'')+u.search+u.hash:u.href}catch(e){return a.getAttribute('href')}};
      const old=Array.from(root.querySelectorAll('a[href]')),used=new Set();
      const frag=document.createDocumentFragment();
      groups.forEach(([title,entries])=>{
        const group=document.createElement('div');group.className='aml-footer-group';
        const h=document.createElement('h3');h.textContent=title;group.append(h);
        entries.forEach(([href,label])=>{
          const a=document.createElement('a');a.href=href;a.textContent=label;
          const k=key(a),existing=old.find(x=>key(x)===k);
          if(existing){a.className=existing.className;for(const attr of ['target','rel','title','aria-label'])if(existing.hasAttribute(attr))a.setAttribute(attr,existing.getAttribute(attr))}
          used.add(k);group.append(a);
        });frag.append(group);
      });
      const extras=old.filter(a=>{const k=key(a);if(used.has(k))return false;used.add(k);return true});
      if(extras.length){const g=document.createElement('div');g.className='aml-footer-group';const h=document.createElement('h3');h.textContent='其他資源';g.append(h,...extras);frag.append(g)}
      root.replaceChildren(frag);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',normalize,{once:true});else normalize();
})();

/* AML 3.7 · consistent public participation links in existing footers. */
(function(){
  function syncPartnershipFooter(){
    const items=[['/exchange.html','星海交流館'],['/star-ocean-news.html','星海新聞台'],['/contribute.html','投稿與協作'],['/wish.html','AML 許願池'],['/publishing-partnerships.html','出版社專區'],['/speaking.html','講座與專業交流']];
    const normalize=p=>p.replace(/\.html\/?$/,'').replace(/\/$/,'');
    document.querySelectorAll('footer.aml-global-footer,footer.aml-garden-footer').forEach(footer=>{
      const group=Array.from(footer.querySelectorAll('.aml-footer-group')).find(g=>g.querySelector('h3,h4')?.textContent.trim()==='資源與聯繫');
      if(!group)return;
      const contact=group.querySelector('a[href="/contact.html"]');
      items.forEach(([href,label])=>{
        const matches=Array.from(footer.querySelectorAll('.aml-footer-links a[href]')).filter(a=>normalize(a.getAttribute('href'))===normalize(href));
        const a=matches.shift()||document.createElement('a');
        matches.forEach(x=>x.remove());a.href=href;a.textContent=label;
        if(normalize(location.pathname)===normalize(href))a.setAttribute('aria-current','page');
        if(contact)contact.before(a);else group.append(a);
      });
      footer.querySelectorAll('.aml-footer-group').forEach(g=>{if(g.querySelector('h3,h4')?.textContent.trim()==='其他資源'&&!g.querySelector('a[href]'))g.remove();});
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',syncPartnershipFooter,{once:true});else syncPartnershipFooter();
})();

/* AML 3.7 · public cooperation entries in desktop and mobile navigation. */
(function(){
  const items=[['/exchange.html','星海交流館'],['/star-ocean-news.html','星海新聞台'],['/contribute.html','投稿與協作'],['/wish.html','AML 許願池'],['/publishing-partnerships.html','出版社專區'],['/speaking.html','講座與專業交流']];
  const key=p=>(p||'').replace(/\.html\/?$/,'').replace(/\/$/,'');
  function sync(){
    document.querySelectorAll('.aml-desktop-links .aml-nav-group').forEach(g=>{
      const summary=g.querySelector('summary'),panel=g.querySelector('.aml-nav-panel');
      if(!summary||!panel||summary.textContent.trim()!=='資源與聯繫')return;
      const contact=Array.from(panel.querySelectorAll('a')).find(a=>key(a.getAttribute('href'))==='/contact');
      items.forEach(([href,label])=>{
        const matches=Array.from(panel.querySelectorAll('a')).filter(a=>key(a.getAttribute('href'))===key(href));
        const a=matches.shift()||document.createElement('a');matches.forEach(x=>x.remove());a.href=href;a.textContent=label;
        if(key(location.pathname)===key(href)){a.setAttribute('aria-current','page');summary.setAttribute('aria-current','page')}
        if(contact)contact.before(a);else panel.append(a);
      });
    });
    document.querySelectorAll('.aml-mobile-menu').forEach(menu=>{
      const label=Array.from(menu.querySelectorAll('.aml-mobile-label')).find(x=>x.textContent.trim()==='資源與聯繫');if(!label)return;
      const section=[];let end=label.nextElementSibling;
      while(end&&!end.classList.contains('aml-mobile-label')){section.push(end);end=end.nextElementSibling}
      const contact=section.find(a=>key(a.getAttribute('href'))==='/contact');
      items.forEach(([href,name])=>{
        const matches=section.filter(a=>key(a.getAttribute('href'))===key(href));
        const a=matches.shift()||document.createElement('a');matches.forEach(x=>x.remove());a.href=href;a.textContent=name;
        if(key(location.pathname)===key(href))a.setAttribute('aria-current','page');
        menu.insertBefore(a,contact||end||null);
      });
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});else sync();
  document.addEventListener('aml:nav-updated',sync);
})();


/* AML 3.7 — expose all existing reading routes in desktop and mobile navigation.
   Preserve existing links, labels, layout and article navigation. */
(function(){
  const items=[
    ['/reading-paths.html','閱讀路徑總覽'],
    ['/management-learning.html','管理實務學習'],
    ['/pbs-learning.html','PBS 實務學習'],
    ['/helper-learning.html','助人者永續實踐'],
    ['/disability-learning.html','認識身心障礙'],
    ['/ot-beyond-clinic-learning.html','跨越治療室'],
    ['/ai-practice-learning.html','AI × 專業實踐'],
    ['/statistics-evidence-learning.html','統計與證據思維'],
    ['/adhd-self-understanding-learning.html','ADHD × 自我理解']
  ];
  const key=p=>(p||'').replace(/\.html\/?$/,'').replace(/\/$/,'');
  function addMissing(root,existing,before){
    const known=new Set(existing.map(a=>key(a.getAttribute('href'))));
    items.forEach(([href,label])=>{
      if(known.has(key(href)))return;
      const a=document.createElement('a');a.href=href;a.textContent=label;
      if(key(location.pathname)===key(href))a.setAttribute('aria-current','page');
      root.insertBefore(a,before||null);known.add(key(href));
    });
  }
  function sync(){
    document.querySelectorAll('.aml-desktop-links .aml-nav-group').forEach(g=>{
      const summary=g.querySelector('summary'),panel=g.querySelector('.aml-nav-panel');
      if(summary&&panel&&summary.textContent.trim()==='閱讀路徑')addMissing(panel,Array.from(panel.querySelectorAll('a[href]')),null);
    });
    document.querySelectorAll('.aml-mobile-menu').forEach(menu=>{
      const label=Array.from(menu.querySelectorAll('.aml-mobile-label')).find(x=>x.textContent.trim()==='閱讀路徑');
      if(!label)return;
      const links=[];let next=label.nextElementSibling;
      while(next&&!next.classList.contains('aml-mobile-label')){if(next.matches('a[href]'))links.push(next);next=next.nextElementSibling}
      addMissing(menu,links,next);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});else sync();
  document.addEventListener('aml:nav-updated',sync);
})();

/* Article chapter navigation: first release */
;(()=>{
  const path=location.pathname.replace(/\/$/,'').replace(/\.html$/,'');
  if(!path.startsWith('/articles/'))return;
  const enabled=[
  "/articles/election-polling-population-slider",
  "/articles/ai-era-workplace-skills-new-challenge",
  "/articles/pbs-living-support-studio",
  "/articles/pbs-capable-environments",
  "/articles/linear-regression-prediction",
  "/articles/hypothesis-testing-p-value",
  "/articles/correlation-vs-causation",
  "/articles/pbs-system-support-gap",
  "/articles/icf-life-function",
  "/articles/disability-profiles-service-focus",
  "/articles/support-not-doing-for",
  "/articles/disability-communication-skills",
  "/articles/behavior-as-message-pbs",
  "/articles/aac-more-than-speech",
  "/articles/disability-service-field-judgment",
  "/articles/disability-aging-care",
  "/articles/ai-learning-accessibility-journey",
  "/articles/ot-management-ai-collaborative-learning",
  "/articles/from-serving-one-person-to-policy-development",
  "/articles/next-generation-teacher-transformation-empowerment",
  "/articles/ai-occupational-balance-new-equilibrium",
  "/articles/adult-adhd-sensory-processing",
  "/articles/ot-management-health-service-last-mile",
  "/articles/ot-management-case-to-collective-action",
  "/articles/ot-management-professional-advocacy-system-improvement",
  "/articles/ot-management-needs-based-service-design",
  "/articles/ot-management-public-policy-professional-practice",
  "/articles/ot-management-cross-system-service-integration",
  "/articles/ot-management-care-transition-continuity",
  "/articles/pbs-emotional-cycle-intervention-timing",
  "/articles/research-update-life-skills-bst-fire-safety"
];
  if(!enabled.includes(path))return;
  const script=document.createElement('script');
  script.src='/aml-chapters-v1.js';
  document.head.append(script);
})();

/* Remember a paragraph on this browser without overriding fragment navigation. */
(() => {
  'use strict';
  function initReadingPosition() {
    const path = location.pathname.replace(/\.html$/, '');
    if (!/^\/articles\/[\w-]+$/.test(path) || document.querySelector('meta[name="robots"][content*="noindex"]')) return;
    const main = document.querySelector('main');
    if (!main) return;
    const end = main.querySelector('.aml-article-share,.aml-share,.aml-article-footer-nav,.aml-references');
    const blocks = [...main.querySelectorAll('p,h2,h3')].filter(el =>
      !el.closest('nav,aside,footer,details') && el.textContent.trim() &&
      (!end || (el.compareDocumentPosition(end) & Node.DOCUMENT_POSITION_FOLLOWING)));
    if (blocks.length < 3) return;

    const historyKey = 'amlRecentArticlesV1';
    const title = document.querySelector('h1')?.textContent.trim();
    if (title) {
      try {
        let history;
        try { history = JSON.parse(localStorage.getItem(historyKey)); } catch { history = []; }
        const older = Array.isArray(history) ? history.filter(item => item?.path !== path) : [];
        localStorage.setItem(historyKey, JSON.stringify([{path,title}, ...older.slice(0,4)]));
      } catch { /* History is optional on devices with restricted storage. */ }
    }

    const key = 'amlReadingV1:' + path;
    function fingerprint(el) {
      let hash = 0;
      for (const ch of el.textContent.trim()) hash = (Math.imul(hash,31) + ch.codePointAt(0)) | 0;
      return hash;
    }
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch { return; }
    const target = blocks[saved?.index];
    if (!location.hash && target && fingerprint(target) === saved.hash) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'aml-resume-reading';
      button.textContent = '接續上次閱讀 →';
      button.addEventListener('click', () => {
        if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
        target.focus({preventScroll:true});
        window.scrollBy({top:target.getBoundingClientRect().top - 120, behavior:'instant'});
      });
      main.prepend(button);
    }

    let timer;
    function savePosition() {
      clearTimeout(timer);
      timer = null;
      const last = blocks.at(-1);
      if (blocks[0].getBoundingClientRect().top > 120) return;
      try {
        if (last.getBoundingClientRect().bottom <= innerHeight) {
          localStorage.removeItem(key);
          return;
        }
        const index = blocks.findIndex(el => el.getBoundingClientRect().bottom > 120);
        if (index > 0) localStorage.setItem(key, JSON.stringify({index, hash:fingerprint(blocks[index])}));
      } catch { /* Reading remains available when storage is disabled. */ }
    }
    window.addEventListener('scroll', () => {
      clearTimeout(timer);
      timer = setTimeout(savePosition, 350);
    }, {passive:true});
    function flush() { if (timer) savePosition(); }
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initReadingPosition);
  else initReadingPosition();
})();

if (/^\/articles\/[a-z0-9-]+(?:\.html)?$/.test(location.pathname)) {
  Promise.all([import('/article-keepsakes.js'),loadAmlArticleManifest()])
    .then(([module,manifest])=>module.mountArticle(manifest))
    .catch(()=>console.warn('AML article collection unavailable'));
}

/* AML — complete bilingual directory, after public navigation normalization. */
(function(){
  const sections={
    '關於 AML':'About','主題館藏':'Library','閱讀路徑':'Reading','進階自學室':'Self-study',
    '互動實驗室':'Lab','資源與聯繫':'Resources',
    '知識館藏':'Knowledge Library','探索內容':'Explore','學習與互動':'Learning & Tools',
    '個人學習':'Personal Learning','其他資源':'Other Resources','全站導覽':'Site Directory'
  };
  const links={
    '/':'Home','/index':'Home','/about':'About AML','/research':'Research',
    '/publications':'Publications & Works','/recognition':'Recognition',
    '/articles':'Knowledge Library','/ot':'OT & Human Occupation','/mind':'Mind & Well-being',
    '/pbs':'Positive Behavior Support','/education':'Education & Learning',
    '/management':'Management & Leadership','/ai':'AI × Practice','/notes':'AML Notes',
    '/captains-log':"Captain’s Log",'/library':'Catalog Search','/search':'Search AML',
    '/reading-paths':'Reading Pathways','/management-learning':'Management in Practice',
    '/pbs-learning':'PBS in Practice','/helper-learning':'Sustainable Helping Practices',
    '/disability-learning':'Understanding Disability','/ot-beyond-clinic-learning':'OT Beyond the Clinic',
    '/ai-practice-learning':'AI × Professional Practice','/statistics-evidence-learning':'Statistics & Evidence',
    '/adhd-self-understanding-learning':'ADHD × Self-understanding',
    '/self-study':'Self-study Hub','/management-self-study':'Management Self-study',
    '/pbs-self-study':'PBS Self-study','/disability-self-study':'Disability Self-study',
    '/tools':'Interactive Lab','/tools#explore':'Interactive Exploration Bay',
    '/tools#challenge':'Scenario Challenge Bay','/tools#support':'Intelligent Support Bay',
    '/tools#research':'Statistics Lab','/tools#lab-halls':'Interactive Exploration Bay',
    '/tools#practice-tools':'Intelligent Support Bay',
    '/resources':'Resources','/exchange':'Starbridge Exchange','/star-ocean-news':'Star Ocean News',
    '/contribute':'Submissions','/wish':'AML Wish','/publishing-partnerships':'Publishing Partnerships',
    '/speaking':'Talks & Professional Exchange','/contact':'Contact',
    '/comics':'AML Comics','/my-aml':'My AML','/latest':'Latest Articles','/site-map':'Sitemap',
    '/privacy':'Privacy','/terms':'Terms','/starlight-lounge':'Starlight Lounge'
  };
  const publicPages=new Set(['/','/index','/about','/articles','/library','/search','/ot','/pbs','/mind','/education','/management','/ai','/notes','/captains-log','/exchange','/star-ocean-news','/exchange-001','/comics','/contribute','/contact','/resources','/reading-paths','/self-study','/tools','/research','/recognition','/publications','/speaking','/wish','/publishing-partnerships','/latest','/my-aml','/site-map','/privacy','/terms']);
  const key=p=>(p||'').replace(/\.html\/?$/,'').replace(/\/$/,'')||'/';
  function linkEnglish(a){
    try{
      const u=new URL(a.getAttribute('href'),location.href);
      if(u.origin!==location.origin)return;
      const path=key(u.pathname);
      return links[path+u.hash]||links[path];
    }catch(_){}
  }
  function annotate(){
    const path=key(location.pathname);
    if(!publicPages.has(path)&&!/^\/(?:articles|comics|news|star-ocean-news)\/[a-z0-9-]+$/.test(path)&&!/^\/[a-z0-9-]+-(?:learning|self-study)$/.test(path))return;
    if(document.querySelector('meta[name="robots"][content*="noindex"]'))return;
    const style=document.createElement('style');style.id='aml-bilingual-nav-style';
    if(!document.getElementById(style.id)){
      style.textContent=`
      .aml-nav-caption{display:inline-flex;flex-direction:column;align-items:flex-start;vertical-align:middle;gap:3px;line-height:1.2;max-width:100%;min-width:0}
      .aml-nav-caption small{font-size:.7rem;font-weight:500;line-height:1.2;letter-spacing:.015em;text-transform:none;color:inherit}
      .aml-nav-group summary .aml-nav-caption{gap:3px;align-items:center}
      .aml-nav-panel a .aml-nav-caption,.aml-mobile-menu a .aml-nav-caption,.aml-footer-group .aml-nav-caption{white-space:normal;overflow-wrap:anywhere}
      .aml-nav-panel a .aml-nav-caption small{font-size:.76rem}
      .aml-mobile-menu .aml-mobile-label .aml-nav-caption{flex-direction:row;align-items:baseline;gap:7px;flex-wrap:wrap}
      .aml-mobile-menu .aml-nav-caption small,.aml-footer-group .aml-nav-caption small{font-size:.76rem}
      .aml-desktop-links .aml-nav-panel{max-height:calc(100vh - 100px);max-height:calc(100dvh - 100px);overflow-y:auto}
      .aml-footer-group h3 .aml-nav-caption,.aml-footer-group h4 .aml-nav-caption{gap:3px}
      `;
      document.head.append(style);
    }
    function add(el,en){
      if(!en||el.querySelector('.aml-nav-caption,[lang="en"]'))return;
      const label=(el.textContent||'').trim();
      if(!/[\u3400-\u9fff]/.test(label)||label.toLowerCase().includes(en.toLowerCase()))return;
      const group=document.createElement('span');group.className='aml-nav-caption';
      const zh=document.createElement('span');
      // Keep any original inline icons, text or accessibility markup.
      while(el.firstChild)zh.appendChild(el.firstChild);
      const english=document.createElement('small');english.lang='en';english.textContent=en;
      group.append(zh,english);el.append(group);
    }
    document.querySelectorAll('.aml-desktop-links .aml-nav-group > summary,.aml-mobile-menu .aml-mobile-label,.aml-footer-group h3,.aml-footer-group h4,.aml-garden-footer summary,.aml-global-footer summary').forEach(el=>add(el,sections[el.textContent.trim()]));
    document.querySelectorAll('.aml-desktop-links a[href],.aml-mobile-menu a[href],.aml-footer-links a[href]').forEach(a=>add(a,linkEnglish(a)));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(annotate),{once:true});
  else requestAnimationFrame(annotate);
})();
