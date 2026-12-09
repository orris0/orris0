# Security policy

## Reporting a problem

Report suspected website security problems privately to the project maintainer. Do not open a public issue containing credentials, private records, survivor information, or exploit details that would put visitors at risk.

If someone is in immediate danger, call 911. For crisis support in the United States, call or text 988.

## Maintainer rules

- Store secrets only in the hosting provider or an approved secure vault.
- Rotate any credential that may have been exposed; deleting it from a later commit is not enough.
- Keep dependencies current and review security alerts before release.
- Treat every file under `public/` as world-readable.
- Do not collect sensitive reports until authenticated access, durable storage, retention, deletion, backup, and audit procedures are implemented and tested.
- Review form destinations and payment links before every production release.
