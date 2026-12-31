I'm compiling a table of how the Macau casino resorts of four companies, Las Vegas Sands, Wynn Resorts, Melco Resorts & Entertainment and MGM China, performed in each fiscal year from 2015 to 2025 (both included): total revenue, adjusted property EBITDA, hotel occupancy rate and revenue per available room (RevPAR).

Please use only these annual reports, as first published:
- Las Vegas Sands Corp.: annual report on Form 10-K
- Wynn Resorts, Limited: annual report on Form 10-K
- Melco Resorts & Entertainment Limited (called Melco Crown Entertainment Limited in the report for 2015): annual report on Form 20-F
- MGM China Holdings Limited: annual report to its Hong Kong shareholders

Do not use amended filings, results announcements, earnings releases, or the reports of related companies, such as Sands China Ltd., Wynn Macau, Limited, Studio City International Holdings Limited or MGM Resorts International.

Take each year's figures from the annual report for that same fiscal year, from its current-year column. For example, take 2019 from the report for the year ended December 31, 2019. Later reports print some earlier years again with changed figures; do not use those.

Cover these twelve resorts, one line per resort and year, and write their names exactly like this, whatever name that year's report uses:
- The Venetian Macao
- The Londoner Macao (called Sands Cotai Central in the earlier reports)
- The Parisian Macao
- The Plaza Macao (called Four Seasons Macao, or The Plaza Macao and Four Seasons Macao or Hotel Macao, in the reports)
- Sands Macao
- Wynn Palace
- Wynn Macau (the report for 2015 prints its figures under "Macau Operations", as it was then Wynn's only resort in Macau)
- City of Dreams (the one in Macau, not City of Dreams Manila or City of Dreams Mediterranean)
- Studio City
- Altira Macau
- MGM Macau
- MGM Cotai

If a resort had not opened by the end of a year, leave that year out. For the year a resort opened, and for years with closures, travel restrictions or rooms under renovation, give the figures as printed, without adjusting them.

Fill the columns like this:
- Resort: the name from the list above.
- Year: the fiscal year, for example 2019.
- Total Revenue: the resort's revenue from all its activities, which the reports call net revenues, operating revenues or total revenue. Where a Las Vegas Sands report prints both "Net revenues" and "Net revenues before intersegment eliminations" for a resort, use "Net revenues".
- Adjusted Property EBITDA: the resort's own figure, which the reports call adjusted property EBITDA, adjusted property EBITDAR (Wynn, in the later reports) or adjusted EBITDA (MGM China).
- Occupancy Rate: as printed, for example 73.5% or 64%.
- RevPAR: the revenue per available room, as printed.

Until 2017 MGM Macau was MGM China's only resort and its reports give no separate line for it, so for 2015, 2016 and 2017 use the company's total revenue and adjusted EBITDA.

Give Total Revenue and Adjusted Property EBITDA in millions, rounded to a whole number. Some reports print thousands and others millions, so check the unit; 1,234,567 thousand is 1235. Keep each report's own currency and do not convert: U.S. dollars for Las Vegas Sands, Wynn and Melco, and Hong Kong dollars for MGM China, for RevPAR too. Write plain numbers without a currency sign. Reports print negative amounts in brackets; write them with a minus sign instead, for example -250 and not (250).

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
