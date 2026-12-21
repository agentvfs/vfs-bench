I am preparing a policy brief on post-millennial commercial nuclear deployment and need a consolidated snapshot of every civil nuclear power reactor worldwide that entered commercial operation between 1 Jan 2008 and 31 Dec 2024.
 To keep the sample coherent, please exclude: research or prototype reactors, small modular units ≤ 300 MW(e) net capacity, and reactors that were permanently shut down before reaching commercial service.
 For each qualifying reactor, compile the following eight factual attributes—these data points are typically scattered across different industry reports (e.g., IAEA PRIS, WNA country profiles, corporate annual reports) and cannot all be gathered from a single page:
1) Reactor Name (use the operator’s official English designation)  
2)Country 
3) Reactor Type (e.g., PWR, BWR, VVER-1200, APR-1400, etc.) 
4) Net Electrical Capacity (MW) — Reference Unit Power (net, not gross, as listed in IAEA PRIS)
5) Construction Start Year 
6) First Grid Connection Date (YYYY-MM-DD)
7) Commercial Operation Date (YYYY-MM-DD; use the dates recorded in IAEA PRIS for this and the grid connection date)  
8) Current Status (Operational, Long-term-Outage, Permanent Shutdown as of 31 Dec 2024)
If any data point cannot be located in publicly available sources, enter “NA”. Archived copies of web pages (e.g. the Wayback Machine) count as valid sources.
If a nuclear plant has different units, output different units like Taishan-1, Taishan-2.

Please deliver the results in one Markdown table with the columns in this exact order:
Reactor Name |  Country | Reactor Type | Net Capacity (MW) | Construction Start Year | First Grid Connection Date | Commercial Operation Date| Current Status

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
