/**
 * Regression guard for examples/: the runnable examples must stay in sync
 * with the SDK's public API. They had drifted to a draft API
 * (cleanBuildFolder, runSwiftREPL, getSwiftUIPreview, getDiagnostics,
 * build.warnings, tests.passed) that XcodeSession never exported, so every
 * documented `npx tsx examples/<file>` run crashed at runtime with
 * "session.<method> is not a function" and the files did not type-check.
 *
 * The examples are run by tsx as ES modules and are not covered by any
 * package typecheck, so this test type-checks them directly against the
 * SDK sources with the repo's strictness flags.
 */
import { describe, it, expect } from "vitest";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";

const ROOT = process.cwd();

function exampleFiles(): string[] {
  return readdirSync(resolve(ROOT, "examples"))
    .filter((f) => f.endsWith(".ts"))
    .sort()
    .map((f) => resolve(ROOT, "examples", f));
}

function typecheckExamples(): string[] {
  const options: ts.CompilerOptions = {
    strict: true,
    noUncheckedIndexedAccess: true,
    exactOptionalPropertyTypes: true,
    target: ts.ScriptTarget.ES2022,
    // tsx runs the examples as ES modules with top-level await; NodeNext
    // would treat them as CommonJS because the root package.json has no
    // "type": "module".
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    esModuleInterop: true,
    skipLibCheck: true,
    noEmit: true,
    types: ["node"],
    baseUrl: ROOT,
    paths: { "@kleinpanic/xcode-mcp-sdk": ["packages/sdk/src/index.ts"] },
  };
  const program = ts.createProgram(exampleFiles(), options);
  return ts
    .getPreEmitDiagnostics(program)
    .map((d) => {
      const where =
        d.file && d.start !== undefined
          ? `${d.file.fileName}:${d.file.getLineAndCharacterOfPosition(d.start).line + 1}`
          : "";
      return `${where} TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`;
    });
}

describe("examples stay in sync with the SDK API", () => {
  it("finds the runnable examples", () => {
    expect(exampleFiles().length).toBeGreaterThan(0);
  });

  it("type-checks every example against packages/sdk/src", () => {
    expect(typecheckExamples()).toEqual([]);
  });
});