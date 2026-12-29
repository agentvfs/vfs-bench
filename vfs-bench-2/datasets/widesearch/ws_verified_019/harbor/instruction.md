I am working on a tracking report regarding the biotechnology and pharmaceutical companies that went public on NASDAQ in 2024, namely: CG Oncology, Zenas BioPharma, Upstream Bio, MBX Biosciences, and Metagenomi. I want to start by organizing some data. Please help me find out the listing date, i.e. the first day of trading (as in yyyy/mm/dd), listing board(full name), initial offering price, total funds raised in 2024, defined as the gross proceeds of the IPO (including any underwriters' option exercised, before discounts and expenses). Additionally, I need the revenue, net income (loss) attributable to common stockholders and R&D expenses disclosed in their 2024 annual reports for these companies. All amounts should be in United States dollars, numerical only, and retained to two decimals. If no relevant data can be found, please fill in with N/A.

Please output the organized data in the format of one Markdown table.
The column names in the table are as follows in sequence:
Company Name, Listing board, Bloomberg ticker, Listing Date, Initial Offering Price(per share), Total Funds Raised in 2024(million), Revenue in 2024(million), Net Income Attributable to Shareholders(million), R&D Expenses(million)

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
