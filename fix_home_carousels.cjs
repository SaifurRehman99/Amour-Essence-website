const fs = require('fs');

let code = fs.readFileSync('app/page.tsx', 'utf8');

const oldMensRowStart = `{/* Men's Row */}
            <div className="relative w-full">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 z-20 pointer-events-none hidden md:block">
                <h3 className="font-serif text-5xl text-white/5 -rotate-90">HOMME</h3>
              </div>
              <motion.div style={{ x: menX }} className="flex gap-6 w-max pl-[10vw] md:pl-[15vw]">`;

const newMensRowStart = `{/* Men's Row */}
            <div className="relative w-full">
              <div className="pl-[10vw] md:pl-[15vw] mb-6">
                <h3 className="font-serif text-xl tracking-[0.1em] text-white">Men's Fragrances</h3>
                <div className="w-12 h-[1px] bg-[#BFA373] mt-3"></div>
              </div>
              <motion.div style={{ x: menX }} className="flex gap-6 w-max pl-[10vw] md:pl-[15vw] pb-4">`;

code = code.replace(oldMensRowStart, newMensRowStart);

const oldWomensRowStart = `{/* Women's Row */}
            <div className="relative w-full">
              <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20 pointer-events-none hidden md:block">
                <h3 className="font-serif text-5xl text-white/5 rotate-90">FEMME</h3>
              </div>
              <motion.div style={{ x: womenX }} className="flex gap-6 w-max pl-[5vw]">`;

const newWomensRowStart = `{/* Women's Row */}
            <div className="relative w-full">
              <div className="pl-[10vw] md:pl-[15vw] mb-6">
                <h3 className="font-serif text-xl tracking-[0.1em] text-white">Women's Fragrances</h3>
                <div className="w-12 h-[1px] bg-[#BFA373] mt-3"></div>
              </div>
              <motion.div style={{ x: womenX }} className="flex gap-6 w-max pl-[10vw] md:pl-[15vw] pb-4">`;

code = code.replace(oldWomensRowStart, newWomensRowStart);

// Change object-cover to object-contain for product images in the carousel
// There are two occurrences in the carousel area.
const oldImgTag = `<img src={p.image_url} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" referrerPolicy="no-referrer" />`;
const newImgTag = `<img src={p.image_url} alt={p.name} className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-700" referrerPolicy="no-referrer" />`;

code = code.split(oldImgTag).join(newImgTag);

fs.writeFileSync('app/page.tsx', code);
