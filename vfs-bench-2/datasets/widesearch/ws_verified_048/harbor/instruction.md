What's the correlation between police funds and violent-crime trends?  Using the 10 most populous U.S. cities from the 2020 Census, list each city’s adopted FY 2024 police-department budget (the department's own appropriation in the adopted city budget, without pensions or other costs budgeted outside the department; USD bn, one decimal place). Include the number of sworn officers in 2024 (male plus female officers) as reported in the FBI Crime Data Explorer's police employee data, the 2023 violent-crime rate and the 2023 homicide rate (both per 100k residents, computed from each police department's 2023 violent-crime and homicide counts (the 12 monthly counts shown on the department's FBI Crime Data Explorer page, added up, not the annual Table 8 file) and the population shown there, for every city including Chicago) and the 2024 mayor and his/her party affiliation as of December 31, 2024 (the party the mayor publicly identified with on that date, even where the office is nonpartisan). If a city uses a calendar-year budget, treat the 2024 calendar budget as FY 2024. Fill missing values with NA.
Round the violent-crime rate to the nearest integer and the homicide rate to one decimal place.

Please output one Markdown table with the columns in this order:
 City | FY 2024 Police Budget (USD bn) | Sworn Officers | 2023 Violent-Crime Rate | 2023 Homicides | 2024 Mayor | Party | Population (2020 Census)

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
