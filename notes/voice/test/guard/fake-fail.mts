let n = 0;
const t = setInterval(() => { n++; console.log(`  line_${n}  made`); if (n >= 3) { clearInterval(t); throw new Error('ElevenLabs said 401: quota_exceeded'); } }, 100);
