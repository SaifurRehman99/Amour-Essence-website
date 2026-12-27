const fs = require('fs');

let content = fs.readFileSync('app/page.tsx', 'utf8');

// The user wants the image pulled down a bit, meaning it shouldn't go as far up.
// Let's change bottleY from -15vh to -10vh.
content = content.replace(
  'const bottleY = useTransform(heroProgress, [0, 0.15, 0.25], ["0vh", "0vh", "-15vh"]);',
  'const bottleY = useTransform(heroProgress, [0, 0.15, 0.25], ["0vh", "0vh", "-10vh"]);'
);

// We must raise the text container so it doesn't get pushed off the bottom of the screen.
// We'll change top-[68%] to top-[55%] so it perfectly overlaps the dark gradient bottom of the bottle.
content = content.replace(
  'className="absolute z-40 top-[68%] w-full flex justify-center pointer-events-none px-4"',
  'className="absolute z-40 top-[55%] md:top-[60%] w-full flex justify-center pointer-events-none px-4"'
);

// Let's also adjust the timing so they don't fade out too late. The timing of 600vh is good, but just to be sure it's smooth.
// Keep existing timings, they are mathematically solid.

fs.writeFileSync('app/page.tsx', content);
