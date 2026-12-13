#!/usr/bin/env python3
"""Check local portfolio links, then optionally verify public GitHub links."""

import argparse
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
ALLOWED_EXTERNAL_HOSTS = {"github.com", "leepb-ai.github.io"}


class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.links = []

    def handle_starttag(self, tag, attributes):
        attributes = dict(attributes)
        if "id" in attributes:
            self.ids.add(attributes["id"])
        for attribute in ("href", "src"):
            if attributes.get(attribute):
                self.links.append(attributes[attribute])
        if tag == "meta" and attributes.get("property") == "og:image":
            self.links.append(attributes.get("content", ""))


def load_page(path):
    parser = PageLinks()
    parser.feed(path.read_text(encoding="utf-8"))
    return parser


def check_site():
    pages = sorted(SITE.rglob("*.html"))
    if not pages:
        raise RuntimeError("No HTML pages found in site/.")

    parsed_pages = {page: load_page(page) for page in pages}
    external_urls = set()
    errors = []

    for page, parsed in parsed_pages.items():
        for link in parsed.links:
            if not link or link.startswith(("mailto:", "tel:", "data:")):
                continue
            parts = urlsplit(link)
            if parts.scheme in {"http", "https"}:
                external_urls.add(link)
                continue
            if parts.scheme or parts.netloc:
                errors.append(f"{page.relative_to(ROOT)}: unsupported URL {link}")
                continue

            target = page if not parts.path else (page.parent / unquote(parts.path)).resolve()
            if not target.is_relative_to(SITE):
                errors.append(f"{page.relative_to(ROOT)}: link escapes site/: {link}")
                continue
            if target.is_dir():
                target = target / "index.html"
            if not target.is_file():
                errors.append(f"{page.relative_to(ROOT)}: missing local target {link}")
                continue
            if parts.fragment and target.suffix == ".html":
                target_parser = parsed_pages.get(target)
                if target_parser is None:
                    target_parser = load_page(target)
                    parsed_pages[target] = target_parser
                if unquote(parts.fragment) not in target_parser.ids:
                    errors.append(f"{page.relative_to(ROOT)}: missing fragment {link}")

    if errors:
        raise RuntimeError("\n".join(errors))
    return pages, sorted(external_urls)


def check_external(urls):
    for url in urls:
        host = urlsplit(url).hostname
        if host not in ALLOWED_EXTERNAL_HOSTS:
            raise RuntimeError(f"Add external host to the check allowlist: {host}")
        request = Request(
            url,
            method="HEAD",
            headers={"User-Agent": "leepb-ai-portfolio-link-check/1.0"},
        )
        try:
            with urlopen(request, timeout=15) as response:
                if response.status >= 400:
                    raise RuntimeError(f"{url} returned HTTP {response.status}")
        except (HTTPError, URLError, TimeoutError) as error:
            raise RuntimeError(f"Could not verify {url}: {error}") from error
        print(f"OK {url}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--external",
        action="store_true",
        help="Also request public GitHub links (used by the scheduled check).",
    )
    arguments = parser.parse_args()
    pages, external_urls = check_site()
    print(f"Checked {len(pages)} HTML pages and all local links.")
    if arguments.external:
        check_external(external_urls)


if __name__ == "__main__":
    main()
