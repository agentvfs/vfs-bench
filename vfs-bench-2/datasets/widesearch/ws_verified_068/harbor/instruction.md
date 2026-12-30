Please provide a table of the books on the "Ten Best Books List" of The New York Times for the years 2022, 2023, and 2024. The table should include five items: year, book title, author (if there are multiple authors, separate them with commas, but don't include translators or narrators), first publisher of the first US edition (if there is a specific imprint under the publisher, please specify it), and the publication date of that US edition (in the format of yyyy-mm-dd, for example, 2024-01-01; if there is no specific date, yyyy-mm is also acceptable). 

Please output the organized data in the format of one Markdown table and only record the information for the first US edition of these books.
The column names in the table are as follows, in sequence:
Year, Book Title, Author, First Publisher, First Publication Time

Don't ask me any questions, just output the results according to the columns without omitting cells arbitrarily. The output format is 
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
