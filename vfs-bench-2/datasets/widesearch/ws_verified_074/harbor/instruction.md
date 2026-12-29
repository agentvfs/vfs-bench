Please track the performance of the following far-right parties (UK: British National Party, National Front, British Democratic Party; France: National Front in 2012 and 2017, National Rally in 2022, Reconquête, Solidarity and Progress; Germany: AfD, NPD, The Republicans, Pro Germany Citizens' Movement, The Right, The III. Path) in the United Kingdom, France, and Germany in all national elections held from 2010 through 2024 (including 2024): UK general elections, French presidential elections (first round) and German federal elections (second votes). Include a row only for an election in which the party, or its presidential candidate, was on the ballot; leave out elections it did not contest. For each such election, record the following details: Year, Country, Party, Party President during the election (if the party does not has a pressent, record the leader(s)/chairman), Popular Vote (number of votes won by the party or its presidential candidate), Vote Share (%, the published percentage rounded to one decimal place), Winning Party / bloc (overall victor of the election)

Please output the organized data in the format of one Markdown table.
The column names in the table are as follows in sequence:
Year, Country, Party, Party President, Popular Vote, Vote Share(%), Winning Party/ Bloc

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
