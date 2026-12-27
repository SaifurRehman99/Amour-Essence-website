const fs = require('fs');

// To ensure they aren't completely blocked or zero opacity, we can just remove opacity transforms entirely for a test
// but the user wants them to appear on scroll. So we should make sure the values are correctly typed as numbers
// or strings, and the DOM structure is sound.

// Let's actually remove the `display: "none"` logic and see if just pure absolute positioning with explicit z-index works, 
// and change the `useTransform` to not hit exactly 0 opacity, but 0.01 or something, just in case Framer Motion optimizes it out.

let content = fs.readFileSync('app/page.tsx', 'utf8');

content = content.replace(
  'const story1Opacity = useTransform(heroProgress, [0.15, 0.25, 0.35], [0, 1, 0]);',
  'const story1Opacity = useTransform(heroProgress, [0.1, 0.25, 0.4], [0, 1, 0]);'
);
content = content.replace(
  'const story2Opacity = useTransform(heroProgress, [0.35, 0.45, 0.55], [0, 1, 0]);',
  'const story2Opacity = useTransform(heroProgress, [0.3, 0.45, 0.6], [0, 1, 0]);'
);
content = content.replace(
  'const ctaOpacity = useTransform(heroProgress, [0.55, 0.7, 0.9], [0, 1, 0]);',
  'const ctaOpacity = useTransform(heroProgress, [0.5, 0.7, 0.9], [0, 1, 0]);'
);

content = content.replace(
  'const story2LeftX = useTransform(heroProgress, [0.35, 0.45], ["-100%", "0%"]);',
  'const story2LeftX = useTransform(heroProgress, [0.3, 0.45], ["-100px", "0px"]);'
);
content = content.replace(
  'const story2RightX = useTransform(heroProgress, [0.35, 0.45], ["100%", "0%"]);',
  'const story2RightX = useTransform(heroProgress, [0.3, 0.45], ["100px", "0px"]);'
);

content = content.replace(
  'const ctaLeftX = useTransform(heroProgress, [0.55, 0.7], ["-50%", "0%"]);',
  'const ctaLeftX = useTransform(heroProgress, [0.5, 0.7], ["-100px", "0px"]);'
);
content = content.replace(
  'const ctaRightX = useTransform(heroProgress, [0.55, 0.7], ["50%", "0%"]);',
  'const ctaRightX = useTransform(heroProgress, [0.5, 0.7], ["100px", "0px"]);'
);

// Remove the display none logic that might be breaking it
content = content.replace(/, display: [a-zA-Z0-9_]+/g, '');
content = content.replace(/const [a-zA-Z0-9_]+Display = useTransform\(.*?\);\n/g, '');


fs.writeFileSync('app/page.tsx', content);
