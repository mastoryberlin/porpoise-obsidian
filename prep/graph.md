#graph
# support moving task sections between files from graph
- to the left of the 
# when "create group" fails, fall back to creating a connected note
# fix: editing task titles makes nodes lose their connectors
Possibly merge this one with the change file location task?
# improve mouse handling for pan+zoom of the canvas [#11](https://github.com/mastoryberlin/porpoise-obsidian/issues/11)
- [x] left click: select node
- [x] right click: context menu
- [x] left drag: draw box for multi-selection
- [ ] *right* drag: pan the canvas ->currently needs to be dragged with the middle button/mouse wheel
- [ ] wheel: zoom the canvas ->currently pans vertically (horizontally with Shift), while zoom needs Ctrl -->swap Ctrl+Wheel and plain Wheel so it zooms without control keys, and v-pans with Ctrl
- [ ] wheel click: fit into view (currently not handled)
# hide tasks in `_re.md` from the graph [#13](https://github.com/mastoryberlin/porpoise-obsidian/issues/13)
- no configurable filter: these auto-generated tasks should just never clutter the graph

---
# fix: right-clicking on a connector line doesn't remove it anymore [#14](https://github.com/mastoryberlin/porpoise-obsidian/issues/14)
This was a feature of the original Spatial Task Graph plugin, and it used to work in ours too until we enabled canvas pan w/ the right mouse button (issue #11).
- upon right-clicks on the canvas, check if we're above a connector edge, and if so, remove it, restoring the previous behavior for this case
- if we're *not* above a connector edge, keep the current behavior to display the context menu ("Create Note" option)
- take care not to destroy the right-drag-to-pan feature either

---