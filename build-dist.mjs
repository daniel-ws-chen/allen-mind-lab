import { buildAnalytics } from "./scripts/build-analytics.mjs";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const dist = join(root, "dist");

// These belong to the repository/deployment process, not to the public website.
const skipExact = new Set([
  ".git",
  ".github",
  ".wrangler",
  "node_modules",
  "worker",
  "scripts",
  "dist",
  ".assetsignore",
  "wrangler.json",
  "wrangler.jsonc",
  "wrangler.toml",
  "build-dist.mjs",
  "validate-aml.mjs",
  "publish-aml-article.mjs",
  "audit-aml-assets.mjs",
  "package.json",
  "package-lock.json",
  "README_fix.txt",
  "DELETE_FILES.txt"
]);

const skipPrefixes = [
  "README_",
  ".env",
  ".dev.vars",
  ".aml-publish"
];

function shouldSkip(name) {
  if (skipExact.has(name)) return true;
  return skipPrefixes.some(prefix => name.startsWith(prefix));
}

if (existsSync(dist)) rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const name of readdirSync(root)) {
  if (shouldSkip(name)) continue;
  const src = join(root, name);
  const dst = join(dist, name);
  cpSync(src, dst, { recursive: true });
}

// Repository-only / superseded assets.
// Keep source originals in the repository for editing/rollback, but do not
// publish them when runtime pages already use lighter WebP/shared copies.
const sourceOnlyAssets = [
  // Legacy global artwork already replaced in runtime pages.
  "images/allen-banner.png",
  "images/allen-banner-mobile.png",
  "images/aml-campus-map.png",
  "images/aml-core-framework.png",
  "images/newsletter/notes-from-the-lab.png",
  "images/xier-support-avatar.png",

  // Resource thumbnails replaced by WebP in resources.html.
  "images/resources/happiness-qigong-home.png",
  "images/resources/daan-clinic-home.png",
  "images/resources/happiness-village-home.png",
  "images/resources/dr-kao-home.png",
  "images/resources/taipei-emotional-behavior-support-center.png",

  // Tool artwork replaced by WebP.
  "tools/assets/case001-comic.png",
  "images/tools/pbs-interactive/abc-detective.png",
  "images/tools/pbs-interactive/emotion-thermometer.png",
  "images/tools/pbs-interactive/family-response.png",
  "images/tools/pbs-interactive/function-guess.png",
  "images/tools/pbs-interactive/replacement-helper.png",
  "images/tools/pbs-interactive/strategy-light.png",

  // Older MOHO source artwork retained only for archive/rollback.
  "images/articles/ai-human-occupation-moho-hero.png",
  "images/articles/3c-vs-ai.png",
  "images/articles/moho-concept.png",
  "images/articles/ai-moho-four-layers.png",
  "images/articles/human-ai-feedback-loop.png",

  // Exact duplicates: canonical public copies live under /images/articles/.
  "articles/ai-cultivation-inner-life-hero.png",
  "articles/ai-cultivation-inner-life-hero.webp",
  "articles/ai-cultivation-inner-life-social.png",


  // Phase 7 publication source PNGs. Runtime pages now load matching WebP files.
  "images/books/adolescent-adult-sensory-profile-chinese-manual.png",
  "images/books/autism-checklist.png",
  "images/books/building-bridges-sensory-integration.png",
  "images/books/children-adolescent-mental-health-ot.png",
  "images/books/clinical-documentation-ot-third-edition.png",
  "images/books/handbook-of-preschool-mental-health.png",
  "images/books/introduction-to-early-childhood-education.png",
  "images/books/occupational-therapy-in-mental-health.png",
  "images/books/sensory-integration-for-preschool-teachers.png",
  "images/books/taipei-disability-living-survey-easy-read.png",
  "sera-phina/assets/books/autism-checklist.png",
  "sera-phina/assets/books/building-bridges-sensory-integration.png",
  "sera-phina/assets/books/children-adolescent-mental-health-ot.png",
  "sera-phina/assets/books/clinical-documentation-ot-third-edition.png",
  "sera-phina/assets/books/contemporary-ot-introduction-ethics.png",
  "sera-phina/assets/books/evidence-based-occupational-therapy.png",
  "sera-phina/assets/books/handbook-of-preschool-mental-health.png",
  "sera-phina/assets/books/introduction-to-early-childhood-education.png",
  "sera-phina/assets/books/mental-occupational-therapy-exam-guide-4.png",
  "sera-phina/assets/books/occupational-therapy-in-mental-health.png",
  "sera-phina/assets/books/sensory-integration-for-preschool-teachers.png",

  // Phase 14 metadata-only originals. OG/Twitter/JSON-LD now use optimized JPEG copies.
  "images/articles/pbs-being-seen.png",
  "images/articles/autism-support-intervention-map-hero.png",
  "images/articles/ot-management-transition-support-life-hero.png",
  "images/articles/next-generation-teacher-transformation-empowerment-hero.png",
  "images/articles/if-life-had-a-homepage-hero.png",
  "images/articles/ot-management-service-development-choice-hero.png",
  "images/articles/ot-management-kpi-data-pdca-hero.png",
  "images/articles/emptiness-meets-moho-hero.png",
  "images/articles/ot-management-organizational-planning-hero.png",
  "images/articles/helper-support-system.png",
  "images/articles/ot-management-strategy-swot-hero.png",
  "images/articles/ai-occupational-balance-new-equilibrium-hero.png",
  "images/articles/enter-the-play-hero.png",
  "images/articles/ot-management-care-transition-continuity-hero.png",
  "images/articles/pbs-supportive-care-environment-hero.png",
  "images/articles/ot-management-why-management-matters-hero.png",
  "images/articles/adhd-adolescent-development-support-hero.png",
  "images/articles/pbs-emotional-cycle-intervention-timing-hero.png",
  "images/articles/adult-adhd-sensory-processing-hero.png",
  "images/articles/cultivation-first-thought-hero.png",
  "images/articles/pbs-system-team-support.png",
  "images/articles/ot-management-public-policy-professional-practice-hero.png",
  "images/articles/ot-management-case-to-collective-action-hero.png",
  "images/articles/pbs-emotion-escalation-deescalation.png",
  "images/articles/pbs-self-study-entry-hero.png",
  "images/articles/pbs-crisis-safety-repair.png",
  "images/articles/ai-practice-refined-learning-hero.png",
  "images/articles/ai-manager-manage-people-and-ai-hero.png",
  "images/articles/ot-management-professional-advocacy-system-improvement-hero.png",
  "images/articles/caregiver-stress-coping-skills-hero.png",
  "images/articles/ot-management-cross-system-service-integration-hero.png",
  "images/articles/ot-management-health-service-last-mile-hero.png",
  "images/articles/management-no-single-right-answer-hero.png",
  "images/articles/digital-communication-boundaries.png",
  "images/articles/ot-management-interprofessional-cross-system-collaboration-hero.png",
  "images/articles/ot-management-needs-based-service-design-hero.png",
  "images/articles/schedule-empty-space-hero.png",
  "images/articles/ai-human-occupation-moho-social.png",

  // Repository-only maintenance snippets.
  "sera-phina/learning-lab/national-exam/LOGOUT_LINK_PATCH.html",

  // Non-public templates / superseded pages.
  "articles/article-template.html",
  "articles/emptiness-meets-moho_updated.html",
  "tools/management-interactive/index.full.html"
];

for (const sourceOnlyAsset of sourceOnlyAssets) {
  const target = join(dist, sourceOnlyAsset);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
}


const skipLinkStyle = `
<style data-aml-skip-link-a11y>
.aml-skip-link{position:fixed;left:16px;top:-80px;z-index:10000;padding:10px 16px;border-radius:10px;background:#fff;color:#0d1b2a;font-weight:800;box-shadow:0 8px 24px rgba(0,0,0,.15)}
.aml-skip-link:focus{top:12px}
</style>`;

function ensureSkipLink(html) {
  if (!/<body\b/i.test(html)) return html;

  let targetId = null;
  const mainWithId = html.match(/<main\b[^>]*\bid=["']([^"']+)["'][^>]*>/i);
  if (mainWithId) {
    targetId = mainWithId[1];
  } else if (/<main\b/i.test(html)) {
    targetId = "aml-main";
    html = html.replace(/<main\b(?![^>]*\bid=)([^>]*)>/i, '<main id="aml-main"$1>');
  } else {
    const h1WithId = html.match(/<h1\b[^>]*\bid=["']([^"']+)["'][^>]*>/i);
    if (h1WithId) {
      targetId = h1WithId[1];
    } else if (/<h1\b/i.test(html)) {
      targetId = "aml-main";
      html = html.replace(/<h1\b(?![^>]*\bid=)([^>]*)>/i, '<h1 id="aml-main"$1>');
    }
  }

  if (!targetId) return html;

  const skipPattern = /<a\b([^>]*\bclass=["'][^"']*aml-skip-link[^"']*["'][^>]*)>[\s\S]*?<\/a>/i;
  if (skipPattern.test(html)) {
    html = html.replace(skipPattern, (link) =>
      /\bhref=["'][^"']*["']/i.test(link)
        ? link.replace(/\bhref=["'][^"']*["']/i, `href="#${targetId}"`)
        : link.replace(/<a\b/i, `<a href="#${targetId}"`)
    );
  } else {
    html = html.replace(/<body\b([^>]*)>/i, `<body$1><a class="aml-skip-link" href="#${targetId}">跳至主要內容</a>`);
  }

  if (!/data-aml-skip-link-a11y/i.test(html) && /<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, `${skipLinkStyle}</head>`);
  }

  return html;
}


const gardenFooterStyle = "<style data-aml-garden-footer>\nfooter.aml-global-footer.aml-garden-footer{display:block!important;position:static!important;width:100%!important;max-width:none!important;margin:0!important;padding:0!important;background:#11292b!important;color:#e0ebe4!important;border:0!important;text-align:center!important;box-sizing:border-box}\n.aml-garden-footer *{box-sizing:border-box}\n.aml-garden-footer .aml-garden-footer-mission{display:block;position:static;max-width:none;margin:0;padding:clamp(42px,7vw,88px) 6vw;background:#11292b;color:#e0ebe4;text-align:center;border-bottom:1px solid #58716b}\n.aml-garden-footer .aml-garden-footer-mission strong{display:block;font-size:clamp(1.4rem,3.3vw,2.55rem);line-height:1.5;letter-spacing:.02em;color:#f0d8a0;font-weight:800}\n.aml-garden-footer .aml-garden-footer-mission p{font-size:1rem;line-height:1.6;letter-spacing:.06em;margin:14px 0 24px;color:#e4c78e;font-weight:700}\n.aml-garden-footer .aml-garden-footer-actions{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:center}\n.aml-garden-footer .aml-garden-footer-actions a{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:10px 18px;border:1px solid #b8a378;border-radius:999px;background:#183a3a;color:#f0d8a0!important;font-weight:700;text-decoration:none;line-height:1.5}\n.aml-garden-footer .aml-garden-footer-actions a:hover{background:#254b48;text-decoration:underline}\n.aml-garden-footer .aml-garden-footer-info{max-width:1200px;margin:auto;padding:30px 5vw 24px}\n.aml-garden-footer .aml-garden-footer-name{font-family:Georgia,\"Times New Roman\",serif;font-size:1.4rem;color:#f0d8a0;line-height:1.5}\n.aml-garden-footer .aml-garden-footer-sub{color:#d3e3da;font-size:.9rem;margin:4px 0 16px}\n.aml-garden-footer details.aml-garden-footer-directory{display:block;position:static;width:100%;max-width:none;margin:0 auto 18px;padding:0;border:1px solid #58716b;border-radius:12px;background:transparent;color:#e0ebe4;text-align:left}\n.aml-garden-footer details.aml-garden-footer-directory>summary{display:list-item;cursor:pointer;padding:12px 18px;min-height:44px;color:#f1d9a5;font-weight:700;text-align:center;list-style-position:inside}\n.aml-garden-footer details.aml-garden-footer-directory:not([open])>.aml-footer-top{display:none!important}\n.aml-garden-footer details.aml-garden-footer-directory[open]>.aml-footer-top{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:20px!important;padding:20px!important;margin:0;border-top:1px solid #58716b;text-align:left}\n.aml-garden-footer .aml-footer-links{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))!important;gap:22px!important}\n.aml-garden-footer .aml-footer-brand,.aml-garden-footer .aml-footer-tagline,.aml-garden-footer .aml-footer-group h3,.aml-garden-footer .aml-footer-group h4{color:#f1d9a5!important}\n.aml-garden-footer .aml-footer-copy,.aml-garden-footer .aml-footer-group a,.aml-garden-footer .aml-footer-bottom,.aml-garden-footer .aml-footer-mini-links a{color:#e0ebe4!important}\n.aml-garden-footer .aml-footer-bottom{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:14px!important;border-top:1px solid #58716b!important;padding:20px 0 0!important;text-align:center!important;margin:0!important}\n.aml-garden-footer .aml-footer-mini-links{display:flex!important;justify-content:center!important;align-items:center!important;flex-wrap:wrap!important;gap:12px 18px!important}\n.aml-garden-footer .aml-footer-mini-links a{display:inline-flex;align-items:center;min-height:32px}\n.aml-garden-footer a:focus-visible,.aml-garden-footer summary:focus-visible{outline:3px solid #f0d8a0!important;outline-offset:3px}\n.aml-garden-footer .aml-garden-footer-actions a:focus-visible{outline-color:#f0d8a0!important}\n@media(max-width:520px){.aml-garden-footer .aml-garden-footer-actions{gap:8px}.aml-garden-footer .aml-garden-footer-actions a{flex:1 1 42%;padding:9px 8px}.aml-garden-footer .aml-garden-footer-info{padding:24px 5vw}}\n\n/* AML 3.7 — The Journey Continues: three-layer footer */\nfooter.aml-global-footer.aml-garden-footer{background:#0c1927!important}\n.aml-garden-footer .aml-garden-footer-mission{padding:clamp(36px,5vw,72px) 6vw;background:radial-gradient(ellipse at 50% 0%,rgba(228,199,142,.10),transparent 65%),repeating-radial-gradient(ellipse at 100% 100%,transparent 0 43px,rgba(228,199,142,.055) 44px 45px,transparent 46px 70px),linear-gradient(125deg,#11292b,#254b43 56%,#152e38);border-bottom:1px solid #786f52}\n.aml-garden-footer .aml-garden-footer-mission::before{content:\"\";display:block;width:76px;height:1px;background:#e4c78e;margin:0 auto 20px}\n.aml-garden-footer .aml-garden-footer-mission .aml-journey-kicker{display:block;color:#e4c78e;font-size:.78rem;letter-spacing:.18em;font-weight:700;margin:0 0 14px}\n.aml-garden-footer .aml-garden-footer-mission strong{max-width:1000px;margin:auto;text-wrap:balance}\n.aml-garden-footer .aml-garden-footer-mission .aml-footer-motto{font-family:Georgia, 'Noto Serif TC', 'PMingLiU', serif;font-size:clamp(1.06rem,1rem + .24vw,1.25rem);color:#f5ebd5;letter-spacing:.06em;line-height:1.8;text-align:center;font-weight:600;margin:0 auto 1.15rem;overflow-wrap:anywhere}\n.aml-garden-footer .aml-garden-footer-mission .aml-journey-note{color:#e0ebe4;font-size:.95rem;letter-spacing:0;font-weight:400;margin:0 0 22px}\n.aml-garden-footer .aml-garden-footer-actions{max-width:920px;margin:auto;gap:10px 14px}\n.aml-garden-footer .aml-garden-footer-actions a[href=\"/reading-paths.html\"]{background:#f0d8a0;color:#11292b!important;border-color:#f0d8a0}\n.aml-garden-footer .aml-garden-footer-actions a[href=\"/reading-paths.html\"]:hover{background:#fff0c9}\n.aml-garden-footer .aml-garden-footer-actions a:focus-visible{outline:3px solid #fff!important;outline-offset:4px}\n.aml-garden-footer .aml-garden-footer-info{max-width:none;margin:0;padding:30px 5vw 0;background:linear-gradient(120deg,#25433f,#203c3b)}\n.aml-garden-footer .aml-garden-footer-name{font-size:clamp(1.45rem,2.2vw,1.85rem)}\n.aml-garden-footer .aml-garden-footer-sub{margin:6px 0 18px}\n.aml-garden-footer .aml-journey-brand-note{margin:0 0 18px;color:#e0ebe4;font-size:.88rem}\n.aml-garden-footer details.aml-garden-footer-directory{max-width:1100px;border:0;margin:0 auto 24px}\n.aml-garden-footer details.aml-garden-footer-directory>summary{width:fit-content;max-width:100%;margin:0 auto;border:1px solid #9baf9f;border-radius:10px;background:#193330;padding:10px 24px}\n.aml-garden-footer details.aml-garden-footer-directory[open]>.aml-footer-top{background:#193330;border:1px solid #58716b;border-radius:14px;margin:12px 0 0;padding:24px!important}\n.aml-garden-footer .aml-footer-bottom{background:#0c1927;box-shadow:0 0 0 100vmax #0c1927;clip-path:inset(0 -100vmax);border-top:1px solid #786f52!important;padding:24px 5vw!important;color:#dce5eb!important}\n.aml-garden-footer .aml-footer-mini-links a{color:#dce5eb!important;text-underline-offset:3px}\n@media(max-width:520px){.aml-garden-footer .aml-garden-footer-info{padding:24px 5vw 0}.aml-garden-footer .aml-garden-footer-actions a{flex:1 1 42%;min-width:0}.aml-garden-footer .aml-footer-bottom{padding:20px 0!important}.aml-garden-footer details.aml-garden-footer-directory[open]>.aml-footer-top{padding:16px!important}}\n</style>";
function transform(html,filename,style){
  if(html.includes('data-aml-garden-footer'))return html;
  const pattern=/<footer\b[^>]*\bclass=["'][^"']*\baml-global-footer\b[^"']*["'][^>]*>[\s\S]*?<\/footer>/i;
  const original=html.match(pattern)?.[0];if(!original)return html;
  const open=original.match(/^<footer\b[^>]*>/i)?.[0];const top=original.search(/<div\b[^>]*\bclass=["'][^"']*\baml-footer-top\b[^"']*["']/i);const bottom=original.search(/<div\b[^>]*\bclass=["'][^"']*\baml-footer-bottom\b[^"']*["']/i);
  if(!open||top<open.length||bottom<=top||!/<\/head>/i.test(html))return html;
  const prefix=original.slice(open.length,top),directory=original.slice(top,bottom),visible=original.slice(bottom,-9);
  const footer=open.replace(/\bclass=(["'])([^"']*)\1/i,(_,q,c)=>`class=${q}${c} aml-garden-footer${q}`)+
  `<div class="aml-garden-footer-mission"><span class="aml-journey-kicker" lang="en">THE JOURNEY CONTINUES</span><strong>航行沒有終點，助人始終是方向。</strong><p lang="en">Building A Meaningful Life.</p><div class="aml-footer-motto">美，讓人駐留；<br>智慧，帶來成長；<br>價值，創造永恆。</div><p class="aml-journey-note">每一次探索，都是下一段旅程的開始。</p><div class="aml-garden-footer-actions" role="navigation" aria-label="頁尾快速探索"><a href="/articles.html">探索知識館藏 →</a><a href="/reading-paths.html">從閱讀路徑開始 →</a><a href="/resources.html">探索精選資源 →</a><a href="/contribute.html">投稿與協作 →</a><a href="/contact.html">聯繫 AML →</a><a href="/">← 回到首頁</a></div></div><div class="aml-garden-footer-info"><div class="aml-garden-footer-name">Allen Mind Lab</div><div class="aml-garden-footer-sub">一座移動的花園城市</div><p class="aml-journey-brand-note">知識有路徑・學習有方向・成長沒有邊界</p>${prefix}<details class="aml-garden-footer-directory"><summary>全站導覽</summary>${directory}</details>${visible}</div></footer>`;
  // Preserve every existing footer anchor verbatim (including badges/legal links).
  if([...original.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)].some(m=>!footer.includes(m[0])))throw new Error("Footer link preservation failed: "+filename);
  html=html.replace(original,footer).replace(/<\/head>/i,style+"</head>");
  // About's existing closing block is represented by the shared brand mission.
  // Only remove the exact known block, never other page-specific ending content.
  if(filename==="about.html")html=html.replace(/<section class="ending">\s*<h2>航行沒有終點，助人始終是方向。<\/h2>\s*<p>Building A Meaningful Life\.<\/p>\s*<p>ALLEN MIND LAB<\/p>\s*<div class="about-actions">\s*<a class="btn" href="reading-paths\.html">從閱讀路徑開始 →<\/a>\s*<a class="btn-secondary" href="resources\.html">探索精選資源 →<\/a>\s*<a class="btn-secondary" href="contact\.html">聯繫 AML →<\/a>\s*<a class="btn-secondary" href="index\.html">← 回到首頁<\/a>\s*<\/div>\s*<\/section>/,"");
  return html;
}

function addContributionEntry(html) {
  // Only extend recognized global navigation and footer landmarks.
  const entry = '<a href="/contribute.html">投稿與協作</a>';
  return html.replace(/<(?:nav|footer)\b[^>]*\bclass=["'][^"']*\baml-global-(?:nav|footer)\b[^"']*["'][^>]*>[\s\S]*?<\/(?:nav|footer)>/gi, block => {
    if (block.includes('href="/contribute.html"')) return block;
    return block.replace(/<a\b[^>]*href=["']\/contact\.html["'][^>]*>聯繫 AML<\/a>/g, match => entry + match);
  });
}

function addReadingRouteEntries(html) {
  const entries = [
    ["/disability-learning.html","認識身心障礙"],
    ["/ot-beyond-clinic-learning.html","跨越治療室"],
    ["/adhd-self-understanding-learning.html","ADHD × 自我理解"]
  ];
  const extend = block => {
    const additions = entries.filter(([href]) => !block.includes('href="'+href+'"')).map(([href,label]) => '<a href="'+href+'">'+label+'</a>').join("");
    if (!additions) return block;
    return block.replace(/<a\b[^>]*href=["']\/helper-learning\.html["'][^>]*>[\s\S]*?<\/a>/i, match => match + additions);
  };
  return html.replace(/<nav\b[^>]*\bclass=["'][^"']*\baml-global-nav\b[^"']*["'][^>]*>[\s\S]*?<\/nav>/gi, block => block
    .replace(/<details\b[^>]*>\s*<summary>閱讀路徑<\/summary>[\s\S]*?<\/details>/gi, extend)
    .replace(/<span\b[^>]*class=["'][^"']*\baml-mobile-label\b[^"']*["'][^>]*>閱讀路徑<\/span>[\s\S]*?(?=<span\b[^>]*class=["'][^"']*\baml-mobile-label\b)/gi, extend));
}

function normalizePublicNavigation(html) {
  const routes = [
    ["/reading-paths.html","閱讀路徑總覽"],["/pbs-learning.html","PBS 實務學習"],["/disability-learning.html","認識身心障礙"],["/management-learning.html","管理實務學習"],["/ot-beyond-clinic-learning.html","跨越治療室"],["/ai-practice-learning.html","AI × 專業實踐"],["/statistics-evidence-learning.html","統計與證據思維"],["/adhd-self-understanding-learning.html","ADHD × 自我理解"],["/helper-learning.html","助人者永續實踐"]
  ];
  const study = [["/self-study.html","進階自學室總覽"],["/management-self-study.html","管理學自學"],["/pbs-self-study.html","PBS 自學"],["/disability-self-study.html","認識身心障礙自學"]];
  const anchors = entries => entries.map(([href,label])=>'<a href="'+href+'">'+label+'</a>').join("");
  const order = (block,entries) => {
    const links = [...block.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>[\s\S]*?<\/a>/gi)];
    if (!links.length) return block;
    const known = new Set(entries.map(x=>x[0]));
    const existing = new Map(links.filter(m=>known.has(m[1])).map(m=>[m[1],m[0]]));
    const ordered = entries.map(e=>e[0]==='/ot-beyond-clinic-learning.html'?anchors([e]):(existing.get(e[0])||anchors([e]))).join("");
    let inserted=false;
    return block.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>[\s\S]*?<\/a>/gi,(a,href)=>{
      if(!known.has(href))return a;
      if(inserted)return "";
      inserted=true;return ordered;
    });
  };
  return html.replace(/<nav\b[^>]*\bclass=["'][^"']*\baml-global-nav\b[^"']*["'][^>]*>[\s\S]*?<\/nav>/gi, block=>{
    let nav=block.replace(/<details\b[^>]*>\s*<summary>閱讀路徑<\/summary>[\s\S]*?<\/details>/gi,b=>order(b,routes))
      .replace(/<span\b[^>]*class=["'][^"']*\baml-mobile-label\b[^"']*["'][^>]*>閱讀路徑<\/span>[\s\S]*?(?=<span\b[^>]*class=["'][^"']*\baml-mobile-label\b)/gi,b=>order(b,routes))
      .replace(/<details\b[^>]*>\s*<summary>進階自學室<\/summary>[\s\S]*?<\/details>/gi,b=>order(b,study))
      .replace(/<span\b[^>]*class=["'][^"']*\baml-mobile-label\b[^"']*["'][^>]*>進階自學室<\/span>[\s\S]*?(?=<span\b[^>]*class=["'][^"']*\baml-mobile-label\b)/gi,b=>order(b,study));
    if(!/<summary>進階自學室<\/summary>/.test(nav)){
      nav=nav.replace(/<details\b[^>]*>\s*<summary>互動實驗室<\/summary>/i,m=>'<details class="aml-nav-group" name="aml-primary-nav" data-aml-study-nav="true"><summary>進階自學室</summary><div class="aml-nav-panel">'+anchors(study)+'</div></details>'+m);
    }
    return nav;
  });
}


const compactFooterPaths = new Set([
  "tools/ai-cocreation-lab/index.html",
  "tools/ai-collaboration-principles/index.html",
  "tools/ai-judgment-challenge/index.html",
  "tools/management-advanced/index.html",
  "tools/management-advanced/case001.html",
  "tools/management-advanced/case002.html",
  "tools/management-decision-lab/index.html",
  "tools/management-fairness-challenge/index.html",
  "tools/management-interactive/index.html",
  "tools/management-self-study/index.html",
  "tools/management-summary/index.html",
  "tools/pbs-function-challenge/index.html",
  "tools/pbs-summary/index.html",
  "tools/self-awareness-summary/index.html"
]);
const compactFooterStyle = "<style data-aml-compact-footer>\nfooter.aml-lab-mini-footer.aml-compact-footer{display:block!important;position:static!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;margin:32px 0 0!important;padding:0!important;border:0!important;background:#0c1927!important;color:#dce5eb!important;text-align:center!important}\n.aml-compact-footer .aml-compact-brand{padding:20px 5vw 16px;background:linear-gradient(125deg,#11292b,#25433f);border-bottom:1px solid #786f52;color:#f0d8a0;font-size:1.05rem;line-height:1.55;font-weight:700}\n.aml-compact-footer .aml-compact-brand span{display:block;margin:5px 0 0;color:#e0ebe4;font-size:.88rem;font-weight:400}\n.aml-compact-footer .aml-compact-body{max-width:1100px;margin:auto;padding:15px 5vw 18px;color:#dce5eb;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px 20px}\n.aml-compact-footer .aml-compact-body>div:first-child{color:#dce5eb!important;font-size:.85rem}\n.aml-compact-footer .aml-compact-body>div:first-child span{display:block;color:#dce5eb!important}\n.aml-compact-footer .aml-compact-body nav,.aml-compact-footer .aml-lab-mini-footer__links,.aml-compact-footer .aml-compact-extra{display:flex!important;position:static!important;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 14px;background:transparent!important;border:0!important;padding:0!important}\n.aml-compact-footer a{display:inline-flex!important;align-items:center;min-height:44px;color:#f0d8a0!important;text-decoration:underline!important;text-underline-offset:3px;font-size:.86rem}\n.aml-compact-footer a:focus-visible{outline:3px solid #f0d8a0!important;outline-offset:3px}\n.aml-compact-footer .aml-compact-copy{padding:0 5vw 15px;color:#dce5eb;font-size:.78rem}\n@media(max-width:620px){.aml-compact-footer .aml-compact-body{flex-direction:column;gap:5px}.aml-compact-footer .aml-compact-brand{padding:16px 5vw 12px}}\n@media print{html body footer.aml-lab-mini-footer.aml-compact-footer{display:none!important}}\n</style>";

const compactFooterPhase2 = new Set([
  "tools/sensory/index.html",
  "tools/energy-rhythm/index.html",
  "tools/confidence-interval-lab/index.html",
  "tools/sample-size-planner/index.html",
  "tools/management-coach/index.html"
]);
const compactFooterPhase2Style = "<style data-aml-compact-phase2>\nfooter.aml-lab-mini-footer.aml-compact-footer .aml-compact-legacy{width:100%;max-width:100%;color:#dce5eb!important;line-height:1.65;overflow-wrap:anywhere}\n.aml-compact-footer .aml-compact-legacy .self-lab-footer__inner,.aml-compact-footer .aml-compact-legacy .aml-lab-footer__inner{display:flex!important;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px 18px;margin:0 auto!important;padding:0!important;width:100%;max-width:100%;color:#dce5eb!important}\n.aml-compact-footer .aml-compact-legacy strong,.aml-compact-footer .aml-compact-legacy span{color:#dce5eb!important}\n.aml-compact-footer .aml-compact-legacy a{background:transparent!important;border:0!important;padding:0 5px!important;min-width:0!important;flex:0 1 auto!important}\n.aml-compact-footer .aml-compact-legacy nav{width:auto!important;max-width:100%}\n@media print{html body footer.aml-lab-mini-footer.aml-compact-footer{display:none!important}.aml-compact-print-note{display:block!important;color:#222!important;font-size:10pt;margin:12px 0}}\n@media screen{.aml-compact-print-note{display:none!important}}\n</style>";
function prepareIndependentFooter(html, relativePath) {
  if (!compactFooterPhase2.has(relativePath)) return html;
  const matches = [...html.matchAll(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi)];
  if (matches.length !== 1 || !/<\/head>/i.test(html)) throw new Error("Independent footer structure changed: "+relativePath);
  const original = matches[0][0];
  const open = original.match(/^<footer\b[^>]*>/i)[0];
  const inner = original.slice(open.length,-9);
  const updated = '<footer class="aml-lab-mini-footer" aria-label="工具頁尾"><div class="aml-compact-legacy">'+inner+'</div><nav aria-label="工具快速導覽"><a href="/tools.html">互動實驗室</a><a href="/">回到首頁</a></nav></footer>';
  const printNote = relativePath === "tools/sample-size-planner/index.html" ? '<div class="aml-compact-print-note">'+inner+'</div>' : "";
  const out = html.replace(original,updated+printNote).replace(/<\/head>/i,compactFooterPhase2Style+"</head>");
  if (!out.includes(inner)) throw new Error("Independent footer content lost: "+relativePath);
  return out;
}

function transformCompactFooter(html, relativePath) {
  if ((!compactFooterPaths.has(relativePath) && !compactFooterPhase2.has(relativePath)) || html.includes('data-aml-compact-footer')) return html;
  html = prepareIndependentFooter(html, relativePath);
  const pattern = /<footer\b[^>]*\bclass=["'][^"']*\baml-lab-mini-footer\b[^"']*["'][^>]*>[\s\S]*?<\/footer>/gi;
  const matches = [...html.matchAll(pattern)];
  if (matches.length !== 1 || !/<\/head>/i.test(html)) throw new Error("Compact footer structure changed: "+relativePath);
  const original = matches[0][0];
  const open = original.match(/^<footer\b[^>]*>/i)[0];
  const inner = original.slice(open.length,-9);
  const extra = inner.includes('href="/my-aml.html"') || inner.includes('href="/my-aml"') ? "" : '<div class="aml-compact-extra"><a href="/my-aml.html">我的 AML</a></div>';
  const updated = open.replace(/\bclass=(["'])([^"']*)\1/i,(_,q,c)=>"class="+q+c+" aml-compact-footer"+q)
    + '<div class="aml-compact-brand">Allen Mind Lab<span>航行沒有終點，助人始終是方向。</span></div><div class="aml-compact-body">'+inner+extra+'</div><div class="aml-compact-copy">© 2026 Allen Mind Lab</div></footer>';
  if ([...original.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)].some(m=>!updated.includes(m[0]))) throw new Error("Compact footer link preservation failed: "+relativePath);
  return html.replace(original,updated).replace(/<\/head>/i,compactFooterStyle+"</head>");
}


// Keep navigation usable before client scripts load, including compact footers.
function addLogEntry(html) {
  const link = '<a href="/captains-log.html">AML 航行日誌</a>';
  return html.replace(/<(nav|footer)\b[^>]*\baml-global-(?:nav|footer)\b[^>]*>[\s\S]*?<\/\1>/gi, (block, tag) => {
    if (block.includes('href="/captains-log.html"')) return block;
    if (tag === 'nav' && !block.includes('href="/notes.html"')) {
      return block.replace(/<a\b[^>]*href="\/articles\.html"[^>]*>[\s\S]*?<\/a>/g, match => match + link);
    }
    const anchor = tag === 'nav' ? /<a\b[^>]*href="\/notes\.html"[^>]*>[\s\S]*?<\/a>/g
      : /<a\b[^>]*href="\/(?:library|articles)\.html"[^>]*>[\s\S]*?<\/a>/;
    return block.replace(anchor, match => match + link);
  });
}

function addExchangeEntry(html) {
  const entry='<a href="/exchange.html">交流互動館</a>';
  const extend=block=>block.includes('href="/exchange.html"')?block:block.replace(/<a\b[^>]*href=["']\/resources\.html["'][^>]*>[\s\S]*?<\/a>/i,m=>m+entry);
  return html.replace(/<nav\b[^>]*\bclass=["'][^"']*\baml-global-nav\b[^"']*["'][^>]*>[\s\S]*?<\/nav>/gi,block=>block
    .replace(/<details\b[^>]*>\s*<summary>資源與聯繫<\/summary>[\s\S]*?<\/details>/gi,extend)
    .replace(/<span\b[^>]*class=["'][^"']*\baml-mobile-label\b[^"']*["'][^>]*>資源與聯繫<\/span>[\s\S]*?(?=<span\b[^>]*class=["'][^"']*\baml-mobile-label\b|<\/div>\s*<\/nav>)/gi,extend))
    .replace(/<footer\b[^>]*\bclass=["'][^"']*\baml-global-footer\b[^"']*["'][^>]*>[\s\S]*?<\/footer>/gi,block=>block.replace(/<div\b[^>]*class=["'][^"']*\baml-footer-group\b[^"']*["'][^>]*>\s*<h[34]>資源與聯繫<\/h[34]>[\s\S]*?<\/div>/gi,extend));
}


// Align the deployed HTML fallback with the existing aml-site.js navigation.
// Only the public main-site menus are touched; article content, mini-tools,
// sub-sites, secret garden and private routes retain their own templates.
function normalizeMainSiteMenu(html, relativePath) {
  const publicPages = new Set([
    'index.html','about.html','research.html','publications.html','recognition.html',
    'articles.html','ot.html','mind.html','pbs.html','education.html','management.html',
    'ai.html','notes.html','captains-log.html','library.html','latest.html','reading-paths.html',
    'management-learning.html','pbs-learning.html','disability-learning.html','helper-learning.html',
    'ot-beyond-clinic-learning.html','ai-practice-learning.html','statistics-evidence-learning.html',
    'adhd-self-understanding-learning.html','self-study.html','management-self-study.html',
    'pbs-self-study.html','disability-self-study.html','tools.html','resources.html','exchange.html',
    'speaking.html','contribute.html','wish.html','publishing-partnerships.html','contact.html',
    'my-aml.html','search.html','site-map.html'
  ]);
  if (!publicPages.has(relativePath) && !/^articles\/[^/]+\.html$/.test(relativePath)) return html;

  const c = 'aml-collection-entry aml-collection-entry--';
  const s = 'aml-study-subnav aml-study-subnav--';
  const groups = [
    ['關於 AML',[
      ['/about.html','認識 AML'],['/research.html','研究'],
      ['/publications.html','出版與成果'],['/recognition.html','專業肯定']]],
    ['主題館藏',[
      ['/articles.html','探索主題館藏',c+'overview'],
      ['/ot.html','職能治療與人類職能',c+'core '+c+'core-start'],
      ['/mind.html','身心與福祉',c+'core'],
      ['/pbs.html','PBS 正向行為支持',c+'core'],
      ['/education.html','教育與學習',c+'core'],
      ['/management.html','管理與領導',c+'core'],
      ['/ai.html','AI × 實務',c+'core'],
      ['/notes.html','AML 小品集',c+'notes'],
      ['/captains-log.html','AML 航行日誌',c+'log'],
      ['/library.html','搜尋全部文章',c+'library']]],
    ['閱讀路徑',[
      ['/reading-paths.html','閱讀路徑總覽'],['/pbs-learning.html','PBS 實務學習'],
      ['/disability-learning.html','認識身心障礙'],['/management-learning.html','管理實務學習'],
      ['/ot-beyond-clinic-learning.html','跨越治療室'],['/ai-practice-learning.html','AI × 專業實踐'],
      ['/statistics-evidence-learning.html','統計與證據思維'],
      ['/adhd-self-understanding-learning.html','ADHD × 自我理解'],['/helper-learning.html','助人者永續實踐']]],
    ['進階自學室',[
      ['/self-study.html','進階自學室總覽',s+'home'],
      ['/management-self-study.html','管理學自學',s+'management'],
      ['/pbs-self-study.html','PBS 自學',s+'pbs'],
      ['/disability-self-study.html','認識身心障礙自學',s+'disability']]],
    ['互動實驗室',[
      ['/tools.html','互動實驗室總覽','aml-lab-subnav'],
      ['/tools.html#explore','互動探索艙','aml-lab-subnav aml-lab-subnav--explore'],
      ['/tools.html#challenge','情境挑戰艙','aml-lab-subnav'],
      ['/tools.html#support','智能支援艙','aml-lab-subnav aml-lab-subnav--support'],
      ['/tools.html#research','統計實驗艙','aml-lab-subnav']]],
    ['資源與聯繫',[
      ['/resources.html','精選資源'],['/exchange.html','交流互動館'],
      ['/contribute.html','投稿與協作'],['/wish.html','AML 許願池'],
      ['/publishing-partnerships.html','出版社專區'],['/speaking.html','講座與專業交流'],
      ['/contact.html','聯繫 AML']]]
  ];
  const key = href => href.replace(/\.html(?=#|$)/,'');
  const anchorPattern = /<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>[\s\S]*?<\/a>/gi;
  const setAttribute = (tag,name,value) => {
    const pattern = new RegExp('\\b'+name+'=(["\\\'])([^"\\\']*)\\1','i');
    return pattern.test(tag) ? tag.replace(pattern,name+'="'+value+'"') : tag.replace(/>$/,' '+name+'="'+value+'">');
  };
  const order = (block, entries) => {
    const known = new Set(entries.map(e=>key(e[0])));
    const anchors = [...block.matchAll(anchorPattern)];
    if (!anchors.some(m=>known.has(key(m[1])))) return block;
    const existing = new Map();
    for (const m of anchors) if (known.has(key(m[1])) && !existing.has(key(m[1]))) existing.set(key(m[1]),m[0]);
    const ordered = entries.map(([href,label,cls]) => {
      let tag = existing.get(key(href))?.match(/^<a\b[^>]*>/i)?.[0] || '<a>';
      tag = setAttribute(tag,'href',href);
      if (cls) tag = setAttribute(tag,'class',cls);
      return tag+label+'</a>';
    }).join('');
    let inserted = false;
    return block.replace(anchorPattern,(a,href)=>{
      if(!known.has(key(href))) return a;
      if(inserted) return '';
      inserted = true;
      return ordered;
    });
  };
  return html.replace(/<nav\b[^>]*\bclass=["'][^"']*\baml-global-nav\b[^"']*["'][^>]*>[\s\S]*?<\/nav>/gi, nav => {
    for (const [label, entries] of groups) {
      const desktop = new RegExp('<details\\b[^>]*>\\s*<summary(?:\\s[^>]*)?>\\s*'+label+'\\s*</summary>[\\s\\S]*?</details>','gi');
      const mobile = new RegExp('<span\\b[^>]*class=["\\\'][^"\\\']*\\baml-mobile-label\\b[^"\\\']*["\\\'][^>]*>\\s*'+label+'\\s*</span>[\\s\\S]*?(?=<span\\b[^>]*class=["\\\'][^"\\\']*\\baml-mobile-label\\b|</div>\\s*</nav>)','gi');
      nav = nav.replace(desktop,block => {
        let output=order(block,entries);
        if(label==='主題館藏') output=output.replace(/^<details\b[^>]*>/i,t=>setAttribute(t,'data-aml-collection-nav','true'));
        if(label==='進階自學室') output=output.replace(/^<details\b[^>]*>/i,t=>setAttribute(t,'data-aml-study-nav','true'));
        return output;
      }).replace(mobile,block=>order(block,entries));
    }
    // Some legacy article templates contain a direct study link as well as the
    // dropdown created by normalizePublicNavigation. Keep only the dropdown.
    if (/<summary>進階自學室<\/summary>/.test(nav)) {
      nav = nav.replace(/<a\b[^>]*class=["'][^"']*\baml-nav-direct\b[^"']*["'][^>]*>進階自學室<\/a>/gi, a =>
        /\bhref=["']\/self-study(?:\.html)?["']/i.test(a) ? '' : a);
    }
    return nav;
  });
}

function patchHtmlFiles(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      patchHtmlFiles(p);
      continue;
    }
    if (!/\.html?$/i.test(name)) continue;
    const before = readFileSync(p, "utf8");
    const after = transformCompactFooter(transform(normalizePublicNavigation(addReadingRouteEntries(addContributionEntry(ensureSkipLink(before)))), name, gardenFooterStyle), p.slice(dist.length+1).split('\\').join('/'));
    const linked = normalizeMainSiteMenu(addLogEntry(addExchangeEntry(after)), p.slice(dist.length+1).split('\\').join('/'));
    if (linked !== before) writeFileSync(p, linked, "utf8");
  }
}


// Correct static reading-position metadata from the same manifest used by the
// browser. Only the public article footer's numeric rank is changed in dist;
// never rewrite source articles, article bodies, or navigation destinations.
function normalizeArticleFooterRanks(manifest, read, write) {
  const articles = manifest.articles;
  if (!Array.isArray(articles) || articles.length !== manifest.counts?.total) {
    throw new Error('Invalid article manifest: footer rank synchronization aborted');
  }
  const halls = manifest.halls || {};
  const positions = new Map();
  for (const key of Object.keys(halls)) {
    const members = articles.filter(a => a.domains.includes(key))
      .sort((a,b) => b.date.localeCompare(a.date) || (Number(a.order)||0)-(Number(b.order)||0));
    if (members.length !== manifest.counts[key]) throw new Error('Inconsistent hall count: ' + key);
    members.forEach((a,i) => {
      if (a.primaryDomain === key) positions.set(a.articlePath, [members.length-i, members.length]);
    });
  }
  if (positions.size !== articles.length) throw new Error('Missing or duplicate article footer rank');
  let changed = 0;
  for (const [articlePath, [rank, total]] of positions) {
    if (!/^\/articles\/[a-z0-9-]+\.html$/.test(articlePath)) throw new Error('Unexpected article path: '+articlePath);
    const html = read(articlePath.slice(1));
    const footer = /<section\b[^>]*\bclass=["'][^"']*\baml-article-footer-nav\b[^"']*["'][^>]*>[\s\S]*?<\/section>/gi;
    const matches = [...html.matchAll(footer)];
    if (matches.length !== 1) throw new Error('Expected one article footer: '+articlePath);
    const route = /(<div\b[^>]*\bclass=["'][^"']*\baml-article-footer-nav__route\b[^"']*["'][^>]*>[^<]*?第\s*)\d+\s*\/\s*\d+(\s*篇\s*<\/div>)/gi;
    const original = matches[0][0];
    if ([...original.matchAll(route)].length !== 1) throw new Error('Expected one numeric footer rank: '+articlePath);
    const updated = original.replace(route,(_,prefix,suffix)=>prefix+rank+' / '+total+suffix);
    if (updated !== original) {
      write(articlePath.slice(1), html.replace(original, () => updated));
      changed++;
    }
  }
  return {checked: articles.length, changed};
}

patchHtmlFiles(dist);
const footerRankResult = normalizeArticleFooterRanks(
  JSON.parse(readFileSync(join(dist, "data", "articles-manifest.json"), "utf8")),
  path => readFileSync(join(dist, path), "utf8"),
  (path, html) => writeFileSync(join(dist, path), html, "utf8")
);
console.log(`AML article footer ranks: ${footerRankResult.checked} checked, ${footerRankResult.changed} synchronized`);

const analytics = buildAnalytics(dist);
console.log("AML analytics public pages:", analytics);

function countFiles(dir) {
  let count = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) count += countFiles(p);
    else count++;
  }
  return count;
}

console.log(`AML build complete: ${countFiles(dist)} public files copied to dist/`);

