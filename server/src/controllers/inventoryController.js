import Ingredient from '../models/Ingredient.js';
import { toBaseUnit } from '../utils/unitConverter.js';

export const getIngredients = async (req, res, next) => {
  try {
    const ingredients = await Ingredient.find({}).sort({ category: 1, name: 1 });
    res.json(ingredients);
  } catch (error) {
    next(error);
  }
};

export const createIngredient = async (req, res, next) => {
  try {
    const { name, category, quantity, unit, lowStockThreshold, costPerBaseUnit } = req.body;
    const { baseQuantity, baseUnit } = toBaseUnit(quantity, unit);
    const { baseQuantity: baseThreshold } = toBaseUnit(lowStockThreshold || 0, unit);

    const ingredient = await Ingredient.create({
      name,
      category,
      currentStock: baseQuantity,
      baseUnit,
      lowStockThreshold: baseThreshold || 500,
      costPerBaseUnit: Number(costPerBaseUnit) || 0,
    });

    res.status(201).json(ingredient);
  } catch (error) {
    next(error);
  }
};

export const restockIngredient = async (req, res, next) => {
  try {
    const { quantity, unit, mode = 'add' } = req.body; // mode: 'add' or 'set'
    const ingredient = await Ingredient.findById(req.params.id);
    if (!ingredient) {
      res.status(404);
      throw new Error('Ingredient not found');
    }

    const { baseQuantity } = toBaseUnit(quantity, unit || ingredient.baseUnit);

    if (mode === 'set') {
      ingredient.currentStock = Math.max(0, baseQuantity);
    } else {
      ingredient.currentStock += baseQuantity;
    }

    await ingredient.save();
    res.json(ingredient);
  } catch (error) {
    next(error);
  }
};

export const deleteIngredient = async (req, res, next) => {
  try {
    await Ingredient.findByIdAndDelete(req.params.id);
    res.json({ message: 'Ingredient deleted' });
  } catch (error) {
    next(error);
  }
};