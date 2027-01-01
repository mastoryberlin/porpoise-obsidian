# autocomplete @ path refs!
This plugin is currently a sample; you're building the first piece of actual functionality:
- When a user types @ inside a note *preceded by whitespace*, display a popup menu just like e.g. the tags autocomplete list, offering relative paths available from the vault root folder
- If the user selects a folder, append a `/` to it then display another popup offerings the subfolders. Bottom line is, suggestions should always only go "one level deep" per popup menu
- In addition to files+folders present at the "current" FS position, offer `..` everywhere to access the parent folder. (Do not offer a `.` though as that would be redundant!)
- I don't know about any FS protection enforced by Obsidian upon plugins. If possible, offer files/folders outside the vault. If that's disallowed, just hide the `..` option at folder root.
- Select a menu item on click, or on key press of either TAB, ENTER, or (for folders) `/`. (In the last (slash) case, make sure to gulp the trailing slash to prevent duplicates.)
- *DO NOT* limit the files + folders offered by any means except for the "one level" rule - non-Markdown or hidden files, dot-prefixed folders ... everything should be included in the list!

# display tasks from `_done.md` as "Finished" [#4](https://github.com/mastoryberlin/porpoise-obsidian/issues/4)
Implement this feature still missing from the Task Graph feature: path-based filtering works nicely, but the status-based filters don't work (didn't so in the original plugin either!). Determine a task's status according to the following algorithm:
- does task title end with a link to a GitHub issue?
	- yes -> check issue status on GH using Octokit! Is the issue closed?
		- yes ->set task status to "Finished"
		- no ->does it have an incoming connector marking it as dependent on another task in the graph,  *OR*  does it have unresolved "blocked by" dependencies set on GH?
			- yes ->set task status to "Blocked"
			- no ->set task status to "In progress"
	- no ->set task status to "Pending"

# status-based filters [#3](https://github.com/mastoryberlin/porpoise-obsidian/issues/3)
Implement this feature still missing from the Task Graph feature: path-based filtering works nicely, but the status-based filters don't work (didn't so in the original plugin either!). Determine a task's status according to the following algorithm:
- does task title end with a link to a GitHub issue?
	- yes -> check issue status on GH using Octokit! Is the issue closed?
		- yes ->set task status to "Finished"
		- no ->does it have an incoming connector marking it as dependent on another task in the graph,  *OR*  does it have unresolved "blocked by" dependencies set on GH?
			- yes ->set task status to "Blocked"
			- no ->set task status to "In progress"
	- no ->set task status to "Pending"

# show all tasks in `_done.md` as Finished regardless of their GH issue status [#7](https://github.com/mastoryberlin/porpoise-obsidian/issues/7)


# fix: need to drag twice in order to move a node to a different position [#6](https://github.com/mastoryberlin/porpoise-obsidian/issues/6)


# on nodes with linked GH issues, display the link outside the title [#8](https://github.com/mastoryberlin/porpoise-obsidian/issues/8)
- on any change to connector lines, iterate through all pairs of nodes that have newly become connected/unconnected by the user operation
- if a pair has a link to a GitHub issue on both nodes, use Octokit to update their mutual `blockedBy` relationship accordingly:
	-

# add one-click convenience features for graph nodes [#9](https://github.com/mastoryberlin/porpoise-obsidian/issues/9)
1. clicking the "task checkbox" should toggle the task's location between {original-note} and `_done.md`, effectively toggling its status as well
2. move the GH issue link (when it exists) to the left of the file source link (bottom-right corner of task nodes)
3. when there is *no* GH issue link present, display a button (looking similar to the GH link) labeled "Mark as ready" that quickly appends an exclamation mark `!` to the end of the task title so the task gets picked up by `por prep` / `por watch`; and while it hasn't been picked up yet, relabel the button "Mark as not ready" and have it remove that character from the title

# hide tasks in `_re.md` from the graph [#13](https://github.com/mastoryberlin/porpoise-obsidian/issues/13)
- no configurable filter: these auto-generated tasks should just never clutter the graph

# improve mouse handling for pan+zoom of the canvas [#11](https://github.com/mastoryberlin/porpoise-obsidian/issues/11)
- [x] left click: select node
- [x] right click: context menu
- [x] left drag: draw box for multi-selection
- [ ] *right* drag: pan the canvas ->currently needs to be dragged with the middle button/mouse wheel
- [ ] wheel: zoom the canvas ->currently pans vertically (horizontally with Shift), while zoom needs Ctrl -->swap Ctrl+Wheel and plain Wheel so it zooms without control keys, and v-pans with Ctrl
- [ ] wheel click: fit into view (currently not handled)