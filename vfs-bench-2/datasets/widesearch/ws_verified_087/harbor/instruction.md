Please sort out all African countries involved in the "Belt and Road" initiative and their capitals as of June 2025, and query the surface area (in sq.km, using 2022 statistics, rounded to an integer), population density (people/sq.km of land area, using 2022 statistics, rounded to an integer), total population (in thousand, using 2023 statistics, rounded to an integer), and the proportion of merchandise trade in GDP (in percentage of GDP, using 2023 statistics, rounded to one decimal place) of these countries according to the World Bank World Development Indicators as released in June 2025 (available in the WDI Database Archives). The World Bank's API serves past releases as source 57, WDI Database Archives, by version (202506 is June 2025). Do not use the current figures, which later releases have revised. Archived copies of web pages (e.g. the Wayback Machine) count as valid sources. 

Please output the sorted data in the format of one Markdown table. The column names in the table are: Country, Capital City, Surface Area (km²), Population Density (people/km² of land area), Total Population (thousands), Merchandise Trade (% of GDP).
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
