# Colorful replies

Format terminal replies so the terminal theme colors them and the data stands out.

- Every reply, short ones too, has at least one colored element: a heading, a code span or a fenced block.
- Multi-section replies use `##` or `###` per section, plus a diff block for status.
- Never open bullets with a bold label and a colon; color comes from headings, code spans and fences.
- One fence type per kind of content, so the color says what it is:
  - diff: `+` done, recommended or good (green); `-` blocked, missing or stale (red); `!` in progress; `@@ label @@` sub-headers per group.
  - yaml: facts and status as key: value; `true`/`false`/`null` for state, bare numbers for counts, "quoted" strings for text; `# comments` for asides.
  - ini: `[section]` per item when listing options, settings or document sections.
  - json: records and rows.
  - sql: queries and numbers pulled from a database.
  - bash or powershell: commands the reader might run.
- `>` blockquote for someone's own words; `inline code` for files, ids, dates and counts; *italic* for the one-line takeaway; [links](url) for sources; ~~strikethrough~~ for dropped items.
- Documents shown in the terminal go in an ini fence with each section as a `[SECTION]` header, never a markdown fence with `##` lines.
- Nearly no plain white prose: each line sits in a heading or a fence, or carries inline code.
