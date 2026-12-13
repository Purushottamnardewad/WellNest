const PAGE_SIZE = 20;

/** One page of a list, newest first, with the totals needed to move between pages. */
const paginate = async (Model, query, { page = 1, select } = {}) => {
  const [items, total] = await Promise.all([
    Model.find(query)
      .select(select)
      // _id settles ties, so nothing repeats or goes missing between pages
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    Model.countDocuments(query),
  ]);
  return toPage(items, total, page);
};

const toPage = (items, total, page) => ({
  items,
  total,
  page,
  pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
});

/** Matches text anywhere, ignoring case. Symbols are taken literally. */
const contains = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

module.exports = { PAGE_SIZE, paginate, toPage, contains };
