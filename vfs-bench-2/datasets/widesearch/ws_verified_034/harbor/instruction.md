Please track and compile the average monthly house prices for England, Scotland, Wales and Northern Ireland, for the period from January 2022 to November 2024 (including January 2022 and November 2024), as published in the UK House Price Index release of 15 January 2025 (HM Land Registry, data to November 2024). Use that release's own data file and its average price, not the seasonally adjusted one. Do not use the current index, which has restated the prices of past months.

Please output the compiled data in one Markdown table format. The column names in the table should be, in order: Month, House Price in England (Pounds), House Price in Wales (Pounds), House Price in Scotland (Pounds), House Price in Northern Ireland (Pounds)
For the column 'Month', list the month in the format 2022/01, 2022/02.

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
