# The Living Tree

**Turn your family tree into a living tree of light.**

![A tree of small lights at night, with glowing roots under the ground. This is the example family.](docs/tree.jpg)

Every person in your family becomes a light. Your ancestors are the roots. One couple is the trunk. Their children, and everyone after them, are the branches. You can walk around it, pull time back and watch it grow again, and touch any light to meet the person.

It is one web page, in one file. It opens without the internet, and it is yours to keep and give away.

It began as a gift for one family.

**[See the example, or make your own](https://techno-optimist.github.io/living-tree/)**

## What is inside

- **The tree.** Pull the river of time and it shrinks back to its first light, then grows again.
- **A film.** It is written from your own records and says only what they say.
- **Journeys.** A globe with the ways your family moved, when your file has places in it.
- **People.** A page for each person: their dates, their story, their family, and how sure the records are.
- **How are we related?** Choose two people and see the way between them light up.
- **A family book.** Your own words and pictures, on pages that turn.
- **A time capsule.** Leave a note for the family a hundred years from now.
- **Add yourself.** Anyone you give the page to can add their own light.

The page opens with an example family. Everyone in it is made up.

## Make yours in 5 minutes

You do not have to install anything, and you do not need an account.

1. **Get your family file.** Family history programs and websites can save your tree as a GEDCOM file. Its name ends in `.ged`. The page shows you how for the best known ones. No file? You can start by typing a few names. For couples who have died, you can say whether they married.
2. **[Download the page](../../releases/latest/download/living-tree.html)** on a computer. It is one file. Open it, and choose **Make your own**.
3. **Drop your file on it.** It is read right there, on your own device.
4. **Answer a few questions.** Who is at the heart of the tree? What should it show about people who are living? Is it a gift for someone?
5. **Choose Save my tree.** You get one file. Open it, keep it, send it. On an iPhone, open it from the downloads list in Safari: the Files app shows only a preview, so a computer is easiest.

To change something later, open your own file and choose **Change this tree**. It makes a new file. The old one stays as it is.

Got a newer GEDCOM file? Open your own tree first, choose **Change this tree**, and bring the new file there. The page keeps your words, photos and book, and the people your family added. It tells you what it could not match. Nobody’s name is kept once you take them out, so if you took someone out and saved, the page shows you who is new and may be living, and you can take them out again.

Did a relative change a copy and send it back? Bring that file the same way. People and notes they added can join yours, and so can new book pages, new photos, and a portrait or a story for someone who had none. Where the two copies say different things, yours stays, and the page tells you what is only in the other one. It also tells you when the copy counts someone as living, or when someone or some words were taken out of it.

It needs a fairly new browser, such as Chrome, Edge, Firefox or Safari. A tree can hold up to 5,000 people. If your file has more, it keeps the ones closest to the heart.

## Your family’s privacy

**Your file stays with you.** The page reads it on your device. There is no account, no server that takes your data, and nothing that watches you. You can switch the internet off first and it still works. A website that hosts the page can choose to keep what relatives add there. The file you download never sends anything. If you open the example on a website, that website can see that you visited, as any website can. It cannot see your family.

**Living people are protected.** For anyone who may still be living, the finished page has only a name and their place in the family. No dates, no places, no notes about them. You can choose first names only, or no names at all. When we are not sure if someone is living, we count them as living. If your file says that someone came to a stepfather, a foster family or a guardian, and one of them may be living, the finished page does not say so. It only says son or daughter. The page shows you who, and you can leave that link out. These details are left out of the file, not hidden in it. The same goes for a page you build with the code in this project.

**You decide about photos and your own words.** Say who is in each family photo. If someone living is in it, the photo stays out unless you choose to keep it. Sentences in a story that may speak of someone living are left out, and the page shows you which of your own. The first words, the book and the notes in the time capsule are never changed. The last step tells you when a page of the book has the full name of someone living. If you chose first names only, or no names at all, it also looks for first names and nicknames, and takes them out from under photos when they say too much. It cannot be sure about a name that is also a plain word, or that someone who has died had too.

**Email addresses, street addresses, phone numbers and ID numbers** are taken out of stories and notes, for everyone, where we can find them. We cannot find them all.

**Please look before you share.** A computer can be wrong, and it cannot know what a family would rather keep private. Check the list of living people. If your file says that someone has died but gives no date, the page asks you about them. Then open the finished tree and read it, with the notes and the book.

**Think before you post your tree in public.** Anyone with the file can read everything in it. Giving it to family is one thing. Putting it on the open web is another, and it is hard to take back. Ask the people in it first. Names of parents and grandparents are sometimes used as answers to security questions.

If you build your tree with the code in this project, keep your family’s files out of any public copy of it. For that reason git ignores the folder `my-family/`, GEDCOM and zip files, `tree.json`, saved pages (`.html`) and voice recordings. It cannot know every file name, so look at what you are about to add. A photo, for example, is not ignored outside `my-family/`.

## Make it yours

All of this is in **Make your own**, and you can skip any of it. In a tree you saved, the same place is called **Change this tree**.

- **First words.** Who it is for, one line about them, and a photo in a gold frame.
- **Faces.** A portrait beside someone’s light.
- **Family photos.** Say what each one shows and who is in it, living people too. They are made smaller, and the place and time hidden inside them are taken out.
- **A book.** Write pages, with or without a photo. A page with no photo gets a drawn plate with the first letter of its title. A long letter can be spread over more pages with one button.

Two things need a text editor and a few commands, for now:

- **Your own film script.** Change the words the film says.
- **Your own voice.** Read the film aloud, and your voice plays with it.

[docs/make-it-yours.md](docs/make-it-yours.md) shows how, step by step.

## Good to know

- The words are in English. Names can be in any script.
- GEDCOM files do not hold your photos, so you add those yourself.
- People and notes that visitors add stay in their own browser until they choose **Save a copy for the family**. That copy is a new file. It does not change yours.
- Did relatives send copies back? Open your own tree, choose **Change this tree**, and bring their copies one at a time. The people and notes they added join yours.
- Notes in the time capsule come along when you change your tree. On the last step you can leave them out, and they stay out of that file and its copies.
- A note in the time capsule is not locked. The page asks people to wait, and anyone can open it early.
- Large trees need more from a computer. If yours is slow, try a newer one or a smaller branch of the family.

## For people who write code

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm ci              # get what it needs
npm test            # run the tests
npm run build       # make dist/living-tree.html from the example family
npm run check       # open that page in Chrome, wide and at phone size, and look for errors
npm run check:family # open it as a website would, and add, take back and delete things
```

Build a page from your own family file:

```sh
node scripts/import.mjs family.ged my-family/tree.json
node scripts/build.mjs my-family/tree.json my-family/our-tree.html
```

Both use the same rules about living people as the page does. `build.mjs` tells you what it left out. Run `import.mjs` with `--help` to see its choices.

| Where | What |
| --- | --- |
| `index.html`, `src/main.js` | The page, and how it starts |
| `src/tree.js`, `src/data.js` | Read the family and work out generations and years |
| `src/engine/` | The tree of light, drawn with three.js |
| `src/ui/` | Person pages, search, the river of time, adding people, saving a copy |
| `src/story/` | Writes and plays the film |
| `src/family/` | What relatives add when a website hosts the page |
| `src/journeys/` | The globe |
| `src/book.js` | The first words, the book, the time capsule |
| `src/maker.js`, `src/maker/` | “Make your own” |
| `src/import/` | Reads GEDCOM, and takes out what is private |
| `src/score.js`, `src/sound.js` | The music, played live from a few recorded notes |
| `scripts/` | Build, import, film and voice, the browser check, and the example family |
| `docs/data-format.md` | Everything a `tree.json` can hold |

The example family is made by `npm run sample`. The same family comes out each time.

Help is very welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first, and **never attach a real family file to an issue**. If the page ever lets something private out, tell us in private: [SECURITY.md](.github/SECURITY.md) shows how.

## Thanks and licence

The code is under the [MIT licence](LICENSE), copyright The Living Tree contributors. The fonts, the map and the recorded notes come from other generous people. They are named in [CREDITS.md](CREDITS.md), and their licences are in [NOTICES.txt](NOTICES.txt).

The tree you make from your own family is yours. If you publish it, keep the thanks in **Help** where people can find them.
