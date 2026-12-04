# Bar Mitzvah website + RSVP

A private event site for Benjamin Jacob's bar mitzvah (March 13, 2027), styled to match the invitation suite, shared with invited guests: event details, a hotel room-block link, an FAQ, and an RSVP form
that collects head-counts (adults / teens / children), which events each guest is attending, and **dietary needs and
allergies for each guest**.

**Live URL (once GitHub Pages is on):** `https://bensbarmitzvah.com/`

## Files

| File | What it is |
|---|---|
| `config.js` | **The only file you normally edit.** Names, dates, venues, hotel link, contact, RSVP destination. |
| `index.html`, `styles.css`, `app.js` | The site itself. |
| `backend/rsvp-google-apps-script.js` | Saves RSVPs to a Google Sheet (free, no server needed). |
| `tools/make_qr.py` | Makes the invitation QR code. |
| `assets/` | The BEN logo and the galaxy artwork, cropped from the invitation suite. |

## Setup checklist

### 1. Fill in the details
The invitation details and the contact email are already in `config.js`. Still to fill in: the Hebrew name
(`hebrewName`), an optional contact phone, and the hotel.

### 2. Add the hotel link
Paste the group-rate booking URL into `hotel.bookingUrl`, and fill in `groupCode`, `rate` and `cutoff`. Until a URL is
there, the site shows "Booking link coming soon".

### 3. Connect RSVPs to a Google Sheet (about 5 minutes)
**Already done:** RSVPs go to the "Ben's Bar Mitzvah RSVPs" Google Sheet, and `rsvpEndpoint` is set. These steps are
only needed to rebuild it.

1. Create a new Google Sheet (for example "Bar Mitzvah RSVPs").
2. **Extensions → Apps Script.** Delete the sample code and paste in all of `backend/rsvp-google-apps-script.js`.
   Optionally, set `NOTIFY_EMAIL` to get an email for every RSVP.
3. Pick `setup` in the function dropdown, then click **Run**. Approve the permissions prompt. This creates the
   **RSVPs**, **Guests** and **Summary** tabs.
4. **Deploy → New deployment → ⚙ → Web app.** Execute as: **Me**. Who has access: **Anyone**. Click Deploy and copy
   the **Web app URL**.
5. Paste that URL into `rsvpEndpoint` in `config.js`.

What you get:
- **Summary**: total attending, split into adults, teens and children, plus declines, hotel count, and a count for
  each dietary need.
- **Guests**: one row per person, with their dietary needs and allergies. Hand this tab to the caterer.
- **RSVPs**: one row per household. If a guest submits again with the same email, it **replaces** their earlier
  answer.

> If you change the script later, use **Deploy → Manage deployments → Edit → New version**. This keeps the same URL.

### 4. GitHub Pages and the domain
- In the repo, go to **Settings → Pages**, choose **Deploy from a branch**, pick **`main` / root**, and set the custom
  domain to `bensbarmitzvah.com`. The `CNAME` file in this repo holds the domain too.
- The domain's DNS at Porkbun has four A records for `@` (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`,
  `185.199.111.153`) and a CNAME record for `www` pointing to `kwill93.github.io`.
- Once the certificate is issued, turn on **Enforce HTTPS**.

### 5. Make the RSVP link and QR code
```bash
pip install "qrcode[pil]"
python3 tools/make_qr.py https://bensbarmitzvah.com/ YOURCODE
```
The QR opens the site straight at the RSVP form. The site no longer has a passcode, so the code argument is ignored
by the site; pass the same one used for the printed invitations to reproduce those codes exactly. The script writes
print-ready files to `print/`: vector SVG and PDF, plus 1200-dpi PNG, in cyan on black (matching the invitation) and
black on white.

For the printer: print it at least 0.9 in (23 mm) wide and keep the black margin around the code. **Before the full
run, scan a printed proof with an iPhone and an Android phone.** Once invitations are printed, the site address can't
change, or every printed code stops working.

When you send the link by text or email, put the tappable link first: guests can't scan a code on their own screen.

`.gitignore` keeps the generated `print/` and `share/` files out of the repo.

## About privacy
- There is **no passcode**: anyone with the link can see the site. The address is only shared on the invitations and
  in messages to guests, and the page is marked `noindex` (plus `robots.txt`), so search engines won't list it.
- Don't put anything truly sensitive on the page, such as a home address meant for only a few people.
- RSVP answers, including allergies, go **only** to your Google Sheet. They are never stored on the website.
