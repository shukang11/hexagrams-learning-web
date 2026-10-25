# Domain Docs

Single-context. One product. `apps/` and `packages/` are modules of it.

## Before exploring, read these

- Product language and behavior: `docs/topics/` (overview, learning-path, knowledge-model). `docs/architecture.md` only navigates.
- Decisions already made: `.agents/notes/` (`proposed/`, `implemented/`, `rejected/`).
- Shared terms that no topic defines yet: root `GLOSSARY.md`, if the file exists.

If `GLOSSARY.md` does not exist, proceed silently. Do not create it upfront.

## Where new words and decisions go

- A term that already lives in a topic stays there. Do not copy it into `GLOSSARY.md`.
- Create root `GLOSSARY.md` only when a term is resolved and no topic defines it.
- A decision goes to `.agents/notes/`, following that directory's note format. Do not create `docs/adr/`.

## Vocabulary and conflicts

When `GLOSSARY.md` defines a term, use that term in issue titles, proposals, hypotheses, and test names. If a concept is in neither the glossary nor a topic, record the gap in the topic or note that owns it.

If your output contradicts an existing note, surface it. Do not silently override.
