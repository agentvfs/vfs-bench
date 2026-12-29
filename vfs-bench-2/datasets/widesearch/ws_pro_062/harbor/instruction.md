Please help me compile the founding year, governing authority, official website addresses of all Russell Group universities in the UK, as well as their rankings in the 2025 Guardian University Guide and the 2026 QS World University Rankings.

Please output the compiled data in the format of one Markdown table.
The column names in the table are as follows in sequence: University, Founding Year, Governing Body, Official Website Address, 2025 UK Guardian Rankings, 2026 QS World Rankings.

Among them:
The full name of the university should be written, for example: University of Cambridge;
"Founding Year" refers to the official date on which the institution was recognized as a university—most commonly the year it received its Royal Charter or parliamentary approval. For colleges of the federal University of London, use the year the college itself was founded. For Oxford and Cambridge, use the traditional date of their beginnings; for Edinburgh and Cardiff, use the year of their first royal charter.
The full name of the governing authority should be written; if there are multiple governing authorities, please separate them with commas;
The official website address should be complete, for example: https://www.example.ac.uk/
The rankings in the lists should be in Arabic numerals, for example: 11.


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
