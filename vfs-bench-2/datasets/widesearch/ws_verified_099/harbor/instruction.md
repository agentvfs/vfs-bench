Compile a comprehensive list of individual U.S. wildfires or named fire complexes (not seasonal or multi-fire outbreaks) that caused no less than 10 deaths between 2000 and 2024 (including 2000 and 2024). I need information about:
Event 
Primary State Affected (If there are multiple affected states, separate them by comma)
Death Toll
Acres Burned
Number of Structures Destroyed
Start Month (YYYY-MM)
Damage (Billion USD)
Take death toll, acres burned, structures destroyed and damage (total cost) from the fire's English Wikipedia article infobox. If any information you can't retrive online, just output "-".

Please output the organized data in Markdown table format.
The column names in the table should be, in order:
Event, Primary State Affected, Death Toll, Acres Burned, Structure Destroyed, Start Month, Damage(Billion)

Don't ask me any questions, just output the results according to the columns without omitting cells arbitrarily. The output format is: 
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
