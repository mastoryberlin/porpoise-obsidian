#graph
# support moving task sections between files from graph
- to the left of the 
# when "create group" fails, fall back to creating a connected note
# fix: editing task titles makes nodes lose their connectors
Possibly merge this one with the change file location task?

---
# fix the task-graph cache overwrite issue [#15](https://github.com/mastoryberlin/porpoise-obsidian/issues/15)
follow-up on `shared` issue [#13](https://github.com/mastoryberlin/shared/issues/13) (store cross-issue dependencies on jot)
## Problem
Our AIDD pipeline writes to the task cache maintained by this plugin (both `data.json` and `task-cache.json`).
But if this happens while Obsidian is open (which is almost always the case!), the plugin doesn't recognize the changes.
## Strategy
- watch both `data.json` and `task-cache.json` for external changes
- on external changes *only* (distinguish them from our own!), the task graph should undergo a full redraw

# fix: right-clicking on a connector line doesn't remove it anymore [#14](https://github.com/mastoryberlin/porpoise-obsidian/issues/14)
This was a feature of the original Spatial Task Graph plugin, and it used to work in ours too until we enabled canvas pan w/ the right mouse button (issue #11).
- upon right-clicks on the canvas, check if we're above a connector edge, and if so, remove it, restoring the previous behavior for this case
- if we're *not* above a connector edge, keep the current behavior to display the context menu ("Create Note" option)
- take care not to destroy the right-drag-to-pan feature either