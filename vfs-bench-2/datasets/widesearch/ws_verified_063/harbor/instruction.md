I would like to obtain information on the per capita health expenditure and life expectancy among residents of the five Nordic countries during the period 2020–2023 (including 2020 and 2023).

 Please present the compiled data in one Markdown table. The column headers, in order, should be: Country, Year, Per Capita Health Expenditure (current US$), Life Expectancy (Years), Domestic government health expenditure (% of GDP), Out-of-pocket expenditure (% of current health expenditure). Use the World Bank World Development Indicators as released in July 2025: life expectancy at birth (SP.DYN.LE00.IN), current health expenditure per capita in current US$ (SH.XPD.CHEX.PC.CD), domestic general government health expenditure as % of GDP (SH.XPD.GHED.GD.ZS) and out-of-pocket expenditure as % of current health expenditure (SH.XPD.OOPC.CH.ZS). The World Bank's API serves past releases as source 57, WDI Database Archives, by version (202507 is July 2025). Do not use the current figures, which later releases have revised. If a data point is not in that release, indicate it as NA.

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
