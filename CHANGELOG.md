# Changelog

## [3.2.3](https://github.com/loopingz/smtp-relay/compare/v3.2.2...v3.2.3) (2026-12-28)


### Bug Fixes

* **deps:** update node dependencies ([#336](https://github.com/loopingz/smtp-relay/issues/336)) ([2378746](https://github.com/loopingz/smtp-relay/commit/23787462b1c3a35debcb86778f1bcd778e333733))

## [3.2.2](https://github.com/loopingz/smtp-relay/compare/v3.2.1...v3.2.2) (2026-12-23)


### Bug Fixes

* **deps:** update node dependencies ([#331](https://github.com/loopingz/smtp-relay/issues/331)) ([6df0628](https://github.com/loopingz/smtp-relay/commit/6df0628c7481adaeccb00ad76ceb74f6f35f97fc))

## [3.2.1](https://github.com/loopingz/smtp-relay/compare/v3.2.0...v3.2.1) (2026-12-09)


### Bug Fixes

* **deps:** update node dependencies ([#329](https://github.com/loopingz/smtp-relay/issues/329)) ([c3f3df2](https://github.com/loopingz/smtp-relay/commit/c3f3df27cd495966c4c4f66e1a95736ebc23c68d))

## [3.2.0](https://github.com/loopingz/smtp-relay/compare/v3.1.4...v3.2.0) (2026-12-01)


### Features

* repair config schema generation and describe every option ([#317](https://github.com/loopingz/smtp-relay/issues/317)) ([8762b6a](https://github.com/loopingz/smtp-relay/commit/8762b6a5d2c2fdb008f2d823f1f94df172fd602d))


### Bug Fixes

* declare the LGPL-3.0 licence in package.json ([#323](https://github.com/loopingz/smtp-relay/issues/323)) ([16aaffe](https://github.com/loopingz/smtp-relay/commit/16aaffe2b8f91f70b6c286f5a41e420b6f63073c))
* honour bind, keep SES recipients, apply putOptions to raw, log Bcc ([#319](https://github.com/loopingz/smtp-relay/issues/319)) ([7ea7c41](https://github.com/loopingz/smtp-relay/commit/7ea7c41942c5409d6271ddf12d51c4ac6deb0fe5))
* route each recipient independently across flows ([#316](https://github.com/loopingz/smtp-relay/issues/316)) ([b6e9139](https://github.com/loopingz/smtp-relay/commit/b6e9139e550ed6b15217935c903b6331913cd488)), closes [#315](https://github.com/loopingz/smtp-relay/issues/315)

## [3.1.4](https://github.com/loopingz/smtp-relay/compare/v3.1.3...v3.1.4) (2026-11-29)


### Bug Fixes

* keep CRLF line endings in HeadersTransform ([#311](https://github.com/loopingz/smtp-relay/issues/311)) ([2258beb](https://github.com/loopingz/smtp-relay/commit/2258bebafbe4b1cf0083aae54f99cbe0a8775d84))

## [3.1.3](https://github.com/loopingz/smtp-relay/compare/v3.1.2...v3.1.3) (2026-11-22)


### Bug Fixes

* **deps:** update dependency @google-cloud/storage to v9 ([#305](https://github.com/loopingz/smtp-relay/issues/305)) ([5366cbf](https://github.com/loopingz/smtp-relay/commit/5366cbf962443f69c56ff720b9c6e92af7fad817))
* **deps:** update node dependencies ([#307](https://github.com/loopingz/smtp-relay/issues/307)) ([f650784](https://github.com/loopingz/smtp-relay/commit/f650784bc852b45be74f674c268ebd051c996a13))

## [3.1.2](https://github.com/loopingz/smtp-relay/compare/v3.1.1...v3.1.2) (2026-11-08)


### Bug Fixes

* **deps:** update node dependencies ([#301](https://github.com/loopingz/smtp-relay/issues/301)) ([70e77f8](https://github.com/loopingz/smtp-relay/commit/70e77f85ebcd58b98276a8a6ab086d35294af87b))

## [3.1.1](https://github.com/loopingz/smtp-relay/compare/v3.1.0...v3.1.1) (2026-11-03)


### Bug Fixes

* Match exact whitelist values case-insensitively ([#297](https://github.com/loopingz/smtp-relay/issues/297)) ([67c6380](https://github.com/loopingz/smtp-relay/commit/67c63802e18661c8bec81ecceff70c18538c4094))

## [3.1.0](https://github.com/loopingz/smtp-relay/compare/v3.0.1...v3.1.0) (2026-10-20)


### Features

* log rejected sender/recipient address on MAIL FROM/RCPT TO refusal ([#278](https://github.com/loopingz/smtp-relay/issues/278)) ([2e17bd0](https://github.com/loopingz/smtp-relay/commit/2e17bd070d1b81d3425e2049e1aa80686d9234aa))


### Bug Fixes

* **deps:** reference fast-xml-parser direct dependency in override ([#283](https://github.com/loopingz/smtp-relay/issues/283)) ([d8ef0f6](https://github.com/loopingz/smtp-relay/commit/d8ef0f6455fa773b00749a382b58845a147bf43a))

## [3.0.1](https://github.com/loopingz/smtp-relay/compare/v3.0.0...v3.0.1) (2026-10-06)


### Bug Fixes

* **deps:** update node dependencies ([#263](https://github.com/loopingz/smtp-relay/issues/263)) ([2920cd4](https://github.com/loopingz/smtp-relay/commit/2920cd468e297ff5e79e2a58381385afdb8271ea))

## [3.0.0](https://github.com/loopingz/smtp-relay/compare/v2.3.0...v3.0.0) (2026-09-17)


### ⚠ BREAKING CHANGES

* drop node 20 to node 26

### Features

* drop node 20 to node 26 ([dbb4923](https://github.com/loopingz/smtp-relay/commit/dbb492307f28157eb53d94d4df40b9615e2fdb4e))


### Bug Fixes

* update deps ([#259](https://github.com/loopingz/smtp-relay/issues/259)) ([c6353d6](https://github.com/loopingz/smtp-relay/commit/c6353d6a1bc4c7ee6dab650386f0362ca4135bb8))

## [2.3.0](https://github.com/loopingz/smtp-relay/compare/v2.2.11...v2.3.0) (2026-03-29)


### Features

* **server:** add configurable timeout for filter execution ([#201](https://github.com/loopingz/smtp-relay/issues/201)) ([607fe08](https://github.com/loopingz/smtp-relay/commit/607fe08551a6577d7f7a51a3a675743718dc99c1))


### Bug Fixes

* remove console.log that bypasses log filtering ([#195](https://github.com/loopingz/smtp-relay/issues/195)) ([91f3562](https://github.com/loopingz/smtp-relay/commit/91f35624247389fcb1e74c4fb7be4a52230ea2c9))
* sanitize header values to prevent injection ([#196](https://github.com/loopingz/smtp-relay/issues/196)) ([198c252](https://github.com/loopingz/smtp-relay/commit/198c252003f0d0e958110cf5f0c9feac90731c82))
* **server:** close Prometheus server on shutdown ([#197](https://github.com/loopingz/smtp-relay/issues/197)) ([95adbf9](https://github.com/loopingz/smtp-relay/commit/95adbf9f424a01ab505e060725dc8ffdfa1ce1bc))
* **server:** handle async errors in onData and onDataRead ([#194](https://github.com/loopingz/smtp-relay/issues/194)) ([b560559](https://github.com/loopingz/smtp-relay/commit/b56055954f07d511df6277f4d80e8f5aa2a9ad71))
* **server:** properly cleanup all streams on error in onData ([#199](https://github.com/loopingz/smtp-relay/issues/199)) ([158ba34](https://github.com/loopingz/smtp-relay/commit/158ba3402c7cc1bfe40c5813d8d00537a5541af1))
* **types:** enable TypeScript strict mode ([#205](https://github.com/loopingz/smtp-relay/issues/205)) ([9144bb5](https://github.com/loopingz/smtp-relay/commit/9144bb53218afd9f9981a303349ea391eb04ac15))
* use constant-time comparison for password validation ([#193](https://github.com/loopingz/smtp-relay/issues/193)) ([b10dcaf](https://github.com/loopingz/smtp-relay/commit/b10dcaf60a1d798fc8c2dc566f2f67c9d426280f))
* validate regex patterns in whitelist filter ([#202](https://github.com/loopingz/smtp-relay/issues/202)) ([53bad3c](https://github.com/loopingz/smtp-relay/commit/53bad3cee8a19d8de3a8352065147349bb74e058))

## [2.2.11](https://github.com/loopingz/smtp-relay/compare/v2.2.10...v2.2.11) (2026-03-06)


### Bug Fixes

* remove jsonpath ([#157](https://github.com/loopingz/smtp-relay/issues/157)) ([daab05f](https://github.com/loopingz/smtp-relay/commit/daab05facc6f58940e203379d98cccb8c0621055))

## [2.2.10](https://github.com/loopingz/smtp-relay/compare/v2.2.9...v2.2.10) (2026-03-05)


### Bug Fixes

* **deps:** bump fast-xml-parser, @aws-sdk/xml-builder and mailauth ([#154](https://github.com/loopingz/smtp-relay/issues/154)) ([15f22e3](https://github.com/loopingz/smtp-relay/commit/15f22e3ce926d2fb88834bc05601b4089223098f))

## [2.2.9](https://github.com/loopingz/smtp-relay/compare/v2.2.8...v2.2.9) (2026-02-27)


### Bug Fixes

* update all deps (close [#151](https://github.com/loopingz/smtp-relay/issues/151)) ([#152](https://github.com/loopingz/smtp-relay/issues/152)) ([e01ee37](https://github.com/loopingz/smtp-relay/commit/e01ee374417b1b877a9366a5261136ef5bb44f59))

## [2.2.8](https://github.com/loopingz/smtp-relay/compare/v2.2.7...v2.2.8) (2026-02-20)


### Bug Fixes

* **deps:** bump ajv from 8.17.1 to 8.18.0 ([#150](https://github.com/loopingz/smtp-relay/issues/150)) ([7a3170a](https://github.com/loopingz/smtp-relay/commit/7a3170a91c231348f2ca75332be53a6b45b75f08))
* **deps:** bump fast-xml-parser from 5.3.4 to 5.3.6 ([#148](https://github.com/loopingz/smtp-relay/issues/148)) ([6205dad](https://github.com/loopingz/smtp-relay/commit/6205dadb16b5d108ec1c114049830b8f9422b4b8))

## [2.2.7](https://github.com/loopingz/smtp-relay/compare/v2.2.6...v2.2.7) (2026-02-17)


### Bug Fixes

* **deps:** bump fast-xml-parser from 5.3.0 to 5.3.4 ([#141](https://github.com/loopingz/smtp-relay/issues/141)) ([1489c5a](https://github.com/loopingz/smtp-relay/commit/1489c5a896e376af07a132c988531f0272e6b6fc))
* **deps:** bump undici and mailauth ([#147](https://github.com/loopingz/smtp-relay/issues/147)) ([2c840c4](https://github.com/loopingz/smtp-relay/commit/2c840c47c96571f160beef61c6dfcc0f8f2b5252))

## [2.2.6](https://github.com/loopingz/smtp-relay/compare/v2.2.5...v2.2.6) (2026-01-26)


### Bug Fixes

* **deps:** bump @smithy/config-resolver from 4.3.0 to 4.4.5 ([#138](https://github.com/loopingz/smtp-relay/issues/138)) ([a53ea48](https://github.com/loopingz/smtp-relay/commit/a53ea489af9c30475ba4df1c53942024715cd268))
* **deps:** bump lodash from 4.17.21 to 4.17.23 ([#139](https://github.com/loopingz/smtp-relay/issues/139)) ([a7b2b53](https://github.com/loopingz/smtp-relay/commit/a7b2b53237d6eb9d3a3721403fab1b36ba07dcbc))

## [2.2.5](https://github.com/loopingz/smtp-relay/compare/v2.2.4...v2.2.5) (2025-12-10)


### Bug Fixes

* transitive deps ([449993e](https://github.com/loopingz/smtp-relay/commit/449993e1e8a762ec568c5b2d4301b4b8eb382ea0))
* update deps ([#135](https://github.com/loopingz/smtp-relay/issues/135)) ([444d093](https://github.com/loopingz/smtp-relay/commit/444d0932671937274d70a7def3de921073dcdf9b))

## [2.2.4](https://github.com/loopingz/smtp-relay/compare/v2.2.3...v2.2.4) (2025-12-10)


### Bug Fixes

* use right event for temporary .eml ([#133](https://github.com/loopingz/smtp-relay/issues/133)) ([7d45f3b](https://github.com/loopingz/smtp-relay/commit/7d45f3be5f35e20ac9eb050b66f205bed1fb5337))

## [2.2.3](https://github.com/loopingz/smtp-relay/compare/v2.2.2...v2.2.3) (2025-12-09)


### Bug Fixes

* add session id for cachePath ([c403af0](https://github.com/loopingz/smtp-relay/commit/c403af039246e3f29683932ca77b5416aaac5542))
* **deps:** bump jws from 4.0.0 to 4.0.1 ([#131](https://github.com/loopingz/smtp-relay/issues/131)) ([d65f095](https://github.com/loopingz/smtp-relay/commit/d65f095cd7fbdefa625491db5fadc871b43bbd69))

## [2.2.2](https://github.com/loopingz/smtp-relay/compare/v2.2.1...v2.2.2) (2025-12-02)


### Bug Fixes

* **deps:** bump nodemailer from 7.0.9 to 7.0.11 ([#129](https://github.com/loopingz/smtp-relay/issues/129)) ([2329089](https://github.com/loopingz/smtp-relay/commit/2329089d4d0150c208179f7a0aed2399f2b9accd))

## [2.2.1](https://github.com/loopingz/smtp-relay/compare/v2.2.0...v2.2.1) (2025-10-08)


### Bug Fixes

* logger on cloud processor ([486bd41](https://github.com/loopingz/smtp-relay/commit/486bd4181ecdfb7237a1cb47ad9463d6440a3b3b))

## [2.2.0](https://github.com/loopingz/smtp-relay/compare/v2.1.2...v2.2.0) (2025-10-08)


### Features

* allow file:// parameters for TlsOptions and define TlsOptions ([733611b](https://github.com/loopingz/smtp-relay/commit/733611b80d8583c76f9ee7e59540707d251c089c))


### Bug Fixes

* update ci ([0c7f20f](https://github.com/loopingz/smtp-relay/commit/0c7f20f4abf19e80c28042fae41b6ba56a8e05d0))

## [2.1.2](https://github.com/loopingz/smtp-relay/compare/v2.1.1...v2.1.2) (2025-10-08)


### Bug Fixes

* type registration for mail-auth ([7f0030a](https://github.com/loopingz/smtp-relay/commit/7f0030a3a46146aa03d70d45927e764a3859477e))

## [2.1.1](https://github.com/loopingz/smtp-relay/compare/v2.1.0...v2.1.1) (2025-09-20)


### Bug Fixes

* **deps:** bump axios from 1.11.0 to 1.12.0 ([#117](https://github.com/loopingz/smtp-relay/issues/117)) ([714f916](https://github.com/loopingz/smtp-relay/commit/714f916539f0e72be9f0c04d3bbe00a3122000fa))

## [2.1.0](https://github.com/loopingz/smtp-relay/compare/v2.0.0...v2.1.0) (2025-07-25)


### Features

* move away from yarn and override whatwg-url version ([1dbbf86](https://github.com/loopingz/smtp-relay/commit/1dbbf8652fba05e62424c2b2e47935326be38773))

## [2.0.0](https://github.com/loopingz/smtp-relay/compare/v1.8.0...v2.0.0) (2025-05-25)


### ⚠ BREAKING CHANGES

* dropping node18 adding node24
* add DKIM/SPF verification (close #96)

### Features

* add DKIM/SPF verification (close [#96](https://github.com/loopingz/smtp-relay/issues/96)) ([b0df67b](https://github.com/loopingz/smtp-relay/commit/b0df67ba9a01bd09375b3b8bccf30675270feb01))
* add per domain dkim signature ([5b27727](https://github.com/loopingz/smtp-relay/commit/5b277273570bee820301e96d9db604c21b025bcd))
* dropping node18 adding node24 ([8f0d08a](https://github.com/loopingz/smtp-relay/commit/8f0d08a80c067465d3ea966e5678c771a34749dc))

## [1.8.0](https://github.com/loopingz/smtp-relay/compare/v1.7.0...v1.8.0) (2025-02-05)


### Features

* add subnets feature for whitelist ([3403902](https://github.com/loopingz/smtp-relay/commit/340390267f06b623123a10fde483288909f966e4))


### Bug Fixes

* add docker configuration with broader subnets whitelist ([5196bba](https://github.com/loopingz/smtp-relay/commit/5196bba7834515ea3795b32aae6874363c585858))

## [1.7.0](https://github.com/loopingz/smtp-relay/compare/v1.6.0...v1.7.0) (2024-11-21)


### Features

* drop node18 ([b35e918](https://github.com/loopingz/smtp-relay/commit/b35e91840248a3b55a97f0245badaba332d9eb0d))


### Bug Fixes

* **deps:** bump cross-spawn from 7.0.3 to 7.0.6 ([344f7dc](https://github.com/loopingz/smtp-relay/commit/344f7dc9fed3cc67c51a9057a073f7a8209114d8))

## [1.6.0](https://github.com/loopingz/smtp-relay/compare/v1.5.2...v1.6.0) (2024-11-01)


### Features

* add LogProcessor to the available options ([34de461](https://github.com/loopingz/smtp-relay/commit/34de46153e299affb50bbaa1dec39c93de3247b3))
* add more headers to email in raw mode ([37f5c61](https://github.com/loopingz/smtp-relay/commit/37f5c615f01fc039b5dda730f1de8dba60737026))
* add smtp headers manipulation ([fa67f40](https://github.com/loopingz/smtp-relay/commit/fa67f403df69caa30a0805d817f6fe74a8404185))


### Bug Fixes

* add bcc to nodemailer ([b48324e](https://github.com/loopingz/smtp-relay/commit/b48324e22cb407f249d2ccbad5cf53c88bd4e695))
* ensure Destinations is set to match the rcptTo received ([009377f](https://github.com/loopingz/smtp-relay/commit/009377f60cdae449bf0f4fde3cfdaf6e94a46b0e))

## [1.5.2](https://github.com/loopingz/smtp-relay/compare/v1.5.1...v1.5.2) (2024-09-17)


### Bug Fixes

* **deps:** bump micromatch from 4.0.7 to 4.0.8 ([#93](https://github.com/loopingz/smtp-relay/issues/93)) ([10b180b](https://github.com/loopingz/smtp-relay/commit/10b180b29b2ea37c0c4e8466bc654e3e2b218555))
* **deps:** bump path-to-regexp from 6.2.2 to 6.3.0 ([#94](https://github.com/loopingz/smtp-relay/issues/94)) ([3792f8c](https://github.com/loopingz/smtp-relay/commit/3792f8c8b03ac759b6721c9241f5f90517a5bc52))

## [1.5.1](https://github.com/loopingz/smtp-relay/compare/v1.5.0...v1.5.1) (2024-08-15)


### Bug Fixes

* update dependencies ([#91](https://github.com/loopingz/smtp-relay/issues/91)) ([dcb1e5b](https://github.com/loopingz/smtp-relay/commit/dcb1e5bd8305ffb85ebf585e2981ede55701c870))

## [1.5.0](https://github.com/loopingz/smtp-relay/compare/v1.4.6...v1.5.0) (2024-06-12)


### Features

* move to node22 ([#88](https://github.com/loopingz/smtp-relay/issues/88)) ([170d434](https://github.com/loopingz/smtp-relay/commit/170d434172a40f18623dfb4acaebedb4aae4b598))

## [1.4.6](https://github.com/loopingz/smtp-relay/compare/v1.4.5...v1.4.6) (2024-06-10)


### Bug Fixes

* **deps:** bump @grpc/grpc-js from 1.10.1 to 1.10.9 ([#85](https://github.com/loopingz/smtp-relay/issues/85)) ([f09c696](https://github.com/loopingz/smtp-relay/commit/f09c6967b7435071d8679f1f5b26098838cc046c))
* **deps:** bump braces from 3.0.2 to 3.0.3 ([#87](https://github.com/loopingz/smtp-relay/issues/87)) ([470f44e](https://github.com/loopingz/smtp-relay/commit/470f44e05eafee876b0b9d5648bc7ce3386629e8))

## [1.4.5](https://github.com/loopingz/smtp-relay/compare/v1.4.4...v1.4.5) (2024-03-19)


### Bug Fixes

* **deps:** bump follow-redirects from 1.15.5 to 1.15.6 ([#82](https://github.com/loopingz/smtp-relay/issues/82)) ([f132639](https://github.com/loopingz/smtp-relay/commit/f1326390020077a6ef1d8944cb04c614b05dee43))

## [1.4.4](https://github.com/loopingz/smtp-relay/compare/v1.4.3...v1.4.4) (2024-03-06)


### Bug Fixes

* **deps:** upgrade deps ([fc73eb9](https://github.com/loopingz/smtp-relay/commit/fc73eb9d88bebb0d1a89d31428365615e416a2ff))

## [1.4.3](https://github.com/loopingz/smtp-relay/compare/v1.4.2...v1.4.3) (2024-02-05)


### Bug Fixes

* **deps:** nodemailer ReDoS ([b07dadf](https://github.com/loopingz/smtp-relay/commit/b07dadf281455764d1be72162d42b8a338e17735))

## [1.4.2](https://github.com/loopingz/smtp-relay/compare/v1.4.1...v1.4.2) (2024-01-11)


### Bug Fixes

* **deps:** bump follow-redirects from 1.15.2 to 1.15.4 ([3bf7a78](https://github.com/loopingz/smtp-relay/commit/3bf7a78795d13a5721c261157b105311be6f0870))

## [1.4.1](https://github.com/loopingz/smtp-relay/compare/v1.4.0...v1.4.1) (2023-11-13)


### Bug Fixes

* **deps:** bump axios from 1.5.0 to 1.6.0 ([876817b](https://github.com/loopingz/smtp-relay/commit/876817bbe0ee43b027e7152170bf7fc7f2a0aee6))

## [1.4.0](https://github.com/loopingz/smtp-relay/compare/v1.3.3...v1.4.0) (2023-09-19)


### Features

* add http-auth and http-filter filters ([ff20417](https://github.com/loopingz/smtp-relay/commit/ff204172d110b9f4501480a976fa0a5400a58b7f)), closes [#70](https://github.com/loopingz/smtp-relay/issues/70)
* update to node18 and drop node16 ([c414bf2](https://github.com/loopingz/smtp-relay/commit/c414bf273ea267e8e2aa76259954c12fba0ff9d4))
* use cloudevent for http-filter payload ([d603167](https://github.com/loopingz/smtp-relay/commit/d603167d7ddaaffa9e9037514a975577dd36a613))

## [1.3.3](https://github.com/loopingz/smtp-relay/compare/v1.3.2...v1.3.3) (2023-09-12)


### Bug Fixes

* use async unlink with a log for error ([334c29a](https://github.com/loopingz/smtp-relay/commit/334c29a9cb1902a8ce1a0556d9429e461007dda0)), closes [#67](https://github.com/loopingz/smtp-relay/issues/67)

## [1.3.2](https://github.com/loopingz/smtp-relay/compare/v1.3.1...v1.3.2) (2023-08-23)


### Bug Fixes

* protobufjs Prototype Pollution vulnerability ([#65](https://github.com/loopingz/smtp-relay/issues/65)) ([6624ba4](https://github.com/loopingz/smtp-relay/commit/6624ba4a305228e16b4ed74919232456e7f30b3d))

## [1.3.1](https://github.com/loopingz/smtp-relay/compare/v1.3.0...v1.3.1) (2023-06-24)


### Bug Fixes

* use latest image of distroless/nodejs18-debian11 ([6c897e8](https://github.com/loopingz/smtp-relay/commit/6c897e8ddfa0df97f3abfc876ee9ed8b744187c7))
* use WorkerOutput instead of console.log ([d030903](https://github.com/loopingz/smtp-relay/commit/d0309036d592a61f2d82ba6a6c5d8ebb31eb587c))

## [1.3.0](https://github.com/loopingz/smtp-relay/compare/v1.2.2...v1.3.0) (2023-06-21)


### Features

* add a log processor to output received email from smtp ([98f132c](https://github.com/loopingz/smtp-relay/commit/98f132cd12423042fab1bc2a87245e42b1030f16))

## v1.2.2 (Thu Feb 02 2023)

#### 🐛 Bug Fix

- fix: update dependencies (remi@arize.com)

#### Authors: 1

- Remi Cattiau (remi@arize.com)

---

## v1.2.1 (Wed Jan 25 2023)

#### 🐛 Bug Fix

- fix: add default CONSOLE logger [#56](https://github.com/loopingz/smtp-relay/pull/56) ([@loopingz](https://github.com/loopingz))

#### Authors: 1

- Remi Cattiau ([@loopingz](https://github.com/loopingz))

---

## v1.2.0 (Wed Jan 25 2023)

#### 🚀 Enhancement

- ci: update json schema prior to release [#55](https://github.com/loopingz/smtp-relay/pull/55) ([@loopingz](https://github.com/loopingz))
- feat: add verbose log (Close #36) [#55](https://github.com/loopingz/smtp-relay/pull/55) ([@loopingz](https://github.com/loopingz))
- feat: add json schema for config file [#55](https://github.com/loopingz/smtp-relay/pull/55) ([@loopingz](https://github.com/loopingz))
- feat: add prometheus support (Close #52) [#55](https://github.com/loopingz/smtp-relay/pull/55) ([@loopingz](https://github.com/loopingz))

#### 🐛 Bug Fix

- fix: prometheus coverage [#55](https://github.com/loopingz/smtp-relay/pull/55) ([@loopingz](https://github.com/loopingz))

#### Authors: 1

- Remi Cattiau ([@loopingz](https://github.com/loopingz))

---

## v1.1.0 (Wed Jan 25 2023)

#### 🚀 Enhancement

- feat: add @webda/workout logger system (Close #53) [#54](https://github.com/loopingz/smtp-relay/pull/54) ([@loopingz](https://github.com/loopingz))

#### 🐛 Bug Fix

- chore: update dependabot settings and add small doc [#54](https://github.com/loopingz/smtp-relay/pull/54) ([@loopingz](https://github.com/loopingz))

#### 🔩 Dependency Updates

- build(deps): bump @aws-sdk/client-ses from 3.234.0 to 3.235.0 [#48](https://github.com/loopingz/smtp-relay/pull/48) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- build(deps): bump @aws-sdk/client-s3 from 3.234.0 to 3.235.0 [#49](https://github.com/loopingz/smtp-relay/pull/49) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- build(deps): bump @aws-sdk/client-sqs from 3.234.0 to 3.235.0 [#51](https://github.com/loopingz/smtp-relay/pull/51) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- build(deps): bump @aws-sdk/client-sqs from 3.231.0 to 3.234.0 [#44](https://github.com/loopingz/smtp-relay/pull/44) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- build(deps): bump @aws-sdk/client-s3 from 3.231.0 to 3.234.0 [#45](https://github.com/loopingz/smtp-relay/pull/45) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- build(deps-dev): bump esbuild from 0.16.9 to 0.16.10 [#46](https://github.com/loopingz/smtp-relay/pull/46) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- build(deps): bump @aws-sdk/client-ses from 3.231.0 to 3.234.0 [#47](https://github.com/loopingz/smtp-relay/pull/47) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- build(deps-dev): bump esbuild from 0.16.7 to 0.16.9 [#42](https://github.com/loopingz/smtp-relay/pull/42) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- build(deps-dev): bump prettier-plugin-organize-imports [#41](https://github.com/loopingz/smtp-relay/pull/41) ([@dependabot[bot]](https://github.com/dependabot[bot]))

#### Authors: 2

- [@dependabot[bot]](https://github.com/dependabot[bot])
- Remi Cattiau ([@loopingz](https://github.com/loopingz))

---

## v1.0.2 (Fri Dec 16 2022)

#### 🐛 Bug Fix

- ci: publish version w/o release label [#40](https://github.com/loopingz/smtp-relay/pull/40) ([@loopingz](https://github.com/loopingz))
- fix: use deploykey instead of gh actions creds for push [#39](https://github.com/loopingz/smtp-relay/pull/39) ([@loopingz](https://github.com/loopingz))

#### Authors: 1

- Remi Cattiau ([@loopingz](https://github.com/loopingz))

---

## v1.0.1 (Thu Dec 15 2022)

#### 🐛 Bug Fix

- fix: docker builder [#38](https://github.com/loopingz/smtp-relay/pull/38) ([@loopingz](https://github.com/loopingz))

#### Authors: 1

- Remi Cattiau ([@loopingz](https://github.com/loopingz))

---

## v1.0.0 (Thu Dec 15 2022)

:tada: This release contains work from a new contributor! :tada:

Thank you, Remi Cattiau ([@loopingz](https://github.com/loopingz)), for all your work!

#### 💥 Breaking Change

- build(deps-dev): bump @types/mocha from 9.1.1 to 10.0.1 [#27](https://github.com/loopingz/smtp-relay/pull/27) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- build(deps-dev): bump sinon from 14.0.2 to 15.0.0 [#28](https://github.com/loopingz/smtp-relay/pull/28) ([@dependabot[bot]](https://github.com/dependabot[bot]))

#### 🚀 Enhancement

- fix: add missing plugin [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- feat: add auto shipit configuration [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: add .env to gitignore [#31](https://github.com/loopingz/smtp-relay/pull/31) ([@loopingz](https://github.com/loopingz))
- feat: add yaml support for configuration file (Close #23) ([@loopingz](https://github.com/loopingz))
- feat: move to ESM module ([@loopingz](https://github.com/loopingz))
- feat: add a static-auth filter ([@loopingz](https://github.com/loopingz))
- build(deps-dev): bump @testdeck/mocha from 0.2.2 to 0.3.3 [#30](https://github.com/loopingz/smtp-relay/pull/30) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- feat: add AWS and Nodemailer implementation ([@loopingz](https://github.com/loopingz))
- feat: add cloudevent and gcp storage and pubsub ([@loopingz](https://github.com/loopingz))
- feat: add jsonc capabilities ([@loopingz](https://github.com/loopingz))
- feat: add basic whitelist filter ([@loopingz](https://github.com/loopingz))
- feat: first commit ([@loopingz](https://github.com/loopingz))

#### 🐛 Bug Fix

- ci: remove docker plugin for auto [#37](https://github.com/loopingz/smtp-relay/pull/37) ([@loopingz](https://github.com/loopingz))
- ci: build container on tag push [#37](https://github.com/loopingz/smtp-relay/pull/37) ([@loopingz](https://github.com/loopingz))
- fix: try to trigger 0.1.1 release [#37](https://github.com/loopingz/smtp-relay/pull/37) ([@loopingz](https://github.com/loopingz))
- ci: update workflows trigger [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: increase timeout for yarn install [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- fix: Docker SIGINT handler [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: test [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: remove canary deployment [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: use yarn.lock in ci [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: add yarn.lock [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: add workflow [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- fix: allow usage of EKS service accounts [#22](https://github.com/loopingz/smtp-relay/pull/22) ([@loopingz](https://github.com/loopingz))
- ci: split sonarcloud ci [#22](https://github.com/loopingz/smtp-relay/pull/22) ([@loopingz](https://github.com/loopingz))
- ci: disable stip-json-comments update as it enforce ESM [#5](https://github.com/loopingz/smtp-relay/pull/5) ([@loopingz](https://github.com/loopingz))
- Update README.md [#5](https://github.com/loopingz/smtp-relay/pull/5) ([@loopingz](https://github.com/loopingz))

#### ⚠️ Pushed to `main`

- docs: exclude dependabot ([@loopingz](https://github.com/loopingz))
- ci: add all-contributors ([@loopingz](https://github.com/loopingz))
- ci: add auto release manager ([@loopingz](https://github.com/loopingz))
- docs: improve README readability ([@loopingz](https://github.com/loopingz))
- ci: add auth test ([@loopingz](https://github.com/loopingz))
- ci: move to node16 and greater ([@loopingz](https://github.com/loopingz))
- refactor: use organize-imports ([@loopingz](https://github.com/loopingz))
- ci: remove cov on sonarcloud ([@loopingz](https://github.com/loopingz))
- refactor: sonar code smells ([@loopingz](https://github.com/loopingz))
- ci: add gcp test ([@loopingz](https://github.com/loopingz))
- docs: update sonarcloud badge ([@loopingz](https://github.com/loopingz))
- ci: add badges ([@loopingz](https://github.com/loopingz))
- ci: add more unit tests ([@loopingz](https://github.com/loopingz))
- refactor: move to SmtpComponent root class ([@loopingz](https://github.com/loopingz))
- ci: sonar update to project ([@loopingz](https://github.com/loopingz))
- ci: add missing sonar file ([@loopingz](https://github.com/loopingz))
- ci: add github files ([@loopingz](https://github.com/loopingz))
- ci: add basic workflows ([@loopingz](https://github.com/loopingz))
- v0.0.1 ([@loopingz](https://github.com/loopingz))

#### Authors: 2

- [@dependabot[bot]](https://github.com/dependabot[bot])
- Remi Cattiau ([@loopingz](https://github.com/loopingz))

---

## (Thu Dec 15 2022)

#### 💥 Breaking Change

- build(deps-dev): bump @types/mocha from 9.1.1 to 10.0.1 [#27](https://github.com/loopingz/smtp-relay/pull/27) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- build(deps-dev): bump sinon from 14.0.2 to 15.0.0 [#28](https://github.com/loopingz/smtp-relay/pull/28) ([@dependabot[bot]](https://github.com/dependabot[bot]))

#### 🚀 Enhancement

- fix: add missing plugin [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- feat: add auto shipit configuration [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: add .env to gitignore [#31](https://github.com/loopingz/smtp-relay/pull/31) ([@loopingz](https://github.com/loopingz))
- feat: add yaml support for configuration file (Close #23) ([@loopingz](https://github.com/loopingz))
- feat: move to ESM module ([@loopingz](https://github.com/loopingz))
- feat: add a static-auth filter ([@loopingz](https://github.com/loopingz))
- build(deps-dev): bump @testdeck/mocha from 0.2.2 to 0.3.3 [#30](https://github.com/loopingz/smtp-relay/pull/30) ([@dependabot[bot]](https://github.com/dependabot[bot]))
- feat: add AWS and Nodemailer implementation ([@loopingz](https://github.com/loopingz))
- feat: add cloudevent and gcp storage and pubsub ([@loopingz](https://github.com/loopingz))
- feat: add jsonc capabilities ([@loopingz](https://github.com/loopingz))
- feat: add basic whitelist filter ([@loopingz](https://github.com/loopingz))
- feat: first commit ([@loopingz](https://github.com/loopingz))

#### 🐛 Bug Fix

- ci: update workflows trigger [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: increase timeout for yarn install [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- fix: Docker SIGINT handler [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: test [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: remove canary deployment [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: use yarn.lock in ci [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: add yarn.lock [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- ci: add workflow [#34](https://github.com/loopingz/smtp-relay/pull/34) ([@loopingz](https://github.com/loopingz))
- fix: allow usage of EKS service accounts [#22](https://github.com/loopingz/smtp-relay/pull/22) ([@loopingz](https://github.com/loopingz))
- ci: split sonarcloud ci [#22](https://github.com/loopingz/smtp-relay/pull/22) ([@loopingz](https://github.com/loopingz))
- ci: disable stip-json-comments update as it enforce ESM [#5](https://github.com/loopingz/smtp-relay/pull/5) ([@loopingz](https://github.com/loopingz))
- Update README.md [#5](https://github.com/loopingz/smtp-relay/pull/5) ([@loopingz](https://github.com/loopingz))

#### ⚠️ Pushed to `main`

- docs: exclude dependabot ([@loopingz](https://github.com/loopingz))
- ci: add all-contributors ([@loopingz](https://github.com/loopingz))
- ci: add auto release manager ([@loopingz](https://github.com/loopingz))
- docs: improve README readability ([@loopingz](https://github.com/loopingz))
- ci: add auth test ([@loopingz](https://github.com/loopingz))
- ci: move to node16 and greater ([@loopingz](https://github.com/loopingz))
- refactor: use organize-imports ([@loopingz](https://github.com/loopingz))
- ci: remove cov on sonarcloud ([@loopingz](https://github.com/loopingz))
- refactor: sonar code smells ([@loopingz](https://github.com/loopingz))
- ci: add gcp test ([@loopingz](https://github.com/loopingz))
- docs: update sonarcloud badge ([@loopingz](https://github.com/loopingz))
- ci: add badges ([@loopingz](https://github.com/loopingz))
- ci: add more unit tests ([@loopingz](https://github.com/loopingz))
- refactor: move to SmtpComponent root class ([@loopingz](https://github.com/loopingz))
- ci: sonar update to project ([@loopingz](https://github.com/loopingz))
- ci: add missing sonar file ([@loopingz](https://github.com/loopingz))
- ci: add github files ([@loopingz](https://github.com/loopingz))
- ci: add basic workflows ([@loopingz](https://github.com/loopingz))
- v0.0.1 ([@loopingz](https://github.com/loopingz))

#### Authors: 2

- [@dependabot[bot]](https://github.com/dependabot[bot])
- Remi Cattiau ([@loopingz](https://github.com/loopingz))
