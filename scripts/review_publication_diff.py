#!/usr/bin/env python3
"""Read-only review of a proposed AML article publication against its base commit."""
import argparse
import json
import re
import subprocess
from pathlib import PurePosixPath

MANIFEST = "data/articles-manifest.json"
FOOTER = re.compile(r'<section\b[^>]*class=["\'][^"\']*\baml-article-footer-nav\b[^"\']*["\'][^>]*>[\s\S]*?</section>', re.I)
SYNC = {"index.html", "library.html", "latest.html", "articles.html", "sitemap.xml", "rss.xml", MANIFEST,
        "ot.html", "pbs.html", "management.html", "education.html", "ai.html", "mind.html", "notes.html", "captains-log.html",
        "reading-paths.html", "management-learning.html", "pbs-learning.html", "helper-learning.html",
        "disability-learning.html", "ot-beyond-clinic-learning.html", "ai-practice-learning.html",
        "statistics-evidence-learning.html", "adhd-self-understanding-learning.html"}

def git(*args):
    return subprocess.check_output(["git", *args])

def manifest(ref):
    entries = json.loads(git("show", f"{ref}:{MANIFEST}"))["articles"]
    result = {a["slug"]: a for a in entries}
    if len(result) != len(entries):
        raise ValueError("Duplicate manifest slug")
    return result

def outside_footer(raw):
    text = raw.decode("utf-8")
    clean, count = FOOTER.subn("<!-- AML navigation omitted -->", text)
    return clean if count == 1 else None

def footer_only(before, after):
    a, b = outside_footer(before), outside_footer(after)
    return a is not None and b is not None and a == b

def classify_path(path, status, old_articles, new_articles, before=None, after=None):
    if status == "D":
        return "REVIEW", "Deleted file"
    if path in old_articles:
        if status == "M" and before is not None and after is not None and footer_only(before, after):
            return "EXPECTED", "Existing article navigation section only"
        return "REVIEW", "Existing article changed outside navigation or replaced"
    if path in new_articles and status == "A":
        return "EXPECTED", "New registered article"
    if path.startswith("images/") and status == "A":
        return "EXPECTED", "New image asset"
    if path.startswith("images/"):
        return "REVIEW", "Existing image changed"
    if path in SYNC and status == "M":
        return "CHECK", "Publication synchronization file; review diff"
    return "REVIEW", "Outside routine publication scope"

def self_test():
    before = b'<main>old</main><section class="aml-article-footer-nav">old link</section>'
    after = before.replace(b"old link", b"new link")
    assert footer_only(before, after)
    assert not footer_only(before, after.replace(b"<main>old", b"<main>changed"))
    assert not footer_only(b"<main>a</main>", b"<main>a</main>")
    old, new = {"articles/old.html"}, {"articles/new.html"}
    assert classify_path("articles/old.html","M",old,new,before,after)[0] == "EXPECTED"
    assert classify_path("articles/old.html","D",old,new)[0] == "REVIEW"
    assert classify_path("images/old.webp","M",old,new)[0] == "REVIEW"
    assert classify_path("articles/new.html","A",old,new)[0] == "EXPECTED"
    assert classify_path("aml-site.js","M",old,new)[0] == "REVIEW"
    print("Self-test passed: footer-only, body changes, deletion, image overwrite, new article, shared code")

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--base")
    p.add_argument("--head", default="HEAD")
    p.add_argument("--self-test", action="store_true")
    p.add_argument("--strict", action="store_true", help="Fail if REVIEW findings exist")
    args = p.parse_args()
    if args.self_test:
        self_test()
        return
    if not args.base:
        p.error("--base is required")
    base = git("rev-parse", "--verify", args.base + "^{commit}").decode().strip()
    head = git("rev-parse", "--verify", args.head + "^{commit}").decode().strip()
    old, new = manifest(base), manifest(head)
    added, removed = new.keys()-old.keys(), old.keys()-new.keys()
    old_paths = {a["articlePath"].lstrip("/") for a in old.values()}
    new_paths = {new[s]["articlePath"].lstrip("/") for s in added}
    raw = git("diff", "--name-status", "-z", "--no-renames", base, head).decode().split("\0")
    fields = raw[:-1]
    if len(fields)%2:
        raise ValueError("Unexpected git diff output")
    rows = []
    changed = set()
    for status,path in zip(fields[::2],fields[1::2]):
        changed.add(path)
        before = after = None
        if status == "M" and path in old_paths:
            before, after = git("show", f"{base}:{path}"), git("show", f"{head}:{path}")
        level, reason = classify_path(path,status,old_paths,new_paths,before,after)
        rows.append((level,path,reason))
    for slug in sorted(removed):
        rows.append(("REVIEW",slug,"Published article removed from manifest"))
    for slug in sorted(old.keys() & new.keys()):
        a,b = old[slug],new[slug]
        keys = sorted(k for k in a.keys()|b.keys() if a.get(k)!=b.get(k))
        protected = [k for k in keys if k not in {"navigation"}]
        if protected:
            rows.append(("REVIEW",slug,"Existing metadata changed: "+", ".join(protected)))
        elif keys:
            rows.append(("CHECK",slug,"Existing navigation metadata changed"))
    for path in sorted(new_paths):
        if path not in changed:
            rows.append(("REVIEW",path,"New manifest article not present in proposed diff"))
    print("## AML publication difference review")
    print(f"Base articles: {len(old)} | Proposed articles: {len(new)} | New: {len(added)} | Removed: {len(removed)}")
    print("No files are edited. CHECK and REVIEW require human inspection.")
    for level,path,reason in rows:
        print(f"- {level}: {path} — {reason}")
    reviews=sum(level=="REVIEW" for level,_,_ in rows)
    print(f"Review findings: {reviews}")
    if args.strict and reviews:
        raise SystemExit(1)

if __name__ == "__main__":
    main()
