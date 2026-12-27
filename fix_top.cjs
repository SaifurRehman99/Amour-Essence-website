const fs = require('fs');
let code = fs.readFileSync('app/page.tsx', 'utf8');
code = code.replace(/className="absolute top-\[60%\]/g, 'className="absolute');
fs.writeFileSync('app/page.tsx', code);
