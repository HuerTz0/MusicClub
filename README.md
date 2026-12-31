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

- **Application restrictions → Websites**: list every address that shows the
  calendar:
  - `https://huertz0.github.io/*` for the live site at `/MusicClub/`
  - `http://127.0.0.1:8000/*` for local work
  - `https://musicclubucla.com/*` and `https://www.musicclubucla.com/*` after
    the domain is set up
- **API restrictions**: allow only the Google Calendar API.

If a request fails, the page shows a short message instead of the events. Check
that the address in the key matches the site address and that the calendar is
public.

Events on the calendar page come from Google. Change them in Google Calendar,
not in this repo.

## Live site (GitHub Pages)

- Address: <https://huertz0.github.io/MusicClub/>
- Host: GitHub Pages, from this public repo
- Source: branch `master`, folder `/ (root)`
- HTTPS: enforced

Every push to `master` updates the live site in about one minute. You can edit
from any browser or phone: open the repo on GitHub, change a file, and click
**Commit changes**. After a change to `calendar.js` or the API key, open the
Event Calendar page and check that the events show.

## Add a custom domain later

1. In the repo: **Settings → Pages → Custom domain**, type `musicclubucla.com`
   and click **Save**.
2. At the domain seller's DNS settings, add four `A` records for the root domain
   (`@`): `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and
   `185.199.111.153`. Add one `CNAME` record for `www` with the value
   `huertz0.github.io`.
3. Wait for the DNS records to spread, then in **Settings → Pages** tick
   **Enforce HTTPS**.
4. In Google Cloud, add `https://musicclubucla.com/*` and
   `https://www.musicclubucla.com/*` to the API key's website list.

After the domain works, GitHub Pages redirects the `huertz0.github.io/MusicClub/`
address to it.

## Publish the site somewhere else

Any static host can serve the folder: the six pages, `styles.css`, `club-info.js`,
`calendar.js`, `faq.js`, `header.js`, `slide.js` and `images/`. Add the new
address to the API key's website list in Google Cloud.

The key is in `calendar.js` in plain text, so anyone who reads the repo or the live
site can see it. The website and API restrictions in Google Cloud are what keep
the key safe. A free GitHub Pages site needs a public repo; a private repo needs
a paid GitHub plan.

## Notes

- The branch is `master`.
- There are no tests. Check a change by loading the page.
- `images/logo.webp`, `images/live-5.jpg` and `images/live-6.jpg` are not used by
  any page.
