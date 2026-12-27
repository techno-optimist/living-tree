# Helping out

Thank you for being here. Ideas, questions, fixes and kind words are all help.

## Please protect families

- **Never attach a real family file, a saved tree or a screenshot with real names** to an issue or a pull request. Everything here is public, and copies stay around.
- To show a problem, use the example family, or make a tiny file with invented people. Five people are usually enough. `test/fixtures/` has some to start from.
- If you posted something private by mistake, delete it at once. GitHub keeps earlier versions of an edited post, so delete those from its edit history too.
- All people in examples and tests are invented.

- Found a way for private details to get out of a page? Please do not open an issue. [SECURITY.md](.github/SECURITY.md) shows how to tell us in private.

## Setting up

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm ci
npm test
npm run build       # then open dist/living-tree.html
npm run check       # opens it in Chrome and looks for errors
npm run check:family # opens it the way a website does, and adds to the tree as a family would
```

Open the page with `#make`, `#explore`, `#film` or `#journeys` at the end of its address to go straight there.

## What we hold on to

- **One page, no internet.** The finished page never makes a network request. Everything is inside it.
- **Nothing private gets out.** For people who may be living, only a name and family links may be in the page. If we are not sure, they count as living. A change near `src/import/privacy.js` needs a test.
- **Every family.** One person or 5,000. No dates. One parent. Two mothers. Cousins who married. Names in any script. Loops in bad data. Nothing may crash.
- **Say only what the records say.** The film and the person pages never make facts up, and they are gentle about death.
- **Plain words.** Short, warm and clear. No religion, country, holiday or kind of family is taken for granted.
- **Everyone can use it.** Touch, mouse and keyboard. Small phones. People who ask for less motion.
- **Few parts.** Please ask before adding something new to `dependencies`.

## Sending a change

1. For anything large, open an issue first so we can talk about it.
2. Keep it to one thing, and match the style of the file you are in.
3. Run `npm test`, `npm run build`, `npm run check` and `npm run check:family`.
4. Look at it in a real browser, on a wide screen and at the size of a phone. A picture made with the example family helps a lot.

By sending a change you agree that it is shared under the [MIT licence](LICENSE).
