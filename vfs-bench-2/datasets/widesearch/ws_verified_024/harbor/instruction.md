Please research the following information about Super Bowl: date, champions, host stadium, host city, Nielsen HHLD rating, average viewership across all platforms (million, round to one decimal place; use the Nielsen Super Bowl history table's average viewers for every year except 2022, where you use NBC's Total Audience Delivery including streaming), and the half-time show sponsors.  I need one row per Super Bowl played in calendar years 2001 to 2025 (Super Bowl XXXV to LIX), with Year being the year the game was played. Use the Nielsen Super Bowl history table for the Nielsen HHLD rating. If viewership is unavailable, use '-' instead.

Please give me the organized data in the format of one Markdown table, with the column names as: 
Year, Champion, Host Stadium, Host City,  Nielsen HHLD Rating, Viewership (million), Half-time Show Sponsors.
For host city, give the municipality where the stadium is located, like Houston (e.g. Miami Gardens rather than Miami). 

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
