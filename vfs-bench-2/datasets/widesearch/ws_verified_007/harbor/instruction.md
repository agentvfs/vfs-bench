I would like an overview of every crewed NASA spaceflight that actually flew in the Mercury, Gemini, Apollo (excluding Apollo-Soyuz) and Skylab programs. Please provide the mission name, crew (astronaut) names (separated by comma), backup crew names (separated by comma), launch date (accurate to the day), launch pad, landing date (accurate to the day), landing location,  vehicle, orbit duration, and mission status (success or fail). Exclude uncrewed flights and missions that never launched. Mission status is 'fail' if the mission was aborted before completing its primary objective, otherwise 'success'. Give dates in U.S. Eastern Time.

Please organize the results in one Markdown table, the column names should be in the following order:  Mission Name, Crew Names, Backup Crew Names, Launch Date, Launch Pad, Landing Date, Landing Location, Vehicle, Orbit Duration, Mission Status.
Launch date and landing date should be in the yyyy-mm-dd format, such as 1999-01-01. If you cannot find the information, fill in /.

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
