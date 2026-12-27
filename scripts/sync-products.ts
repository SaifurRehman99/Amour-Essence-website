import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, setDoc } from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const initialProducts = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    slug: 'ashborne',
    name: 'Ashborne',
    price: 4500,
    compare_at_price: 5500,
    image_url: '/ashborne-single.jpg',
    additional_images: ['/ashborne-group.jpg'],
    gender: 'men',
    fragrance_family: 'Woody Spicy',
    top_notes: ['Bergamot', 'Black Pepper'],
    heart_notes: ['Cedarwood', 'Nutmeg'],
    base_notes: ['Vetiver', 'Amber'],
    sillage: 'strong',
    longevity: '8+ Hours',
    stock: 25,
    in_stock: true,
    description: 'An intoxicating blend of dark woods, spicy black pepper, and warm amber designed for refined evening allure.',
    occasion: ['evening', 'date_night']
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    slug: 'alpha-rush',
    name: 'Alpha Rush',
    price: 3800,
    compare_at_price: 4600,
    image_url: '/assets/aistudio/alpha_rush_single_980b174f.PNG',
    additional_images: [
      '/assets/aistudio/alpha_second_a2419a0d.PNG',
      '/assets/aistudio/Gemini_Generated_Image_pauj6hpauj6hpauj_048acb5a.jpg'
    ],
    gender: 'men',
    fragrance_family: 'Fresh Citrus',
    top_notes: ['Grapefruit', 'Lemon'],
    heart_notes: ['Ginger', 'Mint'],
    base_notes: ['Sandalwood', 'Musk'],
    sillage: 'moderate',
    longevity: '8+ Hours',
    stock: 25,
    in_stock: true,
    description: 'Crisp energetic grapefruit and cooling mint rounded with smooth sandalwood for everyday confidence.',
    occasion: ['daily', 'gym', 'university']
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    slug: 'zenith-force',
    name: 'Zenith Force',
    price: 5200,
    compare_at_price: 6500,
    image_url: '/zenith-force-single.jpg',
    additional_images: ['/zenith-force-group.jpg'],
    gender: 'men',
    fragrance_family: 'Oriental Woody',
    top_notes: ['Oud', 'Cardamom'],
    heart_notes: ['Rosewood', 'Sichuan Pepper'],
    base_notes: ['Vanilla', 'Tonka Bean'],
    sillage: 'enormous',
    longevity: '10+ Hours',
    stock: 25,
    in_stock: true,
    description: 'Opulent royal oud layered with smoky cardamom and rich tonka bean for regal, commanding presence.',
    occasion: ['wedding', 'formal']
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    slug: 'velora',
    name: 'Velora',
    price: 2299,
    compare_at_price: 5000,
    image_url: '/velora-1.jpg',
    additional_images: ['/velora-2.jpg'],
    gender: 'women',
    fragrance_family: 'Floral Fruity',
    top_notes: ['Pear', 'Blackberry'],
    heart_notes: ['Jasmine', 'Orange Blossom'],
    base_notes: ['Patchouli', 'Vanilla'],
    sillage: 'moderate',
    longevity: '8+ Hours',
    stock: 25,
    in_stock: true,
    description: 'A captivating floral fragrance created for the woman who wants to be noticed without saying a word. Delicate florals blend with soft, feminine sweetness.',
    occasion: ['daily', 'office']
  },
  {
    id: '55555555-5555-5555-5555-555555555555',
    slug: 'midnight-angel',
    name: 'Midnight Angel',
    price: 4800,
    compare_at_price: 5800,
    image_url: '/midnight-angel-2.jpg',
    additional_images: ['/midnight-angel-1.jpg'],
    gender: 'women',
    fragrance_family: 'Oriental Gourmand',
    top_notes: ['Almond', 'Coffee'],
    heart_notes: ['Jasmine Sambac', 'Tuberose'],
    base_notes: ['Tonka Bean', 'Cacao'],
    sillage: 'strong',
    longevity: '8+ Hours',
    stock: 25,
    in_stock: true,
    description: 'A sensual nocturne of roasted coffee beans, bitter almond, nocturnal tuberose, and decadent dark cacao.',
    occasion: ['party', 'date_night']
  }
];

async function sync() {
  console.log("Checking Firestore products...");
  const snap = await getDocs(collection(db, "products"));
  console.log(`Current products in DB: ${snap.size}`);
  
  for (const p of initialProducts) {
    console.log(`Syncing product ${p.name} with ${1 + (p.additional_images?.length || 0)} images...`);
    await setDoc(doc(db, "products", p.id), {
      ...p,
      updated_at: new Date().toISOString()
    }, { merge: true });
  }

  console.log("Firestore products synced successfully!");
  process.exit(0);
}

sync().catch(err => {
  console.error("Sync error:", err);
  process.exit(1);
});
