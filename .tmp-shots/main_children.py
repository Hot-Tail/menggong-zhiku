import sys, re, urllib.request

h = urllib.request.urlopen("http://localhost:4322/radar/").read().decode("utf-8")
m = re.search(r'<main\b[^>]*data-pagefind-body[^>]*>', h)
start = m.end()
seg = h[start : h.find("</main>", start)]
VOID = {"br", "img", "input", "meta", "link", "hr", "source", "path", "circle", "col"}
tag_re = re.compile(r'<(/?)([a-zA-Z][\w-]*)((?:"[^"]*"|[^>])*)>')
depth = 0
for t in tag_re.finditer(seg):
    close, tag, attrs = t.group(1), t.group(2), t.group(3)
    low = tag.lower()
    if low in VOID:
        continue
    if close:
        depth -= 1
        continue
    if depth == 0:
        cls = re.search(r'class="([^"]*)"', attrs)
        print("child:", tag, "=", (cls.group(1) if cls else "")[:60])
    depth += 1
