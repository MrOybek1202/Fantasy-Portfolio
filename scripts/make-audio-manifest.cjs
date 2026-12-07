// Run after adding sound files:  node scripts/make-audio-manifest.cjs
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'assets', 'audio');
const files = fs.readdirSync(dir).filter(f => /\.(mp3|ogg|wav|m4a)$/i.test(f)).sort();
fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ files }, null, 2) + '\n');
console.log(files.length + ' file(s) listed in assets/audio/manifest.json');
