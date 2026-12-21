import { stripGithubIssueLink } from './githubIssues.ts';

/**
 * Canonical form of a task title for re-anchoring: the trailing GitHub issue
 * link and the trailing `!` are ignored, so a task whose title gains, loses or
 * updates its issue link keeps the same normalized title.
 */
export function normalizeTaskTitle(title: string): string {
    return stripGithubIssueLink(title.trim()).trim().replace(/!$/, '').trim();
}

/** Stable task id for a title under the assumption the task lives in `path`. */
export function taskIdForTitle(path: string, title: string): string {
    const cleanHeaderText = title.replace(/!$/, '').trim();
    const textHash = cleanHeaderText.substring(0, 50).replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '');
    return `${path}::#${textHash}`;
}
