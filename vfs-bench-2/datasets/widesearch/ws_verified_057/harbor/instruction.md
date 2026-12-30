I'm compiling a table of how Walt Disney Animation Studios' feature films did at the Annie Awards. Take every feature-length animated film made by the studio (called Walt Disney Feature Animation until 2007) and released in U.S. theaters from January 1, 2000 to December 31, 2024 (inclusive), and list every category in which it was nominated, from the 28th Annie Awards (for 2000) to the 52nd (for 2024). Use the nominee and winner pages for each year on the official Annie Awards website, run by ASIFA-Hollywood. Then look up how much each winning film earned in U.S. theaters on Box Office Mojo.
Those pages mark each entry with an icon: a trophy for the winner, a star for the other nominees. If your copy of a page shows no icons, it has lost them; open the page another way. Some of the older pages may at first come back as "page not found". They do exist, so try another way of opening them too.

Which films count:
- Dinosaur and Fantasia 2000 are the studio's films and count.
- Go by the film, not by the company printed under it: the pages credit some of these films to "Walt Disney Pictures" or just "Disney".
- Leave out films by Pixar, DisneyToon Studios and Walt Disney Television Animation, and the studio's own shorts, TV specials and series, even when they are based on one of these films.
- A film with no nominations gets no row.

Give one row per film and category. If a film has several nominations in the same category, still give one row. Leave out the juried awards at the end of each page, such as the Winsor McCay Award.

Fill the columns like this:
- Film Title: the film's usual title.
- Category: the category names changed over the years, so use these short names: Feature (the award for the best animated feature), Effects, Character Animation, Character Design, Directing, Music, Song, Production Design, Storyboarding, Voice Acting, Writing, Editorial. In the years with separate voice awards for women and men, write "Voice Acting (Female)" or "Voice Acting (Male)" instead of "Voice Acting".
- Winning Film: the title of the film that won that category that year. If the film in the row won, repeat its own title. If the page marks winners from two different films, give both titles joined by "and". If the page marks no winner, find the winner in another source.
- US Box Office: the winning film's Domestic gross on its Box Office Mojo page, in full dollars (for example $123,456,789, not $123.5 million). Count the original release only: if the page lists several releases, use the Domestic figure of the one named "Original Release", not the total of all releases. If the page gives no Domestic gross, as happens with films made for streaming, write NA. If two films won, give the figure of the one that earned more.

Do not add the names of any people. Please organize the results in one Markdown table with the columns: Film Title, Category, Winning Film, US Box Office.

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
