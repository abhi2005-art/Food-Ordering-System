// Sample data, loaded once when the database is empty.
// [name, category, image, cuisines, area, rating, offer %, offer cap]
const restaurants = [
  ['Brik Oven', 'pizza', 'pizza1.jpg', 'Italian, Pizzas, Desserts', 'High Grounds', 4.4, 60, 120],
  ['Pizza Hut', 'pizza', 'pizzahut.jpg', 'Pizzas', 'Shanti Nagar', 4.3, 50, 100],
  ['Pasta Street', 'pizza', 'pastastreet.jpg', 'Italian, Pastas, Pizzas', 'Cunningham Road', 4.5, 60, 120],
  ["La Pino'z Pizza", 'pizza', 'pino.jpg', 'Pizzas, Pastas, Italian', 'Basavanagudi', 4.3, 50, 100],
  ['Burger King', 'burger', 'BurgerKing.avif', 'Burgers, Fast Food', 'S.G. Palya', 4.2, 30, 75],
  ["McDonald's", 'burger', 'McDonald.avif', 'Burgers, Beverages', 'Koramangala', 4.4, 20, 50],
  ['KFC', 'burger', 'KFC.avif', 'Burgers, Chicken', 'BTM Layout', 4.3, 40, 80],
  ['Meat & Eat', 'burger', 'MeatandEat.avif', 'Burgers', 'Indiranagar', 4.1, 0, 0],
  ['No. 1 Burger', 'burger', 'No1Burger.avif', 'Burgers', 'HSR Layout', 4.0, 0, 0],
  ['The Creamery', 'icecream', 'creamery.avif', 'Ice Creams, Desserts', 'City Center', 4.5, 50, 100],
  ['Scoop Heaven', 'icecream', 'scoop.avif', 'Ice Creams, Shakes', 'Main Street', 4.6, 30, 80],
  ['Gelato Paradise', 'icecream', 'gelato.avif', 'Gelato, Sorbetto', 'Italian Corner', 4.7, 40, 120],
  ['Ice Cream Dreams', 'icecream', 'icecreams.avif', 'Ice Creams, Sundaes', 'Park Avenue', 4.4, 20, 50],
];

// [restaurant, name, price, image, veg, rating, description, nutrition]
const items = [
  ['Brik Oven', 'Stracciatella Pizza', 380, 'straccaiatello.png', 1, 4.3, 'Mozzarella, San Marzano sauce, confit cherry tomatoes, basil pesto and stracciatella.'],
  ['Brik Oven', 'Massive Vibe Pizza', 430, 'item2.png', 1, 4.3, 'Mozzarella and San Marzano sauce with sun-dried tomatoes, spinach, mushrooms and olives.'],
  ['Brik Oven', 'Classic Tomato Basil Pizza', 390, 'item3.png', 1, 4.2, 'Serves 1. Fresh tomato sauce, sliced tomatoes, basil and mozzarella.', 'Per 100 g: 452 kcal, carbs 57 g, protein 19 g, total fat 16 g, fibre 3.6 g, cholesterol 29 mg, sodium 1017 mg, sugar 6.1 g. Contains milk products. No nuts. Serving size 450 g.'],
  ['Brik Oven', 'Quattro Formaggi Pizza', 420, 'item5.png', 1, 4.0, 'House mozzarella, Parmesan, provolone and blue cheese over San Marzano sauce.'],
  ['Brik Oven', 'Diavola Veg Pizza', 400, 'item6.png', 1, 4.3, 'Mozzarella, San Marzano sauce and chilli peppers for a bold, spicy taste.'],
  ['Pizza Hut', 'Box Non Veg Pizza', 380, 'MyBoxNonVeg.avif', 0, 4.3, 'A boxed meal with a non-veg pizza, sides and a drink.'],
  ['Pizza Hut', 'My Box Veg', 430, 'MyBoxVeg.avif', 1, 4.3, 'A boxed meal with a veg pizza, sides and a drink.'],
  ['Pizza Hut', 'Margherita', 169, 'Margherita.avif', 1, 4.1, 'Herb-infused signature pan sauce and 100% mozzarella.', 'Pan per/med 292 kcal per 100 g. Contains gluten (wheat), soya and milk.'],
  ['Pizza Hut', 'Tandoori Paneer Pizza', 319, 'TandooriPaneer.avif', 1, 4.2, 'Spiced paneer, onion, capsicum, red paprika, tandoori sauce and mozzarella.', 'Pan per/med 335 kcal per 100 g. Contains gluten (wheat), soya and milk.'],
  ['Pizza Hut', 'Hut Treat Meal for 2 (Veg)', 499, 'HutTreatMealfor2Veg.avif', 1, 4.4, 'A veg pizza, breadsticks and a drink for two.'],
  ['Pasta Street', 'Ramen', 250, 'ramen.png', 0, 4.5, 'Japanese noodle soup with mushroom, baby corn, broccoli, pak choi, carrot, chicken and boiled egg.'],
  ['Pasta Street', 'Farmhouse Pizza', 349, 'item4.png', 1, 4.4, 'Loaded with cheese, tomato and herbs.'],
  ["La Pino'z Pizza", 'Garden Veggie Pizza', 299, 'pino.jpg', 1, 4.3, 'Onion, capsicum and tomato on a cheesy base.'],
  ["La Pino'z Pizza", 'Loaded Cheese Pizza', 329, 'pizza.avif', 1, 4.2, 'Peppers, olives, corn and a generous cheese pull.'],
  ['Burger King', 'Crispy Veg Burger', 99, 'BurgerKing.avif', 1, 4.2, 'Crispy veg patty, onion and creamy sauce.'],
  ["McDonald's", 'McVeggie Style Burger', 139, 'McDonald.avif', 1, 4.3, 'Veg patty, lettuce and mayonnaise in a sesame bun.'],
  ['KFC', 'American Classic Zinger', 199, 'KFC.avif', 0, 4.5, 'Crispy chicken fillet, lettuce and mayo.'],
  ['Meat & Eat', 'Crispy Chicken Burger', 179, 'MeatandEat.avif', 0, 4.1, 'Crunchy chicken, lettuce and mayo.'],
  ['No. 1 Burger', 'Masala Veg Burger', 89, 'No1Burger.avif', 1, 4.0, 'Spiced patty with onion rings and tangy sauce.'],
  ['The Creamery', 'Chocolate Ice Cream', 150, 'chocolate_ice_cream.avif', 1, 4.5, 'Rich, creamy chocolate ice cream made with real cocoa.'],
  ['The Creamery', 'Vanilla Ice Cream', 140, 'vanilla_ice_cream.avif', 1, 4.7, 'Fresh cream and natural vanilla beans.'],
  ['Scoop Heaven', 'Strawberry Ice Cream', 160, 'strawberry_ice_cream.avif', 1, 4.6, 'Made with real strawberries.'],
  ['Scoop Heaven', 'Mint Chocolate Chip', 170, 'mint_chocolate_chip.avif', 1, 4.8, 'Cool mint ice cream with chocolate chips.'],
  ['Gelato Paradise', 'Double Chocolate Gelato', 190, 'gelato.avif', 1, 4.7, 'Two generous scoops of dark chocolate gelato.'],
  ['Ice Cream Dreams', 'Brownie Sundae', 180, 'scoop.avif', 1, 4.4, 'Warm brownie, ice cream and chocolate sauce.'],
];

module.exports = function seed(db) {
  if (db.prepare('SELECT COUNT(*) AS n FROM restaurants').get().n > 0) return;
  const addR = db.prepare('INSERT INTO restaurants (name,category,image,cuisines,area,rating,offer_pct,offer_max) VALUES (?,?,?,?,?,?,?,?)');
  const addI = db.prepare('INSERT INTO menu_items (restaurant_id,name,price,image,veg,rating,description,nutrition) VALUES (?,?,?,?,?,?,?,?)');
  const ids = {};
  db.exec('BEGIN');
  for (const r of restaurants) ids[r[0]] = addR.run(...r).lastInsertRowid;
  for (const [rest, name, price, image, veg, rating, desc, nutrition = ''] of items) {
    addI.run(ids[rest], name, price, image, veg, rating, desc, nutrition);
  }
  db.exec('COMMIT');
};
