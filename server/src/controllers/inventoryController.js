import Ingredient from '../models/Ingredient.js';
import AuditLog from '../models/AuditLog.js';
import { toBaseUnit, formatStockDisplay } from '../utils/unitConverter.js';

export const getIngredients = async (req, res, next) => {
  try {
    const ingredients = await Ingredient.find({}).sort({
      category: 1,
      name: 1,
    });
    res.json(ingredients);
  } catch (error) {
    next(error);
  }
};

export const createIngredient = async (req, res, next) => {
  try {
    const {
      name,
      category,
      quantity,
      unit,
      lowStockThreshold,
      costPerBaseUnit,
    } = req.body;
    const { baseQuantity, baseUnit } = toBaseUnit(quantity, unit);
    const { baseQuantity: baseThreshold } = toBaseUnit(
      lowStockThreshold || 0,
      unit,
    );

    const ingredient = await Ingredient.create({
      name,
      category,
      currentStock: baseQuantity,
      baseUnit,
      lowStockThreshold: baseThreshold || 500,
      costPerBaseUnit: Number(costPerBaseUnit) || 0,
    });

    await AuditLog.create({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'INVENTORY_ADDED',
      target: ingredient.name,
      details: `Added new ingredient with opening stock ${formatStockDisplay(baseQuantity, baseUnit)}`,
    });

    res.status(201).json(ingredient);
  } catch (error) {
    next(error);
  }
};

export const restockIngredient = async (req, res, next) => {
  try {
    const { quantity, unit, mode = 'add' } = req.body;
    const ingredient = await Ingredient.findById(req.params.id);
    if (!ingredient) {
      res.status(404);
      throw new Error('Ingredient not found');
    }

    const prevStock = ingredient.currentStock;
    const { baseQuantity } = toBaseUnit(quantity, unit || ingredient.baseUnit);

    if (mode === 'set') {
      ingredient.currentStock = Math.max(0, baseQuantity);
    } else {
      ingredient.currentStock += baseQuantity;
    }

    await ingredient.save();

    await AuditLog.create({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'INVENTORY_RESTOCKED',
      target: ingredient.name,
      details: `${mode === 'set' ? 'Set stock' : `Added ${quantity} ${unit || ingredient.baseUnit}`} (${formatStockDisplay(prevStock, ingredient.baseUnit)} → ${formatStockDisplay(ingredient.currentStock, ingredient.baseUnit)})`,
    });

    res.json(ingredient);
  } catch (error) {
    next(error);
  }
};

export const deleteIngredient = async (req, res, next) => {
  try {
    const ingredient = await Ingredient.findByIdAndDelete(req.params.id);
    if (ingredient) {
      await AuditLog.create({
        user: req.user._id,
        userName: req.user.name,
        userRole: req.user.role,
        action: 'INVENTORY_DELETED',
        target: ingredient.name,
        details: `Deleted ingredient (remaining stock was ${formatStockDisplay(ingredient.currentStock, ingredient.baseUnit)})`,
      });
    }
    res.json({ message: 'Ingredient deleted' });
  } catch (error) {
    next(error);
  }
};
