const fs = require('fs');

let code = fs.readFileSync('app/page.tsx', 'utf8');

// Replace the section wrapper to remove sticky scroll
const oldSection = /<section ref={carouselRef} className="relative h-\[200vh\] bg-\[#030303\] z-10 border-t border-white\/5">[\s\S]*?<div className="sticky top-0 h-screen w-full flex flex-col justify-center overflow-hidden py-10">/;
const newSection = `<section className="relative bg-[#030303] z-10 border-t border-white/5 py-24">
        <div className="w-full flex flex-col justify-center overflow-hidden">`;
code = code.replace(oldSection, newSection);

// Replace Men's Row motion.div
const oldMensMotion = `<motion.div style={{ x: menX }} className="flex gap-6 w-max pl-[10vw] md:pl-[15vw] pb-4">`;
const newMensScroll = `<div className="flex gap-6 overflow-x-auto snap-x snap-mandatory px-[10vw] md:px-[15vw] pb-8 hide-scrollbar">`;
code = code.replace(oldMensMotion, newMensScroll);

// Replace Women's Row motion.div
const oldWomensMotion = `<motion.div style={{ x: womenX }} className="flex gap-6 w-max pl-[10vw] md:pl-[15vw] pb-4">`;
const newWomensScroll = `<div className="flex gap-6 overflow-x-auto snap-x snap-mandatory px-[10vw] md:px-[15vw] pb-8 hide-scrollbar">`;
code = code.replace(oldWomensMotion, newWomensScroll);

// Also need to add flex-shrink-0 to the Link wrapper for scroll
const oldLink = /className="block w-\[200px\] md:w-\[260px\] group"/g;
const newLink = `className="block w-[200px] md:w-[260px] flex-shrink-0 snap-start group"`;
code = code.replace(oldLink, newLink);

// change the closing motion.divs to regular divs
code = code.replace(/<\/motion\.div>/g, '</div>');

fs.writeFileSync('app/page.tsx', code);
