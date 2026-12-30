I want to compare the labor market between four southern US states, namely Alabama, Georgia, Louisiana, and Mississippi. I need to compile monthly employment data not seasonally adjusted for these states from January 2024 to June 2024 (including January 2024 and June 2024), using BLS Local Area Unemployment Statistics (unemployment and labor force participation rates) and Current Employment Statistics state data (employment and average hourly earnings) as published after the 2025 annual benchmark revision (the vintage of June 1, 2025, as archived in ALFRED). Please provide the following:
Unadjusted Unemployment Rate
Labor Force Participation Rate
All Employees – Total Nonfarm (Thousands of Persons)
All Employees – Manufacturing (Thousands of Persons)
Average Hourly Earnings of All Employees (Total Private)
Average Hourly Earnings of All Employees (Manufacturing)

Please output the organized data in Markdown table format.
The column names in the table should be, in order:
States
Statistical Month
Unadjusted Unemployment Rate(%)
Labor Force Participation Rate(%)
All Employees – Total Nonfarm (in thousands)
All Employees – Manufacturing (in thousands)
Average Hourly Earnings of All Employees (Total Private)
Average Hourly Earnings of All Employees (Manufacturing)
For Statistical Month, use the format yyyy-mm, like 2024-06.

Don't ask me any questions, just output the results according to the columns without omitting cells arbitrarily. The output format is ```markdown
{data_content}
```.

## This workspace

You work in a shell over a virtual filesystem. The only way to the web is
the `tvly` command (Tavily: `search`, `extract`, `crawl`, `map`, `research`);
run `tvly --help`, or read `/SKILL.md`, for its options. Python, curl and
wget are not available. Shell tools such as `jq`, `grep`, `sed`, `awk` and
`sort` are, and you can keep notes and fetched pages in files.

Write the final Markdown table, with the columns named above, to
`/workspace/output.md`. Only that file is graded.
