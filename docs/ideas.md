# Ideas

Features to add to the site later. Each idea says what it is, why, how it could be built, and
what is still to decide. When one is built, move it to "Done" with a link to its PR.

## To do

### Live visitors

**What:** a row of round avatars at the top right of every page, one for each person on the
site right now, with "+N" when there are more than three. Each avatar has a small country flag.
A hover opens a card with a line per visitor, for example "Porto, Portugal · from google.com ·
reading /scrapbook · 3 min".

**Seen on:** [matthewtrent.me](https://matthewtrent.me/), top right. Its avatars are the logos
of the sites the visitors came from (Google, Sogou), or a generated face (DiceBear
"notionists") when there is none, each with a flag. It also has live cursors (a "Live Cursors"
setting in its menu): other visitors show as small flags that move.

**How:** on top of the visit counter (`serverless/visitors`, a Cloudflare Worker with a
Durable Object).

1. **Worker:** a `/live` WebSocket, held by a new Durable Object.
   - Each connection keeps a little about its visitor: city and country (from Cloudflare's
     `request.cf`, as the counter does), the site they came from (the host of
     `document.referrer`, sent by the browser), the page they are on, phone or desktop, and a
     random seed for the avatar.
   - On every arrival or departure, it sends the new list to everyone.
   - It keeps no IP address and nothing after a visitor leaves, as the counter does.
   - It uses Cloudflare's hibernation for WebSockets, so connections that send nothing cost
     almost nothing.
   - It skips bots and automated browsers.
2. **Client:** `src/lib/presence.ts`, started from `BaseLayout` beside `visit()`. It reconnects
   with a delay that grows after each failed try, and disconnects when the tab is hidden for a
   while.
3. **Component:** the avatars at the top right, with the hover card.
4. **Later:** live cursors on the same socket, a few updates a second.

**To decide:**
- Avatar style: the logo of the site they came from, a hashvatar (to match the logo), or
  DiceBear.
- Show other visitors' city, or only their country.
- Whether my own browser (`?me`) shows in the list.
- Whether it conflicts with the moodboard PR (#1), which changes the homepage too.

## Done

Nothing yet.
