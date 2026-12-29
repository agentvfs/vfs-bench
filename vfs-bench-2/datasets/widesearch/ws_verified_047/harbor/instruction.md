I am studying how partisan standoffs influence administrative efficiency and the macro-economy, so I need a quantitative overview of every federal government shutdown.

Please output one Markdown table with the columns, in this order:
 Start Date | End Date | Duration (days) | President |  Speaker of the House | Senate Majority Leader |

Requirements:
1. Cover every government-wide appropriations funding gap listed in the House History 'Funding Gaps and Shutdowns in the Federal Government' table (CRS RS20348, Table 1) with funding ending between September 30, 1976 and December 31, 2024, whether or not shutdown procedures were followed. Exclude agency-specific lapses.
2. Date should be formatted as YYYY-MM-DD. Start Date is the date funding ended (the 'Funding Ended' / 'Final Date of Budget Authority' column); End Date is the date funding was restored. Duration is the official count of full days.
3. Record the President, House and Senate leaders during the shutdown period.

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
