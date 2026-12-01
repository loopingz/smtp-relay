// The routing.yaml shown by the home page demo. src/lib/routing.test.ts checks it against DEMO_FLOWS.

export const DEMO_CONFIG = `$schema: https://raw.githubusercontent.com/loopingz/smtp-relay/main/config.schema.json
flows:
  support:
    filters:
      - type: whitelist
        to: ["support@mydomain.com"]
    outputs:
      - type: aws
        pubsub:
          topic: https://sqs.us-east-1.amazonaws.com/123456789012/support
  billing:
    filters:
      - type: whitelist
        to: ["billing@mydomain.com"]
    outputs:
      - type: aws
        pubsub:
          topic: https://sqs.us-east-1.amazonaws.com/123456789012/billing
  archive:
    filters:
      - type: whitelist
        to: ["regexp:.*@mydomain.com"]
    outputs:
      - type: aws
        storage:
          bucket: mydomain-mail-archive
          path: \${iso8601}_\${id}.eml
bind: 0.0.0.0
options:
  authOptional: true
`;
