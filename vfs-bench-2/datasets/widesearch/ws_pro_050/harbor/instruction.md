For a comparative politics study on descriptive representation, compile the share of women in the lower or single chamber of every OECD member’s national parliament at four benchmark dates: 31 Dec 1995, 31 Dec 2005, 31 Dec 2015, and 31 Dec 2024, according to the Inter-Parliamentary Union (IPU Parline) ranking of women in national parliaments, using the rankings as of 31 December 2005, 1 January 2016 and 1 January 2025 for the last three dates and, for 1995, the share that IPU Parline's own data (data.ipu.org, country comparison or the chamber's page) records for the lower or single chamber on 31 December 1995. Archived copies of web pages (e.g. the Wayback Machine) count as valid sources.
Exclude upper chambers. Regarding the total seats, please provide the total number of seats in the lower parliament that the same IPU source shows beside the share of women.  If a country joined the OECD after 1995, record 'NA' for all statistics for years before membership.

Please output one Markdown table with the columns, in this exact order:
 Country | Share of Women Seats 1995(%) | Total Seats 1995 | Share of Women Seats 2005(%) | Total Seats 2005 | Share of Women Seats 2015(%) | Total Seats 2015 |  Share of Women Seats 2024(%) | Total Seats 2024 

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
