I’ve been in a bit of a reading slump and want to find some new books. Could you please compile a list of the books ranked 11 to 20 on Amazon.com's 'Best Sellers of <year> in Books' list for each year from 2022 to 2024 (including 2024)? Use each year's final list as it stood after that year ended (an archived copy of the page may be used). Also, please include each author’s name and the genre of the book (select from Fiction/Non-fiction).

Please output the organized data in Markdown table format.
The column names are as follows in sequence: Award, Award Year, Genre, Book Title, Author
Note:
Only list one book per row;
In the "Award" column, write "Amazon Best Sellers in Books".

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
