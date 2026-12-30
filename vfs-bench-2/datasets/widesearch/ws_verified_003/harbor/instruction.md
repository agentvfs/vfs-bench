Could you help compile a detailed dataset of Eileen Gu's competitive achievements in freestyle skiing from Jan, 2015 to Jan 31st 2025, including the following information: event dates (year and month; if two finals of the same discipline at the same stop fall in one month, give the full date (yyyy-mm-dd) for both), specific event names (e.g., Winter Olympic Games, FIS Freestyle Ski World Championships, FIS Freestyle Ski World Cup stops, Winter Youth Olympic Games, X Games), event levels (e.g., Olympic, World Championship, World Cup, Youth Olympic, invitational, etc.), disciplines (women's big air, women's slopestyle, women's halfpipe, etc.), and results (e.g., gold medal, the 4th, etc.), and the top 3 players? Count every event in which she has a final overall rank, including events where she did not advance past qualification: Olympic and Youth Olympic Games, FIS World Championships, Junior World Championships, World Cup, continental cups (Nor-Am Cup, Australia New Zealand Cup) and FIS-level races, plus X Games Aspen and Dew Tour. Do not list qualification rounds as separate rows, and exclude events she did not start (DNS).

Please organize the results in one Markdown table with columns labeled: Date, Event Name, Level, Discipline, Result, Top 3 Players.

Don't ask me any questions, just output the results according to the column without omitting cells arbitrarily. The output format is ```markdown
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
