Help me to compile a complete list of U.S. Supreme Court justices who were successfully confirmed from President Richard Nixon’s first term through President Joe Biden’s term. For each justice, record:
Name, Position (Chief Justice or Associate Justice), Tenure Start Date (the date the judicial oath was taken, as listed on supremecourt.gov, in the format YYYY-MM-DD), Tenure End Date (enter “NA” for currently serving justices as of the end of 2024), Nominating President, President’s Party Affiliation, Most Recent Prior Position

Please output the organized data in Markdown table format. Archived copies of web pages (e.g. the Wayback Machine) count as valid sources.
The column names in the table should be, in order:
Name | Position | Tenure Start Date | Tenure End Date | Nominating President | President’s Party | Previous Position

Don't ask me any questions, just output the results according to the columns without omitting cells arbitrarily. The output format is: 
 ```markdown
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
