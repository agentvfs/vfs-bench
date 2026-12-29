Please organize the following data for Etsy, Roku, Pinterest, Dropbox, and Yelp for each company's fiscal years 2020 to 2024 as defined in its 10-K (all five fiscal years end on December 31): Total revenue (in billions of US dollars), Operating income as reported under US GAAP (in billions of US dollars), Operating profit margin, and Free cash flow (FCF, in billions of US dollars; net cash provided by operating activities minus purchases of property and equipment (the cash-flow statement's capital expenditure line, as originally reported in each year's 10-K; do not subtract separately listed capitalized or internal-use software development)). Please quote the data from the financial reports of the company. Mark the data that cannot be found with "-". The value should be specified to two decimal places

Please output the organized data in one Markdown table format.
The column names in the table are as follows in sequence:
Company, Year, Total Revenue(Billion), Operating Profit(Billion), Operating Profit Margin, FCF(Billion)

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
