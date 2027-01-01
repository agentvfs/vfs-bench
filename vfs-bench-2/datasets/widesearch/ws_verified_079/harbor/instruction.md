I'm compiling a table of how Macau's casino resorts performed in each fiscal year from 2015 to 2025 (both included): total revenue, adjusted property EBITDA, hotel occupancy rate and revenue per available room (RevPAR). Please find every resort and year that belongs in it.

Which resorts and years to include: look at all the companies that held a Macau gaming concession or subconcession, and at the resorts in Macau they run themselves. Include a resort for a year only if the company's annual report for that same fiscal year prints all four figures, as numbers, for that resort on its own. So a resort can be included in some years and not in others. Leave out a resort and year if any of the four is missing, is given only in words, or is given only together with other properties, and do not calculate a missing figure from others.

There is one exception: if a company had only one resort open in Macau at the end of the year and its report gives some or all of the four figures only for the company's Macau business as a whole, use those as the resort's figures.

Which report to use: the annual report as first published. If the company that runs the resort, or a parent company, files an annual report with the U.S. Securities and Exchange Commission (Form 10-K or 20-F) that prints all four figures for the resort, use that one, and if several companies of the same group do, use the parent's. Otherwise, use the annual report to shareholders of the group's company listed in Hong Kong. All four figures of a line must come from the same report. Do not use amended filings, interim reports, results announcements or earnings releases.

Take each year's figures from the annual report for that same fiscal year, from its current-year column. For example, take 2019 from the report for the year ended December 31, 2019. Later reports print some earlier years again, sometimes with changed figures; do not use those. For the year a resort opened, and for years with closures, travel restrictions or rooms under renovation, give the figures as printed, without adjusting them.

Fill the columns like this, one line per resort and year:
- Resort: the resort's name. Some resorts were renamed; use one name for all years, the one in the report for 2025.
- Year: the fiscal year, for example 2019.
- Total Revenue: the resort's revenue from all its activities, gaming and non-gaming, as the report prints it. The reports call it net revenues, operating revenues, gross revenue or total revenue. Where a report prints both "Net revenues" and "Net revenues before intersegment eliminations" for a resort, use "Net revenues".
- Adjusted Property EBITDA: the resort's own figure, which the reports call adjusted property EBITDA, adjusted property EBITDAR or adjusted EBITDA.
- Occupancy Rate: as printed, for example 73.5% or 64%.
- RevPAR: the revenue per available room, as printed.

Give Total Revenue and Adjusted Property EBITDA in millions, rounded to a whole number. Some reports print thousands and others millions, so check the unit; 1,234,567 thousand is 1235. Keep each report's own currency and do not convert, for RevPAR too. Write plain numbers without a currency sign. Reports print negative amounts in brackets; write them with a minus sign instead, for example -250 and not (250).

Please organize the results in one Markdown table with the columns: Resort, Year, Total Revenue, Adjusted Property EBITDA, Occupancy Rate, RevPAR.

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
