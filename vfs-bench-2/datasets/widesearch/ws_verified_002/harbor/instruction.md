I’m currently mapping the product portfolios of six spirits brands as of June 2025: Johnnie Walker, Chivas Regal, Smirnoff, Grey Goose, Absolut and Bacardi.
List every whisky, vodka and rum shown on each brand's official US website at that time, flavored ones included. For Johnnie Walker, list only the whiskies its site files under "Core Range".
Leave out:
- products the brand's own site marks as limited edition or limited time, special bottle designs, and gift sets;
- ready-to-drink and ready-to-serve cocktails, canned or bottled.
List each product once, whatever its bottle sizes. Give its name without the brand; for a brand's plain vodka with no other name, write "Vodka". Archived copies of web pages (e.g. the Wayback Machine) count as valid sources. If a page has no copy from June 2025, use the closest one from April to August 2025.
Please organize the results in one Markdown table with the columns: Brand, Product, Category, ABV %. For Category, write Whisky, Vodka or Rum. For ABV %, give the alcohol by volume of that product's own US bottle, for example 40%. A line that a site repeats on every product page does not count. For any missing information, fill in '/'.
Please ensure that no cells in the “Brand” column are left blank.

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
