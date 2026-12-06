# Research: what real posts look like

Before writing any code, I searched Bluesky and X by hand (5–6 December 2026) to see
what the tool would actually find. Names of real people are left out on purpose.

## Bluesky

### "new baby" (plain text) and #newbaby
- The plain text search "new baby" returned 20+ posts that were not about a baby being born:
  mostly ads, and people calling their new pets (e.g. a new cat) their "new baby".
- With **#newbaby**, the first 3–4 results were ads for baby products.
- The first real birth announcement came from a **law firm's account congratulating one of
  its employees** on the birth of his son.
  - It is a real life event, but the author is a business, not the person living it.
  - A simple "is this about a new baby?" check would wrongly accept it.

### #buyingahouse
- Almost all results were real estate agents showing properties.
- After about 20 posts I found one that looked personal (a personal-sounding account name).
  On a closer look it was also marketing: "check out our full guide", a buff.ly tracking
  link, and hashtags like #RealEstateTips and #PropertyTips. It was also over a year old.
- I found no real home buyer sharing their own news in that search.

### #losingaparent and "losing a parent"
- The hashtag gave many more real posts from people sharing their own loss.
- The plain text "losing a parent" also returned:
  - condolence messages to someone else who lost a parent
  - opinions about losing a parent from people who had not experienced it themselves

## X

- For the same hashtags, X returned more relevant posts than Bluesky.
- It also returned accounts that appear to post AI-generated content using these hashtags.

## What this means for the tool

1. **Finding posts is easy. Deciding which ones are worth a message is the hard part.**
   The tool needs a qualification step between search and reply.
2. **Life events behave differently.**
   - Commercial events (#newbaby, #buyingahouse) are dominated by businesses selling into
     that market.
   - Emotional events (#losingaparent) are used mostly by the people themselves.
   - The most sensitive topic has the most real posts, so it needs special handling.
3. **"Is it about a new baby?" is not enough.** The categories I actually saw:

   | Category | Example seen |
   |---|---|
   | Own life event | real #losingaparent posts |
   | Someone else's life event | law firm about its employee, condolence messages |
   | Ad or business | baby products, real estate listings |
   | Disguised marketing | personal-sounding account sharing a guide with a tracking link |
   | Opinion without experience | posts about losing a parent from people who haven't |
   | Not literal | "new baby" meaning a new pet |
   | Automated / AI content | accounts on X posting AI content with these hashtags |

4. **Cheap signals catch a lot before any AI is used:** link shorteners (buff.ly),
   many marketing hashtags, business-like account names, old posts.
5. **Account signals matter on X:** a bot's text can look human, so account age and
   posting frequency help.
6. **Hashtags aren't how people talk.** Real people write "we finally got the keys!",
   not #buyingahouse. The tool should suggest everyday phrases as well as hashtags.

The example posts above become test cases for the filter.