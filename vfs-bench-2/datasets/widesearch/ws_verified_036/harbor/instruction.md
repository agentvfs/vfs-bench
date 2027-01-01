I'm studying how consistent U.S. Attorney's Offices are in what they ask of the attorneys they want to hire. Please find every federal judicial district whose U.S. Attorney's Office did not ask for the same things in all of its permanent attorney job announcements of 2025, and list each different version of the requirements it used.

Which announcements count: every announcement on the federal government's official jobs site by which a U.S. Attorney's Office advertised an attorney job (federal job series 0905) with an open date from January 1, 2025 to December 31, 2025, both days included, and which the site's own record lists with the appointment type "Permanent". Go by that entry only, even if the text mentions a temporary first period; leave out "Term", "Temporary" and "Multiple". Count announcements that have since closed, been filled or been canceled. Some records do not name the office; work out the district from the duty city or the text of the announcement.

What a version is: the combination of Minimum Experience, Required Documents and Writing Sample Limit, as defined below. Two announcements of a district belong to the same version if all three are the same, whatever their wording, and to different versions if any of the three differs. Leave out a district if it had only one announcement, or if all of its announcements belong to the same version. For every other district, give one line for each version, including versions used only once.

Fill the columns like this:
- Judicial District: the full name of the federal judicial district, for example "Western District of Texas", "District of Colorado" or "District of the Virgin Islands". Repeat it on every line.
- Control Number: the control number of the district's first announcement with this version, digits only, without a link. The first one is the one with the earliest open date; if several share that date, the one with the lowest control number.
- Number of Announcements: how many of the district's announcements that count have this version.
- Minimum Experience: the smallest number of years of legal or other relevant experience an applicant must have, as a whole number in digits, for example "4". Take it from the required qualifications in the announcement, or from its "Requirements" section if the qualifications give no number. If two required minimums are given, take the higher one. Ignore everything listed under "Preferred Qualifications", and everything described as preferred, ideal or something applicants "should" have. If no number of years is required, write "0".
- Required Documents: what an applicant must send besides the resume and the site's own online application and questionnaire, according to the list in the "Required Documents" section of the announcement. Use only these names, separated by semicolons, in any order: cover letter; writing sample; transcript; proof of bar membership; application form; letters of recommendation; references. Ignore other documents. An office's own questionnaire, application or application addendum that must be filled in and attached counts as an application form. Count what the list marks as required and what it lists without any mark, including each document named inside such an entry or in the bullets under it, even under the resume entry. Leave out what is called optional, encouraged or recommended, what is required only "if" something applies or only from some applicants, and what will be requested later. If the resume entry says "cover letter optional" but another required entry asks for a cover letter, count the cover letter. If nothing is left, write "resume only". Ignore what other sections of the announcement say about documents.
- Writing Sample Limit: the largest number of pages the writing sample may have, according to the same list, as a number only, for example "12". For a range, give its upper number. If the list requires a writing sample but sets no maximum, write "no limit". If it does not require one, write "not required". A length that is only called ideal, or a request that only applies to long samples, such as "if your writing sample exceeds 20 pages, please identify the best sections", is not a maximum. Page limits for resumes and cover letters do not count.
- Average Sentence: the mean (not median) length of the sentences imposed in that district in fiscal year 2024, for all types of crime together, in months, as a whole number, as the federal government's official sentencing statistics for that year print it. It is the same on every line of a district.

Do not add names or contact details of people.

Please organize the results in one Markdown table with the columns: Judicial District, Control Number, Number of Announcements, Minimum Experience, Required Documents, Writing Sample Limit, Average Sentence.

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
