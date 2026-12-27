# ScrollGuard — Intentional Social Media

**Maintainer:** [@prajwalreddy77](https://github.com/prajwalreddy77) · AI-assisted development · MIT-licensed open-source project.

**Less scroll. More intention.** A local-first, Manifest V3 browser extension for controlling distracting feeds on YouTube, Instagram and Facebook. Built with HTML, CSS and vanilla JavaScript; no account, backend or paid API.

## What it does

| Feature | Behavior |
|---|---|
| Keyword filters | Case-insensitive phrases, optional whole-word matching, custom blocked lists, blur/hide/block notices and temporary reveals. |
| Preferred topics | Highlight matching content; Allowed Content Only, educational and Focus modes hide nonmatching detected feed cards. Compatible YouTube grids can visually prioritize them. |
| Platform controls | YouTube Shorts, homepage, related videos, autoplay toggle; Instagram Reels block/count limit and Explore; Facebook Reels and suggested-post detection. |
| Intentional browsing | Optional purpose prompt and adjustable purpose-based session limits; learning and research use preferred topics. |
| Scrolling breaks | Foreground time, continuous scrolling signals, repetition threshold, daily per-site limits, cooldown and explicit continue prompts. |
| Analytics | Per-site time, detected views, blocked items, avoided short-form items, preferred views, 7-day trends, estimated savings and focus streak. |
| Local classifier | Optional lightweight on-device Naive Bayes text classifier. Choose allowed categories; low-confidence classifications do not block a card. No external AI service. |
| Customization | Balanced, Strict and Focus modes, site-specific settings, dark/light/system themes, temporary pause, settings JSON import/export. |

**No platform recommendation algorithm is changed.** ScrollGuard works locally on visible feed elements, not the service's ranking system.

## Install (Chrome, Edge or Brave)

The extension is provided as source; it is **not yet listed on the Chrome Web Store**.

1. Download this repository as a ZIP (GitHub **Code → Download ZIP**) or extract the separately packaged install ZIP.
2. Extract the downloaded file into a folder you can keep, such as Documents/ScrollGuard. For repository downloads, the extension folder is `extension/`. The install ZIP has `manifest.json` at its root.
3. Open the correct extension management page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
4. Turn on **Developer mode**, choose **Load unpacked**, and select the folder directly containing `manifest.json`.
5. Pin ScrollGuard using the browser's Extensions menu. Open its popup, choose Dashboard, and configure your preferences. Refresh any already-open supported pages.
6. To update a manually loaded copy, replace the source with the new version, click Reload on the extension management page and refresh supported tabs. To uninstall, choose Remove.

For official installation guidance see [Chrome's extension tutorial](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world).

## First five minutes

Open the extension dashboard:

- **Content filters**: type one blocked or preferred phrase per line. Leave whole-word matching on if you want `AI` not to match `chair`. Pick Blur, compact Hide, Block, or Hide completely (no placeholder). Use Allowed Content Only with Hide completely for a clean feed. Focus mode automatically hides blocked and non-preferred detected cards without placeholders, regardless of appearance. Preferred Shorts and Reels in Focus optionally overrides whole-viewer blocks on YouTube/Instagram, checks detectable captions and skips at most six consecutive nonmatching videos, then stops and offers a deliberate next batch. Turn off Automatically skip unmatched Shorts/Reels in Content filters to keep filtering but advance manually. Reel count limits still apply. A YouTube home-page discovery shortcut offers searches for preferred topics when the existing feed is sparse. This uses the existing loaded viewer, not platform recommendations; viewer selectors and matching are best-effort. Switch off Protection or change appearance to restore hidden cards. Only detected content from the existing platform feed is filtered. Click Save changes.
- **Platforms**: configure individual limits and Shorts/Reels/feed controls. A limit of zero means unlimited. The preset YouTube limit is 90 minutes, Instagram and Facebook 60 minutes; customize these.
- **Browsing habits**: enable intentional prompts, set cooldown and continuous/repetitive thresholds, select Balanced/Strict/Focus, and customize purpose session durations. Strict mode prevents a daily-cap override, except intentionally changing the settings.
- **Overview**: see aggregate counts for the device and browser profile. Click the popup to pause or resume protection.
- **Preferences & privacy**: change theme or export/import settings. Reset statistics only if you wish to delete local history.

Scope: YouTube direct video viewing, deliberate search/subscriptions, Instagram messages/profiles, Facebook Messenger/groups and similar purposeful routes are preserved. The timer can still count foreground use while protection is active; daily and scrolling interventions apply to distracting feeds rather than interrupting protected routes. Intentional sessions are local to a tab and expire after 30 minutes away. The daily limits reset using local calendar dates. Temporary pause disables both protection and counting, so it is not an anti-tamper parental-control tool. Continue intentionally permits five more minutes after a cooldown in Balanced/Focus mode; Strict keeps the daily-feed lock until the next day (or a deliberate settings change).

## Implementation

```text
extension/
  manifest.json          # MV3 permissions and supported hosts
  core.js                # pure policy, matchers, date/time and statistics
  classifier.js          # local optional text classifier
  background.js          # serial storage / foreground time accounting
  content.js / content.css # dynamic DOM filtering, prompts and scroll signals
  platforms/
    youtube.js
    instagram.js
    facebook.js
  ui/
    popup.html / popup.js / popup.css
    dashboard.html / dashboard.js / dashboard.css
    common.css
  icons/
docs/
  PRIVACY.md
  STORE-LISTING.md
  TESTING.md
tests/
  core.test.cjs
  browser.cjs
scripts/check.cjs
```

Content scripts are limited to the three site domains, use mutation batches and intersection/dwell detection, and ignore protected messaging or profile routes. The worker stores aggregate numeric statistics and preferences with Chrome Storage. Usage is measured from foreground, active browser tabs via periodic heartbeats; long gaps/closed tabs are not billed. The tiny classifier uses a deliberately small built-in vocabulary and is approximate. It never transmits content.

## Fork and contribute

Read the [contribution guide](CONTRIBUTING.md) for the maintainer credits, privacy expectations and review checklist.

1. On GitHub, click **Fork** to create your own copy.
2. Clone your fork: `git clone https://github.com/YOUR_USERNAME/scrollguard.git`.
3. Enter the repository: `cd scrollguard`.
4. Run `npm test` and `npm run check` (Node 20+; pure tests require no third-party packages).
5. For Chromium fixture integration tests run `npm install`, `npx playwright install chromium`, then `npm run test:browser`. You may specify `CHROMIUM_PATH` for an installed Chromium executable. Tests use synthetic site markup, not a personal social account.
6. Load the extension unpacked, check actual sites, then create a branch: `git switch -c feature/your-change`. After changes, commit and push: `git add . && git commit -m "Describe change" && git push -u origin feature/your-change`.
7. Open a pull request from your fork. Explain the change, tests, and any selectors or privacy implications.

See [testing checklist](docs/TESTING.md), [privacy policy](docs/PRIVACY.md) and [Store listing preparation](docs/STORE-LISTING.md).

## Limitations

Social sites regularly change markup, use different account experiments and languages, and load content dynamically. A feed item is counted only if the corresponding DOM is detected; a hidden shelf is not assumed to contain any specific number of videos. The Facebook suggested-post detector and YouTube autoplay label detection are best-effort for English UI. Analytics are approximate observations rather than an exact platform history, and a page reload may count an item again. The extension does not read private messages, control native mobile apps or claim to eliminate every distracting element. Estimated time saved is **15 seconds × detected blocked items**, a heuristic, not a measurement. The local classifier has a small training vocabulary and should not be treated as an authoritative AI judgment.

## License

MIT. See [LICENSE](LICENSE).
