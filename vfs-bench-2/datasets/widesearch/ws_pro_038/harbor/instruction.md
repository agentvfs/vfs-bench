Summarize all smartphones released by Google between January 2022 and July 2025 (including January 2022 and July 2025). Include the following details: device name, available colors, announced date, RAM, U.S. launch price ($), materials, size, OS, battery capacity.

Present the data in one Markdown table with columns: Device, Available colors, Announced date, RAM, U.S. launch price (MSRP by storage), Materials (frame / front & back), Size (H × W × D; mm), Launch OS, Battery capacity.

Notes:
Specify different prices for varying storage tiers using Google’s initial MSRP in USD. And please list all colors Google offered for each model in the U.S., including colors added after launch. For foldable phones, the dimensions column must include two specifications: unfolded dimensions and folded dimensions.

Formatting Rules:
Available colors: separated by commas
Announced date: yyyy-mm-dd, the date of the full launch announcement (for Pixel 7 / 7 Pro the October 2022 event, not the May 2022 I/O preview)
RAM: number GB, e.g., 2 GB
U.S. launch price: If there are more than one storage editions, use comma to separate them, such as 128 GB: 300, 256 GB: 500.
Materials: frame's material / material A front, B back. e.g., steel / GG Victus 2 front, metal back. If the material of front and back is the same one, you can write as  metal / glass front & back.
Battery capacity: xxx mAh (Google's 'typical' capacity).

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
