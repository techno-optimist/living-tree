# tree.json

A tree is one JSON file. **Make your own** saves one (**Save my work**), `scripts/import.mjs` makes one from a GEDCOM file, and `scripts/build.mjs` turns one into a page. The example is [sample/tree.json](../sample/tree.json).

In a finished page, the same data sits in `<script type="application/json" id="tree-data">`.

Only `people` is needed. Everything else may be left out, and then its button is not shown.

```json
{
  "v": 1,
  "config": {},
  "people": [],
  "photos": {},
  "book": [],
  "story": {},
  "journeys": {},
  "voice": {},
  "notes": []
}
```

> **Living people.** Set `"living": true` for everyone who is living. `scripts/build.mjs` then leaves out their dates, places, story and portrait, and says how many people it did this for. Someone with no `living` in the file counts as living unless something shows that they have died: a death, a burial, a birth more than 110 years ago, or the dates of the family around them. If someone has died and there is no record of it, set `"living": false`. The build only cleans the page. It does not change this file, so keep the file itself private.

## config

| Name | What it is |
| --- | --- |
| `title` | The name of the page |
| `family` | For example `"The Fernsby and Hollowell family"` |
| `heart` | One or two ids: the person or couple at the trunk. Without it, a good couple is chosen |
| `dedication` | `{"to": "Nan Willa", "line": "who saved every letter", "photo": "art-lamp"}`. The first words. Every part may be left out. "For" is added in front of `to` unless it starts with for, to, in or with. `photo` is a gallery id, the id of a person with a portrait, or a whole `data:image/` address |
| `bookTitle` | The name on the cover of the book |
| `id` | Any short text that is only for this tree. It keeps what visitors add to two trees apart |
| `now` | The year to treat as today. Leave it out to use the real one |
| `sample` | `true` only for the example family |
| `settled` | What became of people whom visitors added: `{"<hash of the added id>": "<id in this file>"}`. The text is empty when that person was taken out. It also holds the old ids of people who got a new one, and of people who were taken out, or left out with a step, foster or guardian link, in **Change this tree**. There are no names in it. The page writes this itself, so that nobody shows up twice or comes back |

## people

```json
{
  "id": "clara-hollowell-1874",
  "name": "Clara Hollowell",
  "sex": "F",
  "birth": "21 June 1874",
  "birthPlace": "Portland, Maine",
  "death": "2 February 1961",
  "deathPlace": "Astoria, Oregon",
  "burial": "Harbour Hill, Astoria, Oregon",
  "parents": ["colm-cormac-hollowell-1848", "filipa-graca-avelar-1853"],
  "spouses": [{"id": "elias-fernsby-1871", "married": "12 September 1896", "place": "Astoria, Oregon"}],
  "living": false,
  "bio": "She kept bees, a diary, and a lamp in the window for anyone out late.",
  "confidence": "high",
  "sources": [{"title": "Town census, Astoria", "url": ""}],
  "conflicts": ["Her diary says that she met Elias in May. His says June."]
}
```

Only `id` is needed. A name helps.

- `sex`: `"M"`, `"F"` or `"U"`. It is only used for words such as aunt and uncle.
- `birth`, `death`, `married`: plain words that hold a year with four numbers. `"3 March 1871"`, `"1871"`, `"about 1871"`, `"before 1871"` and `"after 1871"` all work. A death that is only `"after"` some year does not show that the person has died, so add `"living": false` if you know. Leave it empty if nobody knows. The tree then works out a likely place from the family around them, and does not claim to know the date.
- `birthPlace`, `deathPlace`: from small to large, with commas: `"Bergen, Norway"`. The journeys use them.
- `parents`: up to two ids. Children are worked out from this, so there is no list of children.
- `via`: how a child came to someone in `parents`, when it was not by birth: `{"hal-tarn-1890": "foster"}`. It can be `"step"`, `"foster"` or `"guardian"`. It is only kept when the child and that parent have both died. For the living, the tree says son, daughter, brother or sister. **Make your own** lists them in **The living**, and `scripts/import.mjs` names them, so the family can leave the link out. Adoption is not written here, and the page never announces it.
- `spouses`: it is enough to write it for one of the two. Two more things can stand beside `married` and `place`, and they are only kept when both people have died. `"ended": true` means that they were married and it ended before one of them died: a divorce, an annulment, or the family says that they parted. `"wed": true` means that they married, even with no date. `"wed": false` means that they did not. These come from the records, or from the family in **Make your own**. Leave them out when nobody knows. The page then says “husband or partner”.
- `familyFirst`: `true` when the family name comes first in `name`, as in `"Nguyễn Ngọc Mai"`.
- `living`: `true` shows a name and family links, and nothing else. `false` means that they have died. See **Living people** above for what happens when it is not there.
- `loved`: `true` for someone who died not long ago. It shows “Remembered with love” in place of the years.
- `bio`: an empty line starts a new paragraph. **Make your own** keeps up to 20,000 letters.
- `confidence`: `"high"`, `"medium"` or `"low"`. Less certain people have a fainter light.
- `sources`: `url` becomes a link if it starts with `http`.
- `conflicts`: sentences about where the records disagree.
- `order`: a number, for brothers and sisters whose birth order is known when their dates are not.

Links to people who are not in the file are ignored.

### What comes from a GEDCOM file

- When a file names two families for one child, the family that adopted the child comes first, then the birth parents, then step, foster and guardian homes. For someone who has died, the others are named in their story, as in `The records also name Rolf Eng as a step-parent.` For someone who may be living, nothing is said.
- Nicknames, married names and other spellings go in the story as `Also recorded as …`. For living people they are left out, and only used to recognise the name.
- Notes, stories beside an event or a marriage, military service, school, religion and cause of death go in only when you choose to use the notes. A note about a marriage goes in only when both people have died.
- A stillbirth in the year of the person’s own birth means that this person was the baby. A stillbirth with no date may be a child they lost, so they count as living, and **Make your own** asks.

## photos

```json
{
  "portraits": {"clara-hollowell-1874": "data:image/jpeg;base64,..."},
  "gallery": [
    {"id": "pier", "src": "data:image/jpeg;base64,...", "w": 1200, "h": 900, "caption": "The pier, 1893", "people": ["clara-hollowell-1874"], "kind": "family"}
  ]
}
```

Pictures are always whole `data:image/` addresses, so the page never has to fetch anything. `w` and `h` are the size in pixels. Portraits look best at 4 wide by 5 high. Use `"kind": "document"` for papers and letters, which the film leaves out.

## book

A list of pages. The title page and the last page are added for you if you do not write them.

| Name | What it is |
| --- | --- |
| `title` | The heading |
| `year` | A small line under the heading. Any words |
| `photo`, `photo2` | Gallery ids. With no photo, the page has a drawn plate |
| `caption` | Words under the photo, in place of the ones in the gallery |
| `quote`, `quote2` | Someone’s own words. Quote marks are added. The first one has a large first letter |
| `text` | The page itself. A new line starts a new paragraph |
| `after` | A smaller note under the text |
| `source` | Where the words come from, such as `"From Clara’s diary"` |
| `capsule` | `true` puts a button to the time capsule on the page |
| `kind` | `"title"` for your own first page, `"end"` for your own last page |

## story

The film. Leave it out, and the tree writes one from the records. `node scripts/film.mjs write tree.json` puts that one in your file as a start.

```json
{
  "chapters": [
    {
      "id": "pier",
      "year": 1893,
      "yearEnd": 1896,
      "title": "Two people on a pier",
      "lines": ["It was raining.", "He had a very small umbrella."],
      "focus": ["elias-fernsby-1871", "clara-hollowell-1874"],
      "shot": "pair",
      "photos": ["art-pier"],
      "quote": {"text": "I have wide shoulders.", "by": "Clara"},
      "mood": "quiet"
    }
  ]
}
```

- `shot`: where the camera looks. `"person"`, `"pair"`, `"family"`, `"roots"`, `"trunk"`, `"crown"`, `"overview"` or `"journey"`. A journey also needs `"journey": "its id"`.
- `mood`: the music. `"roots"`, `"journey"`, `"trunk"`, `"quiet"` or `"crown"`.
- `when`: words to show in place of the year.
- `focus`: the people this chapter is about.
- `kind`: how the tree behaves. One of `first`, `roots`, `gaps`, `journey`, `pair`, `words`, `children`, `lost`, `evening`, `person`, `two`, `pairs`, `name`, `crown`, `dark`, `close`, `space` or `ask`. It is worked out when you leave it out.
- `hold`: more seconds for a line, such as `{"0": 2}`.

Put chapters in the order of their years.

## journeys

Leave it out, and journeys are worked out from birthplaces when there are enough of them.

```json
{
  "places": {"stavanger": {"name": "Stavanger, Norway", "lat": 58.97, "lon": 5.73}, "astoria": {"name": "Astoria, Oregon", "lat": 46.19, "lon": -123.83}},
  "journeys": [{"id": "liv", "title": "Liv goes west", "year": 1919, "yearEnd": 1920, "who": ["liv-strandvold-1894"], "mode": "ship", "path": ["stavanger", "astoria"], "line": "She brought one trunk and a fiddle.", "certain": true, "sources": []}],
  "births": [{"id": "liv-strandvold-1894", "place": "Stavanger, Norway", "lat": 58.97, "lon": 5.73}]
}
```

`path` is a list of keys from `places`. Use `"certain": false` when the way is a guess.

## voice

Recordings of the film: `{"pier-0": ["data:audio/mp4;base64,...", 2.55]}`. The name is the chapter id, a dash, and the number of the line, counting from 0. A quote is `pier-q`. The number is the length in seconds. `node scripts/film.mjs voice` fills this in, as [make-it-yours.md](make-it-yours.md) shows.

## notes

Notes for the time capsule: `[{"id": "note-1", "from": "Willa", "text": "The kitchen smells of bread today.", "date": "24 December 2026"}]`. They are in the writers’ own words, so nothing is taken out of them. In a finished page they stand in `<script type="application/json" id="ui-added-people">`, beside the people whom visitors added, and `scripts/build.mjs` puts them there.

`gone`, beside `notes`, is a list of hashes of the ids of notes that were left out or removed: `["1f0x9k2ab3c"]`. A browser that still holds such a note then does not put it back. It says nothing about the note or who wrote it. The page writes this itself.

Added people and notes stay in the browser under `living-tree.added.v3.` and a hash of `config.id`. Pages of version 1.0.0 used `v2`. That one is still read, and never written.

## For websites that host the page

A site can add its own button to the last step of **Make your own**. Set this before the step opens:

```js
globalThis.livingTreeHost = {label: 'Save to our site', save: async raw => { /* raw is a tree.json, with living people already protected */ }};
```

`protect()` in `src/import/privacy.js` makes that file. Besides `raw` it tells what was done: `words` (ids whose story lost sentences about living people), `cut` (ids whose story was too long), `tidy` (ids whose story had an address or a private number taken out), `renamed` (`{old id: new id}`) and `titles` (which of `title`, `family` and `bookTitle` name someone living), `gift` (true when the first words may name someone living) and `named` (true when the family’s own words may still name them). `known` can hold more people than the tree, such as those who were left out. They are only used to recognise names, and to leave out photos with someone living in them. They are never written.

`raw.notes` holds the notes for the time capsule, when the family chose to keep them. Leave them out if your site shows trees to everyone. `raw.gone` lists the notes that were left out, as described under **notes**.

If `save` throws, the page shows the error's `message`. Without `livingTreeHost`, nothing changes.

### What the family adds

A site can also let relatives add a memory, a photo or a person while they look at the tree. They are small notes, laid over the tree and never written into it. Your site keeps them, and decides who may add. Set this before the app's script runs. It is read once, as the page starts:

```js
globalThis.livingTreeFramed = true;   // this page forgets everything when it closes, so do not ask for things it cannot keep
globalThis.livingTreeHost = {family: {
  notes: [{id, at, note}],            // at: when it came, in milliseconds
  canAdd: true,                       // this visitor may add. Without it the notes are only shown
  owner: false,                       // this visitor made the tree: they can take back or delete anything, and see what has no place
  name: '', hint: '',                 // the visitor's name if you know it, and the words over the box for a memory
  failed: false, adding: true,        // optional. failed: the notes did not load, so nothing can be added until the page is opened again. adding: false when nobody can add just now
  unread: [],                         // optional, for the owner: ids of notes your site could not open. They can be deleted, all in one go
  send: async (note, mediaIds, draft) => ({noteId, at}),   // rejects when it was not kept. The error's message is shown
  sendFile: async (blob, step) => mediaId,          // step(part): from 0 to 1
  get: async mediaId => blob,
  erase: async noteId => {},          // only used for the owner
  eraseMany: async noteIds => {},     // optional. Up to 100 at once. Without it, erase is called for each
  unsent: yes => {},                  // optional. true while something typed here is not added yet, so your site can ask before the page is left
  setName: name => {}
}};
```

`id`, `noteId` and `mediaId` are 1 to 64 letters, digits, `-` or `_`. `send` may also answer `{noteId, at, gone: true}` to an `undo`: there was no room to keep it, so the note it names was deleted instead. The tree needs a `config.id`, or nothing can be added. Leave out `sendFile` and `get` and there is no button for photos.

When the answer to a `send` is lost, the note may have been kept. `draft` is the same text for every try of one form. So when a `send` comes with a `draft` that you were not sure about, and the words are different now, take the first note away before you keep the new one. When a photo's file is not there any more, reject with an error whose `code` is `'media'`: the page sends the file again, once.

| note | besides `v: 1`, `tree` (the `config.id`), `kind` and `by` (up to 60 letters) |
| --- | --- |
| `memory` | `person` (an id), `called` (their name then, for the owner to read), `text` (up to 4000) |
| `photo` | `person`, `called`, `media`, `w` and `h` (up to 2000), `bytes` (up to 2 MB), `type` (always `image/jpeg`), `caption` (up to 600, or empty) |
| `person` | `id` (`added-` and 12 to 40 small letters or digits), `name` (up to 80, with a letter in it, and no number, email or web address), `sex` (`M`, `F` or `U`), `parents` (up to two ids), `partner` (an id or empty). At least one of them is there |
| `undo` | `note`: the id of the note it hides |

The page checks every note before it sends it, and again when it reads it (`src/family/note.js`, which needs no other file, so your site can ask the same `checkNote(note, tree)`). A note that is not exactly right is left out by itself, and the owner can delete it. Ask it before you hand the notes to a frame in a message: a note nested thousands deep would stop the whole message. Your site must still decide who may send and delete: the page can only ask.

- An `undo` hides a note on the page, for everyone but the owner. It is no lock: a note that you hand to the page can be read there with the browser’s tools. So leave out what was taken back for anyone but the owner, or let the owner delete it.
- Deleting the `undo` shows it again, and that is how the owner does it. An `undo` of an `undo` does nothing.
- `by` follows `config.shows` too: only the first name in a tree of first names, and nothing in a tree that shows no names of the living. `writer(by, shows)` in `note.js` does this.
- Memories and photos are only shown for someone who has died in the tree as it is now. Nobody can be recorded as having died this way.
- An added person counts as living. Their name follows `config.shows`. In a tree that shows no names of the living, people cannot be added.
- A place is found by id, then by `config.settled`, and never by a name. What has no place is listed for the owner only, as “No place on the tree now”. So keep the notes when the owner saves a changed tree with the same `config.id`.
- Photos are drawn again as a JPEG before they are sent, so nothing hidden in the file comes along.
- When `family` is there and `save` is not, there is no **Change this tree**.
- When `family` is there, the buttons to save a copy are gone, because a copy would not have the notes in it.

With `livingTreeFramed` and no `save`, the page does not offer **Add yourself**, not even at the end of the film, and letters for the time capsule can be read but not written.

People keep their `id` when a family uses **Change this tree**. When a family brings a newer GEDCOM file of the same family, the page looks for the same people by name, dates and close family (`src/import/same.js`). Someone whose name was put right is still found by a full birthday, or by the same partner and the same child. Those it is sure of keep their `id`. Everyone else gets one that was never used before. `scripts/import.mjs` starts a new tree each time, so do not match people by `id` across two files that it wrote.
