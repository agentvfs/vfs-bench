I'm wondering about the recent development of Africa. Can you list the GDP annual growth rate of all the countries in Sub-Saharan Africa from 2022-2024 (inclusive),  citing the World Bank's World Development Indicators, indicator 'GDP growth (annual %)' (NY.GDP.MKTP.KD.ZG), as released in July 2025 (available in the WDI Database Archives), rounded to one decimal place? The World Bank's API serves past releases as source 57, WDI Database Archives, by version (202507 is July 2025). Do not use the current figures, which later releases have revised. If some information cannot be retrieved, please output "NA".

Please output the sorted data in the format of a single Markdown table. The column names in the table are as follows: 
Country, 2024 GDP growth (%), 2023 GDP growth (%),  2022 GDP growth (%)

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
