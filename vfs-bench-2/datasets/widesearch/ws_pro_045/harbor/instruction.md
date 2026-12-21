Using the IPEDS statistics for 2023 shown on Library Technology Guides (libraries.org) for the U.S. libraries listed on its Association of Research Libraries (ARL) page, rank the libraries by 2023 total library expenditures and give the top 50, with the institution and library name, the libraries.org library ID (the number in librarytechnology.org/library/<ID>), total physical volumes, and funding source. The possible values for "Funding source" are "privately-funded" and "publicly-funded", following the institution's IPEDS control (public, or private not-for-profit).

Please output the organized data in the format of one Markdown table.
The column names are as follows in sequence: Ranking, Library, Institution, Library ID, Total Volumes, Funding Source.
Don't ask me any questions, just output the results according to the column without omitting cells arbitrarily. The output format is ```markdown
{data_content}
```

## This workspace

You work in a shell over a virtual filesystem. The only way to the web is
the `tvly` command (Tavily: `search`, `extract`, `crawl`, `map`, `research`);
run `tvly --help`, or read `/SKILL.md`, for its options. Python, curl and
wget are not available. Shell tools such as `jq`, `grep`, `sed`, `awk` and
`sort` are, and you can keep notes and fetched pages in files.

Write the final Markdown table, with the columns named above, to
`/workspace/output.md`. Only that file is graded.
