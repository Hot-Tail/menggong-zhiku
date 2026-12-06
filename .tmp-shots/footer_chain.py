import re, urllib.request

h = urllib.request.urlopen("http://localhost:4322/radar/").read().decode("utf-8")
m = re.search(r'<main\b[^>]*data-pagefind-body[^>]*>', h)
start = m.end()
seg = h[start : h.find("</main>", start)]
VOID = {"br", "img", "input", "meta", "link", "hr", "source", "path", "circle", "col"}
tag_re = re.compile(r'<(/?)([a-zA-Z][\w-]*)((?:"[^"]*"|[^>])*)>')
stack = []
for t in tag_re.finditer(seg):
    close, tag, attrs = t.group(1), t.group(2), t.group(3)
    low = tag.lower()
    if low in VOID:
        continue
    if close:
        if stack:
            stack.pop()
        continue
    cls = re.search(r'class="([^"]*)"', attrs)
    label = tag + (("." + cls.group(1)) if cls else "")
    if low == "footer":
        print("footer ancestors:", " > ".join(s for s in stack[-5:]))
    stack.append(label)
print("main top-level children:", [s for s in stack[:6]])
