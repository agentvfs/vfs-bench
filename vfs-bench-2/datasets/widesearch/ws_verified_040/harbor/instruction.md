I'd like to get a list of the top 10 apps downloaded worldwide each year from 2020 to 2022, according to Apptopia's annual 'Worldwide Download Leaders' reports (App Store + Google Play). For 'Country', give the country where the parent company was founded. For each app, I need to know the company that created it, the country of origin of the company, and the download volume (in millions).

Please organize the results in one Markdown table with the following columns names in order:
Year, Rank, App, Downloads(million), Parent Company, Country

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
