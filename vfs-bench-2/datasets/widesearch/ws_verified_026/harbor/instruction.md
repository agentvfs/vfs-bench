Help me collect the basic electoral information of 50 U.S. states in 2024. 1) the number of congressional districts; 2) number of electors; 3) the name of the governor as of March 1, 2024 and his/her party affiliation, like "Gavin Newsom (D)"; 4) the names of the two senators as of March 1, 2024 and their party affiliations separately. Use the 2020-census apportionment (the districts in effect for the 118th Congress).

Please present the information in one Markdown table with these column headers: State, Number of Congressional Districts, Number of Electors, Governor (Party), Senator 1 (Party) & Senator 2 (Party) 

Don't ask me any questions, just output the results according to the columns without omitting cells arbitrarily. The output format is ```markdown
{data_content}
```.

For example, 
```markdown
| State           | Number of Congressional Districts | Number of Electors | Governor (Party)     | Senator 1 (Party)& Senator 2 (Party) |
|-----------------|-----------------------------------|--------------------|----------------------|-------------------|-------------------|
| Alabama         | 7                                 | 9                  | Kay Ivey (R)         | Tommy Tuberville (R)& Katie Britt (R)   |

## This workspace

You work in a shell over a virtual filesystem. The only way to the web is
the `tvly` command (Tavily: `search`, `extract`, `crawl`, `map`, `research`);
run `tvly --help`, or read `/SKILL.md`, for its options. Python, curl and
wget are not available. Shell tools such as `jq`, `grep`, `sed`, `awk` and
`sort` are, and you can keep notes and fetched pages in files.

Write the final Markdown table, with the columns named above, to
`/workspace/output.md`. Only that file is graded.
