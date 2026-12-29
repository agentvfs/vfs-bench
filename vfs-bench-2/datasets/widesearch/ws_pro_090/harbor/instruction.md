I want to check the recent performance of large models. Please list Gemini 2.5 Pro (the June 2025 GA release), Gemini 2.5 Flash and Gemini 2.5 Flash-Lite (list Flash and Flash-Lite separately in thinking and non-thinking modes), Claude 3.7 and subsequently released models until June, 2025, O3 & O3 Mini & O4 Mini, Doubao-1.5-Thinking and 1.6-Thinking, DeepSeek V3 and subsequent main released models until June 2025. The specific metrics I want to know include the model number (such as Gemini-2.5-pro), context window of the model as stated in its developer's model card, announcement or model documentation (such as 32K; if the developer's API allows less than the model itself, give the model's), AIME-2025 metrics (no tools, single attempt, with thinking on except in the non-thinking rows), and SWE verified metrics (single attempt). Please try to search for all metrics on the official website of the corresponding model, but do not fabricate them. Archived copies of web pages (e.g. the Wayback Machine) count as valid sources. Use only figures that the model's own developer had published for exactly these benchmarks by June 30, 2025; if there are none, output the relevant metrics as "NA".

Please output the sorted data in the format of one Markdown table. The column names in the table are: model name, company, context window, AIME 2025, SWE-bench Verified.
Don't ask me any questions, just output the results according to the columns without omitting cells arbitrarily. The output format is ```markdown
{data_content}
```

## This workspace

You work in a shell over a virtual filesystem. The only way to the web is
the `tvly` command (Tavily: `search`, `extract`, `crawl`, `map`, `research`);
run `tvly --help`, or read `/SKILL.md`, for its options. Python, curl and
wget are not available. Shell tools such as `jq`, `grep`, `sed`, `awk` and
`sort` are, and you can keep notes and fetched pages in files.

Write the final Markdown table, with the columns named above, to
`/workspace/output.md`. Only that file is graded.
