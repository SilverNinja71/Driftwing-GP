let n = 0;
const t = setInterval(() => { n++; console.log(`  line_${n}  made`); if (n >= 10) { clearInterval(t); console.log('Made 10, kept 0.'); } }, 100);
