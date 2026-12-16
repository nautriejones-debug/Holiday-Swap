---
name: ship
description: Ship a finished The Season Swap change - confirm checks pass, commit on a feature branch, push, and open a pull request with a plain-English summary and a checklist of manual Supabase/Vercel steps. Use when the user says ship, push, commit, open a PR, or "put it live".
---

# Ship a change

## 1. Preconditions

- `check-app` has passed for this change (lint + build), in this session.
- The `reviewer` agent has reviewed it and every "must fix" item is fixed.
- If either is missing, do it first.

## 2. Branch

This repo's default branch is `claude/holiday-decor-marketplace-tygd3b` (there is no `main`), and
Vercel publishes it to the live site. Never commit straight to it: create `feature/<short-name>`
from it, push that, and open the PR against the default branch. Vercel builds a preview link for
the PR so the owner can try it first. Check the default with
`gh api repos/nautriejones-debug/Holiday-Swap --jq .default_branch`.

## 3. Commit

- `git status` and `git diff` first; make sure no `.env*` file (other than `.env.example`),
  screenshots or scratch scripts are staged.
- Small, focused commits. Message: one plain-English summary line saying what members can now
  do ("Let members post a listing with photos"), a blank line, then a short why.

## 4. Push

`git push -u origin <branch>`. On a network error, retry up to 4 times waiting 2s, 4s, 8s, 16s.

## 5. Pull request

Use the REST API (`gh pr create` needs GraphQL, which is blocked here):
`gh api repos/nautriejones-debug/Holiday-Swap/pulls -f title=... -f head=<branch> -f base=<default branch> -f body=...`.
Body sections:

```markdown
## What's new
<1-3 bullets in plain English, from a member's point of view>

## Before this goes live, you need to
- [ ] Supabase > SQL Editor > New query: paste `supabase/NN_name.sql`, click Run
- [ ] Vercel > Project > Settings > Environment Variables: add `...` (only if needed)
(or "Nothing. Merge and it deploys.")

## How it was checked
<lint/build result, screenshots taken, what couldn't be tested and why>
```

## 6. Tell the user

Give the PR link and repeat the manual steps in chat, in order. Vercel deploys the default
branch automatically once the PR is merged.
