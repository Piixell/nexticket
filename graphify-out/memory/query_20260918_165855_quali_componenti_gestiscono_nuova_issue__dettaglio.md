---
type: "query"
date: "2026-09-18T16:58:55.698981+00:00"
question: "Quali componenti gestiscono nuova issue, dettaglio issue, descrizione e commenti?"
contributor: "graphify"
source_nodes: ["page.tsx", "createTicket()", "createTicketComment()"]
---

# Q: Quali componenti gestiscono nuova issue, dettaglio issue, descrizione e commenti?

## Answer

La nuova issue di sviluppo è gestita da src/app/(app)/sviluppo/page.tsx; il dettaglio condiviso da sviluppo e ticket è src/app/(app)/tickets/[id]/page.tsx. Descrizione e commenti ora condividono src/components/tickets/markdown-editor.tsx per modifica WYSIWYG Markdown e visualizzazione human-readable.

## Source Nodes

- page.tsx
- createTicket()
- createTicketComment()