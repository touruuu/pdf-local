# AI-assisted development benchmark

The benchmark asked whether an AI-assisted workflow could deliver a local PDF editor with independently checkable outputs. The developer defined expected behavior and failure cases before implementation. AI assistance supported planning, implementation and test writing. Human functional testing complemented automated checks. AI is absent from the document processing path.

## Reproducing the checks

Follow the [setup and testing instructions](../README.md). The [fixture generator](../tests/fixtures/documents.ts) creates two PDFs with distinct page labels, varying dimensions and pre-existing rotations. No personal documents are needed.

For a concrete example, merging B before A should produce B1, B2, A1, A2, A3. The [model tests](../tests/model.test.ts) reopen pdf-lib output with PDF.js to inspect text, dimensions and orientation. Invalid ranges must fail without changing the page list. The [browser scenario](../tests/editor.spec.ts) exercises keyboard controls, offline editing, invalid inputs, download contents and recovery from a forced export error.

## Recorded outcomes for v0.1.0

| Scope | Observation |
| --- | --- |
| Manual application checks | Developer reported 11/11 functional tests passed. |
| Application build | TypeScript and Vite succeeded with a large chunk warning. |
| Application unit tests | 2/2 passed in Vitest. |
| Browser automation | Initial Chromium launch failed. After launch succeeded, the 360 px case passed and the 1280 px case failed. The Earlier button remained enabled when the test expected it to be disabled. |
| Separate infrastructure | 84 regression tests exercised the development infrastructure. They are outside this repository and provide no application coverage. |

Three subsequent desktop runs and ten cases in a parallel rerun passed. Those results leave the intermittent failure open. A separate PDF compatibility issue remains unresolved. The synthetic documents cover a narrow subset of PDF features and cannot establish general compatibility.

These observations describe one development effort. They establish neither a productivity gain over unaided development nor formal engineering acceptance.
