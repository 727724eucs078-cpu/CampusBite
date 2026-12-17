require("dotenv").config();
const mongoose = require("mongoose");
const Food = require("./models/Food");
const sample = [
  ["Masala Dosa","Crispy dosa with chutney and sambar","Breakfast",50,"🥞",true],
  ["Idli & Sambar","Soft idlis served with fresh sambar","Breakfast",35,"🍽️",false],
  ["Veg Fried Rice","Rice tossed with fresh vegetables","Lunch",80,"🍚",true],
  ["South Indian Meals","A wholesome traditional meal","Lunch",100,"🍛",true],
  ["Veg Burger","Crispy patty with fresh vegetables","Snacks",70,"🍔",false],
  ["Cheese Sandwich","Toasted sandwich with melted cheese","Snacks",55,"🥪",false],
  ["Fresh Lime Juice","Refreshing lime drink","Drinks",30,"🍋",false],
  ["Cold Coffee","Chilled creamy coffee","Drinks",60,"🥤",true]
].map(([name,description,category,price,emoji,popular]) => ({name,description,category,price,emoji,popular,available:true}));

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await Food.deleteMany({});
  await Food.insertMany(sample);
  console.log(`Seeded ${sample.length} food items`);
  await mongoose.disconnect();
})().catch(err => { console.error(err); process.exit(1); });
