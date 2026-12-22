import type { GraphBoard, TaskCacheItem } from './main.ts';
import { remapGraphReferences } from './groups.ts';
import { normalizeTaskTitle } from './taskIdentity.ts';

export interface ReanchorOrphan {
    id: string;
    title: string;
    path: string;
}

const MAX_ORPHANS = 200;

/**
 * Tracks task ids per note across updates. When a task's id changes only
 * because its title gained, lost or updated a trailing GitHub issue link (or
 * the task moved to another note with the same normalized title), the old id is
 * re-anchored to the new one instead of being treated as a deletion.
 */
export class ReanchorTracker {
    private orphanList: ReanchorOrphan[] = [];

    update(path: string, previous: TaskCacheItem[] | undefined, next: TaskCacheItem[]): { remap: Record<string, string> } {
        const prev = previous ?? [];
        const nextIds = new Set(next.map(task => task.id));
        const prevIds = new Set(prev.map(task => task.id));
        const dropped = prev.filter(task => !nextIds.has(task.id));
        const fresh = next.filter(task => !prevIds.has(task.id));

        const droppedByTitle = new Map<string, TaskCacheItem[]>();
        for (const task of dropped) {
            const title = normalizeTaskTitle(task.text);
            droppedByTitle.set(title, [...(droppedByTitle.get(title) ?? []), task]);
        }
        const freshByTitle = new Map<string, TaskCacheItem[]>();
        for (const task of fresh) {
            const title = normalizeTaskTitle(task.text);
            freshByTitle.set(title, [...(freshByTitle.get(title) ?? []), task]);
        }

        const remap: Record<string, string> = {};
        const newOrphans: ReanchorOrphan[] = [];
        for (const [title, droppedTasks] of droppedByTitle) {
            const freshTasks = freshByTitle.get(title) ?? [];
            if (droppedTasks.length === 1 && freshTasks.length === 1) {
                remap[droppedTasks[0]!.id] = freshTasks[0]!.id;
                continue;
            }
            for (const task of droppedTasks) {
                newOrphans.push({ id: task.id, title, path: task.path });
            }
        }

        for (const [title, freshTasks] of freshByTitle) {
            if (droppedByTitle.has(title)) continue;
            if (freshTasks.length !== 1) continue;
            const matches = this.orphanList.filter(orphan => orphan.title === title);
            if (matches.length !== 1) continue;
            const orphan = matches[0]!;
            remap[orphan.id] = freshTasks[0]!.id;
            this.orphanList = this.orphanList.filter(candidate => candidate !== orphan);
        }

        for (const orphan of newOrphans) {
            this.orphanList.push(orphan);
            if (this.orphanList.length > MAX_ORPHANS) this.orphanList.shift();
        }

        return { remap };
    }

    orphans(): ReadonlyArray<ReanchorOrphan> {
        return this.orphanList;
    }

    orphanCount(): number {
        return this.orphanList.length;
    }
}

/** Rewrites task-id references in boards and done origins after a re-anchor. */
export function applyReanchor(settings: { boards: GraphBoard[]; doneOrigins: Record<string, string> }, remap: Record<string, string>): void {
    if (Object.keys(remap).length === 0) return;
    for (const board of settings.boards) {
        board.data = remapGraphReferences(board.data, id => remap[id] ?? id);
    }
    const origins = settings.doneOrigins;
    for (const key of Object.keys(origins)) {
        const mapped = remap[key];
        if (mapped === undefined || mapped === key) continue;
        const value = origins[key]!;
        delete origins[key];
        origins[mapped] = value;
    }
}
