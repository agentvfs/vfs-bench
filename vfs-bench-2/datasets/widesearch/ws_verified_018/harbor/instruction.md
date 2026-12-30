Need to analyze the trend of the U.S. federal government spending and deficit before and after the pandemic. Please provide me with the following data through fiscal years 2015-2024: the federal Budget, meaning total federal receipts/revenue (trillion), the federal spending (trillion), the federal deficit (trillion), the national debt, meaning total public debt outstanding at fiscal year-end (trillion), and the net interest cost, meaning net interest outlays (trillion). Use OMB's Historical Tables (Table 1.1 for receipts, outlays and deficit; Table 3.1 for net interest) and Treasury's Debt to the Penny (total public debt outstanding on September 30) for the national debt.

Please organize the results in one Markdown table with the following column names in order: 
Fiscal Year, Federal Budget, Federal Spending, Federal Deficit, National Debt, Net Interest Cost.
 
Under the Fiscal Year, state the statistics like FY2015, FY2016.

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
