# CI/CD and scheduled work

## Independent workflows

| Workflow | Trigger | Gates / outcome | Secrets |
| --- | --- | --- | --- |
| CI | pull request and main | formatting, type/build, unit/integration/contract/fixture tests, migration check, secret/dependency scan, docs/link/Mermaid checks | no production secrets |
| Deploy web | approved main release | build immutable Nuxt artifact, deploy, smoke public read, rollback artifact on failure | web deployment only |
| Deploy API | approved main release after migration plan review | build immutable API artifact, run compatible migration, readiness and smoke checks, rollback image/forward recovery plan | API deployment only |
| Crawl | schedule or restricted manual dispatch | run one source adapter with checkpoint/retry, submit to internal API, record run outcome | crawler endpoint/key only |

Pin GitHub Actions to reviewed immutable revisions, use least-privilege `GITHUB_TOKEN`, protected environments for deployment/crawler secrets, and concurrency controls: one deploy per environment; one active run per source. The crawler workflow is independently pausable/re-runnable and does not deploy application code. Manual production source runs require admin audit context and an allowlisted source selection.

## Release and contract gates

Pull requests require review, a green CI status, and migration/operational review when applicable. Generated transport/client code is absent until prose approval. After approval, CI will validate OpenAPI 3.1, regenerate Go transport and TypeScript client deterministically, and fail on a dirty diff; a contract change must update fixtures and compatibility notes. API version changes are additive within `/v1`; breaking changes require a new major path, migration window, and consumer plan.

Build provenance includes commit SHA, build timestamp, dependency lockfiles, artifact/image digest, and deployment environment. Release logs link these values to request/crawler run context without copying secrets. Failed readiness, smoke, or migration checks stop promotion and trigger the documented rollback/forward-recovery process.
