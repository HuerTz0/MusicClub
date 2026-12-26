# Music Club at UCLA — website

The club website is plain HTML, CSS and JavaScript. There is no build step and no
server code. Any static host can serve it.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home page: about, meetings, upcoming events, members' music, join |
| `faq.html` | Questions and answers, with answers that slide open |
| `event-calendar.html` | Month calendar read from the club Google Calendar |
| `band-night.html` | Band Night details and photos |
| `contact.html` | Ways to reach the club |
| `code-of-conduct.html` | Club rules |

## Files

| File | What it does |
| --- | --- |
| `styles.css` | All the styling, including the phone layout |
| `club-info.js` | The club details: meeting day, time, room, Band Night date and place |
| `calendar.js` | Reads events from the Google Calendar API and draws the calendar |
| `slide.js` | The one drop-down animation: the FAQ answers and the top bar both use it |
| `faq.js` | Makes the FAQ answers open and close with `slide.js` |
| `header.js` | Adds the button that closes the top bar, and the Menu button that brings it back |
| `images/` | Photos used on the pages |

## Look at the site on your computer

Open a terminal in this folder and run:

```
python3 -m http.server 8000
```

Then open `http://127.0.0.1:8000/index.html`.

The calendar needs a web address. If you open `index.html` by double-clicking it,
the calendar stays empty.

## Change the club details

Edit the values at the top of `club-info.js`:

- meeting day and plural form, start and end time, room
- Band Night date, start and end time, room

The home page, FAQ, contact page, calendar page and Band Night page fill in those
values when they load. The same words are also written in the HTML, so the pages
still read well if scripts are blocked. When you change a value, also update the
matching plain text in the pages so both stay the same.

## How the calendar works

The calendar asks the Google Calendar API for events two years either side of
today, then draws them. To make it work:

1. The club calendar must be public. In Google Calendar, open the calendar
   settings, then "Access permissions", tick "Make available to public" and pick
   "See all event details".
2. The site needs an API key from Google Cloud, with the Google Calendar API
   turned on.
3. Put the key in `calendar.js`, in the `GOOGLE_API_KEY` line near the top.

The key sits in a file that the browser downloads, so anyone can read it. Protect
it in Google Cloud with two restrictions:

- **Application restrictions → Websites**: add your site address, for example
  `https://yourname.com/*`, and `http://127.0.0.1:8000/*` for local work.
- **API restrictions**: allow only the Google Calendar API.

If a request fails, the page shows a short message instead of the events. Check
that the address in the key matches the site address and that the calendar is
public.

Events on the calendar page come from Google. Change them in Google Calendar,
not in this repo.

## Published site

- Address: <https://musicclub-5hni2o.freebuff.site>
- Host: Freebuff Sites (Cloudflare)
- Site ID: `6800305f-9b37-47f7-bcb5-d0f4ab4edac2`

The site belongs to the Freebuff account that first published it. To update it,
open this folder in Freebuff, deploy again, and choose the production
environment. A push to GitHub on its own does not change the live site; someone
must run a deploy.

## Edit and publish from any device (Render)

Render builds a site from this GitHub repo and deploys it again on every push to
`master`. Make edits in the GitHub web editor from any browser or phone, and the
site updates by itself.

1. Make a free account at <https://render.com> and connect GitHub.
2. Click **New → Static Site**, pick `HuerTz0/MusicClub`, and allow access to the
   private repo.
3. Branch `master`, **Root Directory** empty, **Build Command** empty,
   **Publish Directory** `.`. Click **Deploy Static Site**.
4. Open the `onrender.com` address when the deploy finishes.
5. **Settings → Custom Domains → + Add Custom Domain**: `musicclubucla.com`.
   Render adds `www` too and redirects it to the root domain.
6. At the DNS provider: remove `AAAA` records, add an `A` record for the root
   domain to `216.24.57.1`, and a `CNAME` record for `www` to the site's
   `onrender.com` address. Then click **Verify** in Render.
7. In Google Cloud, add the new addresses to the API key's website list:
   `https://musicclubucla.com/*`, `https://www.musicclubucla.com/*` and
   `https://<site>.onrender.com/*`.

## Publish the site somewhere else

Upload the whole folder to any static host: the six pages, `styles.css`,
`club-info.js`, `calendar.js`, `faq.js`, `header.js`, `slide.js` and `images/`.
Then add the site address to the key restrictions in Google Cloud.

GitHub Pages also works. The published copy needs `calendar.js` with the key in
it, which means the key becomes public with the repo. If you want the repo to stay
free of the key, publish with a GitHub Actions workflow that writes the key from a
repository secret while it publishes.

## Notes

- The branch is `master`.
- There are no tests. Check a change by loading the page.
- `images/logo.webp`, `images/live-5.jpg` and `images/live-6.jpg` are not used by
  any page.
