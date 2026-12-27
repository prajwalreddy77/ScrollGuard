# ScrollGuard verification checklist

## Automated local checks

- `npm test`: exact platform host matching, case/phrase/whole-word rules, preferred and education modes, protected routes, Reels counts, time accounting, statistics, category filtering and settings validation.
- `npm run check`: validate manifest referenced files and JS syntax.
- `npm run test:browser`: unpacked extension via Playwright Chromium on synthetic site fixtures. Install Chromium first using `npx playwright install chromium`. This covers real DOM filtering, preferred marking, temporary reveals, dynamic posts, blocked routes, protected routes, time limits, options page, popup. It is not a proof that all live site layouts are identical.

## Live manual checks after loading unpacked

1. In Chrome, Edge, and Brave, open the extension popup and dashboard, confirm 3 platforms and no errors.
2. YouTube: test home, Shorts, search, subscriptions and a watch page. Exercise both home and related-video toggles and autoplay. Set a blocked word found in a feed title; add a preferred phrase; toggle allowed-only. Reveal a blocked card and wait for it to re-filter.
3. Instagram: test home, Reels and Explore; limit by count; check messages and profile access after turning on filters. Reels may have alternative markup, so report a missed card with a redacted selector example.
4. Facebook: test home and Reels, English suggested labels, groups and messages. Check that no private text is captured.
5. Scroll continuously, with a low threshold or repetitions, then wait for cooldown and continue. Use 1 minute daily limit for a quick limit check. Strict mode should not permit a daily-cap override.
6. Check time advances in a foreground active tab only, switch tabs and minimize. Check day rollover and reopen browser.
7. Check purpose choices, session timeout, temporary pause/resume, dark/light theme, export and re-import preferences, and reset statistics after confirmation.

Do not use real account messages or private data in bug reports. Record browser version, website, visible route type and reproducible steps.
