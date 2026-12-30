I need to verify the basic information for all TED Prize winners from 2005 to 2015, including: award year, laureate (the individual or idea that has received the honor), corresponding TED talk title, and event city.

Please present the compiled data in one Markdown table. The column headers, in order, should be: Award Year, Laureate, Talk Title, Event City.
 
If any field cannot be located in publicly available sources, fill it with NA.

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
