import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Ingredient from '../models/Ingredient.js';
import Addon from '../models/Addon.js';
import MenuItem from '../models/MenuItem.js';

dotenv.config();

const seedData = async () => {
  await connectDB();

  try {
    await Promise.all([
      User.deleteMany({}),
      Ingredient.deleteMany({}),
      Addon.deleteMany({}),
      MenuItem.deleteMany({}),
    ]);

    // 1. Default Owner Account
    await User.create({
      name: 'Samidha Deshmukh',
      email: 'admin@mokuro.in',
      password: 'mokuro123',
      role: 'owner',
    });

    // 2. Starter Base Inventory
    const ingredients = await Ingredient.insertMany([
      { name: 'Specialty Espresso Beans', category: 'Coffee & Tea', currentStock: 5000, baseUnit: 'g', lowStockThreshold: 500 },
      { name: 'Ceremonial Matcha Powder', category: 'Coffee & Tea', currentStock: 1000, baseUnit: 'g', lowStockThreshold: 150 },
      { name: 'Full Cream Milk', category: 'Dairy & Alternatives', currentStock: 10000, baseUnit: 'ml', lowStockThreshold: 2000 },
      { name: 'Condensed Milk', category: 'Dairy & Alternatives', currentStock: 2000, baseUnit: 'ml', lowStockThreshold: 300 },
      { name: 'Strawberry Compote', category: 'Syrups & Sauces', currentStock: 1500, baseUnit: 'ml', lowStockThreshold: 250 },
      { name: 'Butterscotch Sauce', category: 'Syrups & Sauces', currentStock: 1500, baseUnit: 'ml', lowStockThreshold: 250 },
      { name: 'Vanilla Syrup', category: 'Syrups & Sauces', currentStock: 1000, baseUnit: 'ml', lowStockThreshold: 200 },
      { name: 'Hazelnut Syrup', category: 'Syrups & Sauces', currentStock: 1000, baseUnit: 'ml', lowStockThreshold: 200 },
      { name: 'Caramel Syrup', category: 'Syrups & Sauces', currentStock: 1000, baseUnit: 'ml', lowStockThreshold: 200 },
      { name: 'Irish Syrup', category: 'Syrups & Sauces', currentStock: 1000, baseUnit: 'ml', lowStockThreshold: 200 },
      { name: 'Tiramisu Syrup', category: 'Syrups & Sauces', currentStock: 1000, baseUnit: 'ml', lowStockThreshold: 200 },
    ]);

    const ingMap = Object.fromEntries(ingredients.map((i) => [i.name, i._id]));

    // 3. Flavour Add-ons (₹40 each, 15ml syrup deduction)
    await Addon.insertMany([
      { name: 'Vanilla', price: 40, ingredient: ingMap['Vanilla Syrup'], quantityRequired: 15 },
      { name: 'Hazelnut', price: 40, ingredient: ingMap['Hazelnut Syrup'], quantityRequired: 15 },
      { name: 'Caramel', price: 40, ingredient: ingMap['Caramel Syrup'], quantityRequired: 15 },
      { name: 'Irish', price: 40, ingredient: ingMap['Irish Syrup'], quantityRequired: 15 },
      { name: 'Tiramisu', price: 40, ingredient: ingMap['Tiramisu Syrup'], quantityRequired: 15 },
    ]);

    // 4. Mo-Kuro Menu with Linked Recipes
    await MenuItem.insertMany([
      // Matcha (Prices set to 220/240/260 placeholders — easily editable in Menu UI)
      {
        name: 'Matcha Latte',
        category: 'Matcha',
        price: 220,
        allowFlavourAddons: true,
        recipe: [
          { ingredient: ingMap['Ceremonial Matcha Powder'], quantityRequired: 4 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 180 },
        ],
      },
      {
        name: 'Iced Matcha Latte',
        category: 'Matcha',
        price: 240,
        allowFlavourAddons: true,
        recipe: [
          { ingredient: ingMap['Ceremonial Matcha Powder'], quantityRequired: 4 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 180 },
        ],
      },
      {
        name: 'Iced Strawberry Matcha Latte',
        category: 'Matcha',
        price: 260,
        allowFlavourAddons: false,
        recipe: [
          { ingredient: ingMap['Ceremonial Matcha Powder'], quantityRequired: 4 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 160 },
          { ingredient: ingMap['Strawberry Compote'], quantityRequired: 25 },
        ],
      },

      // Tsumetai Kohi (Iced Coffee)
      {
        name: 'Iced Americano',
        category: 'Tsumetai Kohi (Iced Coffee)',
        price: 190,
        recipe: [{ ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 }],
      },
      {
        name: 'Iced Latte',
        category: 'Tsumetai Kohi (Iced Coffee)',
        price: 210,
        recipe: [
          { ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 180 },
        ],
      },
      {
        name: 'Iced Cappuccino',
        category: 'Tsumetai Kohi (Iced Coffee)',
        price: 210,
        recipe: [
          { ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 150 },
        ],
      },
      {
        name: 'Frappe',
        category: 'Tsumetai Kohi (Iced Coffee)',
        price: 250,
        recipe: [
          { ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 200 },
        ],
      },
      {
        name: 'Vietnamese Latte',
        category: 'Tsumetai Kohi (Iced Coffee)',
        price: 250,
        recipe: [
          { ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 20 },
          { ingredient: ingMap['Condensed Milk'], quantityRequired: 35 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 120 },
        ],
      },
      {
        name: 'Butterscotch Frappe',
        category: 'Tsumetai Kohi (Iced Coffee)',
        price: 250,
        recipe: [
          { ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 180 },
          { ingredient: ingMap['Butterscotch Sauce'], quantityRequired: 25 },
        ],
      },

      // Hotto Kohi (Hot Coffee)
      {
        name: 'Espresso',
        category: 'Hotto Kohi (Hot Coffee)',
        price: 90,
        recipe: [{ ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 10 }],
      },
      {
        name: 'Doppio',
        category: 'Hotto Kohi (Hot Coffee)',
        price: 140,
        recipe: [{ ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 }],
      },
      {
        name: 'Americano 1:4',
        category: 'Hotto Kohi (Hot Coffee)',
        price: 150,
        recipe: [{ ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 }],
      },
      {
        name: 'Long Black 1:2',
        category: 'Hotto Kohi (Hot Coffee)',
        price: 150,
        recipe: [{ ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 }],
      },
      {
        name: 'Macchiato',
        category: 'Hotto Kohi (Hot Coffee)',
        price: 130,
        recipe: [
          { ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 30 },
        ],
      },
      {
        name: 'Latte',
        category: 'Hotto Kohi (Hot Coffee)',
        price: 160,
        recipe: [
          { ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 20 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 150 },
        ],
      },
      {
        name: 'Cappuccino',
        category: 'Hotto Kohi (Hot Coffee)',
        price: 160,
        recipe: [
          { ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 130 },
        ],
      },
      {
        name: 'Cortado',
        category: 'Hotto Kohi (Hot Coffee)',
        price: 160,
        recipe: [
          { ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 60 },
        ],
      },
      {
        name: 'Flat White',
        category: 'Hotto Kohi (Hot Coffee)',
        price: 180,
        recipe: [
          { ingredient: ingMap['Specialty Espresso Beans'], quantityRequired: 18 },
          { ingredient: ingMap['Full Cream Milk'], quantityRequired: 120 },
        ],
      },
    ]);

    console.log('Mo-Kuro database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedData();