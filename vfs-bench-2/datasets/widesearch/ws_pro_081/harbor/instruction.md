Give me some fun games, please help retrieve the games on the 2024 Steam annual best-selling games platinum list (Steam's Best of 2024 top sellers, Platinum tier; games only, not hardware) and their publishing companies.

Fields to output and their meanings:
2024 Steam Annual Best-Selling Games: The name of the game on the 2024 Steam annual best-selling games list.
Publishing Company: The publisher of the 2024 Steam annual best-selling game as listed on its Steam store page (if several are listed, give the non-Japan/worldwide publisher; treat Sony Interactive Entertainment and PlayStation Publishing LLC as the same company).


Please output the compiled data in a Markdown-formatted table.
The column headers should be:
2024 Steam Best-Selling Games, Publisher.
Don't ask me any questions, just output the results according to the columns without omitting cells arbitrarily. The output format is ```markdown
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
