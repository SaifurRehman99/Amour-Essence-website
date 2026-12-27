const fs = require('fs');
let code = fs.readFileSync('app/shop/[slug]/page.tsx', 'utf8');

const galleryHtml = `
            <div className="absolute top-4 left-4 bg-[#020203]/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-indigo-500/30 text-[10px] font-mono uppercase tracking-widest text-indigo-300">
              {product.gender}
            </div>
          </div>
          
          {allImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2 mt-4">
              {allImages.map((img, idx) => (
                <button 
                  key={idx} 
                  onClick={() => setActiveImageIndex(idx)}
                  className={\`relative w-20 h-24 flex-shrink-0 rounded-lg overflow-hidden border transition-all \${activeImageIndex === idx ? 'border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.3)]' : 'border-white/10 opacity-60 hover:opacity-100 hover:border-white/30'}\`}
                >
                  <img src={img} alt={\`\${product.name} \${idx + 1}\`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>
          )}
          
          <div>
`;
code = code.replace(/<div className="absolute top-4 left-4[\s\S]*?<\/div>[\s\S]*?<\/div>/, galleryHtml);

fs.writeFileSync('app/shop/[slug]/page.tsx', code);
