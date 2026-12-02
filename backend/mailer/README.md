# Mailer

Sends the account emails (confirmation, password reset) from the `user.created` and `user.reset_password` NATS events, with the Pug templates in `templates/`.

Storage: an SMTP server.

## Development

From the repository root (see the main [README](../../README.md) for the environment and Docker Compose):

```bash
pnpm --filter @tuxify/mailer start:dev   # watch mode
pnpm --filter @tuxify/mailer test        # unit tests
```
