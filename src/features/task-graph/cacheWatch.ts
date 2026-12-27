/**
 * Watches the plugin's cache files (data.json and task-cache.json) for changes
 * written by external tools (e.g. the AIDD pipeline) while Obsidian is running,
 * and distinguishes them from the plugin's own writes.
 */

export type CacheFileKind = 'data' | 'snapshot';

interface WatchEntry {
    kind: CacheFileKind;
    digest: string | null;
    onChange: (kind: CacheFileKind) => void;
}

/** Simple non-cryptographic content digest (FNV-1a), enough for change detection. */
function digest(content: string): string {
    let hash = 0x811c9dc5;
    for (let i = 0; i < content.length; i++) {
        hash ^= content.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return `${content.length}:${hash}`;
}

export class ExternalCacheWatcher {
    private entries = new Map<string, WatchEntry>();
    private ownWrites = new Set<string>();

    private readonly read: (path: string) => Promise<string | null>;

    constructor(read: (path: string) => Promise<string | null>) {
        this.read = read;
    }

    /** Registers a cache file and records its current content as the baseline. */
    async addWatch(path: string, kind: CacheFileKind, onChange: (kind: CacheFileKind) => void): Promise<void> {
        this.entries.set(path, { kind, digest: await this.digestOf(path), onChange });
    }

    /** Marks a file as being written by the plugin so ticks hold off on it. */
    beginOwnWrite(path: string): void {
        this.ownWrites.add(path);
    }

    /** Records the content written by the plugin as the new baseline for a file. */
    async recordOwnWrite(path: string): Promise<void> {
        if (this.entries.has(path)) {
            this.entries.get(path)!.digest = await this.digestOf(path);
        }
        this.ownWrites.delete(path);
    }

    /** Returns the kinds of files whose content changed externally since the last tick. */
    async tick(): Promise<CacheFileKind[]> {
        const changed: CacheFileKind[] = [];
        for (const [path, entry] of this.entries) {
            if (this.ownWrites.has(path)) continue;
            const current = await this.digestOf(path);
            if (current === entry.digest) continue;
            entry.digest = current;
            changed.push(entry.kind);
            entry.onChange(entry.kind);
        }
        return changed;
    }

    private async digestOf(path: string): Promise<string | null> {
        const content = await this.read(path);
        return content === null ? null : digest(content);
    }
}
