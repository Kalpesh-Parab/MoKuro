import MenuItem from '../models/MenuItem.js';
import Addon from '../models/Addon.js';

export const getMenuItems = async (req, res, next) => {
  try {
    const items = await MenuItem.find({})
      .populate('recipe.ingredient', 'name currentStock baseUnit')
      .sort({ category: 1, name: 1 });

    // Compute live availability based on current ingredient stock
    const enrichedItems = items.map((item) => {
      const obj = item.toObject();
      let isAvailable = item.isActive;
      const missingIngredients = [];

      for (const reqIng of obj.recipe) {
        if (!reqIng.ingredient || reqIng.ingredient.currentStock < reqIng.quantityRequired) {
          isAvailable = false;
          if (reqIng.ingredient) {
            missingIngredients.push(reqIng.ingredient.name);
          }
        }
      }

      return { ...obj, isAvailable, missingIngredients };
    });

    res.json(enrichedItems);
  } catch (error) {
    next(error);
  }
};

export const createMenuItem = async (req, res, next) => {
  try {
    const created = await MenuItem.create(req.body);
    const populated = await created.populate('recipe.ingredient', 'name currentStock baseUnit');
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

export const updateMenuItem = async (req, res, next) => {
  try {
    const updated = await MenuItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('recipe.ingredient', 'name currentStock baseUnit');

    if (!updated) {
      res.status(404);
      throw new Error('Menu item not found');
    }
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

export const deleteMenuItem = async (req, res, next) => {
  try {
    await MenuItem.findByIdAndDelete(req.params.id);
    res.json({ message: 'Menu item removed' });
  } catch (error) {
    next(error);
  }
};

export const getAddons = async (req, res, next) => {
  try {
    const addons = await Addon.find({ isActive: true }).populate('ingredient', 'name currentStock baseUnit');
    res.json(addons);
  } catch (error) {
    next(error);
  }
};