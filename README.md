# World Cup Final Trivia — Buzzer

A live trivia buzzer for watch-party game night: Argentina 🇦🇷 vs Spain 🇪🇸.
One host device controls question flow, and two team devices race to buzz in.

It's a Cloudflare Worker + Durable Object. The Durable Object is what makes
the buzzer fair — it's a single-threaded piece of server state, so whichever
team's "buzz" message physically arrives first wins, no ties, no arguing.

Team screens show the question and multiple-choice options as soon as the
host arms the buzzer, but never the correct answer — only the host sees that,
after the buzz, to judge the verbal answer.

You need a free Cloudflare account and Node installed on your computer. I can't
deploy this to your account for you — Cloudflare needs you to log in.

## Steps

1. Open a terminal in this `wc-buzzer` folder.
2. Install Wrangler (Cloudflare's CLI), if you don't have it:
   ```
   npm install -g wrangler
   ```
3. Log in to Cloudflare:
   ```
   wrangler login
   ```
   This opens a browser tab — approve access, then come back to the terminal.
4. Deploy:
   ```
   wrangler deploy
   ```
5. Wrangler prints a URL like `https://wc-final-trivia-buzzer.<your-subdomain>.workers.dev`.
   That already works — you can test it right now on your phone.

## Attaching your own domain (optional)

1. Make sure the domain is already added as a zone in your Cloudflare account
   (Websites tab in the dashboard).
2. Dashboard → Workers & Pages → click `wc-final-trivia-buzzer` → Settings →
   Domains & Routes → Add → Custom Domain.
3. Pick a subdomain, e.g. `trivia.yourdomain.com`. Cloudflare handles DNS and
   the SSL cert automatically — usually live within a minute.

## On game day

Share three links (or just the base `/` page, which has buttons to all three):

- `/host` — keep this one, you control question flow and score
- `/team1` — send to whoever's on Team Argentina
- `/team2` — send to whoever's on Team Spain

On the host page, tap **Start First Question**, then read the trivia question
out loud. Both team buzzers arm at the same moment. Whoever's device sends the
buzz first gets flagged as the winner on all three screens — you confirm
Correct/Wrong and it moves on automatically.

If you want to test solo first: open `/host` in one browser tab and `/team1` +
`/team2` in two others (or on two different phones) before Sunday.

## One important limitation

There's only one game room, globally — not one per session. Anyone who opens
your deployed URL's `/host` page controls the same live game as you, and
anyone who opens `/team1` or `/team2` buzzes into the same room as your real
players. The link itself is the only thing keeping the game private, so only
share it with your host and two teams.
