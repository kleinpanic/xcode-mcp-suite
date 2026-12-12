/**
 * Example: Full build + test cycle using the Xcode MCP SDK.
 *
 * Usage:
 *   XCODE_HOST=collins-pro npx tsx examples/build-and-test.ts
 */

import { withXcodeSession } from "@kleinpanic/xcode-mcp-sdk";

const host = process.env["XCODE_HOST"] ?? "";

await withXcodeSession({ host }, async (session) => {
  console.log("--- Build & Test Cycle ---\n");

  // Step 1: Build (throws XcodeBuildError when the build has errors)
  console.log("Building...");
  let warningCount = 0;
  try {
    const build = await session.buildProject();
    warningCount = build.errors.filter((e) => e.classification === "warning").length;
    console.log(`Build ${build.buildResult} with ${warningCount} warning(s).\n`);
  } catch (err) {
    console.error("Build failed:", err);
    process.exit(1);
  }

  // Step 2: Run tests
  console.log("Running tests...");
  const tests = await session.runAllTests();
  console.log(
    `Results: ${tests.counts.passed} passed, ${tests.counts.failed} failed, ` +
      `${tests.counts.skipped} skipped\n`,
  );

  const failed = tests.results.filter((t) => t.state === "failed");
  if (failed.length > 0) {
    console.log("Failures:");
    for (const f of failed) {
      console.log(`  ${f.displayName} (${f.identifier})`);
    }
    process.exit(1);
  }

  // Step 3: Check diagnostics
  console.log("\nChecking diagnostics...");
  const issues = await session.listNavigatorIssues();
  const errors = issues.issues.filter((d) => d.severity === "error");
  if (errors.length > 0) {
    console.log(`${errors.length} remaining error(s):`);
    for (const e of errors) {
      console.log(`  ${e.file ?? "?"}:${e.line ?? "?"}: ${e.message}`);
    }
  } else {
    console.log("No errors.");
  }

  console.log("\n--- Done ---");
});