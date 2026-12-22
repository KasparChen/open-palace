/**
 * Centralized path resolution for Open Palace data directory.
 * All data lives under ~/.open-palace/ by default.
 */

import { lstatSync, realpathSync } from "node:fs";
import path from "node:path";
import os from "node:os";

let dataDir: string | null = null;

export function setDataDir(dir: string): void {
  dataDir = dir;
}

export function getDataDir(): string {
  if (dataDir) return dataDir;
  return path.join(os.homedir(), ".open-palace");
}

// Resolve from the real data root. A new component may have no existing
// ancestors below it. Reject links even when their targets do not exist yet.
function dataPath(...segments: string[]): string {
  let current = realpathSync(getDataDir());
  for (const segment of segments) {
    if (!segment || segment === "." || segment === ".." || /[\\/:\0]/.test(segment)) {
      throw new Error("Invalid component path segment");
    }
    current = path.join(current, segment);
    if (lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error("Symbolic link in component path");
    }
  }
  return current;
}

function componentPath(type: string, key: string, ...files: string[]): string {
  return dataPath("components", type, ...key.split("/"), ...files);
}

export const paths = {
  root: () => getDataDir(),
  config: () => path.join(getDataDir(), "config.yaml"),
  gitDir: () => path.join(getDataDir(), ".git"),

  // Index
  masterIndex: () => dataPath("index", "master.md"),
  weeklyDir: () => path.join(getDataDir(), "index", "weekly"),
  monthlyDir: () => path.join(getDataDir(), "index", "monthly"),

  // Entities
  entitiesDir: () => path.join(getDataDir(), "entities"),
  entity: (id: string) => path.join(getDataDir(), "entities", `${id}.yaml`),

  // Components
  componentsDir: () => dataPath("components"),
  componentTypeDir: (type: string) => dataPath("components", type),
  componentDir: (type: string, key: string) => componentPath(type, key),
  componentSummary: (type: string, key: string) =>
    componentPath(type, key, "summary.md"),
  componentChangelog: (type: string, key: string) =>
    componentPath(type, key, "changelog.yaml"),
  componentRawDir: (type: string, key: string) =>
    componentPath(type, key, "raw"),

  // Global changelogs
  changelogsDir: () => path.join(getDataDir(), "changelogs"),
  globalChangelog: (yearMonth: string) =>
    path.join(getDataDir(), "changelogs", `${yearMonth}.yaml`),

  // Scratch (Working Memory)
  scratchDir: () => path.join(getDataDir(), "scratch"),
  scratchFile: (date: string) =>
    path.join(getDataDir(), "scratch", `${date}.yaml`),

  // Sync
  syncDir: () => path.join(getDataDir(), "sync"),
  syncHostDir: (host: string) => path.join(getDataDir(), "sync", host),
  syncMappings: (host: string) =>
    path.join(getDataDir(), "sync", host, "mappings.yaml"),
  syncState: (host: string) =>
    path.join(getDataDir(), "sync", host, "sync-state.yaml"),
  workspaceBackupDir: () => path.join(getDataDir(), "sync", "workspace-backup"),

  // Memory Ingest
  memoryIngestState: () => path.join(getDataDir(), "ingest-state.yaml"),

  // Snapshot
  snapshot: () => path.join(getDataDir(), "snapshot.yaml"),

  // Relationship profile
  relationshipProfile: (entityId: string) =>
    componentPath("relationships", entityId, "profile.yaml"),

  // Archive (Memory Decay)
  archiveDir: () => path.join(getDataDir(), "archive"),
  archiveComponentChangelog: (type: string, key: string, month: string) =>
    dataPath("archive", "components", type, ...key.split("/"), `changelog-archived-${month}.yaml`),
  archiveChangelogsDir: () =>
    path.join(getDataDir(), "archive", "changelogs"),
  decayState: () => path.join(getDataDir(), "decay-state.yaml"),
  accessLog: () => path.join(getDataDir(), "access-log.yaml"),
};
