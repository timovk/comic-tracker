# Adding comics to Longbox

Every series in Longbox is one small text file in the [`catalog/series`](catalog/series) folder. To add a series, you add a file. When you save it on GitHub, the site checks the file and updates itself within a couple of minutes.

You don't need to install anything. Everything below works in the GitHub website, including on your phone.

---

## The quick version

1. Open the Marvel Comics app and find the series. Note its **title**, the **year it started**, the **year it ended** (if it has), and **how many issues** it has.
2. On GitHub, go to the [`catalog/series`](catalog/series) folder and click **Add file → Create new file**.
3. Name the file after the series and its start year, in lowercase with hyphens, ending in `.yml`:
   `moon-knight-2021.yml`
4. Paste this in and change the values:

   ```yaml
   title: Moon Knight
   start_year: 2021
   end_year: 2023
   characters: [Moon Knight]
   issues:
     - 1-30
   ```

5. Click **Commit changes…**, then **Commit changes** again.

That's it. In a minute or two the series appears in the Index. The ✓ or ✗ next to your commit on GitHub tells you whether it worked (see [If something goes wrong](#if-something-goes-wrong)).

---

## The file, line by line

```yaml
title: Moon Knight            # Required. The series name as you want it shown.
start_year: 2021             # Required. The year issue #1 came out.
end_year: 2023               # Leave this line out if the series is still running.
volume: 9                    # Optional. Shown as "Vol. 9" next to the title.
characters: [Moon Knight]    # Optional. Used for filters, stats and trophies.
events: []                   # Optional. Crossover events, e.g. [Secret Wars].
issues:                      # Required. Which issues exist (see below).
  - 1-30
```

A few formatting rules:

- Each setting goes on its own line as `name: value`.
- The issue list goes underneath `issues:`. Each entry starts with two spaces, a dash and a space.
- Lists of characters or events go in square brackets, separated by commas: `[Spider-Man, Mary Jane, Venom]`.
- Anything after a `#` is a note to yourself and is ignored.
- If a title contains a colon, put it in quotes: `title: "X-Men: Red"`.

---

## Writing the issue list

| You write | You get |
|---|---|
| `- 1-30` | Issues #1 to #30 |
| `- 0` | Issue #0 |
| `- 25.1` | Issue #25.1 |
| `- Annual 1` | Annual #1 |
| `- Free Comic Book Day` | A one-off issue with that name |

Issues appear in the app **in the order you list them**, so put them in reading order. You can mix entries freely:

```yaml
issues:
  - 0
  - 1-12
  - 12.1
  - 13-24
  - Annual 1
```

### Optional: issue titles, dates and covers

Instead of a plain number you can give an issue more detail. Use `number:` and add any of `title:`, `date:` (`2021-08` or just `2021`), and `cover:` (a full `https://` link to an image):

```yaml
issues:
  - number: 1
    title: The Midnight Mission
    date: 2021-07
  - 2-30
```

The `title:` shows up for screen readers. The `date:` shows under each cover until you read it. The `cover:` replaces the generated cover art. A series can have a `cover:` line of its own too, which shows on its Index card.

---

## More examples

**A finished series with an annual**

```yaml
title: Hawkeye
volume: 4
start_year: 2012
end_year: 2015
characters: [Hawkeye, Kate Bishop]
issues:
  - 1-22
  - Annual 1
```

**A series that is still running.** Leave out `end_year`, and add new issues as they arrive in the app:

```yaml
title: Ultimate Spider-Man
start_year: 2024
characters: [Spider-Man]
issues:
  - 1-14
```

**A limited series that's part of an event**

```yaml
title: Secret Wars
start_year: 2015
end_year: 2016
characters: [Doctor Doom, Avengers, X-Men, Fantastic Four]
events: [Secret Wars]
issues:
  - 1-9
```

When several series share the same event name, finishing all of them unlocks the **Crossover survivor** trophy. Spell the event the same way in each file.

**A one-shot**

```yaml
title: Wolverine — The Long Night
start_year: 2019
end_year: 2019
characters: [Wolverine]
issues:
  - 1
```

---

## Updating a series

Open the file on GitHub, click the **pencil icon** to edit, change what you need, and commit. The most common change is extending the range when new issues come out, e.g. `- 1-14` → `- 1-15`.

## Removing a series

Open the file, click the **⋯** menu → **Delete file**, and commit. Your read progress for it stays saved, so if you add the same file back later, your stamps come back too.

---

## Two rules that protect your progress

Your read marks are stored against the **file name** and the **issue number**. For example, `hawkeye-2012/7` means issue #7 in `hawkeye-2012.yml`. So:

1. **Don't rename a file** after you've started reading it. Its issues would look brand new and your stamps would disappear (they'd come back if you renamed it back).
2. **Don't change how an existing issue is written.** Changing `Annual 1` to `Annual #1` creates a different issue. Adding new issues or changing titles, dates and covers is always fine.

File names must be lowercase letters, numbers and hyphens only. Adding the start year (`daredevil-2019`, `daredevil-2022`) keeps different volumes of the same title apart.

---

## If something goes wrong

After you commit, GitHub checks the whole catalog. A green ✓ next to your commit means it's live. A red ✗ means a file has a problem, and the live site stays on the last good version until it's fixed.

To see what's wrong, click the ✗ → **Details**. The message names the file and the line. For example:

| Message | What it means | Fix |
|---|---|---|
| `file name "Moon Knight" must be lowercase…` | The file name has capitals or spaces | Rename it to `moon-knight-2021.yml` |
| `unknown field(s) "titel" — check the spelling` | A setting name is misspelt | Correct it to `title` |
| `start_year: is required` | The line is missing or misspelt | Add `start_year: 2021` |
| `start_year: must be a plain number like 2021 (no quotes)` | The year has quotes or letters in it | Write `start_year: 2021` |
| `issue "7" is listed more than once` | Two entries overlap, e.g. `1-10` and `7` | Remove the duplicate |
| `issues[0]: range "30-1" runs backwards` | The range is reversed | Write `1-30` |
| `end_year cannot be before start_year` | The years are swapped | Swap them back |
| `could not read the YAML: … at line 2, column 1` | Usually a missing space after a `:` or `-`, or a title with a colon that isn't in quotes | Compare with an example above |

Fix the file the same way you edited it, and commit again.

---

## Starter files

The catalog came with ten well-known series, each marked `# Starter example` at the top. They haven't been checked against the Marvel Comics app, so delete any you don't want. The file `_template.yml` is a blank to copy; files starting with `_` are ignored by the app.

## Working on a computer instead (optional)

If you have the repository on your computer, run `npm run catalog` after editing. It checks every file and prints the same messages as GitHub. `npm run dev` then shows the site locally with your changes.
