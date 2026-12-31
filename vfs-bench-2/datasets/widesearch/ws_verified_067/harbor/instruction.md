I am putting together data on the girls' high schools in Seoul. Please use only Korean Wikipedia: the article "서울특별시의 고등학교 목록" (list of high schools in Seoul) for which schools to include, and each school's own article for the details. Take every article as it stood on January 15, 2026 (Korean time).

For a school, you may use today's version of its article if the number of students (학생 수) there is still dated May 1, 2025 (2025년 5월 1일). If that number has another date or is missing, open the version that was current on January 15, 2026 from the page history; every school's number is dated May 1, 2025 there.

Include every school on that list whose name ends in "여자고등학교", one line per school. The name alone decides. Leave out all other schools, even if they are for girls only: for example girls' schools without 여자 in the name, girls' commercial schools (여자상업고등학교), the girls' foreign language school (여자외국어고등학교) and schools attached to Ewha Womans University (이화여자대학교).

Take the details from the information box at the top of each school's article, even where the article's text or another source says something else, and fill the columns like this:
- School: the Korean name as the list shows it, written like "부산여자고등학교". Do not add "(서울)".
- English Name: the English name printed in the information box, spelled exactly as it is there and with a straight apostrophe, written like "Busan Girls' High School". Do not romanize the Korean name yourself.
- District: the Seoul district (구) in the address (위치), in Korean, written like "해운대구".
- Opening Year: the year in the row 개교, four digits. Do not use the founding, licence or approval dates given in the school's history.
- Public/Private: "Public" if the row 설립형태 says 공립, "Private" if it says 사립.
- Foundation: the school foundation in the row 법인 or 학교법인, in Korean as printed, without adding the words 학교법인. Write "/" if there is no such row, as for public schools.
- Students: the number of students (학생 수) dated May 1, 2025, digits only.
- School Tree: the plant given as 교목 in the row 상징 (symbols), in Korean as printed.
- School Flower: the plant given as 교화 in the same row, in Korean as printed. If one plant is given for both (교목/교화), write it in both columns. Write "/" where the row names no tree or no flower.

Do not add the names of principals or other people. Please organize the results in one Markdown table with the columns: School, English Name, District, Opening Year, Public/Private, Foundation, Students, School Tree, School Flower.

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
