# Flip 7 scorekeeper

Keeps score for the card game Flip 7: https://farkasjoseph.github.io/flip7/

Tap the cards each player has in front of them and it works out the points, including x2, the +2 to +10
cards and the 15-point Flip 7 bonus. The game ends after the round in which someone reaches 200.

To put it on an Android home screen, open the link in Chrome, then menu > Add to Home screen. It works
offline after the first visit. Scores are stored only on the phone.

## Working on it

There is no build step. Serve the folder with `python -m http.server` and open http://localhost:8000.
`score.js` holds the scoring rules, and `node --test` checks them. Pushing to `main` publishes the site.
The installed app shows a new version the second time it is opened.

A fan-made tool, not affiliated with The Op Games. Fonts are Bungee and Barlow, under the Open Font License.
