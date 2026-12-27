CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL,
  compare_at_price NUMERIC,
  image_url TEXT,
  gender TEXT CHECK (gender IN ('men', 'women', 'unisex')),
  fragrance_family TEXT,
  top_notes TEXT[],
  heart_notes TEXT[],
  base_notes TEXT[],
  sillage TEXT CHECK (sillage IN ('intimate', 'moderate', 'strong', 'enormous')),
  longevity TEXT,
  intensity TEXT,
  occasion TEXT[],
  season TEXT[],
  in_stock BOOLEAN DEFAULT true,
  stock_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_products_gender ON products(gender);
CREATE INDEX idx_products_family ON products(fragrance_family);
CREATE INDEX idx_products_price ON products(price);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public profiles are viewable by everyone." ON products FOR SELECT USING (true);

INSERT INTO products (slug, name, price, gender, fragrance_family, top_notes, heart_notes, base_notes, sillage, longevity, occasion, stock_count)
VALUES 
('ashborne', 'Ashborne', 4500, 'men', 'Woody Spicy', ARRAY['Bergamot', 'Black Pepper'], ARRAY['Cedarwood', 'Nutmeg'], ARRAY['Vetiver', 'Amber'], 'strong', '8+ Hours', ARRAY['evening', 'date_night'], 50),
('alpha-rush', 'Alpha Rush', 3800, 'men', 'Fresh Citrus', ARRAY['Grapefruit', 'Lemon'], ARRAY['Ginger', 'Mint'], ARRAY['Sandalwood', 'Musk'], 'moderate', '6+ Hours', ARRAY['daily', 'gym', 'university'], 100),
('zenith-force', 'Zenith Force', 5200, 'men', 'Oriental Woody', ARRAY['Oud', 'Cardamom'], ARRAY['Rosewood', 'Sichuan Pepper'], ARRAY['Vanilla', 'Tonka Bean'], 'enormous', '10+ Hours', ARRAY['wedding', 'formal'], 30),
('velora', 'Velora', 4200, 'women', 'Floral Fruity', ARRAY['Pear', 'Blackberry'], ARRAY['Jasmine', 'Orange Blossom'], ARRAY['Patchouli', 'Vanilla'], 'moderate', '7+ Hours', ARRAY['daily', 'office'], 60),
('midnight-angel', 'Midnight Angel', 4800, 'women', 'Oriental Gourmand', ARRAY['Almond', 'Coffee'], ARRAY['Jasmine Sambac', 'Tuberose'], ARRAY['Tonka Bean', 'Cacao'], 'strong', '8+ Hours', ARRAY['party', 'date_night'], 45);
