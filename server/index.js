import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import os from 'os';

const app = express();
app.use(cors());
app.use(express.json());

/**
 * Smart code wrapper:
 * Handles four cases:
 *   1. Full public class with main → use as-is
 *   2. class Node{} + statements → extract classes, wrap in Main with static inner classes
 *   3. Method definitions + statements → wrap in Main
 *   4. Pure statements → wrap in Main
 */
function buildJavaCode(code) {
  // Case 1: already a full Java program with main method
  if (/public\s+static\s+void\s+main\s*\(/.test(code)) {
    const match = code.match(/(?:public\s+)?class\s+(\w+)/);
    const className = match ? match[1] : 'Main';
    return { finalCode: code, className };
  }

  // Separate top-level class definitions from standalone statements
  const { classDefs, statements } = separateClassesFromStatements(code);

  // Case 2 & 3: Has class definitions
  if (classDefs.length > 0) {
    // Convert user classes to static inner classes so they live inside Main
    const innerClasses = classDefs.map(c => makeStaticInner(c)).join('\n\n    ');
    const finalCode = `
import java.util.*;
import java.util.stream.*;

public class Main {
    ${innerClasses}

    public static void main(String[] args) throws Exception {
        new Main().run();
    }

    void run() throws Exception {
        ${statements}
    }
}
`.trim();
    return { finalCode, className: 'Main' };
  }

  // Case 4: Pure statements (no classes, may have methods)
  const { methods, stmts } = separateMethodsFromStatements(code);
  const finalCode = `
import java.util.*;
import java.util.stream.*;

public class Main {
    ${methods}

    public static void main(String[] args) throws Exception {
        new Main().run();
    }

    void run() throws Exception {
        ${stmts}
    }
}
`.trim();
  return { finalCode, className: 'Main' };
}

/**
 * Convert a class definition string to a static inner class.
 * Prepends "static" if not already present.
 */
function makeStaticInner(classDef) {
  // Remove any existing public/private/protected at class level
  return classDef
    .replace(/^\s*(public\s+|private\s+|protected\s+)?(static\s+)?class\s+/, 'static class ');
}

/**
 * Walk through code and separate:
 *  - Top-level class definitions (balanced-brace blocks starting with [modifier] class Name)
 *  - Everything else (standalone statements)
 */
function separateClassesFromStatements(code) {
  const classDefs = [];
  let statements = '';

  // Remove comments first to avoid false matches
  const stripped = code
    .replace(/\/\/[^\n]*/g, match => ' '.repeat(match.length))
    .replace(/\/\*[\s\S]*?\*\//g, match => ' '.repeat(match.length));

  let i = 0;
  let statBuf = '';

  while (i < stripped.length) {
    // Try to match a class definition start
    const classMatch = /^((?:(?:public|private|protected|abstract|final)\s+)*class\s+\w+(?:\s+extends\s+\w+)?(?:\s+implements\s+[\w,\s]+)?\s*)\{/.exec(stripped.slice(i));

    if (classMatch) {
      // Flush any pending statements
      const stmtChunk = code.slice(i - statBuf.length, i);
      statBuf = '';

      // Find matching closing brace
      const blockStart = i + classMatch[0].length - 1; // position of opening {
      let depth = 1;
      let j = blockStart + 1;
      while (j < code.length && depth > 0) {
        if (code[j] === '{') depth++;
        else if (code[j] === '}') depth--;
        j++;
      }
      classDefs.push(code.slice(i, j));
      i = j;
      // Skip whitespace / semicolons after class
      while (i < code.length && /[\s;]/.test(code[i])) i++;
    } else {
      statBuf += stripped[i];
      i++;
    }
  }

  // The remaining code (non-class parts) is the statements
  // Reconstruct from original code by removing class blocks
  let remainingCode = code;
  for (const cd of classDefs) {
    remainingCode = remainingCode.replace(cd, '\n');
  }
  statements = remainingCode.trim();

  return { classDefs, statements };
}

/**
 * Separate method declarations from top-level statements.
 * Used when there are no class definitions.
 */
function separateMethodsFromStatements(code) {
  const methodLines = [];
  const stmtLines = [];

  let inMethod = false;
  let braceCount = 0;
  let currentBlock = [];
  const lines = code.split('\n');

  for (const line of lines) {
    const isMethodSig = !inMethod && /(?:public|private|protected|static|void|int|double|String|boolean|long|float|char)[\w\s<>\[\]]*\s+\w+\s*\([^)]*\)\s*(?:throws\s+[\w,\s]+)?\s*\{/.test(line);

    if (isMethodSig) {
      inMethod = true;
      braceCount = 0;
    }

    if (inMethod) {
      currentBlock.push(line);
      braceCount += (line.match(/\{/g) || []).length;
      braceCount -= (line.match(/\}/g) || []).length;
      if (braceCount <= 0) {
        methodLines.push(...currentBlock);
        currentBlock = [];
        inMethod = false;
      }
    } else {
      stmtLines.push(line);
    }
  }

  return {
    methods: methodLines.join('\n'),
    stmts: stmtLines.join('\n'),
  };
}

app.post('/api/run-java', (req, res) => {
  const { code } = req.body;

  let finalCode, className;
  try {
    ({ finalCode, className } = buildJavaCode(code));
  } catch (e) {
    return res.json({ success: false, error: String(e) });
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'java-run-'));
  const filePath = path.join(tmpDir, `${className}.java`);
  fs.writeFileSync(filePath, finalCode);

  // Compile
  exec(`javac "${filePath}"`, (compileErr, _compileStdout, compileStderr) => {
    if (compileErr) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      return res.json({ success: false, error: compileStderr || compileErr.message });
    }

    // Run
    exec(`java -cp "${tmpDir}" ${className}`, { timeout: 5000 }, (runErr, runStdout, runStderr) => {
      fs.rmSync(tmpDir, { recursive: true, force: true });

      if (runErr) {
        if (runErr.killed) return res.json({ success: false, error: 'Execution Timed Out' });
        return res.json({ success: false, error: runStderr || runErr.message });
      }

      res.json({ success: true, output: runStdout, stderr: runStderr });
    });
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Java execution backend running on port ${PORT}`);
});
