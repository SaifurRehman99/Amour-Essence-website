const fs = require('fs');
let code = fs.readFileSync('app/shop/[slug]/page.tsx', 'utf8');

// 1. Grid layout
code = code.replace(
  'className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start"',
  'className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-16 items-start"'
);

// 2. Image col
code = code.replace(
  '<div className="flex flex-col gap-4">',
  '<div className="md:col-span-5 lg:col-span-5 flex flex-col gap-4">'
);

// 3. Details col
code = code.replace(
  '<div className="space-y-8">',
  '<div className="md:col-span-7 lg:col-span-7 space-y-8">'
);

// 4. Image aspect & object fit
code = code.replace(
  'className="relative aspect-[4/5] bg-white/5',
  'className="relative aspect-square md:aspect-[4/5] bg-white/5'
);
code = code.replace(
  'className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"',
  'className="w-full h-full object-contain p-6 md:p-10 transition-transform duration-700 group-hover:scale-105"'
);

// 5. Bottle sizes - from ["50ml", "100ml"] to ["50ml"] and change label to "Bottle Size"
code = code.replace(
  'Select Bottle Size',
  'Bottle Size'
);
code = code.replace(
  '{["50ml", "100ml"].map((size) => (',
  '{["50ml"].map((size) => ('
);

fs.writeFileSync('app/shop/[slug]/page.tsx', code);
