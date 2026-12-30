I'm compiling a statistical table of fatal school and campus shootings in the United States from January 1, 2010 to December 31, 2024 (including 2024). Please use only the English Wikipedia article "List of school shootings in the United States (2000–present)", in the version saved on June 24, 2025.
The article has since been renamed and split by decade, so do not use today's pages. That version also covers 2000 to 2009 and part of 2025; leave those years out.

Include every row of the incident tables in that period whose Deaths cell is 1 or more, one line per row. Shooters count in that number, so rows where only a shooter died are included. Leave out rows with 0 deaths. Do not use the yearly summary table, whose totals differ from the rows. Take everything from that version, even where another source or the row's own Description disagrees with a printed number.

Fill the columns like this:
- Date: in the format yyyy-mm-dd. If the row gives a range of days, use the first day.
- City: the Location up to its first comma, for example "Miami" and not "Miami, Florida". If the row names a county or township there, write that.
- State: the full state name. For Washington, D.C., write "Washington" as the City and "District of Columbia" as the State.
- School: the school, college or university where the shooting took place, or the one it took place next to or near, as the Description names it. If shots were fired in several places, give the school among them. If an event of one school was held at another, give the place where it was held. If the Description names only the school that the people involved attended or worked at, and does not place the shooting elsewhere, give that school. If it names no school, write "/".
- Level: "School" for elementary, middle and high schools and their buses; "College" for universities, colleges and other education after high school; "Other" for anything else, such as a private music school.
- Deaths: the number in the Deaths cell, unchanged.
- Shooter Among Deaths: "Yes" if the Deaths number is followed by a note mark, such as [n 1] (the article uses it to say that the number includes a shooter), otherwise "No". If your copy of the page shows no such marks anywhere, it has lost them; open the page another way. Go by the mark in the Deaths cell only, not by the Description or by a mark in the Injuries cell.
- Injuries: the number in the Injuries cell, unchanged.

Do not add the names of shooters or victims. Please organize the results in one Markdown table with the columns: Date, City, State, School, Level, Deaths, Shooter Among Deaths, Injuries.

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
