// scripts/stream-demo.ts - cut a stream at every possible byte. No model needed.
import assert from "node:assert/strict";
import { readLines } from "../src/lib/read-lines";

const wire = '{"text":"Hi "}\n{"text":"😀"}\n{"done":true}\n';
const bytes = new TextEncoder().encode(wire);

function streamOf(...chunks: Uint8Array[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

async function main() {
  const oneCut = [bytes.slice(0, 20), bytes.slice(20)];
  console.log("Raw pieces:", oneCut.map((chunk) => new TextDecoder().decode(chunk)));

  const lines = [];
  for await (const line of readLines(streamOf(...oneCut))) lines.push(line);
  console.log("Whole lines:", lines);

  for (let cut = 0; cut <= bytes.length; cut++) {
    let joined = "";
    for await (const line of readLines(streamOf(bytes.slice(0, cut), bytes.slice(cut)))) joined += `${line}\n`;
    assert.equal(joined, wire);
  }
  console.log(`Same lines for all ${bytes.length + 1} possible cuts.`);
}

main();
