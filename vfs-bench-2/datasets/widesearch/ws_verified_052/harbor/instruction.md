For an infrastructure-finance paper, I need to benchmark capital intensity of large offshore wind assets. List every offshore wind farm in European waters that was fully commissioned (all turbines in operation) from 2010-01-01 to 2024-12-31 and whose nameplate capacity is ≥ 300 MW. Treat a project as one row when it was built and named as one project (e.g. 'Borssele 1 & 2'); count separately named phases (e.g. Walney 1 and Walney 2) separately. Commissioning Year is the year the operator declared the wind farm fully commissioned (in full commercial operation). Ignore projects still under construction or phases that are only partially energized by 2024.


Please output one Markdown table with the columns, in this exact order:
 Wind Farm | Sea / Basin | Capacity (MW) | Turbines Number | Turbine Model | Commissioning Year | Owner / Operator
Give the owners/operators as of 31 Dec 2024. Fill missing fields with “NA”.
Don't ask me any questions, just output the results according to the column without omitting cells arbitrarily. The output format is ```markdown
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
