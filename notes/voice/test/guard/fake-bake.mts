// Prints a line every 200 ms, like gen-voice; line 5 is the fallback message.
let n = 0;
const t = setInterval(() => {
  n++;
  if (n === 5) console.log("  ElevenLabs won't take model eleven_v4_turbo here; switching to eleven_multilingual_v2 for the rest of this run.");
  else console.log(`  line_${n}  made`);
  if (n >= 40) { clearInterval(t); console.log('finished all 40'); }
}, 200);
