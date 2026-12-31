Give me the resume backgrounds of the female Go players who were ranked in the top 3 among women on GoRatings' 1 January rating lists of 2020, 2021, 2022, 2023 and 2024, and the international Go tournaments (individual events and international team events) in which they or their teams achieved top-four results before 2025. Do not include pair (mixed doubles) events, matches between only two players or two teams, or amateur youth events.

Please present the organized data in Markdown table format.
The column headers should be:
Name, Nationality, Year of Birth, Year Turned Pro, Tournament, Year of Participation, Result.
Each row should correspond to only one tournament; for the same tournament, please specify which edition it is. For Year Turned Pro, give the year she was promoted to 1-dan professional.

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
