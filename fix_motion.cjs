const fs = require('fs');

let code = fs.readFileSync('app/page.tsx', 'utf8');

// The first 4-5 occurrences of </div> that were converted from </motion.div> are broken.
// Let's just restore them.
// Looking at the build error:
// Lines 100, 131, 132, 158, 159, 180, 181, 203, 204 are broken.
// These are all inside the hero sections!

// I'll just replace the entire hero section with the correct motion.div closers.
// Let's first read the file to see what it looks like.
