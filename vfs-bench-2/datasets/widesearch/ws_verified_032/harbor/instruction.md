I am doing research on public transportation in Sydney. I wanna know the line number, line name, total number of stations, and termini of each Sydney Trains suburban line (T1-T9) and each Sydney Metro line in service on May 31, 2025. Do not include Intercity lines (Blue Mountains, Central Coast & Newcastle, Hunter, South Coast, Southern Highlands) or regional lines. For the total number of stations, count every station listed for the line in its English Wikipedia article as of May 31, 2025, including City Circle stations and branches, and count each station once. 

Please organize the results in one Markdown table with the following columns:
Line Number, Line Name, Total Stations, Termini
Note: Ignore temporary closures for trackwork (e.g. the T6 rail replacement buses of 27 April - 29 June 2025).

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
