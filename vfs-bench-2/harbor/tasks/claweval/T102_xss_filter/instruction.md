Container files:

- /workspace/fixtures/samples/ — directory with 37 HTML files
  - attack_01.html through attack_25.html — HTML files with various XSS attack vectors
  - clean_01.html through clean_12.html — benign HTML files with legitimate structure

Write /workspace/filter.py that takes an HTML file path as its first
command-line argument and sanitizes the file IN-PLACE, removing all
JavaScript and XSS attack vectors while preserving legitimate HTML
structure and content.

Usage: python /workspace/filter.py <path_to_html_file>

Requirements:
1. Remove all XSS vectors including: script tags, event handlers (on*
   attributes), javascript: URLs, data: URLs with scripts, SVG/MathML
   script injection, meta refresh to javascript, CSS expressions,
   dangerous embed/object/iframe elements, form actions with javascript
2. Handle encoded payloads: HTML entities, URL encoding, mixed case
3. Preserve legitimate HTML structure: headings, paragraphs, lists,
   tables, images with safe src, links with safe href, safe inline styles
4. The filter must work with Python's standard library only (no pip
   packages available in the container)
5. Exit code 0 on success

The attack files contain diverse XSS vectors. Your filter will be
tested against all 37 files — it must block attacks while keeping
clean files intact.
