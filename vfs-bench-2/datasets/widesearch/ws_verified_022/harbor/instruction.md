I need a list of the top 10 most-streamed songs globally and top 10 most-streamed songs in the U.S. on Spotify in 2024. The header names should include Category, Song Rank, Song Title, Singer, Language, Songwriter(s), Producer(s), and Release Date.

Please organize the results in one Markdown table with the following columns:
Category,Rank, Title,Singer,Language,Songwriter(s),Producer(s),Release Date.
Note:
1.The song rankings need to be sorted in descending order.
2. Most-streamed songs globally and U.S. most-streamed songs need to be distinguished in the "Category" column.
3. Release date is the date the song was first released in any form (as a single or as an album track, whichever came first), written as YYYY/MM/DD
4. If there is more than one songwriter or producer, separate them by comma.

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
