import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";

const root = process.cwd();
const tempDir = await mkdtemp(join(tmpdir(), "focus-friend-timer-tests-"));

async function transpile(sourcePath, outputName) {
  const source = await readFile(join(root, sourcePath), "utf8");
  const result = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler
    }
  });
  const outputPath = join(tempDir, outputName);
  await writeFile(outputPath, result.outputText.replaceAll("../types", "./types.mjs"), "utf8");
  return outputPath;
}

try {
  await transpile("src/types/index.ts", "types.mjs");
  const timerStatePath = await transpile("src/utils/timerState.ts", "timerState.mjs");
  const focusSessionRecordPath = await transpile("src/utils/focusSessionRecord.ts", "focusSessionRecord.mjs");
  const {
    buildOverlaySnapshot,
    pauseTimerSession,
    resumeTimerSession,
    startTimerSession
  } = await import(`file:///${timerStatePath.replaceAll("\\", "/")}`);
  const { createFocusSessionRecord } = await import(`file:///${focusSessionRecordPath.replaceAll("\\", "/")}`);

  const now = 1_700_000_000_000;
  const customDurationMs = 7 * 60_000;
  const running = startTimerSession("focus", customDurationMs, now);

  assert.equal(running.durationMs, 420_000);
  assert.equal(running.startedAt, now);
  assert.equal(running.endAt, now + 420_000);

  const snapshot = buildOverlaySnapshot(running, "Move", false, false);
  assert.equal(snapshot.timer.durationMs, 420_000);
  assert.equal(snapshot.timer.endAt, now + 420_000);

  const requestedSnapshot = buildOverlaySnapshot(running, "Move", false, false);
  assert.equal(requestedSnapshot.timer.durationMs, 420_000);

  const paused = pauseTimerSession(running, now + 120_000);
  assert.equal(paused.durationMs, 420_000);
  assert.equal(paused.pausedRemainingMs, 300_000);
  assert.equal(paused.remainingMs, 300_000);

  const resumed = resumeTimerSession(paused, now + 180_000);
  assert.equal(resumed.durationMs, 420_000);
  assert.equal(resumed.endAt, now + 480_000);

  const completedFocusRecord = createFocusSessionRecord("focus", running, "Writing", now + customDurationMs);
  assert.ok(completedFocusRecord);
  assert.equal(completedFocusRecord.tag, "Writing");
  assert.equal(completedFocusRecord.startedAt, now);
  assert.equal(completedFocusRecord.completedAt, now + customDurationMs);
  assert.equal(completedFocusRecord.durationMs, customDurationMs);

  assert.equal(createFocusSessionRecord("break", startTimerSession("break", 5 * 60_000, now), "Break", now + 300_000), null);
  assert.equal(createFocusSessionRecord("focus", paused, "Paused", now + 300_000), null);
  assert.equal(createFocusSessionRecord("focus", { ...running, status: "idle" }, "Cancelled", now + 300_000), null);
  assert.equal(createFocusSessionRecord("focus", { ...running, status: "complete" }, "Already complete", now + 300_000), null);

  console.log("timer-state tests passed");
} finally {
  await rm(tempDir, { recursive: true, force: true });
}
