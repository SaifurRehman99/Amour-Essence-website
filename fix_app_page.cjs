const fs = require('fs');
let code = fs.readFileSync('app/page.tsx', 'utf8');

code = code.replace(
  'import { getMensProducts, getWomensProducts, Product } from "@/lib/supabase/products";',
  'import { getProducts, Product } from "@/lib/supabase/products";'
);

code = code.replace(
  'const men = await getMensProducts();\n      const women = await getWomensProducts();',
  'const men = await getProducts({ gender: "men" });\n      const women = await getProducts({ gender: "women" });'
);

fs.writeFileSync('app/page.tsx', code);
