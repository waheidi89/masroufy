// A category that old payments use is kept out of sight, so they keep their name and icon.
export const removeCategories = ({ categories, payments }, ids) => categories.flatMap(c => {
  if (!ids.includes(c.id)) return [c];
  return payments.some(p => p.category === c.id) ? [{ ...c, hidden: true, deleted: true }] : [];
});
