const fs = require('fs');
let content = fs.readFileSync('app/page.tsx', 'utf8');

const transformMatch = '  const titleOpacity = useTransform(heroProgress, [0, 0.15], [1, 0]);\n  const titleY = useTransform(heroProgress, [0, 0.15], [0, -50]);';
const transforms = `  const titleOpacity = useTransform(heroProgress, [0, 0.15], [1, 0]);
  const titleY = useTransform(heroProgress, [0, 0.15], [0, -50]);
  
  const subtitleLeftX = useTransform(heroProgress, [0, 0.08], ["-100px", "0px"]);
  const subtitleRightX = useTransform(heroProgress, [0, 0.08], ["100px", "0px"]);
  const subtitleOpacity = useTransform(heroProgress, [0, 0.05], [0, 1]);`;

content = content.replace(transformMatch, transforms);

const jsxMatch = `              <h1 className="font-serif text-5xl md:text-8xl tracking-[0.1em] font-light text-white mt-2">
                ESSENCE
              </h1>
              <p className="tracking-[0.4em] uppercase text-[9px] md:text-xs mt-8 text-[#BFA373]/70">
                Scroll to Experience
              </p>`;

const jsxReplace = `              <h1 className="font-serif text-5xl md:text-8xl tracking-[0.1em] font-light text-white mt-2">
                ESSENCE
              </h1>
              
              <div className="flex justify-center items-center mt-6 text-[10px] md:text-xs uppercase tracking-[0.25em] font-light w-full">
                <motion.span style={{ x: subtitleLeftX, opacity: subtitleOpacity }} className="inline-block text-[#BFA373]/90 mr-[6px]">
                  REDOLENCE
                </motion.span>
                <motion.span style={{ opacity: subtitleOpacity }} className="inline-block text-white italic mr-[6px]">
                  THAT WHISPERS
                </motion.span>
                <motion.span style={{ x: subtitleRightX, opacity: subtitleOpacity }} className="inline-block text-[#BFA373]/90">
                  DESIRE
                </motion.span>
              </div>

              <p className="tracking-[0.4em] uppercase text-[8px] md:text-[10px] mt-8 text-[#BFA373]/40">
                Scroll to Experience
              </p>`;

content = content.replace(jsxMatch, jsxReplace);

fs.writeFileSync('app/page.tsx', content);
