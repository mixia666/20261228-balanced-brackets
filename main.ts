// Balanced brackets checker.
//
// Reads the single /input/<id>.in file and writes /output/<id>.out with one
// line per input line: "true" when the line's brackets () [] {} are balanced
// and properly nested, "false" otherwise. Every other character is ignored.
//
// Lines end at LF and nowhere else. The scan works on raw bytes: the six
// bracket characters and LF are ASCII, and no byte of a multi-byte UTF-8
// sequence can equal an ASCII byte, so text in any script, a BOM, NUL bytes
// and separator characters such as U+2028 pass through harmlessly. The open
// brackets live on an explicit stack, so nests tens of thousands deep are
// fine and nothing recurses.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";

const LF = 10;
const OPEN_PAREN = 40; // (
const CLOSE_PAREN = 41; // )
const OPEN_BRACKET = 91; // [
const CLOSE_BRACKET = 93; // ]
const OPEN_BRACE = 123; // {
const CLOSE_BRACE = 125; // }

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
if (!inputName) throw new Error(`no .in file in ${inputDir}`);
const id = inputName.slice(0, -".in".length);
const data = readFileSync(`${inputDir}/${inputName}`);

const answers: string[] = [];
let stack = new Uint8Array(16384);
let depth = 0;
let failed = false;

function finishLine(): void {
  answers.push(!failed && depth === 0 ? "true\n" : "false\n");
  depth = 0;
  failed = false;
}

for (let i = 0; i < data.length; i++) {
  const byte = data[i];
  if (byte === LF) {
    finishLine();
  } else if (failed) {
    // The line is already unbalanced; only its LF still matters.
    continue;
  } else if (byte === OPEN_PAREN || byte === OPEN_BRACKET || byte === OPEN_BRACE) {
    if (depth === stack.length) {
      const bigger = new Uint8Array(stack.length * 2);
      bigger.set(stack);
      stack = bigger;
    }
    stack[depth++] = byte + (byte === OPEN_PAREN ? 1 : 2);
  } else if (byte === CLOSE_PAREN || byte === CLOSE_BRACKET || byte === CLOSE_BRACE) {
    if (depth === 0 || stack[depth - 1] !== byte) {
      failed = true;
    } else {
      depth--;
    }
  }
  // Every other byte is ignored entirely.
}

// The brief ends the file with a trailing LF, so the loop above has already
// answered every line. A final line without its LF (outside the brief) still
// gets its answer; an empty file has no lines and an empty answer.
if (data.length > 0 && data[data.length - 1] !== LF) finishLine();

mkdirSync(outputDir, { recursive: true });
writeFileSync(`${outputDir}/${id}.out`, answers.join(""));
