# smtp-relay

<img src="docs/src/assets/smtp-relay-mark.svg" alt="smtp-relay logo" width="96" />

![CI](https://github.com/loopingz/smtp-relay/workflows/CI/badge.svg)

[![codecov](https://codecov.io/gh/loopingz/smtp-relay/branch/main/graph/badge.svg?token=8BR86VbkKf)](https://codecov.io/gh/loopingz/smtp-relay)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=loopingz_smtp-relay&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=loopingz_smtp-relay)
![CodeQL](https://github.com/loopingz/smtp-relay/workflows/CodeQL/badge.svg)

<!-- ALL-CONTRIBUTORS-BADGE:START - Do not remove or modify this section -->

[![All Contributors](https://img.shields.io/badge/all_contributors-1-orange.svg?style=flat-square)](#contributors-)

<!-- ALL-CONTRIBUTORS-BADGE:END -->

> This project replaces a previous project: `aws-smtp-relay`.

The goal is to have a dynamic SMTP server that can either be:
- Used to run a debug SMTP locally that just stores received email in a folder.
- Used to relay SMTP protocol to an SES API call (original goal of `aws-smtp-relay`).
- Used to simulate some Incoming capabilities of AWS SES, like `mail2s3` or `mail2sqs`, and similar `mail2gcpstorage` and `mail2gcppubsub`.

### What is smtp-relay? (1 min 22 s)

[![What is smtp-relay: watch the video on YouTube](https://img.youtube.com/vi/SvAvkW9fNxY/maxresdefault.jpg)](https://youtu.be/SvAvkW9fNxY)

<sub>The narration is an AI-generated voice.</sub>

## Quick start

Run a debug SMTP server that stores every received email in `./emails`:

```bash
docker run -p 10025:10025 -v `pwd`/emails:/smtp-relay/received_emails loopingz/smtp-relay:latest configs/fake-smtp-docker.jsonc
```

Then point your application at `localhost:10025`. The server listens on `localhost` only unless the configuration sets `bind`: a configuration run in a container needs `"bind": "0.0.0.0"` to be reachable through the published port, as [configs/fake-smtp-docker.jsonc](configs/fake-smtp-docker.jsonc) does.

## Documentation

The full documentation is at **https://smtp-relay.loopingz.com/**:

- [Getting started](https://smtp-relay.loopingz.com/getting-started/)
- [Flows](https://smtp-relay.loopingz.com/concepts/flows/), [routing](https://smtp-relay.loopingz.com/concepts/routing/), [options](https://smtp-relay.loopingz.com/concepts/options/), [variables](https://smtp-relay.loopingz.com/concepts/variables/) and [loggers](https://smtp-relay.loopingz.com/concepts/loggers/)
- Filters: [whitelist](https://smtp-relay.loopingz.com/filters/whitelist/), [static-auth](https://smtp-relay.loopingz.com/filters/static-auth/), [http-auth](https://smtp-relay.loopingz.com/filters/http-auth/), [http-filter](https://smtp-relay.loopingz.com/filters/http-filter/) and [mail-auth](https://smtp-relay.loopingz.com/filters/mail-auth/)
- Outputs: [file](https://smtp-relay.loopingz.com/outputs/file/), [log](https://smtp-relay.loopingz.com/outputs/log/), [nodemailer](https://smtp-relay.loopingz.com/outputs/nodemailer/), [aws](https://smtp-relay.loopingz.com/outputs/aws/) and [gcp](https://smtp-relay.loopingz.com/outputs/gcp/)
- Guides: [replace `aws-smtp-relay`](https://smtp-relay.loopingz.com/guides/replace-aws-smtp-relay/) and [DKIM](https://smtp-relay.loopingz.com/guides/dkim/)

Ready-to-use configurations are in [configs/](configs/), and [config.schema.json](config.schema.json) is the published schema.

## License

[LGPL-3.0](LICENSE)
