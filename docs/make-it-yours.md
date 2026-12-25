# Photos, a book, a film script and your own voice

The first two need no code. The last two need [Node.js](https://nodejs.org), a copy of this project, and `npm ci` run once inside it.

## Photos

In **Make your own**, go to **Make it yours**. In a tree you saved, **Make your own** is called **Change this tree**.

- **First words** can have one photo. It opens the page, in a gold frame. It needs a few words with it, or it is left out.
- **Faces** are portraits. One shows beside a person’s light and on their page. Portraits are for people who have died.
- **Family photos** can show several people. Say who is in each one, and it appears on each of their pages. The film uses them too.

Photos are put inside the page itself, so a page with many photos is a bigger file. Many email services stop at about 25 MB.

Say who is in each family photo, living people too. The page cannot see that by itself. A photo with someone living in it is left out unless you choose to keep it. Ask that person first.

## A book

Also in **Make it yours**. Give the book a name, then write pages. Each page has a heading, some words, and a photo if you like. The first page (with the name of the book) and the last page (with the time capsule) are made for you.

A few ideas for pages: a recipe, a letter, how two people met, what was always said at the table, the story nobody can agree about.

Keep each page short. About 100 words fit without scrolling. A blank line, or a new line, starts a new paragraph. A long letter is kept whole, and **Spread it over more pages** cuts it between paragraphs or sentences.

The book is in your own words, so nothing is taken out of it. The last step tells you which pages have the full name of someone who may be living. If you chose first names only or no names at all, it looks for first names and nicknames too.

With no pages there is no book, and no button for it.

## Getting ready for a film script or a voice

In the last step, choose **Save my work**. You get a file called `tree.json`. Make a folder called `my-family` inside this project and put the file there.

## Your own film script

The tree writes a film for itself. To change it, first copy that film into your file:

```sh
node scripts/film.mjs write my-family/tree.json
```

Open `my-family/tree.json` in a text editor and look for `"story"`. Each chapter has a `title` and `lines`. Change the words between the quote marks. Then build your page:

```sh
node scripts/build.mjs my-family/tree.json my-family/our-tree.html
```

Some advice:

- Keep lines short. Each one has a screen to itself.
- You can take out a whole chapter.
- Some chapters have `acts`, `see`, `hold` or `quotes`. They say what the tree does on a certain line, counting from 0. If you add or remove lines in such a chapter, change those numbers, or take those parts out.
- If the build says that the file could not be read, there is most likely a comma or a quote mark missing. The message tells you where. Do not paste your family into a website to check it.
- The build does not change your words. It tells you about lines that name a living person and hold a number, such as a birth year. Please read those again before you share the page.

[data-format.md](data-format.md) lists everything a chapter can have.

## Your own voice

Finish the words first. Then list the lines:

```sh
node scripts/film.mjs lines my-family/tree.json
```

Each line starts with a file name, such as `one-light-0.m4a`. Record each line as its own file, with that name. The recorder on a phone is good enough. Sit close, in a room with curtains or a sofa, and leave half a second of quiet at each end. `.m4a`, `.mp3` and `.wav` all work, and `.wav` files are much bigger.

Put the recordings in one folder, then:

```sh
node scripts/film.mjs voice my-family/tree.json my-family/voice
node scripts/build.mjs my-family/tree.json my-family/our-tree.html
```

You do not have to record every line. The words are always on the screen, and the music grows quiet while you speak.

If you change the words later, record those lines again.
