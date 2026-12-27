#!/usr/bin/env node
"use strict";
// Manifest-driven full-hall browser acceptance: all articles desktop + mobile samples.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.AML_TEST_BASE || "http://127.0.0.1:8765";
const noExt = value => new URL(value, base).pathname.replace(/\.html$/, "");
(async () => {
  const manifest = await (await fetch(base + "/data/articles-manifest.json")).json();
  const articles = manifest.articles;
  assert.equal(manifest.counts.total, articles.length);
  const browser = await chromium.launch({headless: true});
  let passed = 0;
  const failures = [];
  try {
    for (let i = 0; i < articles.length; i++) {
      const article = articles[i];
      // The build must provide the correct rank even before client JS runs.
      const staticResponse = await fetch(base + article.articlePath);
      assert.equal(staticResponse.status, 200, "built article available");
      const staticHtml = await staticResponse.text();
      const staticRoute = [...staticHtml.matchAll(/<div\b[^>]*\bclass=["'][^"']*\baml-article-footer-nav__route\b[^"']*["'][^>]*>([^<]*)<\/div>/gi)];
      const primaryGroup = articles.filter(a=>a.domains.includes(article.primaryDomain))
        .sort((a,b)=>b.date.localeCompare(a.date)||Number(a.order||0)-Number(b.order||0));
      const expectedRank = primaryGroup.length-primaryGroup.indexOf(article);
      assert.equal(staticRoute.length,1,article.slug+": one static rank");
      assert.ok(staticRoute[0][1].includes(expectedRank+" / "+primaryGroup.length),
        article.slug+": current static primary-hall rank");

      const widths = i % 8 === 0 ? [1280, 390] : [1280];
      for (const width of widths) {
        const page = await browser.newPage({ viewport: {width, height: 820}, reducedMotion: "reduce" });
        try {
          const response = await page.goto(base + article.articlePath, {waitUntil: "domcontentloaded", timeout: 12000});
          assert.equal(response?.status(), 200);
          await page.locator('.aml-article-footer-nav[data-aml-unified-footer="yes"]').waitFor({timeout: 10000});
          const footer = page.locator(".aml-article-footer-nav");
          assert.equal(await footer.count(), 1);
          const grid = footer.locator(".aml-article-footer-nav__grid");
          // The enhanced reading tail deliberately puts previous/next first,
          // followed by the full-width hub. Legacy footers retain prev/hub/next.
          // Inspect order and mode atomically to avoid asynchronous mount races.
          const assertFooterOrder = async () => {
            const layout = await grid.evaluate(g => ({
              enhanced: g.closest('.aml-article-footer-nav').classList.contains('aml-reading-tail-nav'),
              order: Array.from(g.children, node =>
                node.classList.contains('aml-article-footer-nav__card--prev') ? 'prev' :
                node.classList.contains('aml-article-footer-nav__card--next') ? 'next' :
                node.classList.contains('aml-article-footer-nav__hub') ? 'hub' : 'unexpected')
            }));
            assert.deepEqual(layout.order, layout.enhanced ? ['prev','next','hub'] : ['prev','hub','next'], 'correct three-part footer order for active layout');
          };
          await assertFooterOrder();
          const previous = grid.locator(":scope > .aml-article-footer-nav__card--prev");
          const center = grid.locator(":scope > .aml-article-footer-nav__hub");
          const next = grid.locator(":scope > .aml-article-footer-nav__card--next");
          for (const component of [previous, center, next]) assert.equal(await component.count(), 1);
          const inHall = key => articles.filter(a => a.domains.includes(key))
            .sort((a,b)=>b.date.localeCompare(a.date) || Number(a.order||0)-Number(b.order||0));
          const group = inHall(article.primaryDomain), rank = group.indexOf(article);
          const expectedPrevious = group[rank+1], expectedNext = group[rank-1];
          if (expectedPrevious) {
            assert.equal(noExt(await previous.getAttribute("href")), noExt(expectedPrevious.articlePath), "previous article");
            assert.equal((await previous.innerText()).includes(expectedPrevious.title), true);
          } else {
            assert.equal(await previous.locator("a").count(), 0);
          }
          if (expectedNext) {
            assert.equal(noExt(await next.getAttribute("href")), noExt(expectedNext.articlePath), "next article");
            assert.equal((await next.innerText()).includes(expectedNext.title), true);
          } else {
            assert.equal(await next.locator("a").count(), 0);
          }
          assert.equal(await center.locator('a[href="/' + article.primaryDomain + '.html"]').count(), 1);
          assert.equal(await center.locator('a[href="/library.html"]').count(), 1);
          assert.equal(await footer.locator('a[href="#top"]').count(), 1);
          const smallLinks = await footer.locator('.aml-article-footer-nav__hub-links a, .aml-article-footer-nav__utility a')
            .evaluateAll(links => links.filter(a => a.getBoundingClientRect().height < 44).map(a => a.textContent));
          assert.deepEqual(smallLinks, [], "reading links have a 44px touch target");
          const body = await page.locator("body");
          assert.equal(await body.getAttribute("id"), "top");
          const buttons = await page.locator("button").allTextContents();
          assert.ok(buttons.some(x => x.includes("分享文章")), "share action preserved");
          assert.ok(buttons.some(x => x.includes("複製連結")), "copy action preserved");
          // Regression: articles with the canonical two-button share layout must
          // receive one keepsake control and the unified reading-tail arrangement.
          const shareShape = await page.evaluate(() => {
            const anchor = document.querySelector('[data-aml-share]');
            const section = anchor?.closest('section.aml-article-share,section.aml-share,section.aml106-share');
            const actions = section?.querySelector('.aml-share-actions');
            return {
              canonical: !!(actions && actions.parentElement === section &&
                actions.children.length === 2 &&
                [...actions.children].every(el => el.matches('button')) &&
                actions.contains(anchor) &&
                actions.querySelector('[data-aml-copy-link]')),
              tail: !!section?.classList.contains('aml-reading-tail'),
              keepsakes: document.querySelectorAll('.aml-keepsake').length,
              navTail: !!document.querySelector('.aml-article-footer-nav.aml-reading-tail-nav')
            };
          });
          if (shareShape.canonical) {
            await page.locator('.aml-reading-tail .aml-keepsake button').waitFor({timeout: 5000});
            assert.equal(await page.locator('.aml-keepsake').count(), 1, "exactly one keepsake");
            assert.equal(await page.locator('.aml-reading-tail-nav').count(), 1, "unified navigation");
            await assertFooterOrder();
          }
          assert.equal(await page.locator(".aml-related-reading:visible").count(), 0, "no related-reading cards");
          if (width === 390) {
            const geometry = await footer.evaluate(node => {
              const rect = node.getBoundingClientRect();
              return {left: rect.left, right: rect.right, viewport: innerWidth};
            });
            assert.ok(geometry.left >= -1 && geometry.right <= geometry.viewport + 1,
              "footer within mobile viewport: " + JSON.stringify(geometry));
          }
          for (const hall of article.domains) {
            if (article.domains.length > 1) {
              const toggle = footer.locator('.aml-hall-switch button[value="'+hall+'"]');
              await toggle.click({timeout:3000});
              assert.equal(await toggle.getAttribute('aria-pressed'),'true');
              assert.equal(new URL(page.url()).searchParams.get('from'), hall);
            }
            await assertFooterOrder();
            const members = inHall(hall), at = members.indexOf(article);
            assert.ok(at>=0);
            assert.ok((await footer.locator('.aml-article-footer-nav__route').innerText()).includes((members.length-at)+' / '+members.length));
            for(const [node,target] of [[previous,members[at+1]],[next,members[at-1]]]){
              assert.deepEqual(await node.locator("time").evaluateAll(times => times.map(t => t.dateTime)),
                target ? [target.date] : [], "publication date follows the selected hall");
              assert.equal(await node.getAttribute('href'),target ? target.articlePath+'?from='+hall : null);
            }
          }
          passed++;
        } catch (error) {
          failures.push(article.slug + " / " + width + "px: " + error.message);
        } finally {await page.close();}
      }
      if ((i + 1) % 20 === 0) process.stdout.write("Checked " + (i + 1) + "/" + articles.length + " articles\n");
    }
    // Follow actual links from a secondary hall and exercise failure modes.
    const sample = articles.find(a => a.domains.length>1);
    if (sample) {
      const key = sample.domains.find(k => k!==sample.primaryDomain);
      const page = await browser.newPage({viewport:{width:375,height:820},reducedMotion:'reduce'});
      page.setDefaultTimeout(6000);
      await page.goto(base+'/'+key+'.html',{waitUntil:'domcontentloaded'});
      const entry = page.locator('a[href="'+sample.articlePath+'?from='+key+'"]').first();
      await entry.waitFor({state:'attached'});
      await page.goto(new URL(await entry.getAttribute('href'),base).href);
      const footer = page.locator('[data-aml-unified-footer="yes"]');
      const active = footer.locator('.aml-hall-switch button[aria-pressed=true]');
      await active.waitFor();
      assert.equal(await active.getAttribute('value'),key);
      const prev = footer.locator('a.aml-article-footer-nav__card--prev');
      if (await prev.count()) {
        await prev.click();
        await footer.locator('a.aml-article-footer-nav__card--next').click();
        await active.waitFor();
        assert.equal(await active.getAttribute('value'),key);
        assert.equal(noExt(page.url()),noExt(sample.articlePath));
      }
      await page.goto(base+sample.articlePath+'?from=invalid');
      await active.waitFor();
      assert.equal(await active.getAttribute('value'),sample.primaryDomain);
      await page.route('**/data/articles-manifest.json',r=>r.abort());
      await page.reload();
      assert.equal(await footer.count(),0);
      const fallback=page.locator('.aml-article-footer-nav__grid a.aml-article-footer-nav__card');
      assert.ok(await fallback.count());
      for(const a of await fallback.all()) assert.equal(new URL(await a.getAttribute('href'),base).searchParams.get('from'),sample.primaryDomain);
      await page.close();
    }
    if (failures.length) throw Error(failures.slice(0, 25).join("\n") + "\nTOTAL FAILURES " + failures.length);
    process.stdout.write("PASS unified AML navigation: " + passed + " article/viewport combinations (" + articles.length + " articles)\n");
  } finally {await browser.close();}
})().catch(error => {console.error(error); process.exitCode = 1;});
