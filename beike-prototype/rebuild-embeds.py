#!/usr/bin/env python3
"""从独立模块页抽出内容区，生成 embed，并把预览页打成单文件。

模块工人继续改 home.html / management.html。
合并预览前重新运行：
  python3 rebuild-embeds.py

preview.shell.html 是壳模板。preview.html 是自包含入口：
模块 HTML/CSS 以 iframe srcdoc 内联，避免 file:// 或 Library 查看器拦截嵌套文件。
"""
from __future__ import annotations

import hashlib
import json
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOME = ROOT / "modules" / "home.html"
MGMT = ROOT / "modules" / "management.html"
HOME_EMBED = ROOT / "modules" / "home.embed.html"
MGMT_EMBED = ROOT / "modules" / "management.embed.html"
SHELL = ROOT / "preview.shell.html"
PREVIEW = ROOT / "preview.html"
TOKENS = ROOT / "shared" / "tokens.css"
MODULE_CSS = ROOT / "shared" / "module.css"
PLACEHOLDERS = {
    "analysis": ROOT / "modules" / "analysis.html",
    "mine": ROOT / "modules" / "mine.html",
    "collective": ROOT / "modules" / "collective.html",
    "resources": ROOT / "modules" / "resources.html",
}

HOME_JS_NAV = """      document.querySelectorAll(".gz-mod-btn[data-mod]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var file = btn.getAttribute("data-mod");
          var hash = file.replace(".html", "");
          location.href = "../index.html#" + hash;
        });
      });
"""

MGMT_VIEW_JS = """      var viewBeike = document.getElementById("viewBeike");
      var viewMgmt = document.getElementById("viewMgmt");

      function showBeikeHome() {
        viewBeike.hidden = false;
        viewMgmt.hidden = true;
      }

      function showMgmt() {
        viewBeike.hidden = true;
        viewMgmt.hidden = false;
      }

      document.getElementById("btnBack").addEventListener("click", function () {
        showBeikeHome();
        toast("已返回备课");
      });
      document.getElementById("btnEnterMgmt").addEventListener("click", function () {
        showMgmt();
      });
      [].slice.call(document.querySelectorAll("[data-beike-action]")).forEach(function (btn) {
        if (btn.id === "btnEnterMgmt") return;
        btn.addEventListener("click", function () {
          toast(btn.textContent.trim() + "（示意）");
        });
      });
"""

MGMT_EMBED_JS = """      document.getElementById("btnBack").addEventListener("click", function () {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: "beike-nav", view: "home" }, "*");
          return;
        }
        toast("已返回备课");
      });
"""


def extract_style(html: str) -> str:
    m = re.search(r"<style>(.*?)</style>", html, re.S)
    if not m:
        raise SystemExit("style block not found")
    return m.group(1)


def check_js(script: str, label: str) -> None:
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as fh:
        fh.write(script)
        path = fh.name
    try:
        proc = subprocess.run(["node", "--check", path], capture_output=True, text=True)
    finally:
        Path(path).unlink(missing_ok=True)
    if proc.returncode != 0:
        raise SystemExit(f"{label} script syntax error:\n{proc.stderr}")


def extract_script(html: str) -> str:
    m = re.search(r"<script>(.*?)</script>\s*</body>", html, re.S)
    if not m:
        raise SystemExit("script block not found")
    return m.group(1)


def build_home_embed() -> None:
    src = HOME.read_text(encoding="utf-8")
    style = extract_style(src)
    script = extract_script(src)
    if HOME_JS_NAV not in script:
        raise SystemExit("home module-button nav block changed; update rebuild-embeds.py")
    script = script.replace(HOME_JS_NAV, "", 1)
    if "gz-mod-btn[data-mod]" in script:
        raise SystemExit("home embed still contains standalone module-button navigation")
    check_js(script, "home.embed.html")
    start = src.find('<div class="gz-frame-wrap"')
    end = src.find('<script>')
    if start < 0 or end < 0:
        raise SystemExit("home content region not found")
    body = src[start:end].strip()
    # drop leftover closing tags from standalone chrome
    body = re.sub(r"</main>\s*</div>\s*(?=<input type=\"file\")", "", body)
    body = re.sub(r"\s*</main>\s*</div>\s*$", "", body).strip()
    html = f"""<!DOCTYPE html>
<!-- generated from modules/home.html by rebuild-embeds.py; do not edit -->
<html lang="zh-Hans">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>个人备课</title>
  <link rel="stylesheet" href="../shared/tokens.css" />
  <style>
{style}
    html, body {{ height: 100%; overflow: auto; margin: 0; }}
    body.embed {{
      display: flex;
      flex-direction: column;
      background: #fff;
      font-family: var(--gz-font);
      font-size: 14px;
      color: #1c2834;
    }}
    body.embed .gz-frame-wrap {{ flex: 1; }}
  </style>
</head>
<body class="embed">
  {body}
  <script>{script}  </script>
</body>
</html>
"""
    HOME_EMBED.write_text(html, encoding="utf-8")


def build_mgmt_embed() -> None:
    src = MGMT.read_text(encoding="utf-8")
    style = extract_style(src)
    script = extract_script(src)
    if MGMT_VIEW_JS not in script:
        raise SystemExit("management view-switch block changed; update rebuild-embeds.py")
    script = script.replace(MGMT_VIEW_JS, MGMT_EMBED_JS)
    start = src.find('<div class="view" id="viewMgmt"')
    end = src.find("</div><!-- /viewMgmt -->")
    if start < 0 or end < 0:
        raise SystemExit("management viewMgmt region not found")
    view = src[start:end] + "</div>"
    view = view.replace('id="viewMgmt" hidden', 'id="viewMgmt"')
    after = src[end + len("</div><!-- /viewMgmt -->") :]
    # keep drawers / modals / toast, drop closing main/shell from standalone page
    extras = after.split("<script>")[0]
    extras = extras.replace("</main>", "")
    extras = re.sub(r"</div>\s*$", "", extras.strip(), count=1)
    html = f"""<!DOCTYPE html>
<!-- generated from modules/management.html by rebuild-embeds.py; do not edit -->
<html lang="zh-Hans">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>备课管理</title>
  <link rel="stylesheet" href="../shared/tokens.css" />
  <style>
{style}
    html, body {{ height: 100%; overflow: hidden; }}
    body.embed {{
      display: flex;
      flex-direction: column;
      background: #fff;
      margin: 0;
    }}
    body.embed .main {{
      flex: 1;
      min-height: 0;
      height: 100%;
    }}
  </style>
</head>
<body class="embed">
  <main class="main">
    {view}
  </main>
{extras}
  <script>{script}  </script>
</body>
</html>
"""
    MGMT_EMBED.write_text(html, encoding="utf-8")


def inline_stylesheets(html: str) -> str:
    tokens = TOKENS.read_text(encoding="utf-8")
    module_css = MODULE_CSS.read_text(encoding="utf-8")
    replacements = {
        '<link rel="stylesheet" href="shared/tokens.css" />': f"<style>\n{tokens}\n</style>",
        '<link rel="stylesheet" href="../shared/tokens.css" />': f"<style>\n{tokens}\n</style>",
        '<link rel="stylesheet" href="shared/module.css" />': f"<style>\n{module_css}\n</style>",
        '<link rel="stylesheet" href="../shared/module.css" />': f"<style>\n{module_css}\n</style>",
    }
    for old, new in replacements.items():
        html = html.replace(old, new)
    return html


def js_string(value: str) -> str:
    # HTML parser ends a script at </script>, even inside a JS string.
    return json.dumps(value, ensure_ascii=False).replace("</", "<\\/")


def build_module_docs() -> str:
    docs = {
        "home": inline_stylesheets(HOME_EMBED.read_text(encoding="utf-8")),
        "management": inline_stylesheets(MGMT_EMBED.read_text(encoding="utf-8")),
    }
    for key, path in PLACEHOLDERS.items():
        docs[key] = inline_stylesheets(path.read_text(encoding="utf-8"))
    blob = "window.MODULE_DOCS = {\n" + ",\n".join(
        f"  {json.dumps(key)}: {js_string(html)}" for key, html in docs.items()
    ) + "\n};\n"
    docs_path = ROOT / "module-docs.js"
    docs_path.write_text(blob, encoding="utf-8")
    return blob


def build_preview() -> None:
    if not SHELL.exists():
        raise SystemExit("preview.shell.html missing")
    shell = inline_stylesheets(SHELL.read_text(encoding="utf-8"))
    docs = build_module_docs()
    shell = shell.replace("__DOCS_VERSION__", hashlib.sha1(docs.encode("utf-8")).hexdigest()[:12])
    if "window.MODULE_DOCS =" in shell:
        raise SystemExit("preview.shell.html already contains MODULE_DOCS assignment; keep it as the shell template")
    if "ensureModuleDocs" not in shell:
        raise SystemExit("preview.shell.html missing ensureModuleDocs loader")
    if "modules/management.embed.html" in shell or 'src: "modules/' in shell:
        raise SystemExit("preview shell still depends on nested module files")
    # preview.html stays lean; module-docs.js is loaded at runtime
    # (relative for file:// & local http; CDN fallback for htmlpreview).
    PREVIEW.write_text(shell, encoding="utf-8")


def main() -> None:
    build_home_embed()
    build_mgmt_embed()
    build_preview()
    print("wrote", HOME_EMBED)
    print("wrote", MGMT_EMBED)
    print("wrote", ROOT / "module-docs.js")
    print("wrote", PREVIEW)


if __name__ == "__main__":
    main()
