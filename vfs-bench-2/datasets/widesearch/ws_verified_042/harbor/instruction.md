Please compare the growth trajectory of the leading global e-commerce platforms by compiling their quarterly performance for calendar year 2024 (Q1 = January-March 2024, and so on; for Alibaba, whose fiscal year ends in March, Q1 is the quarter ended March 31, 2024)—Amazon, eBay, Shopee (Sea), Alibaba. Use figures from official financial reports for publicly traded companies; for privately held firms, cite reputable news sources and mark relevant numbers with an asterisk (*) to denote that they are estimates. For information you can't find online, just fill in with "-". 

Present the data in one Markdown table with the columns (in this order): Company, Quarter, Revenue (USD bn), Net Profit (USD bn). For Net Profit, use GAAP net income for the whole listed group, including non-controlling interests, in the company's own US$ convenience translation. For Shopee, use Sea Limited's e-commerce segment revenue and Sea Limited's total net income.

For Quarters,  label it simply Q1, Q2, etc.

Don't ask me any questions, just output the results according to the column without omitting cells arbitrarily. The output format is ```markdown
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
