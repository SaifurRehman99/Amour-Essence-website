const fs = require('fs');
let content = fs.readFileSync('app/page.tsx', 'utf8');

// Remove overflow-hidden from the h2 tags
content = content.replace(
  'gap-x-2 md:gap-x-3 overflow-hidden">',
  'gap-x-2 md:gap-x-3">'
);
content = content.replace(
  'gap-[6px] md:gap-2 overflow-hidden">',
  'gap-[6px] md:gap-2">'
);

// To ensure they are fully visible, we increase the width of the h2 or remove overflow-hidden.
// They are removed above.

fs.writeFileSync('app/page.tsx', content);
