# Contributing to ScrollGuard

Thank you for helping make social media more intentional.

## Project direction
- **Prajwal Reddy ([@prajwalreddy77](https://github.com/prajwalreddy77))** — project initiator and maintainer; defined the problem, requirements, privacy constraints, supported platforms and product direction.
- AI-assisted implementation and verification; the commit history and project documentation preserve that distinction.

## Make a contribution
1. Fork the repository, clone your fork, and branch from main.
2. Implement one focused change and update its tests or documentation.
3. Run `npm test` and `npm run check`. If modifying content scripts, run the Chromium fixture tests and the manual checklist in docs/TESTING.md.
4. Commit with a descriptive message and open a pull request describing the problem, approach, and testing.
5. Avoid adding broad host permissions, sending private content to external services, or collecting unnecessary user data.

## Report a problem
Use GitHub Issues: include browser/version, platform, expected behavior, observed behavior, and steps to reproduce. Do not include private messages, account credentials, personal data, or screenshots containing them.