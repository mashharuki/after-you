# Evidence: the Agent Toolkit `aws-amplify` skill

This page shows that the `aws-amplify` skill was installed with the Agent Toolkit for AWS and used to run and deploy After You. The logs are excerpts: some lines are left out, long lines and the local backend's JSON output are shortened, and the account number and home folder name are removed. Times are Japan time (UTC+9).

## Installed

`list-installed-skills` lists only the skills that `aws agent-toolkit` itself installed. Checked on 2027-01-01 with AWS CLI 2.44.7:

```text
$ aws agent-toolkit list-installed-skills --agent claude-code --query "skills[?name=='aws-amplify']"
[
    {
        "agent": "Claude Code",
        "name": "aws-amplify",
        "path": "~/.claude/skills/aws-amplify/SKILL.md"
    }
]
```

The installed copy is version `v3` (`.aws-skill-metadata`). Its folder is dated 2026-12-23.

## Used

From the Claude Code session log of this repository:

| Time             | What happened                                                                                   |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| 2026-12-31 20:17 | Claude Code read the skill's references to draw the architecture diagram                        |
| 2027-01-01 10:16 | Claude Code loaded the skill: `Skill {"skill": "aws-amplify"}` → `Launching skill: aws-amplify` |
| 2027-01-01 10:24 | It read the skill's pages on the local stack and started the official backend on this machine   |
| 2027-01-01 11:39 | It deployed to `preview`, after the owner of the app said yes                                   |
| 2027-01-01 12:00 | It deployed the fixes found on the first preview                                                |

### The skill being loaded

This command prints every time Claude Code loaded the skill in that session, straight from its log. `<project>` and `<session>` stand for the log's folder and file name. The time in the output is UTC, so it is 10:16 in Japan.

```text
$ grep -h '"name":"Skill"' ~/.claude/projects/<project>/<session>.jsonl | jq -r 'select(.timestamp) | .timestamp as $t | .message.content[]? | select(.name=="Skill" and .input.skill=="aws-amplify") | "\($t)  Skill  \(.input.skill)"'
2027-01-01T01:16:22.554Z  Skill  aws-amplify
```

### The local backend

```text
$ aws amplifygen3 local run --db-port 55433
Verified the local backend image 1.2.1
Applied 3 pending migrations
```

### The first deployment

```text
$ aws amplifygen3 deploy -e preview --region ap-northeast-1 --yes
→ App "after-you" not found in account <account>; creating it...
  ✓ Migrations applied in 24s (3 applied)
  ✓ Built in 25s
  ✓ Deployed in 10s
  ✓ Deployment succeeded! (1m 03s)
DeploymentID 40lmodjf9c created in Environment preview!
✓ Backend READY on branch source-upload: 3 migrations applied (newest 20261231000001_offers); /health answers 200 after 1s
```

### The second deployment

```text
$ aws amplifygen3 deploy -e preview --region ap-northeast-1
  ✓ Migrations applied in 22s (0 applied, 3 skipped)
  ✓ Deployment succeeded! (55s)
DeploymentID kykvutabe9 created in Environment preview!
```

## What the skill changed

- **`AMPLIFY_APP_URL`**: our README told people to set it by hand. The skill says that Amplify sets it in production, and that a variable with the same name makes every deployment fail. We corrected the README (`b9eddfd`).
- **Preview first**: the skill deploys to `preview` by default and asks for the owner's yes before production. Running our screen tests against that preview revealed two problems that never showed up locally: Japanese visitors were sent to the English page (`7549aee`), and "Back" was ignored while an answer was on its way (`8f88dbf`).
- **Sign-in on the local stack**: the skill explains that the client keeps the session in a cookie when the page and the backend share a host name, and in `localStorage` when they do not, as in a deployed app. We tested the deployed arrangement locally before deploying.
