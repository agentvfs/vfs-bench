I'm comparing what U.S. Attorney's Offices asked of the attorneys they were hiring in 2025, and how long the sentences in their districts are. I need a table with one row for each federal judicial district whose U.S. Attorney's Office opened at least one permanent attorney job on USAJOBS in 2025. The row is about one job: the first one that office opened that year.

First, find the jobs. Please use USAJOBS' own public data on past job announcements (its "Historic JOA" data), because the ordinary USAJOBS search lists only jobs that are open now. Consider every announcement whose record there meets all of these conditions:
- The hiring agency is "Executive Office for U.S. Attorneys and the Office of the U.S. Attorneys" (Department of Justice).
- The job series is 0905 (Attorney).
- The open date is from January 1, 2025 to December 31, 2025, both days included.
- The appointment type is "Permanent". Go by this field only, even if the announcement mentions a temporary first period.
Include announcements that were later canceled or closed early. Some records do not name the office; work out their district from the duty city or the announcement page before you choose. For each district, take the announcement with the earliest open date. If several of that district's announcements share that date, take the one with the lowest control number. Leave out districts that have no such announcement.

Then open the chosen announcement's own page on USAJOBS, and look up the district in the U.S. Sentencing Commission's "2024 Sourcebook of Federal Sentencing Statistics". Fill the columns like this:
- Judicial District: the full name of the federal judicial district, for example "Western District of Texas", "District of Colorado" or "District of the Virgin Islands".
- Control Number: the USAJOBS control number of the chosen announcement, digits only, without a link.
- Minimum Experience: the smallest number of years of legal or other relevant experience an applicant must have, as a whole number in digits, for example "4". Take it from the required qualifications on the page, or from its "Requirements" section if the qualifications give no number. If two required minimums are given, take the higher one. Ignore everything listed under "Preferred Qualifications", and everything described as preferred, ideal or something applicants "should" have.
- Required Documents: what an applicant must send besides the resume and the USAJOBS online application and questionnaire, according to the list in the "Required Documents" section of the page. Use only these names, separated by semicolons, in any order: cover letter; writing sample; transcript; proof of bar membership; application form; letters of recommendation; references. An office's own questionnaire, application or application addendum that must be filled in and attached counts as an application form. Count what the list marks as "Required" for every applicant, including each document named inside such an entry. If no entry is marked "Required" for every applicant, count the documents that are listed without any mark. Leave out what is optional or recommended, what is required only "if" something applies, and what will be requested later. If the resume entry says "cover letter optional" but another required entry asks for a cover letter, count the cover letter. If nothing is left, write "resume only". Ignore what other sections of the page say about documents.
- Writing Sample Limit: the largest number of pages the writing sample may have, according to the same list, as a number only, for example "12". For a range, give its upper number. If the list requires a writing sample but sets no maximum, write "no limit". If it does not require one, write "not required". A length that is only called ideal, or a request that only applies to long samples, such as "if your writing sample exceeds 20 pages, please identify the best sections", is not a maximum. Page limits for resumes and cover letters do not count.
- Average Sentence: the mean sentence in that district in fiscal year 2024, in months. Take the figure in the "Total" column of the row "Mean Sentence (months)" on the district's "District at a Glance" page in the Sourcebook. Do not use the median.

The USAJOBS data service returns at most 500 records at a time, so compare what you received with the total count it reports, or ask for shorter date ranges. It is also slow, and a request can fail; try again with a more thorough extraction setting instead of using another source. USAJOBS pages sometimes load only in part. If the "Required Documents" section is missing, open the announcement again, for example through another form of its address, instead of guessing. Do not add names or contact details of people.

Please organize the results in one Markdown table with the columns: Judicial District, Control Number, Minimum Experience, Required Documents, Writing Sample Limit, Average Sentence.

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
