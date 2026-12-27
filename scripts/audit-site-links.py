#!/usr/bin/env python3
"""Read-only inventory of tracked AML pages, local links and external URLs."""
import collections
import json
import re
import subprocess
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://allenmindlab.com"
HOSTS = {"allenmindlab.com", "www.allenmindlab.com"}

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.ids = set()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"): self.ids.add(a["id"])
        if tag == "a":
            if a.get("name"): self.ids.add(a["name"])
            if a.get("href"): self.links.append((a["href"], self.getpos()[0]))

def main():
    files = set(subprocess.check_output(["git","ls-files","-z"],cwd=ROOT).decode().split("\0"))-{""}
    pages = {p for p in files if p.endswith(".html") and not p.startswith((".","node_modules/"))}
    parsed = {}
    for p in sorted(pages):
        parser = Page()
        parser.feed((ROOT/p).read_text(encoding="utf-8",errors="replace"))
        parsed[p] = parser

    # The interactive lab uses hash routing rather than element IDs for legacy
    # entry points. Recognize only aliases declared in its real router whose
    # destinations exist; retain them in a separate auditable list.
    lab_routes = {}
    if "tools.html" in parsed:
        lab_source = (ROOT/"tools.html").read_text(encoding="utf-8",errors="replace")
        alias_match = re.search(r'\baliases\s*=\s*(\{[^{}]*\})', lab_source)
        if alias_match:
            try:
                aliases = json.loads(alias_match.group(1))
                if isinstance(aliases, dict):
                    lab_routes = {k:v for k,v in aliases.items()
                                  if isinstance(v,str) and v in parsed["tools.html"].ids}
            except (ValueError, TypeError):
                pass  # An unknown router format remains a normal review candidate.
        if re.search(r'\braw\s*===\s*["\x27]home["\x27]', lab_source) and "lab2-home" in parsed["tools.html"].ids:
            lab_routes["home"] = "lab2-home"

    def resolve(path):
        p = unquote(path).lstrip("/")
        if ".." in p.split("/"): return None
        candidates = [p, p.rstrip("/")+"/index.html"] if p else ["index.html"]
        if p and not Path(p).suffix and not p.endswith("/"): candidates.insert(1,p+".html")
        if p.endswith(".html"): candidates.append(p[:-5]+"/index.html")
        return next((x for x in candidates if x in files),None)
    external = collections.defaultdict(set)
    missing, fragments, malformed, dynamic_fragments = [], [], [], []
    graph = collections.defaultdict(set)
    incoming = collections.defaultdict(set)
    total = 0
    for p,parser in parsed.items():
        for href,line in parser.links:
            total += 1
            try: u = urlsplit(urljoin(ORIGIN+"/"+p,href.strip()))
            except ValueError:
                malformed.append([p,line,href]); continue
            if u.scheme not in ("http","https"): continue
            if u.hostname not in HOSTS:
                external[u._replace(fragment="").geturl()].add(p); continue
            target = resolve(u.path)
            if target is None:
                missing.append([p,line,href]); continue
            if target in pages:
                graph[p].add(target)
                if p!=target: incoming[target].add(p)
                if u.fragment and not u.fragment.startswith(":~:text=") and unquote(u.fragment) not in parsed[target].ids:
                    alias = lab_routes.get(unquote(u.fragment)) if target == "tools.html" else None
                    if alias:
                        dynamic_fragments.append([p,line,href,"tools.html#"+alias])
                    else:
                        fragments.append([p,line,href])
    manifest = json.loads((ROOT/"data/articles-manifest.json").read_text(encoding="utf-8"))
    articles = {a["articlePath"].lstrip("/") for a in manifest["articles"]}
    sitemap = ET.parse(ROOT/"sitemap.xml")
    locs = [e.text for e in sitemap.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc") if e.text]
    sitemap_pages = {resolve(urlsplit(u).path) for u in locs}
    # Treat catalog and homepage as dynamic manifest entry points, but label
    # reachability as modeled rather than browser-proven.
    for p in ("index.html","library.html","latest.html","articles.html"):
        if p in pages: graph[p].update(articles & pages)
    seen=set(); queue=collections.deque(["index.html"])
    while queue:
        p=queue.popleft()
        if p in seen: continue
        seen.add(p); queue.extend(graph[p]-seen)
    orphans = sorted(pages-seen)
    report = {
        "html_pages":len(pages),"anchor_links":total,
        "missing_local_targets":missing,"fragment_candidates":fragments,"malformed_urls":malformed,
        "resolved_dynamic_fragments":dynamic_fragments,
        "unreachable_static_or_modeled":orphans,
        "sitemap_pages_unreachable":sorted(set(orphans)&sitemap_pages),
        "published_articles_unreachable":sorted(articles-seen),
        "published_articles_missing":sorted(articles-pages),
        "sitemap_unresolved":[u for u in locs if resolve(urlsplit(u).path) is None],
        "zero_static_inbound":sorted(pages-set(incoming)-{"index.html"}),
        "external_urls": [{"url":u,"sources":sorted(s)} for u,s in sorted(external.items())]
    }
    out = Path(__import__("os").environ.get("AML_AUDIT_OUTPUT","/tmp/aml-site-link-audit.json"))
    out.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print("HTML pages:",len(pages))
    print("Anchor links:",total)
    for k,v in report.items():
        if isinstance(v,list): print(k+":",len(v))
    for row in missing[:30]: print("LOCAL CANDIDATE",*row)
    for p in report["sitemap_pages_unreachable"][:30]: print("SITEMAP UNREACHABLE CANDIDATE",p)
    print("Read-only static inventory. Dynamic routes, fragments, redirects and external availability need review.")
if __name__=="__main__": main()
