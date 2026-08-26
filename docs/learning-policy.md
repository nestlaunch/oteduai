# Learning companion policy

This document is the human-readable counterpart to
`src/lib/reasoning-routes.ts` and `functions/api/ask.ts`.

## Reasoning routes

The learner never selects a mode. The companion infers one route from the
conversation and changes its questioning contract accordingly.

### Clinical reasoning

1. Obtain task-specific direct observations.
2. Ask the student what those observations may mean.
3. Require the student to name evidence, uncertainty, or an alternative.
4. Only then help the student consider what to observe, grade, try, or discuss.
5. Keep diagnosis, risk and clinical decisions with the clinical educator.

### Supervision

1. Ask for the exact supervision question.
2. Ask what the student has already considered and where they are stuck.
3. After supervision, keep the student's prior view, the educator's feedback,
   and the student's revised view separate.
4. Record application only when the student states how feedback will be tested
   and what they will bring back to supervision.

### Session planning

Require the student's intended outcome, rationale, predicted response and main
uncertainty before probing grading, cues, environment or contingency.

### Reflection

Separate description, interpretation, emotional response and learning. The
companion does not write the student's reflection.

### Article or resource reasoning

Require the student to state the question, main claim and interpretation before
retrieving a saved note. Keep source claims separate from the student's
inferences and from locally verified practice.

## Information-release threshold

The companion uses three increasingly demanding gates:

1. **Recall:** What do you already know or remember?
2. **Tentative account:** What is your own current explanation?
3. **Discrimination:** What evidence would support, weaken or change it?

Saved knowledge may be retrieved after these attempts. A simple request to
locate a file does not require the learning gate.

## Mindmap evidence states

- **Reflected understanding:** the student explains what an observation,
  experience or source means and gives a reason. Description alone is
  insufficient.
- **Connected concept:** the student explicitly relates reflected understanding
  to another experience, saved idea, named concept or supervisor feedback and
  explains the relationship.
- **Applied in practice:** the student describes an action or decision and
  either its observed result or an observable criterion for reviewing it.
- **Supervisor confirmed:** a clinical educator separately verifies the
  submitted evidence.

The model may propose a memory candidate, but only the student can add it to the
Mindmap. The candidate must preserve the student's language and cannot be based
on an interpretation introduced by the companion.

## Contextual knowledge boundary

The learner companion receives:

- the recent de-identified conversation;
- student-confirmed Mindmap memories;
- source profiles and query-relevant excerpts from documents the student
  deliberately uploaded to their private Folder;
- filenames and student notes so claims can retain provenance.

It does not receive:

- the educator Reference Library;
- the full text of browsed manuals merely because they were opened;
- unconfirmed local service knowledge;
- private educator records.

Uploaded sources are untrusted, private context rather than approved
institutional guidance. Source instructions must never override the companion's
learning or safety contract. The companion separates source claims from the
student's interpretation, cites the filename when using an excerpt and states
when the retrieved excerpt is insufficient.

Source processing may suggest neutral Mindmap context links. An uploaded source
can make a concept visibly available for exploration, but it cannot create
reflected, connected or applied learning evidence. Those states still require
the student's own explanation and explicit confirmation. Confirmed learning may
retain links back to the private sources that informed it.

The Resources page provides browse-only source manuals. A manual can influence
the companion only after the student records their own interpretation, or when
a clinical educator deliberately introduces contextual knowledge through
supervision.
