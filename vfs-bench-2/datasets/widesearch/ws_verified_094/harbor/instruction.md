I'm compiling a list of the top three box office films released in South Korea for each year from Jan 2010 to Dec 2024. Please organize the top three films each year based on cumulative box office earnings over the film's whole run, including any part after its release year (in this context, "box office" refers to total cumulative gross revenue (매출액) as recorded by KOBIS, the Korean Film Council's box-office database; rank by gross, not admissions).
For each film, provide the release year, title, genre, director, lead actor/actress, total box office revenue (in billions of KRW, rounded to the nearest integer), and total number of admissions.

Please output the organized data in Markdown table format with the following column headers:
  Release Year
  Title
  Genre
  Director
  Lead Actor/Actress
  Total Box Office (billions of KRW)
  Total Admissions

Don't ask me any questions, just output the results according to the column without omitting cells arbitrarily. The output format is:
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
