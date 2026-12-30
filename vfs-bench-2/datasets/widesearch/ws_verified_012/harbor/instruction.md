Please compile a table listing the “CNN Hero of the Year” for every year the award was actually presented, from its first introduction through 2024 (including 2024), along with relevant details for each honoree.

Please organize the results in one Markdown table with the following columns:
Year of Award, Full Name, Gender, Date of Birth, Country of Birth, University, Devoted Country

Notes:
- Skip the year when no single CNN Hero of the Year is honored.
- For any field where information is unavailable or not applicable, please enter "NA" in the corresponding cell.
- Please write the date of birth in the format "Mon DD, yyyy" (e.g., Feb 01, 1994). If the specific day is missing, simply use "-, yyyy" (e.g., -, 1994).
- You can use the following standard values for gender:
• Male
• Female
• Non-binary
- In the University column, give the college or university where the honoree earned their highest degree (any degree-granting institution they attended is accepted); write “NA” if they did not attend college. Secondary schools do not count.
- If you know the country where the individual engaged, you may note this in the “Devoted Country” column, for instance “China,” “United States,” or “India.”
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
