It is said that "Mom Su" has saved AMD. Please help me sort out the specific processor (CPU) products released by AMD and their detailed information during the decade since Lisa Su became the CEO of AMD to 2023(include 2023). If individual information cannot be retrieved from the Internet, do not make up, just output "NA" in the corresponding cell. Include only Zen-family (Zen through Zen 4) Ryzen, Ryzen PRO, Ryzen Threadripper (PRO), Ryzen Z1, Athlon and AMD 3000-series desktop, mobile and handheld processors; exclude EPYC and Embedded parts. And the core frequency uses the base clock.

Please output the sorted data in the format of one Markdown table. The column names in the table are: Time, Product Series, Processor Model, Manufacturing Process (nm), Cores, Threads, Core Frequency (GHz), L2 Cache (MB), L3 Cache (MB), Graphics Model, Number of Graphics Cores.

Don't ask me any questions, just output the results according to the column without omitting cells arbitrarily. The output format is:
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
