#!/usr/bin/env python3
"""Append missing published article URLs to AML sitemap; preserve existing entries."""
import argparse
import datetime
import json
import re
import tempfile
import xml.etree.ElementTree as ET
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from xml.sax.saxutils import escape

BASE = "https://allenmindlab.com"
NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
ROOT = Path(__file__).resolve().parents[1]
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")

class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = True
        self.canonical = []
        self.noindex = False

    def handle_starttag(self, tag, attrs):
        if not self.active:
            return
        a = dict(attrs)
        if tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.canonical.append(a.get("href"))
        if tag == "meta" and (a.get("name") or "").lower() in ("robots", "googlebot"):
            self.noindex |= "noindex" in (a.get("content") or "").lower()

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        if tag == "head":
            self.active = False

def urls(xml):
    root = ET.fromstring(xml)
    if root.tag != f"{{{NS}}}urlset":
        raise ValueError("Unexpected sitemap root")
    values = []
    for entry in root.findall(f"{{{NS}}}url"):
        loc = entry.findall(f"{{{NS}}}loc")
        if len(loc) != 1 or not loc[0].text:
            raise ValueError("Missing or repeated loc")
        values.append(loc[0].text)
    if any(n > 1 for n in Counter(values).values()):
        raise ValueError("Duplicate sitemap URL; review manually")
    return values

def plan(root):
    raw = (root / "sitemap.xml").read_bytes()
    xml = raw.decode("utf-8")
    existing = urls(xml)
    manifest = json.loads((root / "data/articles-manifest.json").read_text(encoding="utf-8"))
    articles = manifest["articles"]
    if not isinstance(articles, list) or manifest["counts"]["total"] != len(articles):
        raise ValueError("Manifest count mismatch")
    seen = set()
    missing = []
    for key in manifest.get("halls", {}):
        if not SLUG.fullmatch(key):
            raise ValueError(f"Invalid hall: {key}")
        canonical = BASE + "/" + key
        if canonical in existing:
            continue
        h = Head()
        h.feed((root / (key + ".html")).read_text(encoding="utf-8"))
        if h.canonical != [canonical] or h.noindex:
            raise ValueError(f"Canonical/noindex mismatch: {key}")
        missing.append((canonical, datetime.date.fromisoformat(manifest["generatedAt"][:10]).isoformat()))
    for a in articles:
        slug = a["slug"]
        if not SLUG.fullmatch(slug):
            raise ValueError(f"Invalid slug: {slug}")
        canonical = BASE + "/articles/" + slug
        article_path = "/articles/" + slug + ".html"
        if a["canonical"] != canonical or a["articlePath"] != article_path or canonical in seen:
            raise ValueError(f"Invalid or duplicate manifest entry: {slug}")
        seen.add(canonical)
        if canonical in existing:
            continue
        if canonical + ".html" in existing or canonical + "/" in existing:
            raise ValueError(f"Alternate sitemap URL exists; review manually: {slug}")
        file = root / article_path.lstrip("/")
        h = Head()
        h.feed(file.read_text(encoding="utf-8"))
        if h.canonical != [canonical] or h.noindex:
            raise ValueError(f"Canonical/noindex mismatch: {slug}")
        date = datetime.date.fromisoformat(a["date"]).isoformat()
        missing.append((canonical, date))
    if not missing:
        return raw, existing, missing
    if xml.count("</urlset>") != 1:
        raise ValueError("Unexpected closing tag; no edits made")
    newline = "\r\n" if "\r\n" in xml else "\n"
    block = "".join(
        f"  <url>{newline}    <loc>{escape(url)}</loc>{newline}"
        f"    <lastmod>{date}</lastmod>{newline}"
        f"    <changefreq>monthly</changefreq>{newline}"
        f"    <priority>0.7</priority>{newline}  </url>{newline}"
        for url, date in missing
    )
    proposed = xml.replace("</urlset>", block + "</urlset>", 1)
    if urls(proposed) != existing + [url for url, _ in missing]:
        raise ValueError("Preservation check failed")
    return proposed.encode("utf-8"), existing, missing

def self_test():
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        (root / "data").mkdir()
        (root / "articles").mkdir()
        sitemap = root / "sitemap.xml"
        initial = (f'<urlset xmlns="{NS}">\n  <url><loc>{BASE}/tools</loc></url>\n</urlset>\n').encode()
        sitemap.write_bytes(initial)
        a = {"slug":"test-article","canonical":BASE+"/articles/test-article",
             "articlePath":"/articles/test-article.html","date":"2026-12-05"}
        (root / "data/articles-manifest.json").write_text(json.dumps({"counts":{"total":1},"articles":[a]}))
        page = root / "articles/test-article.html"
        page.write_text(f'<html><head><link rel="canonical" href="{a["canonical"]}"></head></html>')
        proposed, existing, missing = plan(root)
        assert len(existing) == 1 and len(missing) == 1
        assert sitemap.read_bytes() == initial
        assert proposed.replace(initial.split(b"</urlset>")[0], b"", 1).endswith(b"</urlset>\n")
        sitemap.write_bytes(proposed)
        assert plan(root)[0] == proposed and not plan(root)[2]
        sitemap.write_bytes(initial)
        page.write_text('<html><head><meta name="robots" content="noindex"></head></html>')
        try:
            plan(root)
        except ValueError:
            pass
        else:
            raise AssertionError("Invalid page accepted")
        assert sitemap.read_bytes() == initial
        sitemap.write_bytes(initial.replace(b"</urlset>", b'<url><loc>'+BASE.encode()+b'/tools</loc></url></urlset>'))
        try:
            plan(root)
        except ValueError:
            pass
        else:
            raise AssertionError("Duplicate sitemap URL accepted")
    print("Self-test passed: append, preservation, idempotence, invalid page, duplicate URL")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--write", action="store_true", help="Explicitly apply validated additions")
    modes.add_argument("--preview", type=Path, help="Save proposed sitemap to a separate new file")
    modes.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    proposed, existing, missing = plan(ROOT)
    print(f"Existing URLs: {len(existing)}")
    print(f"Missing published articles: {len(missing)}")
    print(f"Proposed URLs: {len(existing)+len(missing)}")
    for url, date in missing:
        print(f"ADD {url} ({date})")
    target = ROOT / "sitemap.xml"
    if args.write and missing:
        temporary = target.with_suffix(".xml.tmp")
        with temporary.open("xb") as f:
            f.write(proposed)
        temporary.replace(target)
        print("Sitemap updated; existing entries preserved.")
    elif args.preview:
        if args.preview.resolve() == target.resolve():
            raise ValueError("Preview cannot overwrite sitemap")
        with args.preview.open("xb") as f:
            f.write(proposed)
        print("Preview saved; repository sitemap unchanged.")
    else:
        print("No repository changes.")

if __name__ == "__main__":
    main()
