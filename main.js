//product inventory keys: name, quantity
const inventory = [];

//validate and normalize inputs
const parseName = (name) => {
  if (typeof name !== "string") throw new TypeError("name must be a string");
  const n = name.trim().toLowerCase();
  if (n.length === 0) throw new RangeError("name is empty");
  return n;
};

const parseQuantity = (quantity) => {
  let q;
  if (typeof quantity === "number") q = quantity;
  else if (typeof quantity === "string") {
    const s = quantity.trim();
    if (!/^\d+$/.test(s)) throw new TypeError("quantity must be digits only");
    q = Number(s);
  } else throw new TypeError("quantity must be a number or a digit string");

  if (!Number.isSafeInteger(q) || q <= 0)
    throw new RangeError("quantity must be a positive integer");
  return q;
};

//cache status in an object
const OP = Object.freeze({ ADD: 'add', REMOVE: 'remove'});
const STATUS = Object.freeze({
  created: "created",
  updated: "updated",
  removed: "removed",
  notFound: "not_found",
  insufficient: "insufficient",
});

//find a product in inventory by name using index
const findProductIndex = (n) => inventory.findIndex((p) => p.name === n);

//add a product or update a products quantity
const addProduct = (name, quantity) => {
  const n = parseName(name);
  const q = parseQuantity(quantity);
  const idx = findProductIndex(n);

  if (idx >= 0) {
    const prev = inventory[idx].quantity;
    const next = prev + q;
    if (!Number.isSafeInteger(next))
      throw new RangeError("total quantity too large");
    inventory[idx].quantity = next;
    return {
      op: OP.ADD,
      status: STATUS.updated,
      name: n,
      requested: q,
      applied: q,
      previous: prev,
      current: next,
      shortage: null,
      changed: true,
    };
  } else {
    inventory.push({ name: n, quantity: q });
    return {
      op: OP.ADD,
      status: STATUS.created,
      name: n,
      requested: q,
      applied: q,
      previous: null,
      current: q,
      shortage: null,
      changed: true,
    };
  }
};

//remove a product or reduce its quantity
const removeProduct = (name, quantity) => {
  const n = parseName(name);
  const q = parseQuantity(quantity);
  const idx = findProductIndex(n);

  if (idx === -1)
    return {
      op: OP.REMOVE,
      status: STATUS.notFound,
      name: n,
      requested: q,
      applied: 0,
      previous: null,
      current: null,
      shortage: null,
      changed: false,
    };

  const prev = inventory[idx].quantity;
  const next = prev - q;

  if (next < 0)
    return {
      op: OP.REMOVE,
      status: STATUS.insufficient,
      name: n,
      requested: q,
      applied: 0,
      previous: prev,
      current: prev,
      shortage: q - prev,
      changed: false,
    };

  if (next === 0) {
    inventory.splice(idx, 1);
    return {
      op: OP.REMOVE,
      status: STATUS.removed,
      name: n,
      requested: q,
      applied: -q,
      previous: prev,
      current: next,
      shortage: null,
      changed: true,
    };
  }

  inventory[idx].quantity = next;
  return {
    op: OP.REMOVE,
    status: STATUS.updated,
    name: n,
    requested: q,
    applied: -q,
    previous: prev,
    current: next,
    shortage: null,
    changed: true,
  }
};
