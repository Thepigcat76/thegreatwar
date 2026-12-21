#!/usr/bin/env python3
"""Builds index.html from the files in src/.

src/shell.html holds the page (HTML + CSS) with two placeholders:
  /*MAPDATA*/  -> replaced by src/mapdata.js
  /*GAME*/     -> replaced by src/game.js
"""
from pathlib import Path

root = Path(__file__).parent
shell = (root / "src/shell.html").read_text(encoding="utf-8")
page = (shell
        .replace("/*MAPDATA*/", (root / "src/mapdata.js").read_text(encoding="utf-8"))
        .replace("/*GAME*/", (root / "src/game.js").read_text(encoding="utf-8")))
(root / "index.html").write_text(page, encoding="utf-8")
print(f"Built index.html ({len(page):,} characters)")
