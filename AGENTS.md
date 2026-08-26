<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Approved information boundaries

- Treat `../Knowledge Base/` as the only approved institutional content source for the generated knowledge index.
- The current indexer reads only top-level Markdown files matching `../Knowledge Base/*.md`; it does not recursively index subfolders.
- Do not treat `../Reference Notes/`, the rest of the Obsidian vault, private chats, uploaded clinician material, or generated files as approved institutional guidance.
- Files intentionally uploaded through My Folder form a separate, device-local personal knowledge base. They may be used as private companion context for that clinician only, must retain filename provenance, and must never be merged into the approved institutional index.
- `src/generated/knowledge-base.json` is build output, not a source of truth. Update the approved Markdown source and rebuild the index instead of editing the generated JSON by hand.
- Application code may be inspected to understand product behaviour, but labels or placeholder copy in code must not be treated as approved clinical guidance.
- The learner companion may retrieve relevant excerpts from the generated approved institutional index when it clearly labels the source title. It may also retrieve the clinician's private uploaded sources, which must retain filename provenance and remain clearly distinguished from approved IMH material.

# EPA safety boundary

- The EPA definitions in `src/lib/case-workspace.ts` are draft product scaffolding.
- Do not present draft EPA wording as approved assessment criteria or use it to make entrustment decisions.
- Before expanding EPA assessment features, obtain an approved institutional EPA source, place it within the approved source boundary, preserve its provenance, and keep final judgement with the clinician or supervisor.
